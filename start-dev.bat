@echo off
echo 启动需求缓冲池管理系统开发环境...
echo.

echo [1/2] 启动后端 API 服务器...
start "后端服务器" cmd /k "cd /d %~dp0backend && npm run server"

echo 等待后端服务器启动...
timeout /t 5 /nobreak >nul

REM 检查后端服务器是否启动成功
echo 检查后端服务器状态...
set MAX_ATTEMPTS=10
set ATTEMPT=0
set SERVER_READY=0

:check_server
set /a ATTEMPT+=1
if %ATTEMPT% gtr %MAX_ATTEMPTS% (
    echo ❌ 后端服务器启动超时，请检查错误信息
    goto :start_frontend
)

REM 使用 PowerShell 检查服务器健康状态
powershell -Command "$response = try { Invoke-WebRequest -Uri 'http://localhost:3000/health' -TimeoutSec 2 -UseBasicParsing } catch { $null }; if ($response -and $response.StatusCode -eq 200) { exit 0 } else { exit 1 }" >nul 2>&1
if %ERRORLEVEL% equ 0 (
    echo ✅ 后端服务器已就绪
    set SERVER_READY=1
    goto :start_frontend
) else (
    echo 等待中... (%ATTEMPT%/%MAX_ATTEMPTS%)
    timeout /t 1 /nobreak >nul
    goto :check_server
)

:start_frontend
echo.
echo [2/2] 启动前端开发服务器...
start "前端服务器" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo ========================================
echo 启动完成！
echo 后端 API: http://localhost:3000
echo 前端界面: http://localhost:5173
echo.
if %SERVER_READY% equ 0 (
    echo ⚠️  警告：后端服务器可能未完全启动
    echo    如果前端出现连接错误，请检查后端服务器窗口
)
echo ========================================
echo.
echo 按任意键关闭此窗口（服务器将继续运行）...
pause >nul
