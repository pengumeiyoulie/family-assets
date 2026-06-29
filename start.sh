#!/bin/bash

echo "=== 安装 Python 依赖 ==="
pip3 install -r server/requirements.txt 2>&1 | tail -2
# socksio 是 httpx 的可选依赖，部分环境需要
pip3 install socksio 2>&1 | tail -1

echo ""
echo "=== 清理旧进程 ==="
kill -9 $(lsof -ti :5173) 2>/dev/null
kill -9 $(lsof -ti :8000) 2>/dev/null
sleep 1

echo "=== 启动 FastAPI 后端 (端口 8000) ==="
cd "$(dirname "$0")"
python3 server/main.py &
sleep 2

echo "=== 启动 Vite 前端 (端口 5173) ==="
npx vite --port 5173 &

echo ""
echo "✅ 启动完成！"
echo "   前端: http://localhost:5173"
echo "   后端: http://localhost:8000"
echo ""
echo "查看日志: tail -f /tmp/fastapi.log /tmp/vite.log"
