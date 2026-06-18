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

export enum ImportSource {
  GENERIC_CSV = 'GENERIC_CSV',
  TRADE_REPUBLIC_CSV = 'TRADE_REPUBLIC_CSV'
}

export enum ImportBatchStatus {
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  PARTIAL = 'PARTIAL',
  SKIPPED = 'SKIPPED',
  FAILED = 'FAILED'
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
  importBatchId?: string | null;
  date: string;
  description: string;
  rawDescription?: string | null;
  amount: number;
  type: TransactionType;
  source: TransactionSource;
  externalId?: string | null;
  rowHash?: string | null;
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

export type DashboardPeriodPreset =
  | 'THIS_MONTH'
  | 'PREVIOUS_MONTH'
  | 'LAST_3_MONTHS'
  | 'LAST_6_MONTHS'
  | 'THIS_YEAR'
  | 'PREVIOUS_YEAR'
  | 'CUSTOM';

export interface DashboardDateRange {
  startDate: string;
  endDate: string;
}

export interface DashboardSummaryRange {
  startDate: string;
  endDate: string;
  income: number;
  expenses: number;
  savings: number;
  savingRate: number;
  transactionCount: number;
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
  investmentCount: number;
  transferAmount: number;
  investmentAmount: number;
  investmentBuyCount: number;
  investmentSellCount: number;
  investmentBuyAmount: number;
  investmentSellAmount: number;
  investmentNetAmount: number;
  averageDailyExpense: number;
  averageMonthlyExpense: number;
  estimatedTotalBalance: number;
}

export interface DashboardCategoryBreakdownRangeItem {
  categoryId: string | null;
  categoryName: string;
  color: string | null;
  icon: string | null;
  amount: number;
  transactionCount: number;
  percentage: number;
}

export interface DashboardMonthlyEvolutionItem {
  month: string;
  income: number;
  expenses: number;
  savings: number;
  savingRate: number;
  transactionCount: number;
}

export interface DashboardTopExpenseItem {
  id: string;
  date: string;
  description: string;
  accountId: string;
  accountName: string;
  categoryId: string | null;
  categoryName: string;
  amount: number;
}

export interface DashboardUncategorizedItem {
  id: string;
  date: string;
  description: string;
  accountName: string;
  categoryName: string;
  amount: number;
  isOther: boolean;
}

export interface DashboardUncategorizedResponse {
  summary: {
    otherCount: number;
    otherAmount: number;
    uncategorizedCount: number;
    uncategorizedAmount: number;
  };
  items: DashboardUncategorizedItem[];
}

export interface DashboardCashFlowByAccountItem {
  accountId: string;
  accountName: string;
  income: number;
  expenses: number;
  transfers: number;
  investments: number;
  netDailyCashFlow: number;
}

export interface DashboardAccountBalanceItem {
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
}

export interface TransactionsRecategorizeSummary {
  checked: number;
  updated: number;
  investmentUpdated: number;
  transferUpdated: number;
  incomeUpdated: number;
  expenseCategoryUpdated: number;
}

export interface ImportPreviewRow {
  rowNumber: number;
  date: string | null;
  description: string;
  amount: number;
  type: TransactionType;
  categoryGuess: string;
  rawAmount: string;
  isValid: boolean;
  errors: string[];
  rowHash?: string;
}

export interface ImportPreviewResponse {
  source: ImportSource;
  accountId: string;
  fileName: string;
  totalRows: number;
  validRows: number;
  errorRows: number;
  globalErrors?: string[];
  rows: ImportPreviewRow[];
}

export interface ImportBatch {
  id: string;
  source: ImportSource | string;
  accountId: string;
  fileName: string;
  status: ImportBatchStatus | string;
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  errorRows: number;
  createdAt: string;
  updatedAt: string;
  account?: Account;
  transactionCount?: number;
}

export interface ImportBatchDetail extends ImportBatch {
  transactions: Transaction[];
}

export interface ImportSummary {
  batchId: string;
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  errorRows: number;
}
