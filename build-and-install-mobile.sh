#!/bin/bash

echo "========================================"
echo "  DL Messenger - Mobile APK Installer"
echo "========================================"
echo ""

# Check if ADB is available
if ! command -v adb &> /dev/null; then
    echo "[ERROR] ADB (Android Debug Bridge) not found!"
    echo ""
    echo "Please install Android SDK Platform Tools:"
    echo "  macOS: brew install android-platform-tools"
    echo "  Linux: sudo apt-get install android-tools-adb"
    echo "  Or download from: https://developer.android.com/studio/releases/platform-tools"
    echo ""
    exit 1
fi

echo "[1/5] Checking for connected devices..."
adb devices
echo ""

# Check if device is connected
if ! adb devices | grep -q "device$"; then
    echo "[ERROR] No Android device connected!"
    echo ""
    echo "Please:"
    echo "1. Connect your Android device via USB"
    echo "2. Enable USB Debugging in Developer Options"
    echo "3. Allow USB debugging on your device when prompted"
    echo "4. Run this script again"
    echo ""
    exit 1
fi

echo "[SUCCESS] Device connected!"
echo ""

# Check if Capacitor is initialized
if [ ! -f "android/app/build.gradle" ]; then
    echo "[2/5] Initializing Capacitor for Android..."
    npm run mobile:init
    if [ $? -ne 0 ]; then
        echo "[ERROR] Failed to initialize Capacitor"
        exit 1
    fi
    echo ""
fi

echo "[2/5] Syncing web files to Android project..."
npm run mobile:sync
if [ $? -ne 0 ]; then
    echo "[ERROR] Failed to sync files"
    exit 1
fi
echo ""

echo "[3/5] Building debug APK..."
cd android
./gradlew assembleDebug
if [ $? -ne 0 ]; then
    echo "[ERROR] Failed to build APK"
    cd ..
    exit 1
fi
cd ..
echo ""

echo "[4/5] Installing APK to connected device..."
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
if [ $? -ne 0 ]; then
    echo "[ERROR] Failed to install APK"
    echo ""
    echo "Try manually:"
    echo "  adb install -r android/app/build/outputs/apk/debug/app-debug.apk"
    echo ""
    exit 1
fi
echo ""

echo "[5/5] Launching app on device..."
adb shell am start -n com.dlmessenger.app/.MainActivity
if [ $? -ne 0 ]; then
    echo "[WARNING] Could not launch app automatically"
    echo "Please launch 'DL Messenger' manually on your device"
fi
echo ""

echo "========================================"
echo "  APK Installed Successfully!"
echo "========================================"
echo ""
echo "The app should now be installed and running on your device."
echo ""














