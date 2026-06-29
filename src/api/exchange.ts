// 通过 Vite proxy 获取汇率（解决跨域）
export async function fetchExchangeRate(from: string, to: string): Promise<number | null> {
  try {
    const url = `/api/forex/latest?from=${from}&to=${to}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.rates && data.rates[to]) {
      return data.rates[to];
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchUSDRate(): Promise<number | null> {
  return fetchExchangeRate('USD', 'CNY');
}

export async function fetchHKDRate(): Promise<number | null> {
  return fetchExchangeRate('HKD', 'CNY');
}

export async function updateAllRates(): Promise<Record<string, number>> {
  const [usdCny, hkdCny] = await Promise.all([
    fetchUSDRate(),
    fetchHKDRate(),
  ]);
  const rates: Record<string, number> = {};
  if (usdCny) rates['USD_CNY'] = usdCny;
  if (hkdCny) rates['HKD_CNY'] = hkdCny;
  return rates;
}
