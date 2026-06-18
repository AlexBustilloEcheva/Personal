import { Category } from '@prisma/client';
import { TransactionType } from '../../common/money.enums';
import { matchesCategoryKeyword, normalizeCategoryText, suggestCategory } from './category-rules';

export type TransactionClassificationInput = {
  description: string;
  rawDescription?: string | null;
  type?: string | null;
  category?: string | null;
  assetClass?: string | null;
  symbol?: string | null;
  counterpartyName?: string | null;
  paymentReference?: string | null;
  mccCode?: string | null;
  source?: string | null;
  accountName?: string | null;
  accountType?: string | null;
};

export type TransactionClassificationResult = {
  type: TransactionType | null;
  categoryName: string | null;
  matchedBy: string | null;
};

export type CashFlowDirection = 'INFLOW' | 'OUTFLOW' | 'NEUTRAL';

export type CashFlowClassification = {
  direction: CashFlowDirection;
  bucket: TransactionType | null;
  matchedBy: string | null;
};

type CategoryLookupContext = {
  suggestedName: string;
  suggestedType: TransactionType;
};

function joinText(values: Array<string | null | undefined>) {
  return values.filter((value) => value && value.trim().length > 0).join(' ');
}

function normalizedText(input: TransactionClassificationInput) {
  return normalizeCategoryText(
    joinText([
      input.description,
      input.rawDescription,
      input.category,
      input.assetClass,
      input.symbol,
      input.counterpartyName,
      input.paymentReference,
      input.accountName
    ])
  );
}

function hasAnyText(text: string, keywords: string[]) {
  const normalized = normalizeCategoryText(text);
  return keywords.some((keyword) => {
    const keywordNormalized = normalizeCategoryText(keyword);
    return (
      normalized.normalized.includes(keywordNormalized.normalized) ||
      normalized.compact.includes(keywordNormalized.compact) ||
      normalized.original.toLowerCase().includes(keyword.toLowerCase())
    );
  });
}

function classifyAsInterest(input: TransactionClassificationInput) {
  const text = joinText([input.description, input.rawDescription]);
  return hasAnyText(text, ['interest payment for payout collection', 'interest payment']);
}

function classifyAsInvestment(input: TransactionClassificationInput) {
  const text = joinText([input.description, input.rawDescription, input.symbol, input.counterpartyName, input.paymentReference]);
  const type = (input.type ?? '').toUpperCase();
  const category = (input.category ?? '').toUpperCase();
  const assetClass = (input.assetClass ?? '').toUpperCase();

  if (type === 'BUY' || type === 'SELL') {
    return true;
  }

  if (category === 'TRADING') {
    return true;
  }

  if (['FUND', 'STOCK', 'CRYPTO', 'ETF'].includes(assetClass)) {
    return true;
  }

  return hasAnyText(text, [
    'buy trade',
    'sell trade',
    'bitcoin',
    'ishares',
    'etf',
    'silver miners',
    'oil & gas',
    'oil gas',
    'global x',
    'ucits',
    'usd (acc)',
    'usd acc',
    'quantity',
    'xf000btc'
  ]);
}

function classifyAsCashIncome(input: TransactionClassificationInput) {
  const text = joinText([input.description, input.rawDescription]);
  const type = (input.type ?? '').toUpperCase();
  return (
    hasAnyText(text, ['incoming transfer', 'google pay top up', 'top up']) ||
    type === 'CUSTOMER_INPAYMENT' ||
    type === 'TRANSFER_INSTANT_INBOUND'
  );
}

function classifyAsOutgoingExpense(input: TransactionClassificationInput) {
  const text = joinText([input.description, input.rawDescription, input.counterpartyName, input.paymentReference]);
  const type = (input.type ?? '').toUpperCase();
  return type === 'TRANSFER_INSTANT_OUTBOUND' || hasAnyText(text, ['outgoing transfer']);
}

function classifyAsSalaryIncome(input: TransactionClassificationInput) {
  const text = joinText([input.description, input.rawDescription]);
  return hasAnyText(text, ['nomina', 'salario', 'payroll']);
}

function classifyExpenseCategory(input: TransactionClassificationInput) {
  const description = joinText([
    input.description,
    input.rawDescription,
    input.symbol,
    input.counterpartyName,
    input.paymentReference
  ]);

  if (!description) {
    return null;
  }

  const mcc = (input.mccCode ?? '').trim();

  if (
    matchesAny(description, [
      'uber eats',
      'ubereats',
      'pmntsbveats',
      'glovo',
      'just eat',
      'kebab',
      'gastrobar',
      'casa de comidas',
      'ristorante',
      'gelateria',
      'bar plaza',
      'bakery',
      'pintxolari',
      'smash and go',
      'tango venezia',
      'cocomad bakery',
      'restaurante',
      'burger',
      'mcdonald',
      'kfc'
    ])
  ) {
    return 'Restaurantes';
  }

  if (
    matchesAny(description, [
      'uber trip help uber com',
      'uber trip',
      'ubr pending uber com',
      'pending uber com',
      'pending.uber.com',
      'uberpayment',
      'uber pending',
      'ubr pending',
      'cabify',
      'blablacar',
      'renfe cercanias',
      'renfe',
      'metro',
      'taxi',
      'venice transport',
      've.la',
      've la',
      'avm'
    ])
  ) {
    return 'Transporte';
  }

  if (matchesAny(description, ['mercadona', 'carrefour', 'lidl', 'aldi', 'dia supermercado', 'mp dia', 'dia', 'alimentacion', 'consum'])) {
    return 'Supermercado';
  }

  if (matchesAny(description, ['openai', 'chatgpt', 'netflix', 'spotify', 'hbo', 'disney', 'prime video', 'amazon prime'])) {
    return 'Suscripciones';
  }

  if (matchesAny(description, ['instant gaming', 'blizzard', 'steam', 'playstation', 'xbox', 'cine', 'eventize', 'entradas', 'cheecks'])) {
    return 'Ocio';
  }

  if (mcc) {
    switch (mcc) {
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
        return null;
    }
  }

  return null;
}

