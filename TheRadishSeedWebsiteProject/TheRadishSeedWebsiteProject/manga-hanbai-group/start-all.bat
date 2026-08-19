@echo off
chcp 65001 >nul
title 萝卜子汉化组管理系统 - 一键启动
echo ============================================
echo   萝卜子汉化组管理系统 一键启动
echo ============================================
echo.
echo [1/4] 检查 MySQL (localhost:3306)...
netstat -ano | findstr ":3306" >nul 2>&1 && (echo       MySQL: 运行中) || (echo       MySQL: 未检测到，请手动启动 MySQL 服务)
echo.
echo [2/4] 启动后端 (http://localhost:3001)...
start "manga-backend" cmd /k "chcp 65001 >nul & cd /d %~dp0backend & node dist/main.js"
echo       已在新窗口启动
echo.
echo [3/4] 启动前端 (http://localhost:3000)...
start "manga-frontend" cmd /k "chcp 65001 >nul & cd /d %~dp0frontend & npm run dev"
echo       已在新窗口启动
echo.
echo [4/4] 完成！
echo.
echo   前端页面:     http://localhost:3000
echo   后端接口:     http://localhost:3001/health
echo   Swagger 文档: http://localhost:3001/api-docs
echo.
echo   提示: 若首页显示"后端服务未连接"，请稍等片刻后端启动完成后刷新。
echo.
timeout /t 3 >nul
start http://localhost:3000
