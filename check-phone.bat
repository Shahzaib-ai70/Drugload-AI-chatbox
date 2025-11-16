@echo off
title Check Phone Connection

echo ========================================
echo   Checking Phone Connection
echo ========================================
echo.

REM Find ADB
set ADB=
if exist "adb.exe" set ADB=.\adb.exe
if exist "platform-tools\adb.exe" set ADB=.\platform-tools\adb.exe
if "%ADB%"=="" (
    where adb >nul 2>&1
    if %errorlevel% equ 0 set ADB=adb
)

if "%ADB%"=="" (
    echo [ERROR] ADB not found!
    echo.
    echo Please extract adb.exe from platform-tools.zip to this folder.
    echo.
    pause
    exit /b 1
)

echo ADB found: %ADB%
echo.
echo Checking for connected devices...
echo.

%ADB% devices
echo.

%ADB% devices | findstr "device$" >nul 2>&1
if %errorlevel% equ 0 (
    echo [SUCCESS] Phone is connected and ready!
    echo.
    echo You can now run: install-direct.bat
) else (
    echo [ERROR] No phone detected!
    echo.
    echo Please:
    echo 1. Connect your phone via USB
    echo 2. Enable USB Debugging (Settings ^> Developer Options)
    echo 3. Allow USB debugging when phone asks
    echo 4. Run this check again
)

echo.
pause














