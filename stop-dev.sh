#!/bin/bash

echo "========================================"
echo "关闭需求缓冲池管理系统开发环境..."
echo "========================================"
echo ""

BACKEND_PORT=3000
FRONTEND_PORT=5173
FOUND_PROCESS=0

# 关闭后端服务器（端口 3000）
echo "[1/2] 正在查找后端服务器（端口 $BACKEND_PORT）..."

# 使用 lsof 查找占用端口的进程
PIDS=$(lsof -ti:$BACKEND_PORT 2>/dev/null)

if [ -z "$PIDS" ]; then
    echo "     ℹ️  未找到运行中的后端服务器"
else
    for PID in $PIDS; do
        echo "     找到进程 ID: $PID"
        echo "     正在关闭后端服务器..."
        
        # 先尝试正常关闭（SIGTERM）
        kill $PID 2>/dev/null
        
        # 等待进程结束
        sleep 2
        
        # 检查进程是否还在运行
        if kill -0 $PID 2>/dev/null; then
            # 如果还在运行，强制关闭（SIGKILL）
            echo "     进程未响应，强制关闭..."
            kill -9 $PID 2>/dev/null
        fi
        
        if ! kill -0 $PID 2>/dev/null; then
            echo "     ✅ 后端服务器已关闭"
            FOUND_PROCESS=1
        else
            echo "     ❌ 无法关闭进程 $PID（可能需要管理员权限）"
        fi
    done
fi

FOUND_PROCESS=0
echo ""

# 关闭前端服务器（端口 5173）
echo "[2/2] 正在查找前端服务器（端口 $FRONTEND_PORT）..."

# 使用 lsof 查找占用端口的进程
PIDS=$(lsof -ti:$FRONTEND_PORT 2>/dev/null)

if [ -z "$PIDS" ]; then
    echo "     ℹ️  未找到运行中的前端服务器"
else
    for PID in $PIDS; do
        echo "     找到进程 ID: $PID"
        echo "     正在关闭前端服务器..."
        
        # 先尝试正常关闭（SIGTERM）
        kill $PID 2>/dev/null
        
        # 等待进程结束
        sleep 2
        
        # 检查进程是否还在运行
        if kill -0 $PID 2>/dev/null; then
            # 如果还在运行，强制关闭（SIGKILL）
            echo "     进程未响应，强制关闭..."
            kill -9 $PID 2>/dev/null
        fi
        
        if ! kill -0 $PID 2>/dev/null; then
            echo "     ✅ 前端服务器已关闭"
            FOUND_PROCESS=1
        else
            echo "     ❌ 无法关闭进程 $PID（可能需要管理员权限）"
        fi
    done
fi

echo ""
echo "========================================"
echo "关闭操作完成！"
echo "========================================"
echo ""
echo "提示：如果某些进程无法关闭，请使用 sudo 运行此脚本"
echo ""


