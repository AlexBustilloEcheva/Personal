export enum AccountType {
  BANK = 'BANK',
  BROKER = 'BROKER',
  CASH = 'CASH',
  SAVINGS = 'SAVINGS',
  OTHER = 'OTHER'
}

export enum TransactionType {
  INCOME = 'INCOME',
  EXPENSE = 'EXPENSE',
  TRANSFER = 'TRANSFER',
  INVESTMENT = 'INVESTMENT'
}

export enum TransactionSource {
  MANUAL = 'MANUAL',
  CSV_TRADE_REPUBLIC = 'CSV_TRADE_REPUBLIC',
  CSV_BANK = 'CSV_BANK',
  OPEN_BANKING = 'OPEN_BANKING',
  BROKER_API = 'BROKER_API'
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: string;
  initialBalance: number;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  color?: string | null;
  icon?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  accountId: string;
  categoryId?: string | null;
  date: string;
  description: string;
  amount: number;
  type: TransactionType;
  source: TransactionSource;
  externalId?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  account?: Account;
  category?: Category | null;
}

export interface Budget {
  id: string;
  categoryId: string;
  month: string;
  limitAmount: number;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface MonthlySummary {
  income: number;
  expenses: number;
  savings: number;
  savingRate: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string | null;
  categoryName: string;
  color: string | null;
  icon: string | null;
  amount: number;
}
