#!/bin/bash

echo "启动需求缓冲池管理系统开发环境..."
echo ""

echo "[1/2] 启动后端 API 服务器..."
npm run server &
BACKEND_PID=$!

sleep 3

echo "[2/2] 启动前端开发服务器..."
cd frontend
npm run dev &
FRONTEND_PID=$!

echo ""
echo "启动完成！"
echo "后端 API: http://localhost:3000"
echo "前端界面: http://localhost:5173"
echo ""
echo "按 Ctrl+C 停止所有服务"

# 等待用户中断
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait

