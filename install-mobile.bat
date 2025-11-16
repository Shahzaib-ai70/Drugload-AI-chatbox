@echo off
setlocal enabledelayedexpansion
title DL Messenger - Mobile APK Installer

echo ========================================
echo   DL Messenger - Mobile APK Installer
echo ========================================
echo.
echo Checking system...
echo.

REM Check if ADB is available - try current directory first
set ADB_PATH=
if exist "adb.exe" (
    set ADB_PATH=.\adb.exe
) else if exist "platform-tools\adb.exe" (
    set ADB_PATH=.\platform-tools\adb.exe
) else (
    where adb >nul 2>&1
    if %errorlevel% equ 0 (
        set ADB_PATH=adb
    )
)

if "%ADB_PATH%"=="" (
    echo [ERROR] ADB (Android Debug Bridge) not found!
    echo.
    echo Please do one of the following:
    echo 1. Download Platform Tools from: https://developer.android.com/studio/releases/platform-tools
    echo 2. Extract adb.exe to this folder, OR
    echo 3. Extract to platform-tools folder, OR
    echo 4. Add to system PATH
    echo.
    echo Download link: https://dl.google.com/android/repository/platform-tools-latest-windows.zip
    echo.
    pause
    exit /b 1
)

echo [OK] ADB found at: %ADB_PATH%
echo.

echo [1/5] Checking for connected devices...
echo.
%ADB_PATH% devices
echo.

REM Wait a moment for device detection
timeout /t 2 /nobreak >nul

REM Check if device is connected
%ADB_PATH% devices | findstr "device$" >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] No Android device connected or not authorized!
    echo.
    echo Please check:
    echo 1. USB cable is connected
    echo 2. USB Debugging is enabled on your device
    echo    - Settings ^> About Phone ^> Tap Build Number 7 times
    echo    - Settings ^> Developer Options ^> USB Debugging [ON]
    echo 3. Allow USB debugging when prompted on your device
    echo 4. Try a different USB port or cable
    echo.
    echo Checking again in 3 seconds...
    timeout /t 3 /nobreak >nul
    %ADB_PATH% devices | findstr "device$" >nul 2>&1
    if %errorlevel% neq 0 (
        echo.
        echo Still no device found. Please check above steps and try again.
        echo.
        pause
        exit /b 1
    )
)

echo [SUCCESS] Device connected!
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo [INFO] Installing dependencies first...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to install dependencies
        echo Please run: npm install
        pause
        exit /b 1
    )
    echo.
)

REM Check if Capacitor is initialized
if not exist "android\app\build.gradle" (
    echo [2/5] Initializing Capacitor for Android (first time setup)...
    echo This may take a few minutes...
    call npm run mobile:init
    if %errorlevel% neq 0 (
        echo [ERROR] Failed to initialize Capacitor
        echo Please check if npm packages are installed correctly
        pause
        exit /b 1
    )
    echo.
)

echo [2/5] Syncing web files to Android project...
call npm run mobile:sync
if %errorlevel% neq 0 (
    echo [ERROR] Failed to sync files
    echo Trying to reinitialize...
    call npm run mobile:init
    call npm run mobile:sync
    if %errorlevel% neq 0 (
        echo [ERROR] Still failed. Please check your setup.
        pause
        exit /b 1
    )
)
echo.

echo [3/5] Building debug APK...
echo This may take 1-3 minutes on first build...
echo.
cd android
if exist "gradlew.bat" (
    call gradlew.bat assembleDebug
) else (
    echo [ERROR] Gradle wrapper not found!
    echo Trying to initialize...
    cd ..
    call npm run mobile:init
    cd android
    if exist "gradlew.bat" (
        call gradlew.bat assembleDebug
    ) else (
        echo [ERROR] Failed to find or create Gradle wrapper
        cd ..
        pause
        exit /b 1
    )
)
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to build APK
    echo.
    echo Common issues:
    echo 1. Android SDK not installed - Install Android Studio
    echo 2. ANDROID_HOME not set - Set environment variable
    echo 3. Insufficient permissions - Run as Administrator
    echo.
    cd ..
    pause
    exit /b 1
)
cd ..
echo [OK] APK built successfully!
echo.

echo [4/5] Installing APK to connected device...
echo.

REM Check if APK file exists
if not exist "android\app\build\outputs\apk\debug\app-debug.apk" (
    echo [ERROR] APK file not found!
    echo Expected location: android\app\build\outputs\apk\debug\app-debug.apk
    echo.
    echo The build may have failed. Check the build output above.
    pause
    exit /b 1
)

%ADB_PATH% install -r android\app\build\outputs\apk\debug\app-debug.apk
if %errorlevel% neq 0 (
    echo.
    echo [WARNING] Installation failed. Trying to uninstall existing app first...
    %ADB_PATH% uninstall com.dlmessenger.app >nul 2>&1
    timeout /t 1 /nobreak >nul
    echo Retrying installation...
    %ADB_PATH% install android\app\build\outputs\apk\debug\app-debug.apk
    if %errorlevel% neq 0 (
        echo.
        echo [ERROR] Failed to install APK
        echo.
        echo Possible reasons:
        echo 1. Device storage full
        echo 2. USB connection lost
        echo 3. Unknown sources not enabled (for some devices)
        echo.
        echo Try manually:
        echo   %ADB_PATH% install -r android\app\build\outputs\apk\debug\app-debug.apk
        echo.
        pause
        exit /b 1
    )
)
echo [OK] APK installed successfully!
echo.

echo [5/5] Launching app on device...
%ADB_PATH% shell am start -n com.dlmessenger.app/.MainActivity
if %errorlevel% neq 0 (
    echo [INFO] Could not launch app automatically
    echo Please launch "DL Messenger" manually on your device
) else (
    echo [OK] App launched successfully!
)
echo.
echo ========================================
echo   Installation Complete!
echo ========================================
echo.
echo The app "DL Messenger" is now installed on your device.
echo You can find it in your app drawer.
echo.
echo APK Location: android\app\build\outputs\apk\debug\app-debug.apk
echo.
echo Press any key to exit...
pause >nul

