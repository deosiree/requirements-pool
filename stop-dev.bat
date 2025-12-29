@echo off
setlocal enabledelayedexpansion
echo ========================================
echo 关闭需求缓冲池管理系统开发环境...
echo ========================================
echo.

set BACKEND_PORT=3000
set FRONTEND_PORT=5173
set FOUND_PROCESS=0

REM 关闭后端服务器（端口 3000）
echo [1/2] 正在查找后端服务器（端口 %BACKEND_PORT%）...
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr :%BACKEND_PORT% ^| findstr LISTENING') do (
    set PID=%%a
    if not "!PID!"=="" (
        echo     找到进程 ID: !PID!
        echo     正在关闭后端服务器...
        taskkill /F /PID !PID! >nul 2>&1
        if !errorlevel! equ 0 (
            echo     ✅ 后端服务器已关闭
            set FOUND_PROCESS=1
        ) else (
            echo     ❌ 无法关闭进程 !PID!（可能需要管理员权限）
        )
    )
)

if !FOUND_PROCESS! equ 0 (
    echo     ℹ️  未找到运行中的后端服务器
)
set FOUND_PROCESS=0

echo.

REM 关闭前端服务器（端口 5173）
echo [2/2] 正在查找前端服务器（端口 %FRONTEND_PORT%）...
for /f "tokens=5" %%a in ('netstat -ano 2^>nul ^| findstr :%FRONTEND_PORT% ^| findstr LISTENING') do (
    set PID=%%a
    if not "!PID!"=="" (
        echo     找到进程 ID: !PID!
        echo     正在关闭前端服务器...
        taskkill /F /PID !PID! >nul 2>&1
        if !errorlevel! equ 0 (
            echo     ✅ 前端服务器已关闭
            set FOUND_PROCESS=1
        ) else (
            echo     ❌ 无法关闭进程 !PID!（可能需要管理员权限）
        )
    )
)

if !FOUND_PROCESS! equ 0 (
    echo     ℹ️  未找到运行中的前端服务器
)

echo.
echo ========================================
echo 关闭操作完成！
echo ========================================
echo.
echo 提示：如果某些进程无法关闭，请以管理员身份运行此脚本
echo.
pause

