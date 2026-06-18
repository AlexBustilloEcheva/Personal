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

export const TRANSACTION_TYPES = Object.values(TransactionType);
export const ACCOUNT_TYPES = Object.values(AccountType);
export const TRANSACTION_SOURCES = Object.values(TransactionSource);
