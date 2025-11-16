@echo off
setlocal enabledelayedexpansion
title DL Messenger - Direct Install (Auto-Detect)

echo ========================================
echo   DL Messenger - Direct Install to Phone
echo ========================================
echo.

REM Find ADB automatically
set ADB=
if exist "adb.exe" set ADB=.\adb.exe
if exist "platform-tools\adb.exe" set ADB=.\platform-tools\adb.exe

REM Check Android SDK locations
if "%ADB%"=="" if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" set ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe
if "%ADB%"=="" if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" set ADB=%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe
if "%ADB%"=="" if exist "C:\Android\Sdk\platform-tools\adb.exe" set ADB=C:\Android\Sdk\platform-tools\adb.exe

REM Check PATH
if "%ADB%"=="" (
    where adb >nul 2>&1
    if %errorlevel% equ 0 set ADB=adb
)

if "%ADB%"=="" (
    echo [ERROR] ADB not found!
    echo.
    echo Please extract adb.exe from platform-tools.zip to this folder
    echo OR install Android Studio (includes ADB)
    echo.
    goto :end_error
)

echo [OK] ADB found: %ADB%
echo.

REM Check phone connection
echo Checking phone connection...
%ADB% devices
echo.

%ADB% devices | findstr "device$" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Phone not detected!
    echo.
    echo Please check:
    echo 1. USB cable connected
    echo 2. USB Debugging enabled (Settings ^> Developer Options)
    echo 3. Allow USB debugging when phone asks
    echo.
    goto :end_error
)

echo [OK] Phone detected!
echo.

REM Check if APK already exists
if exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    echo [OK] APK found, installing directly to phone...
    echo.
    %ADB% install -r android\app\build\outputs\apk\debug\app-debug.apk
    if %errorlevel% neq 0 (
        echo [INFO] First install failed, uninstalling old version...
        %ADB% uninstall com.dlmessenger.app >nul 2>&1
        timeout /t 2 /nobreak >nul
        %ADB% install android\app\build\outputs\apk\debug\app-debug.apk
    )
    if %errorlevel% equ 0 (
        echo [OK] APK installed!
        %ADB% shell am start -n com.dlmessenger.app/.MainActivity >nul 2>&1
        echo [OK] App launched!
        echo.
        echo ========================================
        echo   SUCCESS! App installed on phone!
        echo ========================================
        echo.
        goto :end_success
    )
)

REM No APK - need to build, but check Java first
echo [INFO] APK not found, need to build first...
echo.

REM Find Java
set JAVA=
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    REM Check Android Studio Java
    if exist "%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe" set JAVA=%ProgramFiles%\Android\Android Studio\jbr\bin\java.exe
    if exist "%ProgramFiles(x86)%\Android\Android Studio\jbr\bin\java.exe" set JAVA=%ProgramFiles(x86)%\Android\Android Studio\jbr\bin\java.exe
)
where java >nul 2>&1
if %errorlevel% equ 0 if "%JAVA%"=="" set JAVA=java

if "%JAVA%"=="" (
    echo [ERROR] Java not found!
    echo.
    echo To build APK, you need Java JDK 11 or 17
    echo.
    echo Option 1: Install Java JDK
    echo   Download: https://adoptium.net/
    echo   Choose: JDK 11 or JDK 17 (Windows x64)
    echo.
    echo Option 2: Install Android Studio
    echo   Download: https://developer.android.com/studio
    echo   (Includes both Java and ADB)
    echo.
    echo After installing, restart this script.
    echo.
    goto :end_error
)

echo [OK] Java found: %JAVA%
echo.

REM Install dependencies if needed
if not exist "node_modules" (
    echo [1/6] Installing dependencies...
    call npm install >nul 2>&1
    echo [OK] Dependencies installed
    echo.
)

REM Initialize Android project if needed
if not exist "android\app\build.gradle" (
    echo [2/6] Setting up Android project (first time - 1-2 minutes)...
    call npm run mobile:init >nul 2>&1
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to initialize Android project
        goto :end_error
    )
    echo [OK] Android project ready
    echo.
)

REM Sync files
echo [3/6] Syncing files...
call npm run mobile:sync >nul 2>&1
echo [OK] Files synced
echo.

REM Build APK
echo [4/6] Building APK (takes 1-3 minutes)...
cd android
if exist "gradlew.bat" (
    call gradlew.bat assembleDebug >nul 2>&1
    if %errorlevel% neq 0 (
        echo [WARNING] Build had issues, showing details:
        call gradlew.bat assembleDebug
        cd ..
        if not exist "android\app\build\outputs\apk\debug\app-debug.apk" (
            echo [ERROR] Build failed
            goto :end_error
        )
    )
) else (
    cd ..
    echo [ERROR] Android project not ready
    goto :end_error
)
cd ..
echo [OK] APK built
echo.

REM Install APK
echo [5/6] Installing to phone...
%ADB% install -r android\app\build\outputs\apk\debug\app-debug.apk
if %errorlevel% neq 0 (
    echo [INFO] Uninstalling old version first...
    %ADB% uninstall com.dlmessenger.app >nul 2>&1
    timeout /t 2 /nobreak >nul
    %ADB% install android\app\build\outputs\apk\debug\app-debug.apk
    if %errorlevel% neq 0 (
        echo [ERROR] Installation failed
        goto :end_error
    )
)
echo [OK] APK installed
echo.

REM Launch app
echo [6/6] Launching app...
%ADB% shell am start -n com.dlmessenger.app/.MainActivity >nul 2>&1
echo [OK] App launched
echo.

:end_success
echo ========================================
echo   SUCCESS! Installation Complete!
echo ========================================
echo.
echo App "DL Messenger" is now on your phone.
echo.
timeout /t 5 /nobreak >nul
exit /b 0

:end_error
echo.
echo Press any key to exit...
pause >nul
exit /b 1




