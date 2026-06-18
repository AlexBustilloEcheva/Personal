import assert from 'node:assert/strict';
import test from 'node:test';
import { TransactionType } from '../../common/money.enums';
import { classifyTransaction } from './transaction-classifier';

test('Buy trade Bitcoin => investment', () => {
  const result = classifyTransaction({
    description: 'Buy trade Bitcoin',
    type: 'BUY',
    category: 'TRADING',
    assetClass: 'CRYPTO',
    symbol: 'XF000BTC'
  });

  assert.equal(result.type, TransactionType.INVESTMENT);
  assert.equal(result.categoryName, 'Inversión');
});

test('Sell trade Bitcoin => investment', () => {
  const result = classifyTransaction({
    description: 'Sell trade Bitcoin',
    type: 'SELL',
    category: 'TRADING',
    assetClass: 'CRYPTO',
    symbol: 'XF000BTC'
  });

  assert.equal(result.type, TransactionType.INVESTMENT);
  assert.equal(result.categoryName, 'Inversión');
});

test('Incoming transfer => income', () => {
  const result = classifyTransaction({
    description: 'Incoming transfer from Alex'
  });

  assert.equal(result.type, TransactionType.INCOME);
  assert.equal(result.categoryName, null);
});

test('Google Pay Top up => income', () => {
  const result = classifyTransaction({
    description: 'Google Pay Top up'
  });

  assert.equal(result.type, TransactionType.INCOME);
  assert.equal(result.categoryName, null);
});

test('Outgoing transfer => expense', () => {
  const result = classifyTransaction({
    description: 'Outgoing transfer for Borja'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, null);
});

test('Interest payment => income investment', () => {
  const result = classifyTransaction({
    description: 'Interest payment Booking'
  });

  assert.equal(result.type, TransactionType.INCOME);
  assert.equal(result.categoryName, 'Inversión');
});

test('UBER * EATS PENDING => restaurants', () => {
  const result = classifyTransaction({
    description: 'UBER * EATS PENDING',
    type: 'CARD_TRANSACTION'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, 'Restaurantes');
});

test('UBER *TRIP => transport', () => {
  const result = classifyTransaction({
    description: 'UBER *TRIP',
    type: 'CARD_TRANSACTION'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, 'Transporte');
});

test('UBR* PENDING.UBER.COM => transport', () => {
  const result = classifyTransaction({
    description: 'UBR* PENDING.UBER.COM',
    type: 'CARD_TRANSACTION'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, 'Transporte');
});

test('MP**DIA 18080 => supermarket', () => {
  const result = classifyTransaction({
    description: 'MP**DIA 18080',
    type: 'CARD_TRANSACTION',
    mccCode: '5411'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, 'Supermercado');
});

test('PAYPAL *OPENAI *CHATGPT S => subscriptions', () => {
  const result = classifyTransaction({
    description: 'PAYPAL *OPENAI *CHATGPT S',
    type: 'CARD_TRANSACTION'
  });

  assert.equal(result.type, TransactionType.EXPENSE);
  assert.equal(result.categoryName, 'Suscripciones');
});
