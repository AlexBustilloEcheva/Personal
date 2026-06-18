import { Injectable } from '@nestjs/common';
import { ImportSource, TransactionType } from '../../common/money.enums';
import { CsvParseResult, CsvParserContext, NormalizedImportRow } from './import.types';
import { hashRow, parseAmountValue, parseCsv, parseDateValue } from './csv.utils';
import { suggestCategory } from '../categorization/category-rules';

@Injectable()
export class GenericCsvParser {
  parse(buffer: Buffer, context: CsvParserContext): CsvParseResult {
    const text = buffer.toString('utf8');
    const rows = parseCsv(text);
    const globalErrors: string[] = [];

    if (rows.length === 0) {
      return { rows: [], globalErrors: ['CSV file is empty or could not be parsed'] };
    }

    const headers = rows[0].map((value) => value.trim().toLowerCase());
    const dateIndex = headers.indexOf('date');
    const descriptionIndex = headers.indexOf('description');
    const amountIndex = headers.indexOf('amount');

    if (dateIndex === -1 || descriptionIndex === -1 || amountIndex === -1) {
      return {
        rows: [],
        globalErrors: [
          'Generic CSV format requires date, description and amount columns'
        ]
      };
    }

    const normalizedRows = rows.slice(1).map((row, index) => this.normalizeRow(row, index + 1, context, dateIndex, descriptionIndex, amountIndex));

    return {
      rows: normalizedRows,
      globalErrors
    };
  }

  private normalizeRow(
    row: string[],
    rowNumber: number,
    context: CsvParserContext,
    dateIndex: number,
    descriptionIndex: number,
    amountIndex: number
  ): NormalizedImportRow {
    const rawDate = (row[dateIndex] ?? '').trim();
    const rawDescription = (row[descriptionIndex] ?? '').trim();
    const rawAmount = (row[amountIndex] ?? '').trim();
    const errors: string[] = [];

    const date = parseDateValue(rawDate);
    if (!date) {
      errors.push('Invalid date');
    }

    if (!rawDescription) {
      errors.push('Description is required');
    }

    const parsedAmount = parseAmountValue(rawAmount);
    if (Number.isNaN(parsedAmount)) {
      errors.push('Amount is required');
    }

    if (parsedAmount === 0) {
      errors.push('Amount cannot be zero');
    }

    const type = parsedAmount < 0 ? TransactionType.EXPENSE : TransactionType.INCOME;
    const amount = Math.abs(parsedAmount || 0);
    const dateIso = date ? date.toISOString().slice(0, 10) : '';
    const description = rawDescription || '';

    return {
      rowNumber,
      date: dateIso || null,
      description,
      amount,
      type,
      categoryGuess: suggestCategory(description),
      rawAmount,
      isValid: errors.length === 0,
      errors,
      rowHash: hashRow({
        date: dateIso || rawDate,
        description,
        rawAmount,
        accountId: context.accountId,
        source: ImportSource.GENERIC_CSV
      })
    };
  }
}
