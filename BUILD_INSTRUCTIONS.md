# 📦 Build Instructions for Desktop & Mobile Apps

This guide explains how to build the **Desktop** (Windows/Mac/Linux) and **Mobile APK** versions of DL Messenger.

---

## 🖥️ Desktop Application (Electron)

### Prerequisites
- Node.js 16+ installed
- npm installed

### Installation

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Run Desktop App (Development):**
   ```bash
   npm run electron-dev
   ```
   This will start the app with developer tools enabled.

3. **Run Desktop App (Production):**
   ```bash
   npm run electron
   ```

### Building Desktop Executables

#### Windows
```bash
npm run build-desktop-win
```
This creates:
- `dist/DL Messenger Setup.exe` (Installer)
- `dist/DL Messenger Portable.exe` (Portable version)

#### macOS
```bash
npm run build-desktop-mac
```
This creates:
- `dist/DL Messenger.dmg` (macOS installer)
- `dist/DL Messenger.zip` (Archive)

#### Linux
```bash
npm run build-desktop-linux
```
This creates:
- `dist/DL Messenger.AppImage` (AppImage - universal)
- `dist/DL Messenger.deb` (Debian/Ubuntu package)

#### All Platforms
```bash
npm run build-desktop
```
Builds for the current platform.

### Output Location
All built files will be in the `dist/` folder.

---

## 📱 Mobile APK (Android)

### Prerequisites
- Node.js 16+ installed
- Android Studio installed
- Java JDK 11+ installed
- Android SDK installed
- Environment variables set:
  - `ANDROID_HOME` or `ANDROID_SDK_ROOT` pointing to Android SDK
  - `JAVA_HOME` pointing to JDK

### Step-by-Step Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Initialize Capacitor for Android:**
   ```bash
   npm run mobile:init
   ```
   This creates the `android/` folder.

3. **Sync Web Assets:**
   ```bash
   npm run mobile:sync
   ```
   This copies your web files to the Android project.

4. **Open in Android Studio:**
   ```bash
   npm run mobile:open
   ```
   This opens the project in Android Studio.

5. **Build APK in Android Studio:**
   - Open Android Studio
   - Wait for Gradle sync to complete
   - Go to **Build** → **Build Bundle(s) / APK(s)** → **Build APK(s)**
   - Wait for build to complete
   - Click "locate" link to find the APK
   - APK location: `android/app/build/outputs/apk/release/app-release.apk`

### Command Line Build (Alternative)

```bash
npm run mobile:build-apk
```

This builds the APK from command line. The APK will be at:
`android/app/build/outputs/apk/release/app-release.apk`

### Debug APK vs Release APK

- **Debug APK:** For testing (unsigned, larger size)
  - Location: `android/app/build/outputs/apk/debug/app-debug.apk`
  - Build: `cd android && ./gradlew assembleDebug`

- **Release APK:** For distribution (needs signing)
  - Location: `android/app/build/outputs/apk/release/app-release.apk`
  - Build: `cd android && ./gradlew assembleRelease`
  - **Note:** Release APK requires signing. Configure in `capacitor.config.json` or Android Studio.

### Signing APK for Release

For Google Play Store distribution, you need to sign your APK:

1. Generate keystore:
   ```bash
   keytool -genkey -v -keystore dl-messenger-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias dl-messenger
   ```

2. Update `capacitor.config.json` with keystore path and passwords.

3. Or sign manually using Android Studio: **Build** → **Generate Signed Bundle / APK**

---

## 🔧 Troubleshooting

### Desktop Build Issues

**Error: "electron not found"**
- Run: `npm install` to install dependencies

**Build fails on Windows**
- Make sure you have Visual Studio Build Tools installed
- Or install: `npm install --global windows-build-tools`

**Build fails on Mac**
- Make sure Xcode Command Line Tools are installed: `xcode-select --install`

### Mobile Build Issues

**Error: "ANDROID_HOME not set"**
- Set environment variable:
  - Windows: `setx ANDROID_HOME "C:\Users\YourName\AppData\Local\Android\Sdk"`
  - Mac/Linux: `export ANDROID_HOME=/Users/YourName/Library/Android/sdk`

**Error: "Gradle sync failed"**
- Open Android Studio and let it sync automatically
- Or run: `cd android && ./gradlew clean`

**APK won't install on device**
- Enable "Unknown Sources" in Android settings
- Make sure you're installing a signed APK (debug APK should work)

**App crashes on mobile**
- Check Android logcat: `adb logcat`
- Make sure mobile server is running or update API endpoints

---

## 📝 Notes

1. **Desktop Version:**
   - Includes the Node.js server bundled
   - Starts server automatically when app opens
   - Works offline once WhatsApp accounts are connected

2. **Mobile Version:**
   - Uses Capacitor to wrap web app
   - Requires the mobile server to run (`mobile-server.js`)
   - For production, you may need to host the server or use a different approach

3. **Server Configuration:**
   - Desktop: Uses `server.js` (port 8002)
   - Mobile: Uses `mobile-server.js` (port 3000)
   - Update API endpoints in `public/app.js` if needed

4. **Assets:**
   - Create `assets/` folder with app icons:
     - `icon.ico` (Windows)
     - `icon.icns` (macOS)
     - `icon.png` (Linux/Android)
   - Minimum sizes: 512x512px

---

## ✅ Quick Checklist

### Desktop:
- [ ] `npm install` completed
- [ ] `npm run electron` works
- [ ] Build command executes successfully
- [ ] Executable is in `dist/` folder

### Mobile:
- [ ] Android Studio installed
- [ ] `ANDROID_HOME` environment variable set
- [ ] `npm run mobile:init` completed
- [ ] `npm run mobile:sync` completed
- [ ] Project opens in Android Studio
- [ ] APK builds successfully
- [ ] APK installs on Android device

---

## 🚀 Distribution

### Desktop:
- **Windows:** Share the `.exe` file (Installer or Portable)
- **macOS:** Share the `.dmg` file
- **Linux:** Share the `.AppImage` or `.deb` file

### Mobile:
- Share the APK file
- Or upload to Google Play Store (requires signing and Play Console account)

---

For more help, check:
- [Electron Documentation](https://www.electronjs.org/docs)
- [Capacitor Documentation](https://capacitorjs.com/docs)














