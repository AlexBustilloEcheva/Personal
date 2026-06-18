import assert from 'node:assert/strict';
import test from 'node:test';
import { ImportSource, TransactionType } from '../../common/money.enums';
import { TradeRepublicCsvParser } from './trade-republic-csv.parser';

const parser = new TradeRepublicCsvParser();

const header = [
  'datetime',
  'date',
  'account_type',
  'category',
  'type',
  'asset_class',
  'name',
  'symbol',
  'shares',
  'price',
  'amount',
  'fee',
  'tax',
  'currency',
  'original_amount',
  'original_currency',
  'fx_rate',
  'description',
  'transaction_id',
  'counterparty_name',
  'counterparty_iban',
  'payment_reference',
  'mcc_code'
];

function parseRow(values: string[]) {
  const csv = `${header.join(',')}\n${values.join(',')}`;
  const result = parser.parse(Buffer.from(csv, 'utf8'), {
    accountId: 'account-1',
    source: ImportSource.TRADE_REPUBLIC_CSV
  });

  assert.equal(result.rows.length, 1);
  return result.rows[0];
}

test('INTEREST_PAYMENT uses description fallback and income investment guess', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'INTEREST_PAYMENT',
    '',
    '',
    '',
    '',
    '',
    '12.34',
    '',
    '',
    'EUR',
    '12.34',
    'EUR',
    '1',
    'Interest payment Booking',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.description, 'Interest payment Booking');
  assert.equal(row.type, TransactionType.INCOME);
  assert.equal(row.categoryGuess, 'Inversión');
  assert.equal(row.isValid, true);
});

test('CUSTOMER_INPAYMENT maps to income', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CUSTOMER_INPAYMENT',
    '',
    '',
    '',
    '',
    '',
    '50',
    '',
    '',
    'EUR',
    '50',
    'EUR',
    '1',
    'Google Pay Top up',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.type, TransactionType.INCOME);
  assert.equal(row.categoryGuess, 'Otros');
  assert.equal(row.description, 'Google Pay Top up');
});

test('TRANSFER_INSTANT_INBOUND maps to income', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'TRANSFER_INSTANT_INBOUND',
    '',
    '',
    '',
    '',
    '',
    '25',
    '',
    '',
    'EUR',
    '25',
    'EUR',
    '1',
    'Incoming transfer from Alex',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.type, TransactionType.INCOME);
  assert.equal(row.categoryGuess, 'Otros');
  assert.equal(row.description, 'Incoming transfer from Alex');
});

test('TRANSFER_INSTANT_OUTBOUND maps to expense', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'TRANSFER_INSTANT_OUTBOUND',
    '',
    '',
    '',
    '',
    '',
    '-25',
    '',
    '',
    'EUR',
    '-25',
    'EUR',
    '1',
    'Outgoing transfer for Borja',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Otros');
  assert.equal(row.description, 'Outgoing transfer for Borja');
});

test('BUY trading rows map to investment', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    'TRADING',
    'BUY',
    'FUND',
    'Silver Miners USD (Acc)',
    'SMI',
    '1',
    '100',
    '-100',
    '',
    '',
    'EUR',
    '-100',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.type, TransactionType.INVESTMENT);
  assert.equal(row.categoryGuess, 'Inversión');
  assert.equal(row.description, 'Silver Miners USD (Acc)');
});

test('SELL trading rows map to investment', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    'TRADING',
    'SELL',
    'FUND',
    'Silver Miners USD (Acc)',
    'SMI',
    '1',
    '100',
    '100',
    '',
    '',
    'EUR',
    '100',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    ''
  ]);

  assert.equal(row.type, TransactionType.INVESTMENT);
  assert.equal(row.categoryGuess, 'Inversión');
  assert.equal(row.description, 'Silver Miners USD (Acc)');
});

test('UBER * EATS PENDING is restaurants', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CARD_TRANSACTION',
    '',
    'UBER * EATS PENDING',
    '',
    '',
    '',
    '-18.50',
    '',
    '',
    'EUR',
    '-18.50',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    '5812'
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Restaurantes');
});

test('UBER *TRIP is transport', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CARD_TRANSACTION',
    '',
    'UBER *TRIP',
    '',
    '',
    '',
    '-18.50',
    '',
    '',
    'EUR',
    '-18.50',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    '4789'
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Transporte');
});

test('UBR* PENDING.UBER.COM is transport', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CARD_TRANSACTION',
    '',
    'UBR* PENDING.UBER.COM',
    '',
    '',
    '',
    '-18.50',
    '',
    '',
    'EUR',
    '-18.50',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    '4789'
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Transporte');
});

test('MP**DIA 18080 is supermarket', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CARD_TRANSACTION',
    '',
    'MP**DIA 18080',
    '',
    '',
    '',
    '-18.50',
    '',
    '',
    'EUR',
    '-18.50',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    '5411'
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Supermercado');
});

test('PAYPAL *OPENAI *CHATGPT S is subscriptions', () => {
  const row = parseRow([
    '2026-05-01T10:00:00',
    '2026-05-01',
    '',
    '',
    'CARD_TRANSACTION',
    '',
    'PAYPAL *OPENAI *CHATGPT S',
    '',
    '',
    '',
    '-20',
    '',
    '',
    'EUR',
    '-20',
    'EUR',
    '1',
    '',
    'id',
    '',
    '',
    '',
    '5999'
  ]);

  assert.equal(row.type, TransactionType.EXPENSE);
  assert.equal(row.categoryGuess, 'Suscripciones');
});
