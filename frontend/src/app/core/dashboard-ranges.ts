import { DashboardDateRange, DashboardPeriodPreset } from './models';

function pad(value: number) {
  return String(value).padStart(2, '0');
}

function formatLocalDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function getDateRangeForDashboardPreset(
  preset: DashboardPeriodPreset,
  customRange?: DashboardDateRange | null
): DashboardDateRange {
  const today = startOfLocalDay(new Date());

  if (preset === 'CUSTOM' && customRange?.startDate && customRange?.endDate) {
    return customRange;
  }

  if (preset === 'PREVIOUS_MONTH') {
    const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return {
      startDate: formatLocalDate(startOfMonth(prev)),
      endDate: formatLocalDate(endOfMonth(prev))
    };
  }

  if (preset === 'LAST_3_MONTHS') {
    const start = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
    return {
      startDate: formatLocalDate(startOfLocalDay(start)),
      endDate: formatLocalDate(today)
    };
  }

  if (preset === 'LAST_6_MONTHS') {
    const start = new Date(today.getFullYear(), today.getMonth() - 6, today.getDate());
    return {
      startDate: formatLocalDate(startOfLocalDay(start)),
      endDate: formatLocalDate(today)
    };
  }

  if (preset === 'THIS_YEAR') {
    const start = new Date(today.getFullYear(), 0, 1);
    return {
      startDate: formatLocalDate(startOfLocalDay(start)),
      endDate: formatLocalDate(today)
    };
  }

  if (preset === 'PREVIOUS_YEAR') {
    const year = today.getFullYear() - 1;
    return {
      startDate: `${year}-01-01`,
      endDate: `${year}-12-31`
    };
  }

  return {
    startDate: formatLocalDate(startOfMonth(today)),
    endDate: formatLocalDate(today)
  };
}
