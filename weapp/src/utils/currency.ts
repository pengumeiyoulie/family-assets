import { Currency } from '../types';
import { CURRENCY_SYMBOLS } from '../types/constants';

export function formatCurrency(amount: number, currency: Currency = Currency.CNY): string {
  const symbol = CURRENCY_SYMBOLS[currency];
  const formatter = new Intl.NumberFormat('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatter.format(amount)}`;
}

export function formatPercent(rate: number): string {
  const sign = rate >= 0 ? '+' : '';
  return `${sign}${(rate * 100).toFixed(2)}%`;
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('zh-CN').format(num);
}

export function convertCurrency(
  amount: number,
  from: Currency,
  to: Currency,
  rates: Record<string, number>
): number {
  if (from === to) return amount;
  const key = `${from}_${to}`;
  const rate = rates[key];
  if (!rate) return amount;
  return amount * rate;
}
