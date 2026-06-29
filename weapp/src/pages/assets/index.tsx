import { useState, useMemo } from 'react'
import { View, Text, ScrollView, Button, Input, Picker, Switch } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAppStore } from '../../store/useAppStore'
import { calcAssetValueCNY } from '../../utils/assets'
import { formatCurrency } from '../../utils/currency'
import { Currency, AssetType, Market } from '../../types'
import { ASSET_TYPE_LABELS, ASSET_TYPE_COLORS } from '../../types/constants'
import './index.less'

const TYPE_OPTIONS = Object.entries(ASSET_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }))
const MARKET_OPTIONS = [{ value: Market.SH, label: '上海' }, { value: Market.SZ, label: '深圳' }, { value: Market.HK, label: '港股' }, { value: Market.US, label: 'US' }]
const CURRENCY_OPTIONS = [{ value: Currency.CNY, label: '人民币 (CNY)' }, { value: Currency.USD, label: '美元 (USD)' }, { value: Currency.HKD, label: '港币 (HKD)' }]

function isSecurity(t) { return t === AssetType.Stock || t === AssetType.Fund }
function isFixedIncome(t) { return [AssetType.BankDeposit, AssetType.BankWealth, AssetType.Bond, AssetType.Insurance].includes(t) }

export default function AssetsPage() {
  const assets = useAppStore((s) => s.assets)
  const exchangeRates = useAppStore((s) => s.exchangeRates)
  const addAsset = useAppStore((s) => s.addAsset)
  const updateAsset = useAppStore((s) => s.updateAsset)
  const users = useAppStore((s) => s.users)
  const currentUserId = useAppStore((s) => s.currentUserId)
  const [showForm, setShowForm] = useState(false)
  const [formData, setFormData] = useState<any>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const isEditing = editingId !== null

  const displayData = useMemo(() =>
    assets.map((a) => ({ ...a, currentTotalValue: calcAssetValueCNY(a, exchangeRates) })),
  [assets, exchangeRates])

  const selType = formData.type
  const isSec = isSecurity(selType)
  const isFixed = isFixedIncome(selType)

  const f = (key, val) => setFormData(p => ({ ...p, [key]: val }))

  const openAdd = () => {
    setEditingId(null)
    setFormData({})
    setShowForm(true)
  }

  const openEdit = (asset) => {
    setEditingId(asset.id)
    setFormData({
      type: asset.type,
      name: asset.name,
      currency: asset.currency || 'CNY',
      code: asset.code || '',
      market: asset.market || '',
      amount: String(asset.amount),
      costPrice: asset.costPrice ? String(asset.costPrice) : '',
      annualRate: asset.annualRate ? String(asset.annualRate) : '',
      includeInTotal: asset.includeInTotal !== false,
      totalInvested: asset.totalInvested ? String(asset.totalInvested) : '',
      pendingShares: asset.pendingShares ? String(asset.pendingShares) : '',
      holdingProfit: asset.holdingProfit ? String(asset.holdingProfit) : '',
    })
    setShowForm(true)
  }

  const handleSubmit = async () => {
    if (!formData.name || !formData.type) { Taro.showToast({ title: '请选择类型并输入名称', icon: 'none' }); return }
    let payload: any = {
      userId: currentUserId || users[0]?.id || '',
      name: formData.name,
      type: formData.type,
      currency: formData.currency || 'CNY',
      includeInTotal: formData.includeInTotal !== false,
      totalInvested: formData.totalInvested ? parseFloat(formData.totalInvested) : undefined,
      holdingProfit: formData.holdingProfit ? parseFloat(formData.holdingProfit) : undefined,
    }
    if (isSec) {
      if (!formData.amount) { Taro.showToast({ title: '请输入份额/股数', icon: 'none' }); return }
      payload.amount = parseFloat(formData.amount)
      payload.code = formData.code || ''
      if (formData.type === AssetType.Stock) payload.market = formData.market || Market.US
      if (formData.costPrice) payload.costPrice = parseFloat(formData.costPrice)
    } else if (isFixed) {
      if (!formData.amount) { Taro.showToast({ title: '请输入金额', icon: 'none' }); return }
      payload.amount = parseFloat(formData.amount)
      if (formData.annualRate) payload.annualRate = parseFloat(formData.annualRate)
    } else if (formData.type === AssetType.Gold) {
      if (!formData.amount) { Taro.showToast({ title: '请输入克重', icon: 'none' }); return }
      payload.amount = parseFloat(formData.amount)
      if (formData.costPrice) payload.costPrice = parseFloat(formData.costPrice)
    } else {
      if (!formData.amount) { Taro.showToast({ title: '请输入金额', icon: 'none' }); return }
      payload.amount = parseFloat(formData.amount)
    }
    try {
      if (isEditing) {
        await updateAsset(editingId, payload)
        Taro.showToast({ title: '已更新', icon: 'success' })
      } else {
        await addAsset(payload)
        Taro.showToast({ title: '已添加', icon: 'success' })
      }
      setShowForm(false)
      setEditingId(null)
      setFormData({})
    } catch (e) {
      Taro.showToast({ title: '操作失败', icon: 'error' })
    }
  }

  return (
    <View className='page-wrapper'>
      <View className='summary-bar'>
        <Text className='summary-text'>共 {assets.length} 项资产</Text>
      </View>
      <ScrollView className='scroll-area'>
        {displayData.map((asset) => (
          <View key={asset.id} className='asset-card' onClick={() => openEdit(asset)}>
            <View className='asset-header'>
              <View className='asset-type-tag' style={{ backgroundColor: ASSET_TYPE_COLORS[asset.type] || '#8c8c8c' }}>
                <Text className='asset-type-text'>{ASSET_TYPE_LABELS[asset.type] || asset.type}</Text>
              </View>
              <Text className='asset-name'>{asset.name}</Text>
              {asset.code && <Text className='asset-code'>{asset.code}</Text>}
              {asset.includeInTotal === false && <Text style='font-size:20rpx;color:#ff4d4f;background:#fff2f0;padding:2rpx 10rpx;border-radius:6rpx;margin-left:8rpx;flex-shrink:0'>不计入</Text>}
            </View>
            <View className='asset-divider' />
            <View className='asset-detail-row'>
              <Text className='detail-label'>市值</Text>
              <Text className='detail-value'>{formatCurrency(asset.currentTotalValue, Currency.CNY)}</Text>
            </View>
            <View className='asset-detail-row'>
              <Text className='detail-label'>持有量</Text>
              <Text className='detail-value'>
                {asset.type === AssetType.Stock ? `${asset.amount.toFixed(2)} 股` :
                 asset.type === AssetType.Fund ? `${asset.amount.toFixed(2)} 份${asset.pendingShares ? ` (+${asset.pendingShares}待确认)` : ''}` :
                 asset.type === AssetType.Gold ? `${asset.amount.toFixed(2)} 克` :
                 formatCurrency(asset.amount, asset.currency)}
              </Text>
            </View>
            {asset.type === AssetType.Fund && asset.totalInvested !== undefined && asset.totalInvested !== null && (
              <View className='asset-detail-row'>
                <Text className='detail-label'>累计投入</Text>
                <Text className='detail-value'>{formatCurrency(asset.totalInvested, Currency.CNY)}</Text>
              </View>
            )}
            {asset.type === AssetType.Fund && asset.holdingProfit !== undefined && asset.holdingProfit !== null && (
              <View className='asset-detail-row'>
                <Text className='detail-label'>持有收益</Text>
                <Text className='detail-value' style={{ color: asset.holdingProfit >= 0 ? '#52c41a' : '#ff4d4f' }}>
                  {formatCurrency(asset.holdingProfit, Currency.CNY)}
                </Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      <View className='fab-btn' onClick={openAdd}>
        <Text className='fab-text'>+</Text>
      </View>

      {showForm && (
        <View className='modal-overlay' onClick={() => { setShowForm(false); setEditingId(null) }}>
          <View className='modal-content' onClick={(e) => e.stopPropagation()}>
            <Text className='modal-title'>{isEditing ? '编辑资产' : '添加资产'}</Text>
            <Text className='modal-subtitle'>选择类型后填写对应信息</Text>

            <Text className='form-label'>资产类型</Text>
            <Picker mode="selector" range={TYPE_OPTIONS.map(t => t.label)} style="width:100%;display:block"
              onChange={(e) => { const idx = parseInt(e.detail.value); f('type', TYPE_OPTIONS[idx].value); f('code', ''); f('market', ''); f('costPrice', ''); f('annualRate', '') }}>
              <Text className={"picker-box"}>{selType ? ASSET_TYPE_LABELS[selType] : '请选择类型'}</Text>
            </Picker>

            <Text className='form-label'>资产名称</Text>
            <Input className='modal-input' style='width:100%' placeholder='输入资产名称' value={formData.name || ''} onInput={(e) => f('name', e.detail.value)} />

            <Text className='form-label'>币种</Text>
            <Picker mode="selector" range={CURRENCY_OPTIONS.map(c => c.label)} style="width:100%;display:block"
              onChange={(e) => { const idx = parseInt(e.detail.value); f('currency', CURRENCY_OPTIONS[idx].value) }}>
              <Text className={"picker-box"}>{formData.currency ? CURRENCY_OPTIONS.find(c => c.value === formData.currency)?.label : '人民币 (CNY)'}</Text>
            </Picker>

            {isSec && (
              <>
                {selType === AssetType.Fund && (
                  <><Text className='form-label'>基金代码</Text><Input className='modal-input' style='width:100%' placeholder='如 012922' value={formData.code || ''} onInput={(e) => f('code', e.detail.value)} /></>
                )}
                {selType === AssetType.Fund && (
                  <><Text className='form-label'>累计投入（含收益+待确认）（元）</Text><Input className='modal-input' style='width:100%' placeholder='总资产金额' type='digit' value={formData.totalInvested || ''} onInput={(e) => f('totalInvested', e.detail.value)} />
                  <Text className='form-label'>持有收益（元）</Text><Input className='modal-input' style='width:100%' placeholder='正数为盈利' type='digit' value={formData.holdingProfit || ''} onInput={(e) => f('holdingProfit', e.detail.value)} /></>
                )}
                {selType === AssetType.Stock && (
                  <><Text className='form-label'>股票代码</Text><Input className='modal-input' style='width:100%' placeholder='如 MSFT、600519' value={formData.code || ''} onInput={(e) => f('code', e.detail.value)} />
                  <Text className='form-label'>市场</Text>
                  <Picker mode="selector" range={MARKET_OPTIONS.map(m => m.label)} style="width:100%;display:block"
                    onChange={(e) => { const idx = parseInt(e.detail.value); f('market', MARKET_OPTIONS[idx].value) }}>
                    <Text className={"picker-box"}>{formData.market ? MARKET_OPTIONS.find(m => m.value === formData.market)?.label : '请选择'}</Text>
                  </Picker></>
                )}
                <Text className='form-label'>{selType === AssetType.Stock ? '持有股数' : '持有份额'}</Text>
                <Input className='modal-input' style='width:100%' placeholder='0.00' type='digit' value={formData.amount || ''} onInput={(e) => f('amount', e.detail.value)} />
                <Text className='form-label'>买入均价/净值</Text>
                <Input className='modal-input' style='width:100%' placeholder='0.00' type='digit' value={formData.costPrice || ''} onInput={(e) => f('costPrice', e.detail.value)} />
              </>
            )}

            {isFixed && (
              <><Text className='form-label'>本金金额（元）</Text>
              <Input className='modal-input' style='width:100%' placeholder='0.00' type='digit' value={formData.amount || ''} onInput={(e) => f('amount', e.detail.value)} />
              <Text className='form-label'>年化收益率(%)</Text>
              <Input className='modal-input' style='width:100%' placeholder='如 3.5' type='digit' value={formData.annualRate || ''} onInput={(e) => f('annualRate', e.detail.value)} /></>
            )}

            {selType === AssetType.Gold && (
              <><Text className='form-label'>持有克重(g)</Text>
              <Input className='modal-input' style='width:100%' placeholder='如 100' type='digit' value={formData.amount || ''} onInput={(e) => f('amount', e.detail.value)} />
              <Text className='form-label'>单价(元/克)</Text>
              <Input className='modal-input' style='width:100%' placeholder='如 580' type='digit' value={formData.costPrice || ''} onInput={(e) => f('costPrice', e.detail.value)} /></>
            )}

            {selType && !isSec && !isFixed && selType !== AssetType.Gold && (
              <><Text className='form-label'>金额（元）</Text>
              <Input className='modal-input' style='width:100%' placeholder='0.00' type='digit' value={formData.amount || ''} onInput={(e) => f('amount', e.detail.value)} /></>
            )}

            <View className='form-row' style='flex-direction:row;align-items:center;justify-content:space-between;margin-top:24rpx'>
              <Text className='form-label' style='margin-top:0'>计入总资产</Text>
              <Switch checked={formData.includeInTotal !== false} onChange={(e) => f('includeInTotal', e.detail.value)} color='#1677ff' />
            </View>

            <View className='modal-btns'>
              <Button className='modal-btn cancel' onClick={() => { setShowForm(false); setEditingId(null) }}>取消</Button>
              <Button className='modal-btn confirm' onClick={handleSubmit}>{isEditing ? '保存修改' : '确定添加'}</Button>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
