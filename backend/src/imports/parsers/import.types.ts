import { TransactionType } from '../../common/money.enums';

export interface NormalizedImportRow {
  rowNumber: number;
  date: string | null;
  description: string;
  amount: number;
  type: TransactionType;
  categoryGuess: string;
  rawAmount: string;
  isValid: boolean;
  errors: string[];
  rowHash: string;
}

export interface CsvParseResult {
  rows: NormalizedImportRow[];
  globalErrors: string[];
}

export interface CsvParserContext {
  accountId: string;
  source: string;
}
