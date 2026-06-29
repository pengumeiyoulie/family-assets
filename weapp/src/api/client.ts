// 兼容 Taro 微信小程序的 API 请求
// 小程序中使用 Taro.request，H5 中使用 fetch

type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

// 小程序中 baseURL 需要指向部署后的后端地址
// 本地开发时用电脑局域网 IP
const BASE_URL = 'http://172.20.10.3:8000/api'

async function request<T>(path: string, options: { method?: RequestMethod; body?: any } = {}): Promise<T> {
  const method = options.method || 'GET'
  const url = `${BASE_URL}${path}`

  try {
    // 尝试用 Taro.request（小程序环境）
    const Taro = require('@tarojs/taro')
    const res = await Taro.request({
      url,
      method: method as any,
      data: options.body,
      header: { 'Content-Type': 'application/json' },
    })
    if (res.statusCode >= 400) {
      throw new Error(`API error ${res.statusCode}: ${JSON.stringify(res.data)}`)
    }
    return res.data as T
  } catch (err: any) {
    // 如果是模块加载失败（H5 环境），降级到 fetch
    if (err.code === 'MODULE_NOT_FOUND') {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: options.body ? JSON.stringify(options.body) : undefined,
      })
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`API error ${res.status}: ${text}`)
      }
      return res.json()
    }
    throw err
  }
}

// Users
export async function fetchUsers(): Promise<any[]> { return request('/users') }
export async function createUser(data: any): Promise<any> { return request('/users', { method: 'POST', body: data }) }
export async function deleteUser(id: string): Promise<any> { return request(`/users/${id}`, { method: 'DELETE' }) }
export async function ensureDefaultUser(): Promise<any> { return request('/ensure-default-user', { method: 'POST' }) }

// Assets
export async function fetchAssets(userId?: string): Promise<any[]> {
  const qs = userId ? `?user_id=${userId}` : ''
  return request(`/assets${qs}`)
}
export async function createAsset(data: any): Promise<any> { return request('/assets', { method: 'POST', body: data }) }
export async function updateAsset(id: string, data: any): Promise<any> { return request(`/assets/${id}`, { method: 'PUT', body: data }) }
export async function patchAsset(id: string, data: any): Promise<any> { return request(`/assets/${id}`, { method: 'PATCH', body: data }) }
export async function deleteAsset(id: string): Promise<any> { return request(`/assets/${id}`, { method: 'DELETE' }) }

// Transactions
export async function fetchTransactions(assetId?: string): Promise<any[]> {
  const qs = assetId ? `?asset_id=${assetId}` : ''
  return request(`/transactions${qs}`)
}
export async function createTransaction(data: any): Promise<any> { return request('/transactions', { method: 'POST', body: data }) }

// Snapshots
export async function fetchSnapshots(): Promise<any[]> { return request('/snapshots') }
export async function createSnapshot(data: any): Promise<any> { return request('/snapshots', { method: 'POST', body: data }) }
export async function deleteSnapshot(id: string): Promise<any> { return request(`/snapshots/${id}`, { method: 'DELETE' }) }

// Settings
export async function getSetting(key: string): Promise<any> { return request(`/settings/${key}`) }
export async function setSetting(key: string, value: string): Promise<any> {
  return request(`/settings/${key}`, { method: 'PUT', body: { value } })
}
