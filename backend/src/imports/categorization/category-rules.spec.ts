import assert from 'node:assert/strict';
import test from 'node:test';
import { suggestCategory } from './category-rules';

test('UBER * EATS PENDING => Restaurantes', () => {
  assert.equal(suggestCategory('UBER * EATS PENDING'), 'Restaurantes');
});

test('PAYPAL *PMNTSBVEATS => Restaurantes', () => {
  assert.equal(suggestCategory('PAYPAL *PMNTSBVEATS'), 'Restaurantes');
});

test('PAYPAL *UBERPAYMENT => Transporte', () => {
  assert.equal(suggestCategory('PAYPAL *UBERPAYMENT'), 'Transporte');
});

test('PAYPAL *CABIFY => Transporte', () => {
  assert.equal(suggestCategory('PAYPAL *CABIFY'), 'Transporte');
});

test('PAYPAL *OPENAI *CHATGPT S => Suscripciones', () => {
  assert.equal(suggestCategory('PAYPAL *OPENAI *CHATGPT S'), 'Suscripciones');
});

test('KING KEBAB => Restaurantes', () => {
  assert.equal(suggestCategory('KING KEBAB'), 'Restaurantes');
});

test('HP*INSTANT GAMING => Ocio', () => {
  assert.equal(suggestCategory('HP*INSTANT GAMING'), 'Ocio');
});
