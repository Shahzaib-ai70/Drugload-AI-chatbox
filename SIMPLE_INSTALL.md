# 📱 Simple Direct Install Guide

## Step 1: Extract ADB
1. You already have `platform-tools-latest-windows.zip` open
2. Extract `adb.exe` and these files to the project folder (`D:\DR chat box`):
   - `adb.exe`
   - `AdbWinApi.dll`
   - `AdbWinUsbApi.dll`

Or extract the entire `platform-tools` folder to the project.

## Step 2: Connect Your Phone
1. Connect phone via USB
2. Enable USB Debugging:
   - Settings → About Phone → Tap "Build Number" 7 times
   - Settings → Developer Options → USB Debugging [ON]
3. Allow USB debugging when phone asks

## Step 3: Check Connection (Optional)
Double-click: **`check-phone.bat`**
- Should show your phone connected
- If not, check USB cable/port and try again

## Step 4: Install Directly
Double-click: **`install-direct.bat`**
- Automatically detects phone
- Builds APK
- Installs to phone
- Opens app

**That's it!** Takes 2-5 minutes.

---

## What Each File Does:

- **`install-direct.bat`** - Simple automatic installer (USE THIS)
- **`check-phone.bat`** - Just checks if phone is connected
- **`install-mobile.bat`** - Original detailed installer

---

## Quick Fixes:

**Script closes immediately:**
- Make sure `adb.exe` is in the same folder as the script

**Phone not detected:**
- Try different USB cable
- Try different USB port
- Enable "Transfer files" mode on phone (not charge only)
- Revoke USB debugging in Developer Options, then reconnect

**Build fails:**
- Make sure you ran `npm install` first
- Or run `install-direct.bat` - it installs dependencies automatically

---

**Just run `install-direct.bat` - it does everything automatically!**














