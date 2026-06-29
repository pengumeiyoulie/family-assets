import { useState } from 'react'
import { View, Text, ScrollView, Button } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAppStore } from '../../store/useAppStore'
import { AssetType } from '../../types'
import { ASSET_TYPE_LABELS } from '../../types/constants'
import './index.less'

export default function AdvicePage() {
  const assets = useAppStore((s) => s.assets)
  const exchangeRates = useAppStore((s) => s.exchangeRates)
  const [advice, setAdvice] = useState('')
  const [loading, setLoading] = useState(false)

  const buildAssetSummary = () => {
    const allWithVal = assets.map((a) => {
      let curVal = a.amount
      if ([AssetType.Stock, AssetType.Fund].includes(a.type) && a.amount > 0) {
        curVal = (a.currentPrice || 0) * a.amount
      }
      if (a.currency === 'USD') curVal *= (exchangeRates['USD_CNY'] || 7.25)
      else if (a.currency === 'HKD') curVal *= (exchangeRates['HKD_CNY'] || 0.93)
      return { ...a, currentTotalValue: curVal }
    })
    const total = allWithVal.reduce((s, a) => s + a.currentTotalValue, 0)
    const byType: Record<string, number> = {}
    allWithVal.forEach((a) => { byType[a.type] = (byType[a.type] || 0) + a.currentTotalValue })
    const typeLines = Object.entries(byType)
      .sort((a, b) => b[1] - a[1])
      .map(([type, val]) => `- ${ASSET_TYPE_LABELS[type] || type}: ¥${val.toFixed(2)} (${(val/total*100).toFixed(1)}%)`)
    return `## 资产概况\n总资产: ¥${total.toFixed(2)}\n\n### 资产类别分布\n${typeLines.join('\n')}`
  }

  const handleAnalyze = async () => {
    const summary = buildAssetSummary()
    setAdvice('')
    setLoading(true)
    try {
      const res = await Taro.request({
        url: 'http://172.20.10.3:8000/api/advice',
        method: 'POST',
        data: { assetSummary: summary },
        header: { 'Content-Type': 'application/json' },
      })
      setAdvice(res.data?.advice || '未获取到分析结果')
    } catch (err: any) {
      setAdvice(`请求失败: ${err.errMsg || err.message}`)
    }
    setLoading(false)
  }

  return (
    <ScrollView className='page'>
      <Button className='btn-primary' onClick={handleAnalyze} loading={loading}>
        {loading ? '分析中...' : '开始分析'}
      </Button>
      {advice && (
        <View className='section'>
          <Text className='section-title'>分析结果</Text>
          <Text className='advice-text'>{advice}</Text>
        </View>
      )}
    </ScrollView>
  )
}
