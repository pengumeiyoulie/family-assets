import type { FundQuote } from '@/types';

// 拉实时估算净值（天天基金 gz 接口）
async function fetchEstimatedNav(code: string): Promise<FundQuote | null> {
  try {
    const url = `https://fundgz.1234567.com.cn/js/${code}.js`;
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    const text = await res.text();
    // 格式: jsonpgz({...});
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}') + 1;
    if (start < 0 || end <= start) return null;
    const data = JSON.parse(text.slice(start, end));
    return {
      code,
      name: data.name || '',
      nav: parseFloat(data.dwjz) || 0,           // 最新净值
      estimatedNav: parseFloat(data.gsz) || 0,    // 估算净值
      changePercent: parseFloat(data.gszzl) || 0,  // 估算涨跌幅
      dayPercent: parseFloat(data.gszzl) || 0,
    };
  } catch {
    return null;
  }
}

// 拉历史净值（东方财富，降级用）
async function fetchLatestNav(code: string): Promise<FundQuote | null> {
  try {
    const url = `/api/fund/f10/lsjz?callback=jQuery&fundCode=${code}&pageIndex=1&pageSize=1`;
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, { signal: controller.signal });
    const text = await res.text();
    const match = text.match(/jQuery\((\{.+})\)/);
    if (!match) return null;
    const json = JSON.parse(match[1]);
    const list = json?.Data?.LSJZList;
    if (!list || list.length === 0) return null;
    const item = list[0];
    return {
      code,
      name: '',
      nav: parseFloat(item.DWJZ) || 0,
      estimatedNav: undefined,
      changePercent: parseFloat(item.JZZZL) || 0,
      dayPercent: parseFloat(item.JZZZL) || 0,
    };
  } catch {
    return null;
  }
}

// 对外接口：优先实时估算净值，失败后降级到历史净值
export async function fetchFundQuote(code: string): Promise<FundQuote | null> {
  const estimated = await fetchEstimatedNav(code);
  if (estimated && estimated.estimatedNav && estimated.estimatedNav > 0) {
    return estimated;
  }
  return fetchLatestNav(code);
}

// 批量获取
export async function fetchFundQuotes(codes: string[]): Promise<Map<string, FundQuote>> {
  const map = new Map<string, FundQuote>();
  const results = await Promise.allSettled(codes.map((code) => fetchFundQuote(code)));
  results.forEach((r, i) => {
    if (r.status === 'fulfilled' && r.value && r.value.nav > 0) {
      map.set(codes[i], r.value);
    }
  });
  return map;
}
