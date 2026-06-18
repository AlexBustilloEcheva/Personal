import { Injectable } from '@nestjs/common';
import { TransactionType } from '../../common/money.enums';
import { classifyTransaction } from '../categorization/transaction-classifier';
import { CsvParseResult, CsvParserContext, NormalizedImportRow } from './import.types';
import { hashRow, parseAmountValue, parseCsv, parseDateValue, normalizeText } from './csv.utils';

type TradeRepublicColumnMap = {
  datetime: number;
  date: number;
  accountType: number;
  category: number;
  type: number;
  assetClass: number;
  name: number;
  symbol: number;
  shares: number;
  price: number;
  amount: number;
  fee: number;
  tax: number;
  currency: number;
  originalAmount: number;
  originalCurrency: number;
  fxRate: number;
  description: number;
  transactionId: number;
  counterpartyName: number;
  counterpartyIban: number;
  paymentReference: number;
  mccCode: number;
};

type TradeRepublicValues = {
  datetime: string;
  date: string;
  accountType: string;
  category: string;
  type: string;
  assetClass: string;
  name: string;
  symbol: string;
  shares: string;
  price: string;
  amount: string;
  fee: string;
  tax: string;
  currency: string;
  originalAmount: string;
  originalCurrency: string;
  fxRate: string;
  description: string;
  transactionId: string;
  counterpartyName: string;
  counterpartyIban: string;
  paymentReference: string;
  mccCode: string;
};

const TYPE_FALLBACKS: Record<string, TransactionType> = {
  CARD_TRANSACTION: TransactionType.EXPENSE,
  CUSTOMER_INPAYMENT: TransactionType.INCOME,
  TRANSFER_INSTANT_INBOUND: TransactionType.INCOME,
  TRANSFER_INSTANT_OUTBOUND: TransactionType.EXPENSE,
  INTEREST_PAYMENT: TransactionType.INCOME,
  BUY: TransactionType.INVESTMENT,
  SELL: TransactionType.INVESTMENT
};

@Injectable()
export class TradeRepublicCsvParser {
  parse(buffer: Buffer, context: CsvParserContext): CsvParseResult {
    const text = buffer.toString('utf8');
    const rows = parseCsv(text);

    if (rows.length === 0) {
      return { rows: [], globalErrors: ['CSV file is empty or could not be parsed'] };
    }

    const headers = rows[0].map((value) => value.trim());
    const columnMap = this.detectColumns(headers);

    if (columnMap.date === -1 && columnMap.datetime === -1) {
      return {
        rows: [],
        globalErrors: [
          'Trade Republic CSV columns could not be detected. Expected datetime/date, type, asset_class, name, description and amount.'
        ]
      };
    }

    if (columnMap.type === -1 || columnMap.amount === -1) {
      return {
        rows: [],
        globalErrors: ['Trade Republic CSV is missing required type or amount columns']
      };
    }

    return {
      rows: rows.slice(1).map((row, index) => this.normalizeRow(row, index + 1, columnMap, context)),
      globalErrors: []
    };
  }

  private detectColumns(headers: string[]): TradeRepublicColumnMap {
    const normalized = headers.map((header) => normalizeText(header));
    const findIndex = (options: string[]) => normalized.findIndex((header) => options.includes(header));

    return {
      datetime: findIndex(['datetime']),
      date: findIndex(['date']),
      accountType: findIndex(['account type', 'account_type']),
      category: findIndex(['category']),
      type: findIndex(['type']),
      assetClass: findIndex(['asset class', 'asset_class']),
      name: findIndex(['name']),
      symbol: findIndex(['symbol']),
      shares: findIndex(['shares']),
      price: findIndex(['price']),
      amount: findIndex(['amount']),
      fee: findIndex(['fee']),
      tax: findIndex(['tax']),
      currency: findIndex(['currency']),
      originalAmount: findIndex(['original amount', 'original_amount']),
      originalCurrency: findIndex(['original currency', 'original_currency']),
      fxRate: findIndex(['fx rate', 'fx_rate']),
      description: findIndex(['description']),
      transactionId: findIndex(['transaction id', 'transaction_id']),
      counterpartyName: findIndex(['counterparty name', 'counterparty_name']),
      counterpartyIban: findIndex(['counterparty iban', 'counterparty_iban']),
      paymentReference: findIndex(['payment reference', 'payment_reference']),
      mccCode: findIndex(['mcc code', 'mcc_code'])
    };
  }

