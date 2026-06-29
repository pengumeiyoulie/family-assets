import { useMemo } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { useAppStore } from '../../store/useAppStore'
import { calcAssetValueCNY, calcAssetCostCNY } from '../../utils/assets'
import { formatCurrency, formatPercent } from '../../utils/currency'
import { Currency, AssetType } from '../../types'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '../../types/constants'
import './index.less'

export default function StatsPage() {
  const assets = useAppStore((s) => s.assets)
  const exchangeRates = useAppStore((s) => s.exchangeRates)

  const { stockFundList, totalProfit, investedCost, totalGainPct } = useMemo(() => {
    const countedAssets = assets.filter((a) => a.includeInTotal !== false && a.includeInTotal !== 0);
    const allWithVal = countedAssets.map((a) => {
      const curVal = calcAssetValueCNY(a, exchangeRates)
      const costVal = calcAssetCostCNY(a, exchangeRates)
      return { ...a, currentTotalValue: curVal, costTotalValue: costVal, profit: curVal - costVal, profitRate: costVal > 0 ? (curVal - costVal) / costVal : 0 }
    })
    const stockFund = allWithVal.filter((a) => a.type === AssetType.Stock || a.type === AssetType.Fund)
    const totalProfit = stockFund.reduce((s, a) => s + a.profit, 0)
    const investedCost = stockFund.reduce((s, a) => s + a.costTotalValue, 0)
    return {
      stockFundList: stockFund.sort((a, b) => b.profitRate - a.profitRate),
      totalProfit,
      investedCost,
      totalGainPct: investedCost > 0 ? totalProfit / investedCost : 0,
    }
  }, [assets, exchangeRates])

  return (
    <ScrollView className='page'>
      <View className='summary-cards'>
        <View className='summary-card green'>
          <Text className='summary-card-label'>投资总收益</Text>
          <Text className='summary-card-value'>{formatCurrency(totalProfit, Currency.CNY)}</Text>
          <Text className='summary-card-sub'>{formatPercent(totalGainPct)}</Text>
        </View>
        <View className='summary-card blue'>
          <Text className='summary-card-label'>投资总成本</Text>
          <Text className='summary-card-value'>{formatCurrency(investedCost, Currency.CNY)}</Text>
          <Text className='summary-card-sub'>{stockFundList.length} 项持仓</Text>
        </View>
      </View>

      <View className='section'>
        <Text className='section-title'>股票/基金收益排行</Text>
        {stockFundList.length === 0 ? (
          <Text className='empty-text'>暂无股票/基金持仓</Text>
        ) : (
          stockFundList.map((item, idx) => (
            <View key={item.id} className={`profit-row ${idx === 0 ? 'top-row' : ''}`}>
              <View className='profit-left'>
                <Text className='profit-rank'>{idx + 1}</Text>
                <View>
                  <View className='profit-name-row'>
                    <Text className='profit-name'>{item.name}</Text>
                    {item.code && <Text className='profit-code'>{item.code}</Text>}
                  </View>
                  <Text className='profit-cost'>成本 {formatCurrency(item.costTotalValue, Currency.CNY)}</Text>
                </View>
              </View>
              <View className='profit-right'>
                <Text className={item.profit >= 0 ? 'profit-pos' : 'profit-neg'}>
                  {formatCurrency(item.profit, Currency.CNY)}
                </Text>
                <View className={`profit-rate-tag ${item.profit >= 0 ? 'rate-pos' : 'rate-neg'}`}>
                  <Text className='rate-text'>{formatPercent(item.profitRate)}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  )
}
