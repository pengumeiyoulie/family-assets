import Dexie, { type Table } from 'dexie';
import type { User, Asset, Transaction, Snapshot } from '@/types';

class FamilyAssetsDB extends Dexie {
  users!: Table<User, string>;
  assets!: Table<Asset, string>;
  transactions!: Table<Transaction, string>;
  snapshots!: Table<Snapshot, string>;

  constructor() {
    super('FamilyAssetsDB');
    this.version(1).stores({
      users: 'id, name, role, createdAt',
      assets: 'id, userId, type, code, market, currency, buyDate, createdAt',
      transactions: 'id, assetId, userId, type, date, createdAt',
      snapshots: 'id, date, createdAt',
    });
  }
}

export const db = new FamilyAssetsDB();

// 确保至少有一个默认用户
export async function ensureDefaultUser(): Promise<string> {
  const count = await db.users.count();
  if (count === 0) {
    const user: User = {
      id: crypto.randomUUID(),
      name: '我',
      role: '家长',
      createdAt: new Date().toISOString(),
    };
    await db.users.add(user);
    return user.id;
  }
  const first = await db.users.toArray();
  return first[0].id;
}
