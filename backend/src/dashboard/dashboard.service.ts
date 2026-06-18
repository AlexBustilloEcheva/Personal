import { BadRequestException, Injectable } from '@nestjs/common';
import { Category } from '@prisma/client';
import { formatLocalDate, getDateRange, getMonthRange } from '../common/date-range';
import { TransactionType } from '../common/money.enums';
import { PrismaService } from '../prisma/prisma.service';
import { classifyCashFlow, classifyTransaction } from '../imports/categorization/transaction-classifier';

type TransactionItem = any;

type DateRangeInput = {
  startDate: string;
  endDate: string;
};

type AccountBalanceItem = {
  accountId: string;
  accountName: string;
  initialBalance: number;
  inflows: number;
  outflows: number;
  estimatedBalance: number;
  incomeInflows: number;
  transferInflows: number;
  investmentInflows: number;
  expenseOutflows: number;
  transferOutflows: number;
  investmentOutflows: number;
};

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async monthlySummary(month: string) {
    const { start, end } = getMonthRange(month);
    return this.summaryForRange({
      startDate: formatLocalDate(start),
      endDate: formatLocalDate(new Date(end.getTime() - 1))
    });
  }

  async categoryBreakdown(month: string) {
    const { start, end } = getMonthRange(month);
    return this.categoryBreakdownRange({
      startDate: formatLocalDate(start),
      endDate: formatLocalDate(new Date(end.getTime() - 1))
    });
  }

  async summaryForRange(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.fetchTransactions(start, end);
    const totalDays = this.diffDaysInclusive(start, end);
    const totalMonths = this.diffMonthsInclusive(start, end);
    const accountBalances = await this.buildAccountBalances(range);

    const totals = this.computeTotals(transactions);
    const savings = totals.income - totals.expenses;
    const savingRate = totals.income > 0 ? savings / totals.income : 0;
    const estimatedTotalBalance = accountBalances.reduce((sum, account) => sum + account.estimatedBalance, 0);

    return {
      startDate: range.startDate,
      endDate: range.endDate,
      income: totals.income,
      expenses: totals.expenses,
      savings,
      savingRate,
      transactionCount: transactions.length,
      incomeCount: totals.incomeCount,
      expenseCount: totals.expenseCount,
      transferCount: totals.transferCount,
      investmentCount: totals.investmentCount,
      transferAmount: totals.transferAmount,
      investmentAmount: totals.investmentAmount,
      investmentBuyCount: totals.investmentBuyCount,
      investmentSellCount: totals.investmentSellCount,
      investmentBuyAmount: totals.investmentBuyAmount,
      investmentSellAmount: totals.investmentSellAmount,
      investmentNetAmount: totals.investmentSellAmount - totals.investmentBuyAmount,
      averageDailyExpense: totalDays > 0 ? totals.expenses / totalDays : 0,
      averageMonthlyExpense: totalMonths > 0 ? totals.expenses / totalMonths : 0,
      estimatedTotalBalance
    };
  }

  async accountBalances(range: DateRangeInput) {
    return this.buildAccountBalances(range);
  }

  async categoryBreakdownRange(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.fetchTransactions(start, end, TransactionType.EXPENSE);
    const totalExpense = transactions.reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0);

    const breakdown = new Map<
      string,
      { categoryId: string | null; categoryName: string; color: string | null; icon: string | null; amount: number; transactionCount: number }
    >();

    for (const transaction of transactions) {
      const categoryName = transaction.category?.name ?? 'Sin categoria';
      const key = transaction.categoryId ?? 'uncategorized';
      const current = breakdown.get(key) ?? {
        categoryId: transaction.categoryId ?? null,
        categoryName,
        color: transaction.category?.color ?? null,
        icon: transaction.category?.icon ?? null,
        amount: 0,
        transactionCount: 0
      };

      current.amount += Math.abs(Number(transaction.amount));
      current.transactionCount += 1;
      breakdown.set(key, current);
    }

    return Array.from(breakdown.values())
      .map((item) => ({
        ...item,
        percentage: totalExpense > 0 ? item.amount / totalExpense : 0
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  async monthlyEvolution(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.fetchTransactions(start, end);
    const buckets = new Map<
      string,
      { month: string; income: number; expenses: number; savings: number; savingRate: number; transactionCount: number }
    >();

    for (const transaction of transactions) {
      const month = formatLocalDate(transaction.date).slice(0, 7);
      const current = buckets.get(month) ?? {
        month,
        income: 0,
        expenses: 0,
        savings: 0,
        savingRate: 0,
        transactionCount: 0
      };

      if (transaction.type === TransactionType.INCOME) {
        current.income += Math.abs(Number(transaction.amount));
      }

      if (transaction.type === TransactionType.EXPENSE) {
        current.expenses += Math.abs(Number(transaction.amount));
      }

      current.transactionCount += 1;
      current.savings = current.income - current.expenses;
      current.savingRate = current.income > 0 ? current.savings / current.income : 0;
      buckets.set(month, current);
    }

    return Array.from(buckets.values()).sort((a, b) => a.month.localeCompare(b.month));
  }

  async topExpenses(range: DateRangeInput, limit = 10) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.prisma.transaction.findMany({
      where: {
        type: TransactionType.EXPENSE,
        date: {
          gte: start,
          lte: end
        }
      },
      include: {
        account: true,
        category: true
      },
      orderBy: [{ amount: 'desc' }, { date: 'desc' }],
      take: limit
    });

    return transactions.map((transaction) => ({
      id: transaction.id,
      date: formatLocalDate(transaction.date),
      description: transaction.description,
      accountId: transaction.accountId,
      accountName: transaction.account?.name ?? '-',
      categoryId: transaction.categoryId ?? null,
      categoryName: transaction.category?.name ?? 'Sin categoria',
      amount: Math.abs(Number(transaction.amount))
    }));
  }

  async uncategorized(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.prisma.transaction.findMany({
      where: {
        type: TransactionType.EXPENSE,
        date: {
          gte: start,
          lte: end
        },
        OR: [{ categoryId: null }, { category: { name: 'Otros' } }]
      },
      include: {
        account: true,
        category: true
      },
      orderBy: [{ amount: 'desc' }, { date: 'desc' }]
    });

    const items = transactions.map((transaction) => ({
      id: transaction.id,
      date: formatLocalDate(transaction.date),
      description: transaction.description,
      accountName: transaction.account?.name ?? '-',
      categoryName: transaction.category?.name ?? 'Sin categoria',
      amount: Math.abs(Number(transaction.amount)),
      isOther: transaction.category?.name === 'Otros'
    }));

    const otherItems = items.filter((item) => item.isOther);
    const uncategorizedItems = items.filter((item) => item.categoryName === 'Sin categoria');

    return {
      summary: {
        otherCount: otherItems.length,
        otherAmount: otherItems.reduce((sum, item) => sum + item.amount, 0),
        uncategorizedCount: uncategorizedItems.length,
        uncategorizedAmount: uncategorizedItems.reduce((sum, item) => sum + item.amount, 0)
      },
      items
    };
  }

  async cashFlowByAccount(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const transactions = await this.prisma.transaction.findMany({
      where: {
        date: {
          gte: start,
          lte: end
        }
      },
      include: {
        account: true
      }
    });

    const buckets = new Map<
      string,
      {
        accountId: string;
        accountName: string;
        income: number;
        expenses: number;
        transfers: number;
        investments: number;
        netDailyCashFlow: number;
      }
    >();

    for (const transaction of transactions) {
      const accountId = transaction.accountId;
      const current = buckets.get(accountId) ?? {
        accountId,
        accountName: transaction.account?.name ?? '-',
        income: 0,
        expenses: 0,
        transfers: 0,
        investments: 0,
        netDailyCashFlow: 0
      };

      const amount = Math.abs(Number(transaction.amount));
      if (transaction.type === TransactionType.INCOME) {
        current.income += amount;
      } else if (transaction.type === TransactionType.EXPENSE) {
        current.expenses += amount;
      } else if (transaction.type === TransactionType.TRANSFER) {
        current.transfers += amount;
      } else if (transaction.type === TransactionType.INVESTMENT) {
        current.investments += amount;
      }

      current.netDailyCashFlow = current.income - current.expenses;
      buckets.set(accountId, current);
    }

    return Array.from(buckets.values()).sort((a, b) => a.accountName.localeCompare(b.accountName));
  }

  private async fetchTransactions(start: Date, end: Date, type?: TransactionType) {
    return this.prisma.transaction.findMany({
      where: {
        ...(type ? { type } : {}),
        date: {
          gte: start,
          lte: end
        }
      },
      include: {
        account: true,
        category: true
      }
    });
  }

  private async buildAccountBalances(range: DateRangeInput) {
    const { start, end } = getDateRange(range.startDate, range.endDate);
    const accounts = await this.prisma.account.findMany({
      orderBy: { name: 'asc' }
    });
    const transactions = await this.prisma.transaction.findMany({
      where: {
        date: {
          lte: end
        }
      },
      include: {
        account: true,
        category: true
      },
      orderBy: [{ date: 'asc' }, { createdAt: 'asc' }]
    });

    const buckets = new Map<string, AccountBalanceItem>();

    for (const account of accounts) {
      buckets.set(account.id, {
        accountId: account.id,
        accountName: account.name,
        initialBalance: Number(account.initialBalance),
        inflows: 0,
        outflows: 0,
        estimatedBalance: Number(account.initialBalance),
        incomeInflows: 0,
        transferInflows: 0,
        investmentInflows: 0,
        expenseOutflows: 0,
        transferOutflows: 0,
        investmentOutflows: 0
      });
    }

    for (const transaction of transactions) {
      const current =
        buckets.get(transaction.accountId) ??
        ({
          accountId: transaction.accountId,
          accountName: transaction.account?.name ?? '-',
          initialBalance: 0,
          inflows: 0,
          outflows: 0,
          estimatedBalance: 0,
          incomeInflows: 0,
          transferInflows: 0,
          investmentInflows: 0,
          expenseOutflows: 0,
          transferOutflows: 0,
          investmentOutflows: 0
        } as AccountBalanceItem);

      const amount = Math.abs(Number(transaction.amount));
      const inRequestedRange = transaction.date >= start && transaction.date <= end;
      const cashFlow = classifyCashFlow({
        description: transaction.rawDescription || transaction.description,
        rawDescription: transaction.rawDescription,
        type: transaction.type,
        category: transaction.category?.name ?? null,
        source: transaction.source,
        accountName: transaction.account?.name ?? null,
        accountType: transaction.account?.type ?? null
      });

      let delta = 0;

      if (transaction.type === TransactionType.INCOME || cashFlow.direction === 'INFLOW') {
        delta = amount;
        if (inRequestedRange) {
          current.inflows += amount;
        }
      } else if (transaction.type === TransactionType.EXPENSE || cashFlow.direction === 'OUTFLOW') {
        delta = -amount;
        if (inRequestedRange) {
          current.outflows += amount;
        }
      }

      if (inRequestedRange) {
        if (transaction.type === TransactionType.INCOME) {
          current.incomeInflows += amount;
        } else if (transaction.type === TransactionType.EXPENSE) {
          current.expenseOutflows += amount;
        } else if (transaction.type === TransactionType.TRANSFER) {
          if (cashFlow.direction === 'INFLOW') {
            current.transferInflows += amount;
          } else if (cashFlow.direction === 'OUTFLOW') {
            current.transferOutflows += amount;
          }
        } else if (transaction.type === TransactionType.INVESTMENT) {
          if (cashFlow.direction === 'INFLOW') {
            current.investmentInflows += amount;
          } else if (cashFlow.direction === 'OUTFLOW') {
            current.investmentOutflows += amount;
          }
        }
      }

      if (transaction.date <= end) {
        current.estimatedBalance += delta;
      }

      current.inflows = current.incomeInflows + current.transferInflows + current.investmentInflows;
      current.outflows = current.expenseOutflows + current.transferOutflows + current.investmentOutflows;
      current.estimatedBalance = Number(current.estimatedBalance.toFixed(2));
      buckets.set(current.accountId, current);
    }

    return Array.from(buckets.values()).sort((a, b) => a.accountName.localeCompare(b.accountName));
  }

  private computeTotals(transactions: TransactionItem[]) {
    return transactions.reduce(
      (acc, transaction) => {
        const amount = Math.abs(Number(transaction.amount));
        acc.transactionCount += 1;

        if (transaction.type === TransactionType.INCOME) {
          acc.income += amount;
          acc.incomeCount += 1;
        } else if (transaction.type === TransactionType.EXPENSE) {
          acc.expenses += amount;
          acc.expenseCount += 1;
        } else if (transaction.type === TransactionType.TRANSFER) {
          acc.transferCount += 1;
          acc.transferAmount += amount;
        } else if (transaction.type === TransactionType.INVESTMENT) {
          acc.investmentCount += 1;
          acc.investmentAmount += amount;
          const cashFlow = classifyCashFlow({
            description: transaction.rawDescription || transaction.description,
            rawDescription: transaction.rawDescription,
            type: transaction.type,
            category: transaction.category?.name ?? null,
            source: transaction.source,
            accountName: transaction.account?.name ?? null,
            accountType: transaction.account?.type ?? null
          });

          if (cashFlow.direction === 'OUTFLOW') {
            acc.investmentBuyCount += 1;
            acc.investmentBuyAmount += amount;
          } else if (cashFlow.direction === 'INFLOW') {
            acc.investmentSellCount += 1;
            acc.investmentSellAmount += amount;
          }
        }

        return acc;
      },
      {
        income: 0,
        expenses: 0,
        transactionCount: 0,
        incomeCount: 0,
        expenseCount: 0,
        transferCount: 0,
        investmentCount: 0,
        transferAmount: 0,
        investmentAmount: 0,
        investmentBuyCount: 0,
        investmentSellCount: 0,
        investmentBuyAmount: 0,
        investmentSellAmount: 0
      }
    );
  }

  private diffDaysInclusive(start: Date, end: Date) {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.max(1, Math.floor((end.getTime() - start.getTime()) / oneDay) + 1);
  }

  private diffMonthsInclusive(start: Date, end: Date) {
    return Math.max(1, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1);
  }
}
