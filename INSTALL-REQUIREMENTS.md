# 📦 How to Install ADB and Java

## Quick Guide - Install These 2 Things:

---

## 1️⃣ Install Java JDK (Required for Building APK)

### Option A: Download Java JDK (Easiest)
1. Go to: https://adoptium.net/
2. Click **"Latest LTS Release"** (JDK 17 or JDK 11)
3. Select:
   - **Version**: JDK 17 (LTS) or JDK 11 (LTS)
   - **Operating System**: Windows
   - **Architecture**: x64
   - **Package Type**: JDK
4. Click **"Download JDK"**
5. Run the installer (`.msi` file)
6. **IMPORTANT**: During installation, check **"Add to PATH"** or **"Set JAVA_HOME variable"**
7. Click Next → Install → Finish
8. **Restart** your computer (or restart terminal)

### Option B: Install Android Studio (Includes Both Java + ADB)
1. Go to: https://developer.android.com/studio
2. Click **"Download Android Studio"**
3. Run the installer (`.exe` file)
4. Follow the installation wizard
5. This installs both Java and ADB automatically!

---

## 2️⃣ Install ADB (Android Debug Bridge)

### Option A: Extract from ZIP (Easiest - You Already Have It!)
1. You already have `platform-tools-latest-windows.zip` open
2. Extract these files to: `D:\DR chat box`
   - `adb.exe`
   - `AdbWinApi.dll`
   - `AdbWinUsbApi.dll`
3. That's it! Done!

### Option B: Add to System PATH (For Global Access)
1. Extract `platform-tools` folder from the zip
2. Copy the `platform-tools` folder to `C:\Android\platform-tools`
3. Add to PATH:
   - Press `Win + R`, type `sysdm.cpl`, press Enter
   - Go to **"Advanced"** tab
   - Click **"Environment Variables"**
   - Under **"System variables"**, find **"Path"** and click **"Edit"**
   - Click **"New"** and add: `C:\Android\platform-tools`
   - Click OK on all windows
   - **Restart** your computer (or restart terminal)

### Option C: Install Android Studio (Includes ADB)
- If you installed Android Studio in Option 1B, ADB is already included!
- Location: `C:\Users\YourName\AppData\Local\Android\Sdk\platform-tools\adb.exe`

---

## ✅ After Installation - Verify:

### Check Java:
```powershell
java -version
```
Should show: `openjdk version "17"` or similar

### Check ADB:
```powershell
adb version
```
Should show: `Android Debug Bridge version 1.0.xx`

### Check Phone:
```powershell
adb devices
```
Should show your connected phone

---

## 🚀 Then Run Installation:

After installing both, run:
```
INSTALL-MOBILE.bat
```

---

## 📝 Summary:

**Easiest Method:**
1. Install **Android Studio** (includes both Java + ADB)
2. OR:
   - Install **Java JDK** from adoptium.net
   - Extract **ADB** from your zip file to this folder

**Quick Method:**
- Extract `adb.exe` from zip to `D:\DR chat box`
- Install Java JDK from adoptium.net
- Run `INSTALL-MOBILE.bat`

---

## ❓ Need Help?

If installation fails:
1. Make sure you **restarted** after installing
2. Run `java -version` in a NEW terminal window
3. Run `adb version` in a NEW terminal window
4. Make sure phone is connected and USB debugging is enabled




