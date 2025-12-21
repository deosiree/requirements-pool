@echo off
echo 启动需求缓冲池管理系统开发环境...
echo.

echo [1/2] 启动后端 API 服务器...
start "后端服务器" cmd /k "npm run server"

timeout /t 3 /nobreak >nul

echo [2/2] 启动前端开发服务器...
cd frontend
start "前端服务器" cmd /k "npm run dev"

echo.
echo 启动完成！
echo 后端 API: http://localhost:3000
echo 前端界面: http://localhost:5173
echo.
echo 按任意键关闭此窗口（服务器将继续运行）...
pause >nul

