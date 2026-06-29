import { useState, useEffect } from 'react'
import { View, Text, ScrollView, Button, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAppStore } from '../../store/useAppStore'
import * as api from '../../api/client'
import './index.less'

export default function SettingsPage() {
  const { setExchangeRate } = useAppStore()
  const [usdRate, setUsdRate] = useState('7.25')
  const [hkdRate, setHkdRate] = useState('0.93')
  const [deepseekKey, setDeepseekKey] = useState('')
  const [modelName, setModelName] = useState('deepseek-chat')
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState('')

  useEffect(() => {
    Promise.all([
      api.getSetting('exchange_usd_cny'),
      api.getSetting('exchange_hkd_cny'),
      api.getSetting('deepseek_api_key'),
      api.getSetting('deepseek_model'),
    ]).then(([usd, hkd, key, model]) => {
      if (usd.value) setUsdRate(usd.value)
      if (hkd.value) setHkdRate(hkd.value)
      if (key.value) setDeepseekKey(key.value)
      if (model.value) setModelName(model.value)
    }).finally(() => setLoaded(true))
  }, [])

  const handleSave = async (key, value, label) => {
    setSaving(key)
    try {
      await api.setSetting(key, value)
      if (key === 'exchange_usd_cny') setExchangeRate('USD', 'CNY', parseFloat(value))
      if (key === 'exchange_hkd_cny') setExchangeRate('HKD', 'CNY', parseFloat(value))
      Taro.showToast({ title: `${label}已保存`, icon: 'success' })
    } catch { Taro.showToast({ title: '保存失败', icon: 'error' }) }
    setSaving('')
  }

  if (!loaded) return <View className='page'><Text>加载中...</Text></View>

  return (
    <ScrollView className='page'>
      <View className='section'>
        <Text className='section-title'>汇率设置</Text>
        <View className='setting-item'>
          <Text className='setting-label'>USD → CNY</Text>
          <Input className='setting-input' value={usdRate} onInput={(e) => setUsdRate(e.detail.value)} type='digit' />
        </View>
        <View className='setting-item'>
          <Text className='setting-label'>HKD → CNY</Text>
          <Input className='setting-input' value={hkdRate} onInput={(e) => setHkdRate(e.detail.value)} type='digit' />
        </View>
        <Button className='save-btn' loading={saving === 'rates'} onClick={() => handleSave('exchange_usd_cny', usdRate, '汇率').then(() => handleSave('exchange_hkd_cny', hkdRate, '汇率'))}>
          保存汇率
        </Button>
      </View>

      <View className='section'>
        <Text className='section-title'>AI 分析配置 (DeepSeek)</Text>
        <View className='setting-item'>
          <Text className='setting-label'>API Key</Text>
          <Input className='setting-input' password value={deepseekKey} onInput={(e) => setDeepseekKey(e.detail.value)} placeholder='sk-...' />
        </View>
        <View className='setting-item'>
          <Text className='setting-label'>模型名</Text>
          <Input className='setting-input' value={modelName} onInput={(e) => setModelName(e.detail.value)} placeholder='deepseek-chat' />
          <Text className='setting-hint'>常用: deepseek-chat, deepseek-reasoner</Text>
        </View>
        <Button className='save-btn' loading={saving === 'ai'} onClick={() => handleSave('deepseek_api_key', deepseekKey, 'Key').then(() => handleSave('deepseek_model', modelName, '模型'))}>
          保存配置
        </Button>
      </View>
    </ScrollView>
  )
}
