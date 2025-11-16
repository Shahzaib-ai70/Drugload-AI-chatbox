# 📱 Install APK Directly to Connected Mobile Device

This guide shows how to build and install the APK directly to your Android device connected via USB.

---

## 🔧 Prerequisites

1. **Android Device Connected via USB**
2. **USB Debugging Enabled:**
   - Go to **Settings** → **About Phone**
   - Tap **Build Number** 7 times to enable Developer Options
   - Go to **Settings** → **Developer Options**
   - Enable **USB Debugging**
3. **ADB (Android Debug Bridge) Installed:**
   - Option 1: Install Android SDK Platform Tools
   - Option 2: Use the automated script (handles ADB setup)

---

## 🚀 Quick Installation (Automated)

### Windows:
1. Connect your Android device via USB
2. Allow USB debugging when prompted on device
3. Double-click: **`install-mobile.bat`**
4. Wait for build and installation to complete
5. App will launch automatically on your device!

### Mac/Linux:
1. Connect your Android device via USB
2. Allow USB debugging when prompted on device
3. Make script executable:
   ```bash
   chmod +x build-and-install-mobile.sh
   ```
4. Run:
   ```bash
   ./build-and-install-mobile.sh
   ```
5. Wait for build and installation to complete

---

## 📋 Manual Installation Steps

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Check Connected Device
```bash
adb devices
```
You should see your device listed. If not:
- Enable USB Debugging on your device
- Allow USB debugging when prompted
- Try `adb devices` again

### Step 3: Initialize Android Project (First Time Only)
```bash
npm run mobile:init
```

### Step 4: Sync Web Files
```bash
npm run mobile:sync
```

### Step 5: Build Debug APK
```bash
npm run mobile:build-debug
```
Or manually:
```bash
cd android
./gradlew assembleDebug    # Mac/Linux
gradlew.bat assembleDebug  # Windows
cd ..
```

### Step 6: Install APK to Device
```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

### Step 7: Launch App (Optional)
```bash
npm run mobile:launch
```
Or manually:
```bash
adb shell am start -n com.dlmessenger.app/.MainActivity
```

---

## 🔍 Troubleshooting

### "ADB not found" Error

**Windows:**
1. Download Android Platform Tools: https://developer.android.com/studio/releases/platform-tools
2. Extract to a folder (e.g., `C:\platform-tools`)
3. Add to PATH:
   - Right-click **This PC** → **Properties**
   - **Advanced System Settings** → **Environment Variables**
   - Add `C:\platform-tools` to Path
4. Or place `adb.exe` in this project folder

**Mac:**
```bash
brew install android-platform-tools
```

**Linux:**
```bash
sudo apt-get install android-tools-adb
```

### "No device connected" Error

1. Check USB connection (try different USB cable/port)
2. Enable USB Debugging:
   - Settings → Developer Options → USB Debugging ✓
3. Allow USB debugging when device prompts
4. Run `adb devices` to verify connection
5. If device shows as "unauthorized":
   - Revoke USB debugging authorizations in Developer Options
   - Unplug and replug USB
   - Allow when prompted

### "Build Failed" Error

1. Make sure Android SDK is installed
2. Set `ANDROID_HOME` environment variable:
   - Windows: `setx ANDROID_HOME "C:\Users\YourName\AppData\Local\Android\Sdk"`
   - Mac/Linux: `export ANDROID_HOME=/Users/YourName/Library/Android/sdk`
3. Open Android Studio once to download required SDKs
4. Try: `cd android && ./gradlew clean && ./gradlew assembleDebug`

### "Install Failed" Error

1. Uninstall existing app from device first:
   ```bash
   adb uninstall com.dlmessenger.app
   ```
2. Try installing again:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```
3. Make sure device has enough storage space
4. Check if device allows installation from unknown sources (if needed)

---

## 📱 One-Command Installation

After initial setup, you can install in one command:

```bash
npm run mobile:install
```

This will:
1. Sync web files
2. Build debug APK
3. Install to connected device

---

## ✅ Quick Command Reference

| Command | Description |
|---------|-------------|
| `npm run mobile:check-device` | Check if device is connected |
| `npm run mobile:sync` | Sync web files to Android project |
| `npm run mobile:build-debug` | Build debug APK |
| `npm run mobile:install` | Build and install APK |
| `npm run mobile:launch` | Launch app on device |
| `adb devices` | List connected devices |
| `adb install -r app.apk` | Install APK (replace app.apk) |

---

## 📍 APK Locations

After building, APK files are located at:

- **Debug APK:** `android/app/build/outputs/apk/debug/app-debug.apk`
- **Release APK:** `android/app/build/outputs/apk/release/app-release.apk`

You can manually copy these to your device and install via file manager, or use ADB to install.

---

## 🎯 Summary

**Easiest Method:**
1. Connect Android device via USB
2. Enable USB Debugging
3. Run `install-mobile.bat` (Windows) or `./build-and-install-mobile.sh` (Mac/Linux)
4. Done! App installed and running on device

**For Updates:**
- Just run the install script again - it will rebuild and reinstall
- Or use: `npm run mobile:install`

---

**Need Help?** Check `BUILD_INSTRUCTIONS.md` for more details.














