import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Category, Prisma } from '@prisma/client';
import { getMonthRange } from '../common/date-range';
import { TransactionSource, TransactionType } from '../common/money.enums';
import { serializeTransaction } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';
import { classifyTransaction, resolveCategoryMatch } from '../imports/categorization/transaction-classifier';

type TransactionFilters = {
  month?: string;
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
};

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeAmount(amount: number) {
    return Math.abs(amount);
  }

  private async ensureCategoryMatchesType(categoryId: string | undefined, type: TransactionType) {
    if (!categoryId) {
      return;
    }

    const category = await this.prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      throw new BadRequestException('Category not found');
    }

    if (category.type !== type) {
      throw new BadRequestException('Category type must match transaction type');
    }
  }

  async findAll(filters: TransactionFilters) {
    const where: Prisma.TransactionWhereInput = {};

    if (filters.accountId) {
      where.accountId = filters.accountId;
    }

    if (filters.categoryId) {
      where.categoryId = filters.categoryId;
    }

    if (filters.type) {
      where.type = filters.type;
    }

    if (filters.month) {
      const { start, end } = getMonthRange(filters.month);
      where.date = { gte: start, lt: end };
    }

    const transactions = await this.prisma.transaction.findMany({
      where,
      include: {
        account: true,
        category: true
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }]
    });

    return transactions.map(serializeTransaction);
  }

  async findOne(id: string) {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id },
      include: {
        account: true,
        category: true
      }
    });

    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }

    return serializeTransaction(transaction);
  }

  async create(data: {
    accountId: string;
    categoryId?: string;
    date: Date;
    description: string;
    amount: number;
    type: TransactionType;
    source?: TransactionSource;
    externalId?: string;
    notes?: string;
    importBatchId?: string;
    rawDescription?: string;
    rowHash?: string;
  }) {
    await this.ensureCategoryMatchesType(data.categoryId, data.type);

    const transaction = await this.prisma.transaction.create({
      data: {
        account: { connect: { id: data.accountId } },
        ...(data.categoryId ? { category: { connect: { id: data.categoryId } } } : {}),
        ...(data.importBatchId ? { importBatch: { connect: { id: data.importBatchId } } } : {}),
        date: data.date,
        description: data.description,
        amount: this.normalizeAmount(data.amount),
        type: data.type,
        source: data.source ?? TransactionSource.MANUAL,
        ...(data.externalId !== undefined ? { externalId: data.externalId } : {}),
        ...(data.rawDescription !== undefined ? { rawDescription: data.rawDescription } : {}),
        ...(data.rowHash !== undefined ? { rowHash: data.rowHash } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {})
      },
      include: {
        account: true,
        category: true
      }
    });

    return serializeTransaction(transaction);
  }

  async update(
    id: string,
    data: {
      accountId?: string;
      categoryId?: string | null;
      date?: Date;
      description?: string;
      amount?: number;
      type?: TransactionType;
      source?: TransactionSource;
      externalId?: string;
      notes?: string;
      importBatchId?: string | null;
      rawDescription?: string | null;
      rowHash?: string | null;
    }
  ) {
    const existing = await this.findOne(id);
    const nextType = (data.type ?? existing.type) as TransactionType;
    const nextCategoryId = data.categoryId !== undefined ? data.categoryId : existing.categoryId ?? undefined;

    await this.ensureCategoryMatchesType(nextCategoryId ?? undefined, nextType);

    const transaction = await this.prisma.transaction.update({
      where: { id },
      data: {
        ...(data.accountId !== undefined ? { account: { connect: { id: data.accountId } } } : {}),
        ...(data.categoryId !== undefined
          ? { category: data.categoryId ? { connect: { id: data.categoryId } } : { disconnect: true } }
          : {}),
        ...(data.date ? { date: data.date } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.amount !== undefined ? { amount: this.normalizeAmount(data.amount) } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.externalId !== undefined ? { externalId: data.externalId } : {}),
        ...(data.importBatchId !== undefined
          ? { importBatch: data.importBatchId ? { connect: { id: data.importBatchId } } : { disconnect: true } }
          : {}),
        ...(data.rawDescription !== undefined ? { rawDescription: data.rawDescription } : {}),
        ...(data.rowHash !== undefined ? { rowHash: data.rowHash } : {}),
        ...(data.notes !== undefined ? { notes: data.notes } : {})
      },
      include: {
        account: true,
        category: true
      }
    });

    return serializeTransaction(transaction);
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.transaction.delete({ where: { id } });
  }

  async recategorizeAll() {
    const transactions = await this.prisma.transaction.findMany({
      include: {
        account: true,
        category: true
      }
    });
    const categories = await this.prisma.category.findMany();

    const summary = {
      checked: 0,
      updated: 0,
      investmentUpdated: 0,
      transferUpdated: 0,
      incomeUpdated: 0,
      expenseCategoryUpdated: 0
    };

    for (const transaction of transactions) {
      summary.checked += 1;
      const rawDescription = (transaction as { rawDescription?: string | null }).rawDescription ?? null;

      const classification = classifyTransaction({
        description: rawDescription || transaction.description,
        rawDescription,
        type: transaction.type,
        category: transaction.category?.name ?? null,
        source: transaction.source,
        accountName: transaction.account?.name ?? null,
        accountType: transaction.account?.type ?? null
      });

      if (!classification.type && !classification.categoryName) {
        continue;
      }

      const nextType = classification.type ?? transaction.type;
      const matchedCategory = classification.categoryName
        ? resolveCategoryMatch(categories, {
          suggestedName: classification.categoryName,
          suggestedType: nextType as TransactionType
        })
        : { categoryId: transaction.categoryId ?? null, categoryType: transaction.category?.type ?? null };

      const nextCategoryId =
        classification.categoryName && matchedCategory.categoryId ? matchedCategory.categoryId : null;
      const shouldClearMismatchedCategory =
        classification.categoryName === null &&
        transaction.category !== null &&
        transaction.category.type !== nextType;

      const shouldClearCategory =
        classification.categoryName !== null &&
        nextCategoryId === null &&
        (transaction.categoryId !== null || transaction.category !== null);

      const data: Prisma.TransactionUpdateInput = {};
      let changed = false;

      if (nextType !== transaction.type) {
        data.type = nextType;
        changed = true;

        if (nextType === TransactionType.INVESTMENT) {
          summary.investmentUpdated += 1;
        } else if (nextType === TransactionType.TRANSFER) {
          summary.transferUpdated += 1;
        } else if (nextType === TransactionType.INCOME) {
          summary.incomeUpdated += 1;
        }
      }

      if (classification.categoryName) {
        if (nextCategoryId) {
          if (transaction.categoryId !== nextCategoryId) {
            data.category = { connect: { id: nextCategoryId } };
            changed = true;
          }
        } else if (shouldClearMismatchedCategory) {
          data.category = { disconnect: true };
          changed = true;
        } else if (shouldClearCategory) {
          data.category = { disconnect: true };
          changed = true;
        }

        if (nextType === TransactionType.EXPENSE && transaction.categoryId !== nextCategoryId) {
          summary.expenseCategoryUpdated += 1;
        }
      }

      if (!changed) {
        continue;
      }

      await this.prisma.transaction.update({
        where: { id: transaction.id },
        data
      });
      summary.updated += 1;
    }

    return summary;
  }
}
