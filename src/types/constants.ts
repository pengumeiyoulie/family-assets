import { AssetType, Currency } from './index';

export const ASSET_TYPE_LABELS: { [key: string]: string } = {
  [AssetType.Stock]: '股票',
  [AssetType.Fund]: '基金',
  [AssetType.BankDeposit]: '银行存款',
  [AssetType.BankWealth]: '银行理财',
  [AssetType.Bond]: '债券',
  [AssetType.Insurance]: '保险理财',
  [AssetType.Gold]: '黄金/贵金属',
  [AssetType.Crypto]: '数字资产',
  [AssetType.Cash]: '现金',
  [AssetType.Housing]: '房产',
  [AssetType.Other]: '其他',
};

export const ASSET_TYPE_COLORS: { [key: string]: string } = {
  [AssetType.Stock]: '#f5222d',
  [AssetType.Fund]: '#fa8c16',
  [AssetType.BankDeposit]: '#52c41a',
  [AssetType.BankWealth]: '#13c2c2',
  [AssetType.Bond]: '#2f54eb',
  [AssetType.Insurance]: '#722ed1',
  [AssetType.Gold]: '#faad14',
  [AssetType.Crypto]: '#eb2f96',
  [AssetType.Cash]: '#a0d911',
  [AssetType.Housing]: '#1890ff',
  [AssetType.Other]: '#8c8c8c',
};

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  [Currency.CNY]: '¥',
  [Currency.USD]: '$',
  [Currency.HKD]: 'HK$',
};

export const MARKET_LABELS: Record<string, string> = {
  SH: '沪市',
  SZ: '深市',
  HK: '港股',
  US: 'US',
};

export const CHART_TYPES = [
  { key: 'pie', label: '饼图' },
  { key: 'ring', label: '环形图' },
  { key: 'bar', label: '柱状图' },
  { key: 'stackedBar', label: '堆叠柱状图' },
  { key: 'treemap', label: '树图' },
];