  private normalizeRow(
    row: string[],
    rowNumber: number,
    columnMap: TradeRepublicColumnMap,
    context: CsvParserContext
  ): NormalizedImportRow {
    const values = this.readValues(row, columnMap);
    const errors: string[] = [];

    const date = parseDateValue(values.date || values.datetime);
    if (!date) {
      errors.push('Invalid date');
    }

    const description = this.buildDescription(values);
    if (!description) {
      errors.push('Description is required');
    }

    const amount = parseAmountValue(values.amount);
    if (Number.isNaN(amount)) {
      errors.push('Amount is required');
    }

    if (amount === 0) {
      errors.push('Amount cannot be zero');
    }

    const classification = classifyTransaction({
      description,
      rawDescription: values.description,
      type: values.type,
      category: values.category,
      assetClass: values.assetClass,
      symbol: values.symbol,
      counterpartyName: values.counterpartyName,
      paymentReference: values.paymentReference,
      mccCode: values.mccCode,
      source: 'CSV_TRADE_REPUBLIC'
    });

    const type = classification.type ?? TYPE_FALLBACKS[values.type.toUpperCase()] ?? (amount < 0 ? TransactionType.EXPENSE : TransactionType.INCOME);
    const categoryGuess =
      classification.categoryName ??
      this.fallbackCategoryGuess(description, values.mccCode, type, values.type.toUpperCase());
    const dateIso = date ? date.toISOString().slice(0, 10) : '';

    return {
      rowNumber,
      date: dateIso || null,
      description,
      amount: Math.abs(amount || 0),
      type,
      categoryGuess,
      rawAmount: values.amount,
      isValid: errors.length === 0,
      errors,
      rowHash: hashRow({
        date: dateIso || values.date || values.datetime,
        description,
        rawAmount: values.amount,
        accountId: context.accountId,
        source: 'CSV_TRADE_REPUBLIC'
      })
    };
  }

  private readValues(row: string[], columnMap: TradeRepublicColumnMap): TradeRepublicValues {
    return {
      datetime: this.getCell(row, columnMap.datetime),
      date: this.getCell(row, columnMap.date),
      accountType: this.getCell(row, columnMap.accountType),
      category: this.getCell(row, columnMap.category),
      type: this.getCell(row, columnMap.type),
      assetClass: this.getCell(row, columnMap.assetClass),
      name: this.getCell(row, columnMap.name),
      symbol: this.getCell(row, columnMap.symbol),
      shares: this.getCell(row, columnMap.shares),
      price: this.getCell(row, columnMap.price),
      amount: this.getCell(row, columnMap.amount),
      fee: this.getCell(row, columnMap.fee),
      tax: this.getCell(row, columnMap.tax),
      currency: this.getCell(row, columnMap.currency),
      originalAmount: this.getCell(row, columnMap.originalAmount),
      originalCurrency: this.getCell(row, columnMap.originalCurrency),
      fxRate: this.getCell(row, columnMap.fxRate),
      description: this.getCell(row, columnMap.description),
      transactionId: this.getCell(row, columnMap.transactionId),
      counterpartyName: this.getCell(row, columnMap.counterpartyName),
      counterpartyIban: this.getCell(row, columnMap.counterpartyIban),
      paymentReference: this.getCell(row, columnMap.paymentReference),
      mccCode: this.getCell(row, columnMap.mccCode)
    };
  }

  private getCell(row: string[], index: number) {
    if (index < 0 || index >= row.length) {
      return '';
    }

    return (row[index] ?? '').trim();
  }

  private buildDescription(values: TradeRepublicValues) {
    if (values.name) {
      return values.name;
    }

    if (values.description) {
      return values.description;
    }

    const fallbackParts = [values.type, values.category, values.assetClass, values.symbol, values.counterpartyName, values.paymentReference].filter(
      (value) => value && value.trim().length > 0
    );

    return fallbackParts.join(' ').trim();
  }

  private fallbackCategoryGuess(description: string, mccCode: string, type: TransactionType, rawType: string) {
    if (rawType === 'INTEREST_PAYMENT') {
      return 'Inversión';
    }

    if (rawType === 'BUY' || rawType === 'SELL') {
      return 'Inversión';
    }

    const normalizedDescription = description.toLowerCase();

    if (
      normalizedDescription.includes('incoming transfer') ||
      normalizedDescription.includes('google pay top up') ||
      normalizedDescription.includes('top up')
    ) {
      return 'Otros';
    }

    if (rawType === 'TRANSFER_INSTANT_OUTBOUND' || normalizedDescription.includes('outgoing transfer')) {
      return 'Otros';
    }

    if (type === TransactionType.EXPENSE) {
      return 'Otros';
    }

    if (mccCode) {
      switch (mccCode.trim()) {
        case '5812':
        case '5813':
        case '5814':
          return 'Restaurantes';
        case '4111':
        case '4112':
        case '4121':
        case '4131':
        case '4789':
          return 'Transporte';
        case '5411':
        case '5499':
          return 'Supermercado';
        case '5912':
        case '8062':
        case '8011':
          return 'Salud';
        default:
          return 'Otros';
      }
    }

    return 'Otros';
  }
}
