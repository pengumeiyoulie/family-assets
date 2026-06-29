// ==================== 枚举与常量 ====================

export enum AssetType {
  Stock = 'stock',           // 股票
  Fund = 'fund',             // 基金
  BankDeposit = 'bank_deposit', // 银行存款/大额存单
  BankWealth = 'bank_wealth',   // 银行理财
  Bond = 'bond',             // 债券
  Insurance = 'insurance',   // 保险理财
  Gold = 'gold',             // 黄金/贵金属
  Crypto = 'crypto',         // 数字资产
  Cash = 'cash',             // 现金/备用金
  Housing = 'housing',       // 房产
  Other = 'other',           // 其他
}

export enum Market {
  SH = 'SH',  // 上海
  SZ = 'SZ',  // 深圳
  HK = 'HK',  // 香港
  US = 'US',  // 美股
}

export enum Currency {
  CNY = 'CNY',
  USD = 'USD',
  HKD = 'HKD',
}

export enum TransactionType {
  Buy = 'buy',
  Sell = 'sell',
  Dividend = 'dividend',
  TransferIn = 'transfer_in',
  TransferOut = 'transfer_out',
}

// ==================== 数据模型 ====================

export interface User {
  id: string;
  name: string;
  avatar?: string;
  role: string;
  createdAt: string;
}

export interface Asset {
  id: string;
  userId: string;
  type: AssetType;
  subtype?: string;
  name: string;
  code?: string;           // 股票/基金代码
  market?: Market;         // 所属市场
  currency: Currency;
  amount: number;          // 持有金额（存款/理财）或持有份额（股票/基金）
  costPrice?: number;      // 买入均价
  currentPrice?: number;   // 当前单价
  buyDate: string;         // 买入日期
  expireDate?: string;     // 到期日
  annualRate?: number;     // 预期年化收益率
  notes?: string;
  tags?: string[];
  includeInTotal?: boolean;
  totalInvested?: number;
  pendingShares?: number;
  holdingProfit?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  assetId: string;
  userId: string;
  type: TransactionType;
  shares?: number;
  price: number;
  amount: number;
  fee?: number;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface Snapshot {
  id: string;
  date: string;
  data: Asset[];
  totalValue: number;
  note?: string;
  createdAt: string;
}

// ==================== 视图模型 ====================

export interface AssetWithValue extends Asset {
  currentTotalValue: number;  // 当前总价值
  costTotalValue: number;     // 成本总价值
  profit: number;             // 盈亏金额
  profitRate: number;         // 收益率
}

export interface DailyProfit {
  date: string;
  profit: number;
  assets: { assetId: string; name: string; profit: number }[];
}

export interface AssetCategorySummary {
  type: AssetType;
  label: string;
  totalValue: number;
  percentage: number;
  profit: number;
  profitRate: number;
  color: string;
}

export interface UserSummary {
  user: User;
  totalValue: number;
  assetCount: number;
  todayProfit: number;
}

// ==================== 行情 ====================

export interface StockQuote {
  code: string;
  market: Market;
  name: string;
  price: number;
  change: number;          // 涨跌额
  changePercent: number;   // 涨跌幅
  open: number;
  high: number;
  low: number;
  volume: number;
  amount: number;
  time: string;
}

export interface FundQuote {
  code: string;
  name: string;
  nav: number;              // 最新净值
  estimatedNav?: number;    // 估算净值
  changePercent: number;
  dayPercent?: number;      // 日涨幅
}

export interface ExchangeRate {
  from: Currency;
  to: Currency;
  rate: number;
  updateTime: string;
}
