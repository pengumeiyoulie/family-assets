const BASE_URL = '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API error ${res.status}: ${text}`);
  }
  return res.json();
}

// ==================== Users ====================

export async function fetchUsers(): Promise<any[]> {
  return request('/users');
}

export async function createUser(data: any): Promise<any> {
  return request('/users', { method: 'POST', body: JSON.stringify(data) });
}

export async function deleteUser(id: string): Promise<any> {
  return request(`/users/${id}`, { method: 'DELETE' });
}

export async function ensureDefaultUser(): Promise<any> {
  return request('/ensure-default-user', { method: 'POST' });
}

// ==================== Assets ====================

export async function fetchAssets(userId?: string): Promise<any[]> {
  const qs = userId ? `?user_id=${userId}` : '';
  return request(`/assets${qs}`);
}

export async function createAsset(data: any): Promise<any> {
  return request('/assets', { method: 'POST', body: JSON.stringify(data) });
}

export async function updateAsset(id: string, data: any): Promise<any> {
  return request(`/assets/${id}`, { method: 'PUT', body: JSON.stringify(data) });
}

export async function patchAsset(id: string, data: any): Promise<any> {
  return request(`/assets/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function deleteAsset(id: string): Promise<any> {
  return request(`/assets/${id}`, { method: 'DELETE' });
}

// ==================== Transactions ====================

export async function fetchTransactions(assetId?: string): Promise<any[]> {
  const qs = assetId ? `?asset_id=${assetId}` : '';
  return request(`/transactions${qs}`);
}

export async function createTransaction(data: any): Promise<any> {
  return request('/transactions', { method: 'POST', body: JSON.stringify(data) });
}

// ==================== Snapshots ====================

export async function fetchSnapshots(): Promise<any[]> {
  return request('/snapshots');
}

export async function createSnapshot(data: any): Promise<any> {
  return request('/snapshots', { method: 'POST', body: JSON.stringify(data) });
}

export async function deleteSnapshot(id: string): Promise<any> {
  return request(`/snapshots/${id}`, { method: 'DELETE' });
}

// ==================== Settings ====================

export async function getSetting(key: string): Promise<any> {
  return request(`/settings/${key}`);
}

export async function setSetting(key: string, value: string): Promise<any> {
  return request(`/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) });
}
