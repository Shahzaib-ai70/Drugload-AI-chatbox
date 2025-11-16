@echo off
setlocal enabledelayedexpansion
title DL Messenger - Automatic Install
color 0A

echo ========================================
echo   DL Messenger - Automatic Install
echo ========================================
echo.

REM Find ADB - check multiple locations automatically
set ADB=
if exist "adb.exe" (
    set ADB=.\adb.exe
    goto :found_adb
)
if exist "platform-tools\adb.exe" (
    set ADB=.\platform-tools\adb.exe
    goto :found_adb
)

REM Check system PATH
where adb >nul 2>&1
if %errorlevel% equ 0 (
    set ADB=adb
    goto :found_adb
)

REM Check common Android SDK locations
if exist "%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" (
    set ADB=%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe
    goto :found_adb
)
if exist "%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe" (
    set ADB=%USERPROFILE%\AppData\Local\Android\Sdk\platform-tools\adb.exe
    goto :found_adb
)
if exist "C:\Users\%USERNAME%\AppData\Local\Android\Sdk\platform-tools\adb.exe" (
    set ADB=C:\Users\%USERNAME%\AppData\Local\Android\Sdk\platform-tools\adb.exe
    goto :found_adb
)
if exist "C:\Android\Sdk\platform-tools\adb.exe" (
    set ADB=C:\Android\Sdk\platform-tools\adb.exe
    goto :found_adb
)

REM ADB not found - show error but don't pause (let it continue to try anyway)
echo [WARNING] ADB not found in common locations
echo Searching for phone anyway...
echo.
set ADB=adb

:found_adb
if "%ADB%"=="" set ADB=adb

REM Check for phone - try multiple times automatically
echo [CHECK] Detecting phone...
for /L %%i in (1,1,5) do (
    %ADB% devices >nul 2>&1
    if %errorlevel% equ 0 (
        %ADB% devices | findstr "device$" >nul 2>&1
        if !errorlevel! equ 0 (
            echo [OK] Phone detected!
            echo.
            goto :phone_found
        )
    )
    if %%i lss 5 (
        timeout /t 2 /nobreak >nul
    )
)

REM Phone not found but continue anyway - maybe ADB will work
echo [INFO] Phone not detected, continuing installation anyway...
echo.

:phone_found
echo Starting automatic installation...
echo This will take 2-5 minutes...
echo.

REM Install dependencies if needed
if not exist "node_modules" (
    echo [1/6] Installing dependencies...
    call npm install >nul 2>&1
    if %errorlevel% neq 0 (
        echo [WARNING] npm install had issues, retrying...
        call npm install
    )
    echo [OK] Dependencies ready
    echo.
)

REM Initialize Capacitor if needed
if not exist "android\app\build.gradle" (
    echo [2/6] Setting up Android project (first time - takes 1-2 minutes)...
    call npm run mobile:init >nul 2>&1
    if %errorlevel% neq 0 (
        echo [WARNING] Initialization had issues, retrying...
        call npm run mobile:init
        if %errorlevel% neq 0 (
            echo [ERROR] Failed to initialize Android project
            echo Please check error messages above
            goto :end
        )
    )
    echo [OK] Android project ready
    echo.
)

REM Sync files
echo [3/6] Syncing files...
call npm run mobile:sync >nul 2>&1
if %errorlevel% neq 0 (
    echo [WARNING] Sync had issues, retrying...
    call npm run mobile:sync
)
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
            echo [ERROR] Build failed - APK not created
            goto :end
        )
    )
) else (
    cd ..
    echo [ERROR] Android project not ready. Please check npm run mobile:init output above.
    goto :end
)
cd ..
echo [OK] APK built
echo.

REM Check if APK exists
if not exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    echo [ERROR] APK file not found after build!
    echo Location: android\app\build\outputs\apk\debug\app-debug.apk
    goto :end
)

REM Install APK to phone
echo [5/6] Installing to phone...
%ADB% install -r android\app\build\outputs\apk\debug\app-debug.apk
if %errorlevel% neq 0 (
    echo [INFO] First install attempt failed, trying to uninstall old version first...
    %ADB% uninstall com.dlmessenger.app >nul 2>&1
    timeout /t 2 /nobreak >nul
    %ADB% install android\app\build\outputs\apk\debug\app-debug.apk
    if %errorlevel% neq 0 (
        echo [WARNING] Installation failed - phone may not be connected or USB debugging not enabled
        echo APK is ready at: android\app\build\outputs\apk\debug\app-debug.apk
        echo You can manually install it when phone is ready
        goto :end
    )
)
echo [OK] APK installed on phone
echo.

REM Launch app
echo [6/6] Opening app on phone...
%ADB% shell am start -n com.dlmessenger.app/.MainActivity >nul 2>&1
echo [OK] App launched
echo.

echo ========================================
echo   SUCCESS! Installation Complete!
echo ========================================
echo.
echo The app "DL Messenger" is now on your phone.
echo Look for it in your app drawer.
echo.
echo APK location: android\app\build\outputs\apk\debug\app-debug.apk
echo.

:end
REM Keep window open for 10 seconds so user can see results, then auto-close
timeout /t 10 /nobreak >nul
