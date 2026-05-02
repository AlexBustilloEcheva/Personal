import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { serializeAccount } from '../common/serializers';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AccountsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const accounts = await this.prisma.account.findMany({
      orderBy: { createdAt: 'desc' }
    });
    return accounts.map(serializeAccount);
  }

  async findOne(id: string) {
    const account = await this.prisma.account.findUnique({ where: { id } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }
    return serializeAccount(account);
  }

  async create(data: Prisma.AccountCreateInput) {
    const account = await this.prisma.account.create({ data });
    return serializeAccount(account);
  }

  async update(id: string, data: Prisma.AccountUpdateInput) {
    await this.findOne(id);
    const account = await this.prisma.account.update({ where: { id }, data });
    return serializeAccount(account);
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.account.delete({ where: { id } });
  }
}
