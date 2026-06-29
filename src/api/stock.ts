import type { StockQuote, Market } from '@/types';

// ==================== A股 ====================
export async function fetchAStockQuote(code: string, market: 'SH' | 'SZ'): Promise<StockQuote | null> {
  try {
    const secId = market === 'SH' ? `1.${code}` : `0.${code}`;
    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secId}&fields=f43,f44,f45,f46,f47,f48,f50,f51,f57,f58,f170,f171`;
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    if (!data.data) return null;
    const d = data.data;
    return {
      code, market: market as Market, name: d.f58 || '',
      price: d.f43 / 100, change: (d.f169 || d.f170) / 100 || 0,
      changePercent: (d.f170 ?? d.f171) / 100 || 0,
      open: d.f46 / 100, high: d.f44 / 100, low: d.f45 / 100,
      volume: d.f47, amount: d.f48, time: new Date().toISOString(),
    };
  } catch { return null; }
}

// ==================== 港股 ====================
export async function fetchHKStockQuote(code: string): Promise<StockQuote | null> {
  try {
    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=116.${code}&fields=f43,f44,f45,f46,f47,f48,f50,f51,f57,f58,f170,f171`;
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    if (!data.data) return null;
    const d = data.data;
    return {
      code, market: 'HK' as Market, name: d.f58 || '',
      price: d.f43 / 100, change: (d.f169 || d.f170) / 100 || 0,
      changePercent: (d.f170 ?? d.f171) / 100 || 0,
      open: d.f46 / 100, high: d.f44 / 100, low: d.f45 / 100,
      volume: d.f47, amount: d.f48, time: new Date().toISOString(),
    };
  } catch { return null; }
}

// ==================== Finnhub 美股 ====================
const FINNHUB_API_KEY = 'd8kdsbhr01qjgd6uou30d8kdsbhr01qjgd6uou3g';

export async function fetchUSStockQuoteFinnhub(code: string): Promise<StockQuote | null> {
  const url = `https://finnhub.io/api/v1/quote?symbol=${code}&token=${FINNHUB_API_KEY}`;
  console.log('[Finnhub] Fetching:', url.replace(FINNHUB_API_KEY, '***'));

  try {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    console.log('[Finnhub] Response:', JSON.stringify(data));

    if (data && typeof data.c === 'number' && data.c > 0) {
      return {
        code: code.toUpperCase(),
        market: 'US' as Market,
        name: code.toUpperCase(),
        price: data.c,
        change: data.d ?? 0,
        changePercent: data.dp ?? 0,
        open: data.o ?? 0,
        high: data.h ?? 0,
        low: data.l ?? 0,
        volume: data.v ?? 0,
        amount: 0,
        time: new Date().toISOString(),
      };
    }
    console.log('[Finnhub] No valid price data');
    return null;
  } catch (err) {
    console.log('[Finnhub] Fetch error:', err);
    return null;
  }
}

// ==================== 通用入口 ====================
export async function fetchQuote(code: string, market: Market): Promise<StockQuote | null> {
  switch (market) {
    case 'SH': case 'SZ': return fetchAStockQuote(code, market);
    case 'HK': return fetchHKStockQuote(code);
    case 'US': return fetchUSStockQuoteFinnhub(code);
    default: return null;
  }
}
