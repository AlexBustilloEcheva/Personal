import { Injectable } from '@nestjs/common';
import { TransactionType } from '../common/money.enums';
import { getMonthRange } from '../common/date-range';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async monthlySummary(month: string) {
    const { start, end } = getMonthRange(month);
    const transactions = await this.prisma.transaction.findMany({
      where: {
        date: { gte: start, lt: end }
      },
      select: {
        amount: true,
        type: true
      }
    });

    const income = transactions
      .filter((transaction) => transaction.type === TransactionType.INCOME)
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0);

    const expenses = transactions
      .filter((transaction) => transaction.type === TransactionType.EXPENSE)
      .reduce((sum, transaction) => sum + Math.abs(Number(transaction.amount)), 0);

    const savings = income - expenses;
    const savingRate = income > 0 ? savings / income : 0;

    return {
      income,
      expenses,
      savings,
      savingRate,
      transactionCount: transactions.length
    };
  }

  async categoryBreakdown(month: string) {
    const { start, end } = getMonthRange(month);
    const transactions = await this.prisma.transaction.findMany({
      where: {
        type: TransactionType.EXPENSE,
        date: { gte: start, lt: end }
      },
      include: {
        category: true
      }
    });

    const breakdown = new Map<string, { categoryId: string | null; categoryName: string; color: string | null; icon: string | null; amount: number }>();

    for (const transaction of transactions) {
      const key = transaction.categoryId ?? 'uncategorized';
      const current = breakdown.get(key) ?? {
        categoryId: transaction.categoryId ?? null,
        categoryName: transaction.category?.name ?? 'Sin categoría',
        color: transaction.category?.color ?? null,
        icon: transaction.category?.icon ?? null,
        amount: 0
      };

      current.amount += Math.abs(Number(transaction.amount));
      breakdown.set(key, current);
    }

    return Array.from(breakdown.values()).sort((a, b) => b.amount - a.amount);
  }
}
