import { PrismaClient } from '@prisma/client';
import { AccountType, TransactionType } from '../src/common/money.enums';

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.budget.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.category.deleteMany(),
    prisma.account.deleteMany()
  ]);

  await prisma.category.createMany({
    data: [
      { name: 'Nómina', type: TransactionType.INCOME },
      { name: 'Supermercado', type: TransactionType.EXPENSE },
      { name: 'Restaurantes', type: TransactionType.EXPENSE },
      { name: 'Transporte', type: TransactionType.EXPENSE },
      { name: 'Ocio', type: TransactionType.EXPENSE },
      { name: 'Suscripciones', type: TransactionType.EXPENSE },
      { name: 'Salud', type: TransactionType.EXPENSE },
      { name: 'Alquiler', type: TransactionType.EXPENSE },
      { name: 'Inversión', type: TransactionType.INVESTMENT },
      { name: 'Transferencias', type: TransactionType.TRANSFER },
      { name: 'Otros', type: TransactionType.EXPENSE }
    ]
  });

  await prisma.account.createMany({
    data: [
      { name: 'Banco principal', type: AccountType.BANK, currency: 'EUR', initialBalance: 0 },
      { name: 'Trade Republic', type: AccountType.BROKER, currency: 'EUR', initialBalance: 0 },
      { name: 'Efectivo', type: AccountType.CASH, currency: 'EUR', initialBalance: 0 }
    ]
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
