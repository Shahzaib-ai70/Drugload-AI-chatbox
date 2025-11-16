# WhatsApp Multi-Account Manager

A beautiful and professional web application for managing multiple WhatsApp accounts with QR code authentication.

## Features

- ✅ Add multiple WhatsApp accounts
- ✅ QR code scanning for account authentication
- ✅ View all chats from connected accounts
- ✅ Send and receive messages in real-time
- ✅ Beautiful, modern UI with WhatsApp-inspired design
- ✅ Responsive design

## Installation

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

3. Open your browser and navigate to:
```
http://localhost:8080
```

**Or use the batch file:**
- Double-click `start-server.bat` to start the server easily

## Usage

1. Click "Add Account" to add a new WhatsApp account
2. Click "Scan QR" in the popup to view the QR code
3. Scan the QR code with your WhatsApp mobile app
4. Once connected, all your chats will be displayed
5. Click on any chat to open and start messaging

## Technologies Used

- **Backend**: Node.js, Express
- **WhatsApp Integration**: whatsapp-web.js
- **Real-time Communication**: Socket.io
- **Frontend**: HTML, CSS, JavaScript
- **QR Code Generation**: qrcode

## Notes

- Each account session is stored locally using LocalAuth
- The application runs WhatsApp Web in headless mode
- Make sure you have a stable internet connection
- First-time connection may take a few moments

## License

ISC

