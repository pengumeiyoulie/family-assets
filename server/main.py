import json
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import get_db, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="Family Assets API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ===================== Models =====================

class UserModel(BaseModel):
    id: str = ""
    name: str
    avatar: str = ""
    role: str = "家庭成员"
    created_at: str = ""


class AssetModel(BaseModel):
    id: str = ""
    user_id: str = ""
    type: str = "other"
    subtype: str = ""
    name: str = ""
    code: str = ""
    market: str = ""
    currency: str = "CNY"
    amount: float = 0
    cost_price: Optional[float] = None
    current_price: Optional[float] = None
    buy_date: str = ""
    expire_date: str = ""
    annual_rate: Optional[float] = None
    notes: str = ""
    tags: str = ""
    include_in_total: bool = True
    total_invested: Optional[float] = None
    pending_shares: Optional[float] = None
    holding_profit: Optional[float] = None
    created_at: str = ""
    updated_at: str = ""


class TransactionModel(BaseModel):
    id: str = ""
    asset_id: str = ""
    user_id: str = ""
    type: str = "buy"
    shares: Optional[float] = None
    price: float = 0
    amount: float = 0
    fee: Optional[float] = None
    date: str = ""
    notes: str = ""
    created_at: str = ""


class SnapshotModel(BaseModel):
    id: str = ""
    date: str = ""
    data: str = "[]"
    total_value: float = 0
    note: str = ""
    created_at: str = ""


# ===================== Users =====================

@app.get("/api/users")
async def list_users():
    db = await get_db()
    try:
        cursor = await db.execute("SELECT * FROM users ORDER BY created_at ASC")
        rows = await cursor.fetchall()
        return rows
    finally:
        await db.close()


