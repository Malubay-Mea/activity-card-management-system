@echo off
title TCC ActiPass - Set Mobile Server URL
echo =========================================================
echo       TCC ActiPass - Connect Mobile App to Server
echo =========================================================
echo.
echo Enter your Cloudflare Tunnel URL (e.g. https://xxx.trycloudflare.com)
echo or your local Wi-Fi URL (e.g. http://192.168.8.69:3000):
echo.
set /p SERVER_URL="Mobile Server URL: "

if "%SERVER_URL%"=="" (
    echo [ERROR] No URL entered. Aborted.
    pause
    exit /b
)

echo { "serverUrl": "%SERVER_URL%" } > mobile-config.json
echo.
echo Successfully set serverUrl to %SERVER_URL%
echo Syncing with Capacitor Android...
call npx cap sync android
echo.
echo =========================================================
echo DONE! The mobile app is now configured to load:
echo %SERVER_URL%
echo =========================================================
pause
