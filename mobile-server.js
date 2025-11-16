/**
 * Mobile-optimized server for Capacitor Android app
 * This version is adapted for mobile devices
 */

const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

// Import translation function from server.js
// For mobile, we'll keep the same translation logic
async function translateText(text, targetLang, sourceLang = 'auto') {
  try {
    const translateLib = require('@vitalets/google-translate-api');
    const result = await translateLib(text, { 
      to: targetLang,
      from: sourceLang !== 'auto' ? sourceLang : undefined
    });
    return result.text;
  } catch (error) {
    console.error('Translation library error:', error.message);
    return text; // Return original if translation fails
  }
}

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

// Mobile-optimized settings
const PORT = 3000; // Use a different port for mobile

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static('public'));

// WhatsApp clients storage
const clients = new Map();

// Store account data
const accounts = new Map();

function createClient(accountId) {
  const client = new Client({
    authStrategy: new LocalAuth({
      clientId: `account-${accountId}`
    }),
    puppeteer: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--disable-gpu'
      ]
    }
  });

  client.on('qr', async (qr) => {
    try {
      const qrCode = await qrcode.toDataURL(qr);
      clients.set(accountId, { client, qrCode, status: 'connecting' });
      io.emit('qr', { accountId, qrCode });
    } catch (error) {
      console.error('Error generating QR code:', error);
    }
  });

  client.on('ready', () => {
    console.log(`Client ${accountId} is ready!`);
    const clientData = clients.get(accountId);
    if (clientData) {
      clientData.status = 'ready';
      clientData.qrCode = null;
    }
    io.emit('client-ready', { accountId });
    updateAccountStatus(accountId, 'ready');
  });

  client.on('authenticated', () => {
    console.log(`Client ${accountId} authenticated!`);
    updateAccountStatus(accountId, 'connecting');
  });

  client.on('auth_failure', (msg) => {
    console.error(`Client ${accountId} authentication failure:`, msg);
    updateAccountStatus(accountId, 'not-connected');
    io.emit('auth-failure', { accountId, message: msg });
  });

  client.on('disconnected', (reason) => {
    console.log(`Client ${accountId} disconnected:`, reason);
    updateAccountStatus(accountId, 'not-connected');
    clients.delete(accountId);
    io.emit('client-disconnected', { accountId, reason });
  });

  client.on('message', async (msg) => {
    const chat = await msg.getChat();
    const contact = await msg.getContact();
    const accountId = getAccountIdFromClient(client);
    
    if (accountId) {
      io.emit('new-message', {
        accountId,
        chatId: chat.id._serialized,
        message: {
          id: msg.id._serialized,
          body: msg.body,
          from: msg.from,
          to: msg.to,
          timestamp: msg.timestamp,
          hasMedia: msg.hasMedia,
          type: msg.type
        },
        chatName: chat.name,
        contactName: contact.pushname || contact.number
      });
    }
  });

  return client;
}

function getAccountIdFromClient(client) {
  for (const [accountId, data] of clients.entries()) {
    if (data.client === client) {
      return accountId;
    }
  }
  return null;
}

function updateAccountStatus(accountId, status) {
  const account = accounts.get(accountId);
  if (account) {
    account.status = status;
    io.emit('account-status-update', { accountId, status });
  }
}

// API Routes (same as main server.js but optimized for mobile)
app.get('/api/accounts', (req, res) => {
  const accountsList = Array.from(accounts.values());
  res.json({ success: true, accounts: accountsList });
});

app.post('/api/accounts', async (req, res) => {
  const accountId = uuidv4();
  const account = {
    id: accountId,
    name: req.body.name || `Account ${accounts.size + 1}`,
    phone: null,
    status: 'connecting',
    createdAt: new Date().toISOString()
  };

  accounts.set(accountId, account);
  const client = createClient(accountId);
  client.initialize();

  res.json({ success: true, accountId });
});

app.get('/api/accounts/:accountId/chats', async (req, res) => {
  const { accountId } = req.params;
  const clientData = clients.get(accountId);
  
  if (!clientData || !clientData.client) {
    return res.json({ success: false, error: 'Client not found' });
  }

  try {
    const chats = await clientData.client.getChats();
    const chatsData = await Promise.all(chats.slice(0, 100).map(async (chat) => {
      const contact = await chat.getContact();
      const messages = await chat.fetchMessages({ limit: 1 });
      const lastMessage = messages.length > 0 ? {
        body: messages[0].body,
        timestamp: messages[0].timestamp
      } : null;

      return {
        id: chat.id._serialized,
        name: chat.name,
        isGroup: chat.isGroup,
        unreadCount: chat.unreadCount,
        lastMessage: lastMessage,
        isOnline: !chat.isGroup ? contact.isOnline : false,
        profilePicUrl: contact.profilePicUrl || null
      };
    }));

    res.json({ success: true, chats: chatsData });
  } catch (error) {
    console.error('Error fetching chats:', error);
    res.json({ success: false, error: error.message });
  }
});

app.get('/api/accounts/:accountId/chats/:chatId/messages', async (req, res) => {
  const { accountId, chatId } = req.params;
  const clientData = clients.get(accountId);
  
  if (!clientData || !clientData.client) {
    return res.json({ success: false, error: 'Client not found' });
  }

  try {
    const chat = await clientData.client.getChatById(chatId);
    await chat.sendSeen();
    const messages = await chat.fetchMessages({ limit: 100 });
    
    const messagesData = await Promise.all(messages.map(async (msg) => {
      const contact = await msg.getContact();
      let mediaData = null;
      
      if (msg.hasMedia) {
        try {
          const media = await msg.downloadMedia();
          mediaData = {
            mimetype: media.mimetype,
            data: media.data,
            filename: media.filename
          };
        } catch (error) {
          console.error('Error downloading media:', error);
        }
      }

      return {
        id: msg.id._serialized,
        body: msg.body,
        from: msg.from,
        to: msg.to,
        timestamp: msg.timestamp,
        hasMedia: msg.hasMedia,
        media: mediaData,
        type: msg.type,
        isForwarded: msg.isForwarded,
        contactName: contact.pushname || contact.number
      };
    }));

    res.json({ success: true, messages: messagesData });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.json({ success: false, error: error.message });
  }
});

app.post('/api/accounts/:accountId/chats/:chatId/messages', async (req, res) => {
  const { accountId, chatId } = req.params;
  const { message, translatedMessage } = req.body;
  const clientData = clients.get(accountId);
  
  if (!clientData || !clientData.client) {
    return res.json({ success: false, error: 'Client not found' });
  }

  try {
    const chat = await clientData.client.getChatById(chatId);
    const finalMessage = translatedMessage || message;
    await chat.sendMessage(finalMessage);
    res.json({ success: true });
  } catch (error) {
    console.error('Error sending message:', error);
    res.json({ success: false, error: error.message });
  }
});

// Socket.IO connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`========================================`);
  console.log(`📱 Mobile Server running on port ${PORT}`);
  console.log(`🌐 Open at: http://localhost:${PORT}`);
  console.log(`========================================`);
});














