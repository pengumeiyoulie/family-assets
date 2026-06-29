import aiosqlite
from pathlib import Path

DB_DIR = Path(__file__).parent / "data"
DB_PATH = DB_DIR / "family_assets.db"


def _dict_factory(cursor, row):
    d = {}
    for idx, col in enumerate(cursor.description):
        d[col[0]] = row[idx]
    return d


async def get_db() -> aiosqlite.Connection:
    DB_DIR.mkdir(parents=True, exist_ok=True)
    db = await aiosqlite.connect(str(DB_PATH))
    db.row_factory = _dict_factory
    await db.execute("PRAGMA journal_mode=WAL")
    await db.execute("PRAGMA foreign_keys=ON")
    return db


async def init_db():
    print("[init_db] Starting database initialization...")
    db = await get_db()
    try:
        print("[init_db] Executing schema...")
        await db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL DEFAULT '',
                avatar TEXT DEFAULT '',
                role TEXT DEFAULT '家庭成员',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS assets (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL DEFAULT '',
                type TEXT NOT NULL DEFAULT 'other',
                subtype TEXT DEFAULT '',
                name TEXT NOT NULL DEFAULT '',
                code TEXT DEFAULT '',
                market TEXT DEFAULT '',
                currency TEXT NOT NULL DEFAULT 'CNY',
                amount REAL NOT NULL DEFAULT 0,
                cost_price REAL DEFAULT NULL,
                current_price REAL DEFAULT NULL,
                buy_date TEXT NOT NULL DEFAULT '',
                expire_date TEXT DEFAULT '',
                include_in_total INTEGER NOT NULL DEFAULT 1,
                total_invested REAL DEFAULT NULL,
                pending_shares REAL DEFAULT NULL,
                holding_profit REAL DEFAULT NULL,
                annual_rate REAL DEFAULT NULL,
                notes TEXT DEFAULT '',
                tags TEXT DEFAULT '',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS transactions (
                id TEXT PRIMARY KEY,
                asset_id TEXT NOT NULL DEFAULT '',
                user_id TEXT NOT NULL DEFAULT '',
                type TEXT NOT NULL DEFAULT 'buy',
                shares REAL DEFAULT NULL,
                price REAL NOT NULL DEFAULT 0,
                amount REAL NOT NULL DEFAULT 0,
                fee REAL DEFAULT NULL,
                date TEXT NOT NULL DEFAULT '',
                notes TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS snapshots (
                id TEXT PRIMARY KEY,
                date TEXT NOT NULL DEFAULT '',
                data TEXT NOT NULL DEFAULT '[]',
                total_value REAL NOT NULL DEFAULT 0,
                note TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS app_settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL DEFAULT ''
            );
        """)
        await db.commit()
        print("[init_db] Schema applied successfully")
    except Exception as e:
        print(f"[init_db] Error: {e}")
        raise
    finally:
        await db.close()
