import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { serializeBudget } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BudgetsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const budgets = await this.prisma.budget.findMany({
      include: { category: true },
      orderBy: [{ month: 'desc' }, { createdAt: 'desc' }]
    });

    return budgets.map(serializeBudget);
  }

  async create(data: { categoryId: string; month: string; limitAmount: number }) {
    const budget = await this.prisma.budget.create({
      data: {
        category: { connect: { id: data.categoryId } },
        month: data.month,
        limitAmount: data.limitAmount
      },
      include: { category: true }
    });
    return serializeBudget(budget);
  }

  async update(id: string, data: { categoryId?: string; month?: string; limitAmount?: number }) {
    const existing = await this.prisma.budget.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Budget not found');
    }

    const budget = await this.prisma.budget.update({
      where: { id },
      data: {
        ...(data.categoryId !== undefined ? { category: { connect: { id: data.categoryId } } } : {}),
        ...(data.month !== undefined ? { month: data.month } : {}),
        ...(data.limitAmount !== undefined ? { limitAmount: data.limitAmount } : {})
      },
      include: { category: true }
    });
    return serializeBudget(budget);
  }

  async remove(id: string) {
    const existing = await this.prisma.budget.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Budget not found');
    }
    return this.prisma.budget.delete({ where: { id } });
  }
}
