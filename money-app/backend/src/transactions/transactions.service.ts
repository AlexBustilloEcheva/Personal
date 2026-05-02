import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { getMonthRange } from '../common/date-range';
import { TransactionSource, TransactionType } from '../common/money.enums';
import { serializeTransaction } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

type TransactionFilters = {
  month?: string;
  accountId?: string;
  categoryId?: string;
  type?: TransactionType;
};

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  private normalizeAmount(type: TransactionType, amount: number) {
    if (type === TransactionType.EXPENSE) {
      return -Math.abs(amount);
    }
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
  }) {
    await this.ensureCategoryMatchesType(data.categoryId, data.type);

    const transaction = await this.prisma.transaction.create({
      data: {
        account: { connect: { id: data.accountId } },
        ...(data.categoryId ? { category: { connect: { id: data.categoryId } } } : {}),
        date: data.date,
        description: data.description,
        amount: this.normalizeAmount(data.type, data.amount),
        type: data.type,
        source: data.source ?? TransactionSource.MANUAL,
        ...(data.externalId !== undefined ? { externalId: data.externalId } : {}),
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
        ...(data.amount !== undefined ? { amount: this.normalizeAmount(nextType, data.amount) } : {}),
        ...(data.type !== undefined ? { type: data.type } : {}),
        ...(data.source !== undefined ? { source: data.source } : {}),
        ...(data.externalId !== undefined ? { externalId: data.externalId } : {}),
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
}
