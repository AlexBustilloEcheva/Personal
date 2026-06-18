export function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function detectDelimiter(line: string) {
  const candidates = [',', ';', '\t'];
  let best = ',';
  let bestCount = -1;

  for (const candidate of candidates) {
    const count = line.split(candidate).length - 1;
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }

  return best;
}

export function parseCsv(text: string) {
  const rows: string[][] = [];
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n').filter((line, index, all) => line.length > 0 || index < all.length - 1);
  const delimiter = detectDelimiter(lines[0] ?? '');

  let currentRow: string[] = [];
  let currentValue = '';
  let inQuotes = false;

  const pushValue = () => {
    currentRow.push(currentValue);
    currentValue = '';
  };

  const pushRow = () => {
    rows.push(currentRow);
    currentRow = [];
  };

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    const next = normalized[i + 1];

    if (char === '"') {
      if (inQuotes && next === '"') {
        currentValue += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (!inQuotes && char === delimiter) {
      pushValue();
      continue;
    }

    if (!inQuotes && char === '\n') {
      pushValue();
      if (currentRow.length > 0 || currentValue.length > 0) {
        pushRow();
      } else if (rows.length === 0) {
        pushRow();
      }
      continue;
    }

    currentValue += char;
  }

  if (currentValue.length > 0 || currentRow.length > 0) {
    pushValue();
    pushRow();
  }

  return rows.filter((row) => row.some((value) => value.trim().length > 0));
}

export function parseAmountValue(rawAmount: string) {
  const trimmed = rawAmount.trim();
  if (!trimmed) {
    return Number.NaN;
  }

  const isNegativeByParentheses = trimmed.startsWith('(') && trimmed.endsWith(')');
  let normalized = isNegativeByParentheses ? trimmed.slice(1, -1).trim() : trimmed;

  if (normalized.includes(',') && normalized.includes('.')) {
    if (normalized.lastIndexOf(',') > normalized.lastIndexOf('.')) {
      normalized = normalized.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = normalized.replace(/,/g, '');
    }
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  const parsed = Number(normalized.replace(/\s+/g, ''));
  return isNegativeByParentheses ? -Math.abs(parsed) : parsed;
}

export function parseDateValue(rawDate: string) {
  const trimmed = rawDate.trim();
  if (!trimmed) {
    return null;
  }

  const isoDate = /^\d{4}-\d{2}-\d{2}$/;
  if (isoDate.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const slashDate = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/;
  const slashMatch = trimmed.match(slashDate);
  if (slashMatch) {
    const [, first, second, year] = slashMatch;
    const day = first;
    const month = second;
    const parsed = new Date(`${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const fallback = new Date(trimmed);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
}

export function hashRow(input: {
  date: string;
  description: string;
  rawAmount: string;
  accountId: string;
  source: string;
}) {
  const crypto = require('crypto') as typeof import('crypto');
  return crypto
    .createHash('sha256')
    .update([input.date, input.description, input.rawAmount, input.accountId, input.source].join('|'))
    .digest('hex');
}
