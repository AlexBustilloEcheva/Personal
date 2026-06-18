type CategoryRule = {
  category: string;
  keywords: string[];
};

const CATEGORY_RULES: CategoryRule[] = [
  {
    category: 'Restaurantes',
    keywords: [
      'uber eats',
      'ubereats',
      'pmntsbveats',
      'eats pending',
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
    ]
  },
  {
    category: 'Transporte',
    keywords: [
      'cabify',
      'uberpayment',
      'uber trip help uber com',
      'uber trip',
      'ubr pending uber com',
      'pending uber com',
      'pending.uber.com',
      'uber pending',
      'ubr pending',
      'blablacar',
      'renfe cercanias',
      'renfe',
      'metro',
      'taxi',
      'avm',
      've.la',
      've la',
      'vela spa',
      'venice transport'
    ]
  },
  {
    category: 'Suscripciones',
    keywords: ['openai', 'chatgpt', 'netflix', 'spotify', 'hbo', 'disney', 'prime video', 'amazon prime']
  },
  {
    category: 'Supermercado',
    keywords: ['mercadona', 'carrefour', 'lidl', 'aldi', 'dia supermercado', 'mp dia', 'dia', 'alimentacion', 'consum']
  },
  {
    category: 'Salud',
    keywords: ['farmacia', 'hospital', 'clinica']
  },
  {
    category: 'Ocio',
    keywords: ['instant gaming', 'blizzard', 'steam', 'playstation', 'xbox', 'cine', 'eventize', 'entradas', 'cheecks']
  },
  {
    category: 'Nómina',
    keywords: ['nomina', 'salario', 'payroll']
  },
  {
    category: 'Inversión',
    keywords: ['trade republic', 'bitcoin', 'silver miners', 'oil gas', 'oil & gas', 'global x', 'ucits', 'etf', 'usd acc', 'dividend', 'dividendo', 'interest', 'interes']
  }
];

export type NormalizedCategoryText = {
  original: string;
  normalized: string;
  compact: string;
};

function removeAccents(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function replaceSymbolsWithSpaces(value: string) {
  return value.replace(/[^a-z0-9]+/gi, ' ');
}

export function normalizeCategoryText(value: string): NormalizedCategoryText {
  const original = value ?? '';
  const lower = removeAccents(original.toLowerCase());
  const normalized = replaceSymbolsWithSpaces(lower).replace(/\s+/g, ' ').trim();
  const compact = normalized.replace(/\s+/g, '');

  return {
    original,
    normalized,
    compact
  };
}

function matchesKeyword(text: NormalizedCategoryText, keyword: string) {
  const token = normalizeCategoryText(keyword);
  return (
    text.normalized.includes(token.normalized) ||
    text.compact.includes(token.compact) ||
    text.original.toLowerCase().includes(keyword.toLowerCase())
  );
}

export function suggestCategory(description: string) {
  const text = normalizeCategoryText(description);

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((keyword) => matchesKeyword(text, keyword))) {
      return rule.category;
    }
  }

  return 'Otros';
}

export function getCategoryRules() {
  return CATEGORY_RULES.map((rule) => ({ ...rule }));
}

export function matchesCategoryKeyword(description: string, keyword: string) {
  return matchesKeyword(normalizeCategoryText(description), keyword);
}
