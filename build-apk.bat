@echo off
title TCC ActiPass - Build Android APK
echo ========================================================
echo       TCC ActiPass - Build Android APK (Capacitor)
echo ========================================================
echo.
echo 1. Syncing Capacitor assets and permissions...
call npx cap sync android
echo.
echo 2. Checking Gradle build environment...
cd android
if exist gradlew.bat (
    echo Building Debug APK...
    call gradlew.bat assembleDebug
    if exist "app\build\outputs\apk\debug\app-debug.apk" (
        echo.
        echo ========================================================
        echo SUCCESS! APK built successfully!
        echo Location: android\app\build\outputs\apk\debug\app-debug.apk
        echo ========================================================
        cd ..
        copy /Y "android\app\build\outputs\apk\debug\app-debug.apk" "TCC_ActiPass.apk" >nul
        echo Copied to project root: TCC_ActiPass.apk
        goto end
    )
)
echo.
echo [NOTE] If Gradle requires Android SDK or JDK to be set up:
echo You can easily build the APK via Android Studio:
echo   1. Run: npx cap open android
echo   2. In Android Studio, click: Build -^> Build Bundle(s) / APK(s) -^> Build APK(s)
echo   3. Your APK will be ready in seconds!
cd ..

:end
echo.
pause
