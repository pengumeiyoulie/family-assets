import dayjs from 'dayjs';

export function generateId(): string {
  return crypto.randomUUID();
}

export function now(): string {
  return new Date().toISOString();
}

export function formatDate(date: string, format = 'YYYY-MM-DD'): string {
  return dayjs(date).format(format);
}

export function getDaysBetween(start: string, end: string): number {
  return dayjs(end).diff(dayjs(start), 'day');
}

export function calcAnnualizedReturn(profit: number, cost: number, days: number): number {
  if (cost <= 0 || days <= 0) return 0;
  const totalReturn = profit / cost;
  return totalReturn / (days / 365);
}
