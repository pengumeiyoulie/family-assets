import { AssetType } from '../types';
import type { Asset } from '../types';

/**
 * 计算单个资产的人民币价值
 * - 股票/基金：currentPrice × amount（份额/股数）
 * - 黄金：costPrice × amount（克重 × 单价），没有现价用成本价
 * - 其他：amount 就是金额
 * 再按汇率换算成人民币
 */
export function calcAssetValueCNY(
  asset: Asset,
  exchangeRates: Record<string, number>
): number {
  let val: number;

  if (asset.type === AssetType.Gold) {
    // 黄金：克重 × 单价（用现价优先，没有则用成本价）
    const price = asset.currentPrice || asset.costPrice || 0;
    val = price * asset.amount;
  } else if (
    [AssetType.Stock, AssetType.Fund].includes(asset.type) &&
    asset.amount > 0
  ) {
    val = (asset.currentPrice || 0) * asset.amount;
  } else {
    val = asset.amount;
  }

  // 汇率换算
  if (asset.currency === 'USD') {
    val *= exchangeRates['USD_CNY'] || 1;
  } else if (asset.currency === 'HKD') {
    val *= exchangeRates['HKD_CNY'] || 1;
  }

  return val;
}

/**
 * 计算单个资产的人民币成本
 * - 股票/基金：costPrice × amount
 * - 黄金：costPrice × amount（成本单价 × 克重）
 * - 其他：amount
 */
export function calcAssetCostCNY(
  asset: Asset,
  exchangeRates: Record<string, number>
): number {
  let val: number;

  if (asset.type === AssetType.Gold) {
    val = (asset.costPrice || 0) * asset.amount;
  } else if (
    [AssetType.Stock, AssetType.Fund].includes(asset.type) &&
    asset.amount > 0
  ) {
    val = (asset.costPrice || 0) * asset.amount;
  } else {
    val = asset.amount;
  }

  if (asset.currency === 'USD') {
    val *= exchangeRates['USD_CNY'] || 1;
  } else if (asset.currency === 'HKD') {
    val *= exchangeRates['HKD_CNY'] || 1;
  }

  return val;
}