@app.post("/api/users")
async def create_user(user: UserModel):
    db = await get_db()
    try:
        now = datetime.now(timezone.utc).isoformat()
        uid = user.id or str(uuid.uuid4())
        await db.execute(
            "INSERT INTO users (id, name, avatar, role, created_at) VALUES (?, ?, ?, ?, ?)",
            (uid, user.name, user.avatar, user.role, user.created_at or now),
        )
        await db.commit()
        cursor = await db.execute("SELECT * FROM users WHERE id = ?", (uid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.patch("/api/users/{uid}")
async def patch_user(uid: str, data: dict):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM users WHERE id = ?", (uid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "User not found")
        allowed = {"name", "avatar", "role"}
        fields = {k: v for k, v in data.items() if k in allowed}
        if not fields:
            raise HTTPException(400, "No valid fields to update")
        set_clause = ", ".join(f"{k}=?" for k in fields)
        values = list(fields.values()) + [uid]
        await db.execute(f"UPDATE users SET {set_clause} WHERE id=?", values)
        await db.commit()
        cursor = await db.execute("SELECT * FROM users WHERE id = ?", (uid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.delete("/api/users/{uid}")
async def delete_user(uid: str):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM users WHERE id = ?", (uid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "User not found")
        await db.execute("DELETE FROM users WHERE id = ?", (uid,))
        await db.commit()
        return {"ok": True}
    finally:
        await db.close()


# ===================== Assets =====================

@app.get("/api/assets")
async def list_assets(user_id: Optional[str] = None):
    db = await get_db()
    try:
        if user_id:
            cursor = await db.execute("SELECT * FROM assets WHERE user_id = ? ORDER BY created_at ASC", (user_id,))
        else:
            cursor = await db.execute("SELECT * FROM assets ORDER BY created_at ASC")
        rows = await cursor.fetchall()
        return rows
    finally:
        await db.close()


@app.post("/api/assets")
async def create_asset(asset: AssetModel):
    db = await get_db()
    try:
        now = datetime.now(timezone.utc).isoformat()
        aid = asset.id or str(uuid.uuid4())
        await db.execute(
            """INSERT INTO assets
               (id, user_id, type, subtype, name, code, market, currency,
                amount, cost_price, current_price, buy_date, expire_date,
                annual_rate, notes, tags, include_in_total,
                total_invested, pending_shares, holding_profit,
                created_at, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                ?, ?, ?, ?, ?)""",
            (aid, asset.user_id, asset.type, asset.subtype, asset.name,
             asset.code, asset.market, asset.currency, asset.amount,
             asset.cost_price, asset.current_price, asset.buy_date,
             asset.expire_date, asset.annual_rate, asset.notes, asset.tags,
             asset.include_in_total,
             asset.total_invested, asset.pending_shares, asset.holding_profit,
             asset.created_at or now, asset.updated_at or now),
        )
        await db.commit()
        cursor = await db.execute("SELECT * FROM assets WHERE id = ?", (aid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.put("/api/assets/{aid}")
async def update_asset(aid: str, asset: AssetModel):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM assets WHERE id = ?", (aid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "Asset not found")
        now = datetime.now(timezone.utc).isoformat()
        await db.execute(
            """UPDATE assets SET
               user_id=?, type=?, subtype=?, name=?, code=?, market=?, currency=?,
               amount=?, cost_price=?, current_price=?, buy_date=?, expire_date=?,
               annual_rate=?, notes=?, tags=?, updated_at=?
               WHERE id=?""",
            (asset.user_id, asset.type, asset.subtype, asset.name,
             asset.code, asset.market, asset.currency, asset.amount,
             asset.cost_price, asset.current_price, asset.buy_date,
             asset.expire_date, asset.annual_rate, asset.notes, asset.tags,
             now, aid),
        )
        await db.commit()
        cursor = await db.execute("SELECT * FROM assets WHERE id = ?", (aid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.patch("/api/assets/{aid}")
async def patch_asset(aid: str, data: dict):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM assets WHERE id = ?", (aid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "Asset not found")

        now = datetime.now(timezone.utc).isoformat()
        allowed = {
            "user_id", "type", "subtype", "name", "code", "market",
            "currency", "amount", "cost_price", "current_price", "buy_date",
            "expire_date", "annual_rate", "notes", "tags", "include_in_total", "total_invested", "pending_shares", "holding_profit",
        }
        fields = {k: v for k, v in data.items() if k in allowed}
        if not fields:
            raise HTTPException(400, "No valid fields to update")

        fields["updated_at"] = now
        set_clause = ", ".join(f"{k}=?" for k in fields)
        values = list(fields.values()) + [aid]
        await db.execute(f"UPDATE assets SET {set_clause} WHERE id=?", values)
        await db.commit()
        cursor = await db.execute("SELECT * FROM assets WHERE id = ?", (aid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.delete("/api/assets/{aid}")
async def delete_asset(aid: str):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM assets WHERE id = ?", (aid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "Asset not found")
        await db.execute("DELETE FROM transactions WHERE asset_id = ?", (aid,))
        await db.execute("DELETE FROM assets WHERE id = ?", (aid,))
        await db.commit()
        return {"ok": True}
    finally:
        await db.close()


# ===================== Transactions =====================

@app.get("/api/transactions")
async def list_transactions(asset_id: Optional[str] = None):
    db = await get_db()
    try:
        if asset_id:
            cursor = await db.execute(
                "SELECT * FROM transactions WHERE asset_id = ? ORDER BY date ASC, created_at ASC",
                (asset_id,),
            )
        else:
            cursor = await db.execute("SELECT * FROM transactions ORDER BY date ASC, created_at ASC")
        return await cursor.fetchall()
    finally:
        await db.close()


@app.post("/api/transactions")
async def create_transaction(tx: TransactionModel):
    db = await get_db()
    try:
        now = datetime.now(timezone.utc).isoformat()
        tid = tx.id or str(uuid.uuid4())
        await db.execute(
            """INSERT INTO transactions
               (id, asset_id, user_id, type, shares, price, amount, fee, date, notes, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (tid, tx.asset_id, tx.user_id, tx.type, tx.shares, tx.price,
             tx.amount, tx.fee, tx.date, tx.notes, tx.created_at or now),
        )
        await db.commit()
        cursor = await db.execute("SELECT * FROM transactions WHERE id = ?", (tid,))
        return await cursor.fetchone()
    finally:
        await db.close()


# ===================== Snapshots =====================

@app.get("/api/snapshots")
async def list_snapshots():
    db = await get_db()
    try:
        cursor = await db.execute("SELECT * FROM snapshots ORDER BY date DESC")
        return await cursor.fetchall()
    finally:
        await db.close()


@app.post("/api/snapshots")
async def create_snapshot(snap: SnapshotModel):
    db = await get_db()
    try:
        now = datetime.now(timezone.utc).isoformat()
        sid = snap.id or str(uuid.uuid4())
        await db.execute(
            "INSERT INTO snapshots (id, date, data, total_value, note, created_at) VALUES (?, ?, ?, ?, ?, ?)",
            (sid, snap.date or now, snap.data, snap.total_value, snap.note, snap.created_at or now),
        )
        await db.commit()
        cursor = await db.execute("SELECT * FROM snapshots WHERE id = ?", (sid,))
        return await cursor.fetchone()
    finally:
        await db.close()


@app.delete("/api/snapshots/{sid}")
async def delete_snapshot(sid: str):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT id FROM snapshots WHERE id = ?", (sid,))
        if not await cursor.fetchone():
            raise HTTPException(404, "Snapshot not found")
        await db.execute("DELETE FROM snapshots WHERE id = ?", (sid,))
        await db.commit()
        return {"ok": True}
    finally:
        await db.close()


# ===================== Settings =====================

@app.get("/api/settings/{key}")
async def get_setting(key: str):
    db = await get_db()
    try:
        cursor = await db.execute("SELECT key, value FROM app_settings WHERE key = ?", (key,))
        row = await cursor.fetchone()
        if not row:
            return {"key": key, "value": ""}
        return row
    finally:
        await db.close()


@app.put("/api/settings/{key}")
async def set_setting(key: str, body: dict):
    db = await get_db()
    try:
        await db.execute(
            "INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)",
            (key, body.get("value", "")),
        )
        await db.commit()
        return {"key": key, "value": body.get("value", "")}
    finally:
        await db.close()


# ===================== Utilities =====================

@app.post("/api/ensure-default-user")
async def ensure_default_user():
    import traceback
    try:
        db = await get_db()
        try:
            cursor = await db.execute("SELECT COUNT(*) as cnt FROM users")
            row = await cursor.fetchone()
            if row and row["cnt"] == 0:
                uid = str(uuid.uuid4())
                now = datetime.now(timezone.utc).isoformat()
                await db.execute(
                    "INSERT INTO users (id, name, role, created_at) VALUES (?, ?, ?, ?)",
                    (uid, "我", "家长", now),
                )
                await db.commit()
                cursor = await db.execute("SELECT * FROM users WHERE id = ?", (uid,))
                return await cursor.fetchone()
            else:
                cursor = await db.execute("SELECT * FROM users ORDER BY created_at ASC LIMIT 1")
                return await cursor.fetchone()
        finally:
            await db.close()
    except Exception as e:
        print(f"[ensure_default_user] Error: {e}")
        traceback.print_exc()
        raise HTTPException(500, str(e))


# ===================== AI Advice (DeepSeek) =====================

DEEPSEEK_API_URL = "https://api.deepseek.com/chat/completions"

@app.post("/api/advice")
async def get_advice(body: dict):
    asset_summary = body.get("assetSummary", "")

    # 从数据库读取 DeepSeek 配置
    db = await get_db()
    try:
        cursor = await db.execute("SELECT key, value FROM app_settings WHERE key IN ('deepseek_api_key', 'deepseek_model')")
        rows = await cursor.fetchall()
        settings = {r["key"]: r["value"] for r in rows}
    finally:
        await db.close()

    api_key = settings.get("deepseek_api_key", "")
    model = settings.get("deepseek_model", "deepseek-chat")

    if not api_key:
        return {
            "advice": (
                "⚠️ 未配置 DeepSeek API Key。\n\n"
                "请在「数据管理 → AI 分析配置」中填入 API Key 和模型名。\n\n"
                "Key 获取：https://platform.deepseek.com/api_keys"
            )
        }

    system_prompt = (
        "你是一位专业的家庭资产配置顾问，请根据用户提供的资产数据，给出以下分析：\n"
        "1. **资产分布评价**：各类资产占比是否合理，是否有过度集中或过度分散的问题\n"
        "2. **风险评估**：高风险资产（股票/基金/数字资产）占比是否合适\n"
        "3. **优化建议**：具体的调仓、分散投资、增加某类资产等可操作建议\n"
        "4. **长期规划**：基于当前资产结构给出长期配置方向的建议\n\n"
        "回复请使用中文，语气温和专业，用 markdown 格式（标题、列表）组织内容。"
    )

    user_message = f"以下是我的家庭资产数据，请分析并给出建议：\n\n{asset_summary}"

    async with httpx.AsyncClient(timeout=60) as client:
        try:
            resp = await client.post(
                DEEPSEEK_API_URL,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message},
                    ],
                    "max_tokens": 4096,
                    "temperature": 0.7,
                },
            )
            result = resp.json()
            if "choices" in result and len(result["choices"]) > 0:
                return {"advice": result["choices"][0]["message"]["content"]}
            else:
                return {"advice": f"API 返回异常: {json.dumps(result, ensure_ascii=False)}"}
        except Exception as e:
            return {"advice": f"请求 DeepSeek 失败: {str(e)}\n\n请检查 API Key 和网络连接。"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)


# ===================== Gold Price =====================

@app.get("/api/gold-price")
async def gold_price():
    """获取 Au99.99 实时金价（元/克）"""
    sources = [
        ("https://api.gold-api.com/price/XAU", lambda d: d.get("price", 0) * 7.25 / 31.1035),
        ("https://api.vvhan.com/api/money/gold", lambda d: float(d.get("data", {}).get("gold", [{}])[0].get("price", 0)) if d.get("data", {}).get("gold") else 0),
        ("https://api.it120.cc/gold/zhubao/goldPrice?type=1", lambda d: float(d.get("data", {}).get("goldPrice", 0))),
    ]

    async with httpx.AsyncClient(timeout=10) as client:
        for url, parser in sources:
            try:
                resp = await client.get(url, headers={"User-Agent": "Mozilla/5.0"})
                if resp.status_code == 200:
                    data = resp.json()
                    price = parser(data)
                    if price and price > 0:
                        return {"price": round(price, 2)}
            except Exception:
                continue

    # 最后的兜底：金投网金价（html 解析）
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(
                "https://www.cngold.org/img/uploads/202503/gold_price.png",
                headers={"User-Agent": "Mozilla/5.0"}
            )
            # 这个接口是图片，不适合解析，返回错误
            pass
    except Exception:
        pass

    return {"price": 0}
