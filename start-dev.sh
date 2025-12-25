#!/bin/bash

echo "启动需求缓冲池管理系统开发环境..."
echo ""

# 获取脚本所在目录的绝对路径
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "[1/2] 启动后端 API 服务器..."
cd "$SCRIPT_DIR/backend" && npm run server > /dev/null 2>&1 &
BACKEND_PID=$!

echo "等待后端服务器启动..."
sleep 5

# 检查后端服务器是否启动成功
echo "检查后端服务器状态..."
MAX_ATTEMPTS=10
ATTEMPT=0
SERVER_READY=0

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
  ATTEMPT=$((ATTEMPT + 1))
  
  # 检查健康检查端点
  if curl -s -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "✅ 后端服务器已就绪"
    SERVER_READY=1
    break
  else
    echo "等待中... ($ATTEMPT/$MAX_ATTEMPTS)"
    sleep 1
  fi
done

if [ $SERVER_READY -eq 0 ]; then
  echo "❌ 后端服务器启动超时，请检查错误信息"
  echo "   后端进程 PID: $BACKEND_PID"
fi

echo ""
echo "[2/2] 启动前端开发服务器..."
cd "$SCRIPT_DIR/frontend" && npm run dev &
FRONTEND_PID=$!

echo ""
echo "========================================"
echo "启动完成！"
echo "后端 API: http://localhost:3000"
echo "前端界面: http://localhost:5173"
echo ""

if [ $SERVER_READY -eq 0 ]; then
  echo "⚠️  警告：后端服务器可能未完全启动"
  echo "   如果前端出现连接错误，请检查后端服务器日志"
fi

echo "========================================"
echo ""
echo "按 Ctrl+C 停止所有服务"
echo "后端进程 PID: $BACKEND_PID"
echo "前端进程 PID: $FRONTEND_PID"
echo ""

# 等待用户中断
trap "echo ''; echo '正在停止服务...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
wait
