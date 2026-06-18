import { BadRequestException } from '@nestjs/common';

export function getMonthRange(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) {
    throw new BadRequestException('Month must use YYYY-MM format');
  }

  const [yearPart, monthPart] = month.split('-');
  const year = Number(yearPart);
  const monthIndex = Number(monthPart) - 1;

  const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0, 0));

  return { start, end };
}

export function parseLocalDate(date: string, endOfDay = false) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new BadRequestException('Dates must use YYYY-MM-DD format');
  }

  return new Date(`${date}T${endOfDay ? '23:59:59.999' : '00:00:00'}`);
}

export function getDateRange(startDate: string, endDate: string) {
  const start = parseLocalDate(startDate, false);
  const end = parseLocalDate(endDate, true);

  if (start.getTime() > end.getTime()) {
    throw new BadRequestException('startDate must be before or equal to endDate');
  }

  return { start, end };
}

export function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
