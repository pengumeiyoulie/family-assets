import { useMemo } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { useAppStore } from '../../store/useAppStore'
import { calcAssetValueCNY } from '../../utils/assets'
import { formatCurrency } from '../../utils/currency'
import { Currency } from '../../types'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '../../types/constants'
import './index.less'

export default function Dashboard() {
  const assets = useAppStore((s) => s.assets)
  const exchangeRates = useAppStore((s) => s.exchangeRates)

  const { totalValue, categorySummary } = useMemo(() => {
    const countedAssets = assets.filter((a) => a.includeInTotal !== false && a.includeInTotal !== 0);
    const allWithVal = countedAssets.map((a) => ({
      ...a,
      currentTotalValue: calcAssetValueCNY(a, exchangeRates),
    }))
    const totalValue = allWithVal.reduce((s, a) => s + a.currentTotalValue, 0)
    const catMap = new Map<string, number>()
    allWithVal.forEach((a) => {
      catMap.set(a.type, (catMap.get(a.type) || 0) + a.currentTotalValue)
    })
    const categorySummary = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, value]) => ({
        type,
        label: ASSET_TYPE_LABELS[type] || type,
        totalValue: value,
        percentage: totalValue > 0 ? value / totalValue : 0,
        color: ASSET_TYPE_COLORS[type] || '#8c8c8c',
      }))
    return { totalValue, categorySummary }
  }, [assets, exchangeRates])

  return (
    <ScrollView className='dashboard'>
      {/* 总资产卡片 */}
      <View className='total-card'>
        <Text className='total-label'>总资产</Text>
        <Text className='total-value'>{formatCurrency(totalValue, Currency.CNY)}</Text>
        <View className='total-sub'>
          <Text className='total-sub-text'>共 {assets.length} 项资产 · {categorySummary.length} 个类别</Text>
        </View>
      </View>

      {/* 分类概览 */}
      <View className='section'>
        <Text className='section-title'>资产分布</Text>
        {categorySummary.map((cat) => (
          <View key={cat.type} className='category-row'>
            <View className='category-left'>
              <View className='color-dot' style={{ backgroundColor: cat.color }} />
              <Text className='category-name'>{cat.label}</Text>
            </View>
            <View className='category-right'>
              <Text className='category-value'>{formatCurrency(cat.totalValue, Currency.CNY)}</Text>
              <View className='category-pct-row'>
                <View className='pct-bar-bg'>
                  <View className='pct-bar-fill' style={{ width: `${cat.percentage * 100}%`, backgroundColor: cat.color }} />
                </View>
                <Text className='category-pct'>{(cat.percentage * 100).toFixed(1)}%</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}
