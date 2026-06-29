import { create } from 'zustand';
import type { User, Asset, Transaction, Snapshot } from '@/types';
import { AssetType } from '@/types';
import * as api from '@/api/client';

// 兼容的 UUID 生成（支持 H5 和小程序）
function genId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return genId();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

interface AppState {
  users: User[];
  currentUserId: string | null;
  viewMode: 'single' | 'combined';
  assets: Asset[];
  transactions: Transaction[];
  snapshots: Snapshot[];
  exchangeRates: Record<string, number>;
  loading: boolean;

  loadInitialData: () => Promise<void>;
  setCurrentUser: (userId: string | null) => void;
  setViewMode: (mode: 'single' | 'combined') => void;

  addAsset: (asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateAsset: (id: string, data: Partial<Asset>) => Promise<void>;
  deleteAsset: (id: string) => Promise<void>;

  addUser: (name: string, role?: string) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;

  addTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => Promise<void>;

  createSnapshot: (note?: string) => Promise<void>;
  deleteSnapshot: (id: string) => Promise<void>;

  setExchangeRate: (from: string, to: string, rate: number) => void;
}

function toCamel<T extends Record<string, any>>(obj: T): T {
  const out: any = {};
  for (const [k, v] of Object.entries(obj)) {
    const camel = k.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    // include_in_total 转 boolean
    out[camel] = camel === 'includeInTotal' ? !!v : v;
  }
  return out as T;
}

export const useAppStore = create<AppState>((set, get) => ({
  users: [],
  currentUserId: null,
  viewMode: 'combined',
  assets: [],
  transactions: [],
  snapshots: [],
  exchangeRates: { 'USD_CNY': 7.25, 'HKD_CNY': 0.93 },
  loading: false,

  loadInitialData: async () => {
    set({ loading: true });
    try {
      const [users, assets, transactions, snapshots] = await Promise.all([
        api.fetchUsers(),
        api.fetchAssets(),
        api.fetchTransactions(),
        api.fetchSnapshots(),
      ]);
      const mappedUsers = users.map(toCamel);
      const mappedAssets = assets.map(toCamel);
      const mappedTransactions = transactions.map(toCamel);
      const mappedSnapshots = snapshots.map((s: any) => ({
        ...toCamel(s),
        data: typeof s.data === 'string' ? JSON.parse(s.data) : s.data,
      }));

      // 加载持久化的汇率设置
      const exchangeRates: Record<string, number> = { 'USD_CNY': 7.25, 'HKD_CNY': 0.93 };
      try {
        const [usdRes, hkdRes] = await Promise.all([
          api.getSetting('exchange_usd_cny'),
          api.getSetting('exchange_hkd_cny'),
        ]);
        if (usdRes.value) {
          const rate = parseFloat(usdRes.value);
          if (!isNaN(rate)) exchangeRates['USD_CNY'] = rate;
        }
        if (hkdRes.value) {
          const rate = parseFloat(hkdRes.value);
          if (!isNaN(rate)) exchangeRates['HKD_CNY'] = rate;
        }
      } catch { /* 使用默认值 */ }

      // 如果没用户，创建默认用户
      let currentUserId = null;
      if (mappedUsers.length === 0) {
        const defaultUser = await api.ensureDefaultUser();
        mappedUsers.push(toCamel(defaultUser));
        currentUserId = defaultUser.id;
      } else {
        currentUserId = mappedUsers[0].id;
      }

      set({
        users: mappedUsers,
        assets: mappedAssets,
        transactions: mappedTransactions,
        snapshots: mappedSnapshots,
        exchangeRates,
        currentUserId,
        loading: false,
      });
    } catch (err) {
      console.error('Failed to load initial data:', err);
      set({ loading: false });
    }
  },

  setCurrentUser: (userId) => set({ currentUserId: userId }),
  setViewMode: (mode) => set({ viewMode: mode }),

  addAsset: async (assetData) => {
    const now = new Date().toISOString();
    const payload: any = {
      ...assetData,
      id: genId(),
      createdAt: now,
      updatedAt: now,
    };
    const asset = await api.createAsset(toDbPayload(payload));
    set((s) => ({ assets: [...s.assets, toCamel(asset)] }));
  },

  updateAsset: async (id, data) => {
    const updates = { ...data, updatedAt: new Date().toISOString() };
    await api.patchAsset(id, toDbPayload(updates));
    set((s) => ({
      assets: s.assets.map((a) => (a.id === id ? { ...a, ...updates } : a)),
    }));
  },

  deleteAsset: async (id) => {
    await api.deleteAsset(id);
    set((s) => ({ assets: s.assets.filter((a) => a.id !== id) }));
  },

  addUser: async (name, role = '家庭成员') => {
    const user = await api.createUser({ name, role });
    set((s) => ({ users: [...s.users, toCamel(user)] }));
  },

  deleteUser: async (id) => {
    await api.deleteUser(id);
    set((s) => ({ users: s.users.filter((u) => u.id !== id) }));
  },

  addTransaction: async (txData) => {
    const now = new Date().toISOString();
    const tx = await api.createTransaction({ ...txData, id: genId(), createdAt: now });
    set((s) => ({ transactions: [...s.transactions, toCamel(tx)] }));
  },

  createSnapshot: async (note) => {
    const state = get();
    const totalValue = state.assets.reduce((s, a) => {
      // 统一使用 calcAssetValueCNY，但 exchangeRates 在当前作用域不可用
      // 快照用简单计算：股票/基金=现价×份额，黄金=成本价×克重，其他=金额
      if (a.type === AssetType.Gold) {
        return s + (a.costPrice || 0) * a.amount;
      }
      if (a.type === AssetType.Stock || a.type === AssetType.Fund) {
        return s + (a.currentPrice || 0) * a.amount;
      }
      return s + a.amount;
    }, 0);
    const snap = await api.createSnapshot({
      data: JSON.stringify(state.assets),
      totalValue,
      note: note || '',
      date: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    set((s) => ({
      snapshots: [...s.snapshots, { ...toCamel(snap), data: state.assets }],
    }));
  },

  deleteSnapshot: async (id) => {
    await api.deleteSnapshot(id);
    set((s) => ({ snapshots: s.snapshots.filter((s) => s.id !== id) }));
  },

  setExchangeRate: (from, to, rate) => {
    const key = `${from}_${to}`;
    set((s) => ({ exchangeRates: { ...s.exchangeRates, [key]: rate } }));
  },
}));

function toDbPayload(data: Record<string, any>): Record<string, any> {
  const out: any = {};
  for (const [k, v] of Object.entries(data)) {
    const snake = k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
    out[snake] = v;
  }
  if ('user_id' in out && out.user_id === undefined) out.user_id = '';
  return out;
}
