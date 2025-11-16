# 🚀 Quick Build Guide

## Quick Start - Desktop App

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Desktop App (Test)
```bash
npm run electron-dev
```

### 3. Build Desktop Executable

**Windows:**
```bash
npm run build-desktop-win
```
Output: `dist/DL Messenger Setup.exe`

**Mac:**
```bash
npm run build-desktop-mac
```
Output: `dist/DL Messenger.dmg`

**Linux:**
```bash
npm run build-desktop-linux
```
Output: `dist/DL Messenger.AppImage`

---

## Quick Start - Mobile APK

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Android Project
```bash
npm run mobile:init
```

### 3. Sync Web Files
```bash
npm run mobile:sync
```

### 4. Open in Android Studio
```bash
npm run mobile:open
```

### 5. Build APK in Android Studio
- Go to **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
- Wait for build
- APK location: `android/app/build/outputs/apk/debug/app-debug.apk`

---

## Important Notes

1. **Desktop App Icons:**
   - Create `assets/` folder
   - Add `icon.ico` (Windows), `icon.icns` (Mac), `icon.png` (Linux)
   - Minimum size: 512x512px

2. **Mobile Setup:**
   - Android Studio must be installed
   - Android SDK must be installed
   - `ANDROID_HOME` environment variable must be set

3. **For detailed instructions:** See `BUILD_INSTRUCTIONS.md`














