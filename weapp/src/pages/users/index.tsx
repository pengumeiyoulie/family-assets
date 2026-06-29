import { useState, useMemo } from 'react'
import { View, Text, ScrollView, Button, Input } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useAppStore } from '../../store/useAppStore'
import { calcAssetValueCNY } from '../../utils/assets'
import { formatCurrency } from '../../utils/currency'
import { Currency } from '../../types'
import './index.less'

export default function UsersPage() {
  const users = useAppStore((s) => s.users)
  const assets = useAppStore((s) => s.assets)
  const exchangeRates = useAppStore((s) => s.exchangeRates)
  const addUser = useAppStore((s) => s.addUser)
  const [showModal, setShowModal] = useState(false)
  const [newName, setNewName] = useState('')

  const summaries = useMemo(() =>
    users.map((user) => {
      const userAssets = assets.filter((a) => a.userId === user.id && a.includeInTotal !== false && a.includeInTotal !== 0)
      const totalValue = userAssets.reduce((s, a) => s + calcAssetValueCNY(a, exchangeRates), 0)
      return { ...user, totalValue, assetCount: userAssets.length }
    }), [users, assets, exchangeRates])

  const totalAll = summaries.reduce((s, u) => s + u.totalValue, 0)

  const handleAdd = async () => {
    if (!newName.trim()) { Taro.showToast({ title: '请输入姓名', icon: 'none' }); return }
    await addUser(newName.trim())
    setNewName(''); setShowModal(false)
    Taro.showToast({ title: '已添加', icon: 'success' })
  }

  return (
    <ScrollView className='page'>
      <View className='summary-bar'>
        <Text className='summary-text'>合计: {formatCurrency(totalAll, Currency.CNY)}</Text>
        <Button className='add-btn' onClick={() => setShowModal(true)}>添加成员</Button>
      </View>

      {summaries.map((user) => (
        <View key={user.id} className='user-card'>
          <View className='user-header'>
            <View className='user-avatar'>
              <Text className='user-avatar-text'>{user.name[0]}</Text>
            </View>
            <View className='user-info'>
              <Text className='user-name'>{user.name}</Text>
              <Text className='user-role'>{user.role || '家庭成员'}</Text>
            </View>
          </View>
          <View className='user-body'>
            <View className='user-stat'>
              <Text className='stat-label'>资产数</Text>
              <Text className='stat-value'>{user.assetCount}</Text>
            </View>
            <View className='user-stat'>
              <Text className='stat-label'>总资产</Text>
              <Text className='stat-value blue'>{formatCurrency(user.totalValue, Currency.CNY)}</Text>
            </View>
          </View>
        </View>
      ))}

      {showModal && (
        <View className='modal-overlay' onClick={() => setShowModal(false)}>
          <View className='modal-content' onClick={(e) => e.stopPropagation()}>
            <Text className='modal-title'>添加家庭成员</Text>
            <Input className='modal-input' placeholder='输入成员姓名' value={newName} onInput={(e) => setNewName(e.detail.value)} />
            <View className='modal-btns'>
              <Button className='modal-btn cancel' onClick={() => setShowModal(false)}>取消</Button>
              <Button className='modal-btn confirm' onClick={handleAdd}>确定</Button>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  )
}