function matchesAny(text: string, keywords: string[]) {
  return keywords.some((keyword) => matchesCategoryKeyword(text, keyword));
}

function transactionTypeFromDescription(input: TransactionClassificationInput) {
  if (classifyAsInterest(input)) {
    return {
      type: TransactionType.INCOME,
      categoryName: 'Inversión',
      matchedBy: 'interest'
    };
  }

  if (classifyAsInvestment(input)) {
    return {
      type: TransactionType.INVESTMENT,
      categoryName: 'Inversión',
      matchedBy: 'investment'
    };
  }

  if (classifyAsCashIncome(input)) {
    return {
      type: TransactionType.INCOME,
      categoryName: null,
      matchedBy: 'cash-income'
    };
  }

  if (classifyAsOutgoingExpense(input)) {
    return {
      type: TransactionType.EXPENSE,
      categoryName: null,
      matchedBy: 'outgoing-transfer-expense'
    };
  }

  if (classifyAsSalaryIncome(input)) {
    return {
      type: TransactionType.INCOME,
      categoryName: 'Nómina',
      matchedBy: 'income'
    };
  }

  const categoryName = classifyExpenseCategory(input) ?? suggestCategory(input.description || input.rawDescription || '');
  if (categoryName && categoryName !== 'Otros') {
    return {
      type: TransactionType.EXPENSE,
      categoryName,
      matchedBy: 'expense-category'
    };
  }

  return {
    type: null,
    categoryName: null,
    matchedBy: null
  };
}

export function classifyTransaction(input: TransactionClassificationInput): TransactionClassificationResult {
  return transactionTypeFromDescription(input);
}

export function classifyCashFlow(input: TransactionClassificationInput): CashFlowClassification {
  const classification = transactionTypeFromDescription(input);
  const text = normalizedText(input);

  if (classification.type === TransactionType.INCOME) {
    return {
      direction: 'INFLOW',
      bucket: TransactionType.INCOME,
      matchedBy: classification.matchedBy
    };
  }

  if (classification.type === TransactionType.EXPENSE) {
    return {
      direction: 'OUTFLOW',
      bucket: TransactionType.EXPENSE,
      matchedBy: classification.matchedBy
    };
  }

  if (classification.type === TransactionType.TRANSFER) {
    if (text.normalized.includes('incoming transfer') || text.normalized.includes('google pay top up') || text.normalized.includes('top up')) {
      return {
        direction: 'INFLOW',
        bucket: TransactionType.TRANSFER,
        matchedBy: 'transfer-in'
      };
    }

    if (text.normalized.includes('outgoing transfer')) {
      return {
        direction: 'OUTFLOW',
        bucket: TransactionType.TRANSFER,
        matchedBy: 'transfer-out'
      };
    }

    return {
      direction: 'NEUTRAL',
      bucket: TransactionType.TRANSFER,
      matchedBy: 'transfer-unknown'
    };
  }

  if (classification.type === TransactionType.INVESTMENT) {
    if (text.normalized.includes('sell trade')) {
      return {
        direction: 'INFLOW',
        bucket: TransactionType.INVESTMENT,
        matchedBy: 'investment-sell'
      };
    }

    if (text.normalized.includes('buy trade')) {
      return {
        direction: 'OUTFLOW',
        bucket: TransactionType.INVESTMENT,
        matchedBy: 'investment-buy'
      };
    }

    return {
      direction: 'NEUTRAL',
      bucket: TransactionType.INVESTMENT,
      matchedBy: 'investment-unknown'
    };
  }

  return {
    direction: 'NEUTRAL',
    bucket: null,
    matchedBy: null
  };
}

function normalizeCategoryLookupText(value: string) {
  return normalizeCategoryText(value).normalized;
}

export function resolveCategoryMatch(
  categories: Category[],
  lookup: CategoryLookupContext
): { categoryId: string | null; categoryType: TransactionType | null } {
  const desired = normalizeCategoryLookupText(lookup.suggestedName);

  const matches = categories.filter((category) => {
    const categoryNormalized = normalizeCategoryLookupText(category.name);
    const categoryLetters = category.name.toLowerCase().replace(/[^a-z]/g, '');
    const typeMatches = category.type === lookup.suggestedType;
    const aliasMatch =
      categoryNormalized === desired ||
      categoryNormalized.includes(desired) ||
      desired.includes(categoryNormalized) ||
      (desired === 'nomina' && (categoryNormalized.includes('nomina') || categoryLetters.includes('nomina') || categoryLetters.includes('nmina'))) ||
      (desired === 'inversion' && (categoryNormalized.includes('inversion') || categoryLetters.includes('inversion') || categoryLetters.includes('invers'))) ||
      (desired === 'transferencias' && (categoryNormalized.includes('transfer') || categoryLetters.includes('transfer')));

    return typeMatches && aliasMatch;
  });

  const category =
    matches[0] ??
    (categories.filter((item) => item.type === lookup.suggestedType).length === 1
      ? categories.find((item) => item.type === lookup.suggestedType)
      : undefined);

  return {
    categoryId: category?.id ?? null,
    categoryType: category ? ((category.type as unknown) as TransactionType) : null
  };
}
