@echo off
title TCC ActiPass - System Launcher
echo =========================================================
echo       TCC ActiPass - Complete System ^& Tunnel Launcher
echo =========================================================
echo.
cd /d "%~dp0"

echo 1. Starting Next.js Web Application on Port 3000...
start "TCC ActiPass Next.js Server" cmd /k "cd /d ""%~dp0"" && npm run dev"

echo 2. Waiting 5 seconds for server initialization...
timeout /t 5 /nobreak >nul

echo 3. Starting Cloudflare Free Tunnel for Mobile Access...
start "TCC ActiPass Cloudflare Tunnel" cmd /k "cd /d ""%~dp0"" && cloudflared.exe tunnel --url http://127.0.0.1:3000"

echo.
echo =========================================================
echo Both services are now running!
echo - Web Server: http://localhost:3000
echo - Mobile / Public Access: Check the Tunnel window for your
echo   https://xxxx.trycloudflare.com link!
echo =========================================================
echo.
pause
