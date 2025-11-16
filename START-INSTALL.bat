@echo off
title DL Messenger - Quick Install Check

echo ========================================
echo   DL Messenger - Installation Ready Check
echo ========================================
echo.

REM Check for ADB
if exist "adb.exe" (
    echo [OK] ADB found
    goto :check_phone
)
if exist "platform-tools\adb.exe" (
    echo [OK] ADB found in platform-tools folder
    goto :check_phone
)

echo [ERROR] ADB not found!
echo.
echo Please extract adb.exe from platform-tools-latest-windows.zip
echo Extract these files to this folder:
echo   - adb.exe
echo   - AdbWinApi.dll
echo   - AdbWinUsbApi.dll
echo.
echo Then run this script again.
echo.
pause
exit /b 1

:check_phone
echo [OK] Checking for connected phone...
echo.

REM Find ADB path
set ADB=
if exist "adb.exe" set ADB=.\adb.exe
if exist "platform-tools\adb.exe" set ADB=.\platform-tools\adb.exe

%ADB% devices
echo.

%ADB% devices | findstr "device$" >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Phone not detected!
    echo.
    echo Please:
    echo 1. Connect phone via USB
    echo 2. Enable USB Debugging
    echo 3. Allow USB debugging when phone asks
    echo.
    echo Then run install-direct.bat
    pause
    exit /b 1
)

echo [OK] Phone is connected!
echo.
echo ========================================
echo   Ready to Install!
echo ========================================
echo.
echo Starting installation now...
echo.
timeout /t 2 /nobreak >nul

REM Run the install script
call install-direct.bat














