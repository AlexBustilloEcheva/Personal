import { Account, Budget, Category, Transaction } from '@prisma/client';

function toNumber(value: unknown): number {
  return Number(value ?? 0);
}

export function serializeAccount(account: Account) {
  return {
    ...account,
    initialBalance: toNumber(account.initialBalance)
  };
}

export function serializeCategory(category: Category) {
  return category;
}

export function serializeTransaction(transaction: Transaction & {
  account?: Account;
  category?: Category | null;
}) {
  return {
    ...transaction,
    amount: toNumber(transaction.amount),
    ...(transaction.account
      ? {
          account: serializeAccount(transaction.account)
        }
      : {}),
    ...(transaction.category
      ? {
          category: serializeCategory(transaction.category)
        }
      : transaction.category === null
        ? { category: null }
        : {})
  };
}

export function serializeBudget(budget: Budget & { category?: Category }) {
  return {
    ...budget,
    limitAmount: toNumber(budget.limitAmount)
  };
}
