@echo off
title TCC ActiPass - Cloudflare Free Public Tunnel
echo ===================================================
echo     TCC ActiPass - Cloudflare Free Mobile Tunnel
echo ===================================================
echo.
echo Starting secure public tunnel to http://localhost:3000 ...
echo Look below for your public URL ending in: .trycloudflare.com
echo Share this HTTPS link or use it in the mobile app!
echo.
echo Press Ctrl+C anytime to stop the tunnel.
echo ===================================================
echo.
"%~dp0cloudflared.exe" tunnel --url http://127.0.0.1:3000
pause
