# 🚀 Quick Start Guide

## Starting the Server

### Option 1: Using Batch File (Easiest)
1. Double-click `start-server.bat`
2. Wait for the message: "🚀 Server running on port 8080"
3. Open your browser to: http://localhost:8080

### Option 2: Using Command Line
```bash
npm start
```
or
```bash
node server.js
```

## Using the Application

1. **Open Browser**: Go to http://localhost:8080
2. **Add Account**: Click the green "Add Account" button
3. **Wait for QR**: The QR code will appear automatically (takes 10-30 seconds)
4. **Scan QR**: Use your WhatsApp mobile app to scan the QR code
5. **Start Chatting**: Once connected, your chats will appear!

## Troubleshooting

### Server Won't Start
- Make sure port 8080 is not in use
- Check if Node.js is installed: `node --version`
- Install dependencies: `npm install`

### QR Code Not Appearing
- Wait 10-30 seconds (WhatsApp Web needs time to initialize)
- Check browser console (F12) for errors
- Try clicking "Reload" button
- Make sure you have internet connection

### Connection Issues
- Refresh the page (F5)
- Restart the server
- Check firewall settings

## Port Information
- **Default Port**: 8080
- **Change Port**: Edit `server.js` line 334: `const PORT = process.env.PORT || 8080;`


