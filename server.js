const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
// Translation function using direct HTTP approach
async function translateText(text, targetLang, sourceLang = 'auto') {
  try {
    // Method 1: Try using the library
    const translateLib = require('@vitalets/google-translate-api');
    const result = await translateLib(text, { 
      to: targetLang,
      from: sourceLang !== 'auto' ? sourceLang : undefined
    });
    return result.text;
  } catch (error) {
    console.error('Translation library error:', error.message);
    
    // Method 2: Fallback to direct HTTP request
    try {
      const https = require('https');
      const querystring = require('querystring');
      
      const postData = querystring.stringify({
        q: text,
        target: targetLang,
        source: sourceLang !== 'auto' ? sourceLang : ''
      });
      
      return new Promise((resolve, reject) => {
        const options = {
          hostname: 'translate.googleapis.com',
          path: '/translate_a/single?client=gtx&sl=' + (sourceLang !== 'auto' ? sourceLang : 'auto') + '&tl=' + targetLang + '&dt=t&q=' + encodeURIComponent(text),
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0'
          }
        };
        
        const req = https.get(options, (res) => {
          let data = '';
          res.on('data', (chunk) => {
            data += chunk;
          });
          res.on('end', () => {
            try {
              const result = JSON.parse(data);
              if (result && result[0] && result[0][0] && result[0][0][0]) {
                resolve(result[0].map(item => item[0]).join(''));
              } else {
                reject(new Error('Invalid translation response'));
              }
            } catch (e) {
              reject(e);
            }
          });
        });
        
        req.on('error', (e) => {
          reject(e);
        });
        
        req.setTimeout(5000, () => {
          req.destroy();
          reject(new Error('Translation timeout'));
        });
      });
    } catch (httpError) {
      console.error('HTTP translation error:', httpError);
      throw httpError;
    }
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

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Store active WhatsApp clients
const clients = new Map();

// Ensure sessions directory exists
const sessionsDir = path.join(__dirname, '.wwebjs_auth');
if (!fs.existsSync(sessionsDir)) {
  fs.mkdirSync(sessionsDir, { recursive: true });
}

// Load existing sessions on startup
function loadExistingSessions() {
  try {
    if (!fs.existsSync(sessionsDir)) {
      console.log('No sessions directory found, skipping session load');
      return;
    }
    
    const sessionFolders = fs.readdirSync(sessionsDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => dirent.name);
    
    console.log(`Found ${sessionFolders.length} existing session(s)`);
    
    // Load each session
    sessionFolders.forEach((accountId) => {
      console.log(`[${accountId}] Loading existing session...`);
      try {
        const client = createClient(accountId);
        let qrCode = null;
        let isReady = false;
        
        const accountData = {
          client,
          accountId,
          qrCode,
          isReady: false,
          chats: [],
          phoneNumber: null,
          profilePicUrl: null,
          name: null
        };
        
        clients.set(accountId, accountData);
        
        // Set up event handlers
        client.on('qr', async (qr) => {
          try {
            qrCode = await qrcode.toDataURL(qr);
            accountData.qrCode = qrCode;
            io.emit('qr-code', { accountId, qrCode });
          } catch (err) {
            console.error(`[${accountId}] Error generating QR code:`, err);
          }
        });
        
        client.on('ready', async () => {
          console.log(`[${accountId}] ✅ Session loaded and ready!`);
          accountData.isReady = true;
          
          try {
            const info = client.info;
            accountData.phoneNumber = info.wid.user || info.pushname || 'Unknown';
            accountData.name = info.pushname || info.wid.user || 'Unknown';
            
            try {
              const profilePic = await client.getProfilePicUrl(info.wid._serialized || info.wid);
              accountData.profilePicUrl = profilePic;
            } catch (picError) {
              accountData.profilePicUrl = null;
            }
            
            io.emit('account-ready', {
              accountId,
              phoneNumber: accountData.phoneNumber,
              name: accountData.name,
              profilePicUrl: accountData.profilePicUrl
            });
          } catch (error) {
            console.error(`[${accountId}] Error getting profile info:`, error);
            io.emit('account-ready', { accountId });
          }
        });
        
        client.on('authenticated', () => {
          console.log(`[${accountId}] ✅ Session authenticated`);
          io.emit('account-authenticated', { accountId });
        });
        
        client.on('auth_failure', (msg) => {
          console.error(`[${accountId}] ❌ Authentication failure:`, msg);
          io.emit('account-error', { accountId, error: msg });
          clients.delete(accountId);
        });
        
        client.on('disconnected', (reason) => {
          console.log(`[${accountId}] ⚠️ Client disconnected:`, reason);
          io.emit('account-disconnected', { accountId, reason });
          clients.delete(accountId);
        });
        
        client.on('message_create', async (message) => {
          try {
            const chat = await message.getChat();
            const chatId = chat.id._serialized;
            
            io.emit('new-message', {
              accountId: accountId,
              chatId: chatId,
              message: {
                id: message.id._serialized,
                body: message.body || '',
                from: message.from,
                fromMe: message.fromMe,
                timestamp: message.timestamp
              }
            });
          } catch (error) {
            console.error(`[${accountId}] Error handling incoming message:`, error);
          }
        });
        
        // Initialize the client - if session exists, it will reconnect automatically
        client.initialize().catch((err) => {
          console.error(`[${accountId}] ❌ Failed to initialize client:`, err);
          clients.delete(accountId);
        });
      } catch (error) {
        console.error(`[${accountId}] Error loading session:`, error);
      }
    });
  } catch (error) {
    console.error('Error loading existing sessions:', error);
  }
}

// Initialize WhatsApp client
function createClient(accountId) {
  return new Client({
    authStrategy: new LocalAuth({
      clientId: accountId
    }),
    puppeteer: {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=IsolateOrigins,site-per-process'
      ],
      // Use system Chrome/Chromium if available
      executablePath: process.env.CHROME_PATH || undefined
    }
  });
}

// API Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/accounts/add', (req, res) => {
  const accountId = uuidv4();
  const client = createClient(accountId);
  
  let qrCode = null;
  let isReady = false;
  
  console.log(`[${accountId}] Creating new WhatsApp client...`);
  
  // Create account object first
  const accountData = {
    client,
    accountId,
    qrCode,
    isReady,
    chats: [],
    phoneNumber: null,
    profilePicUrl: null,
    name: null
  };
  
  clients.set(accountId, accountData);
  
  // Set up ALL event handlers BEFORE initializing
  client.on('qr', async (qr) => {
    try {
      console.log(`[${accountId}] ✅ QR code received! Generating image...`);
      qrCode = await qrcode.toDataURL(qr);
      console.log(`[${accountId}] ✅ QR code image generated! Emitting to clients...`);
      
      // Update account with QR code
      accountData.qrCode = qrCode;
      
      // Emit to all connected clients
      io.emit('qr-code', { accountId, qrCode });
      console.log(`[${accountId}] ✅ QR code emitted via socket.io`);
    } catch (err) {
      console.error(`[${accountId}] ❌ Error generating QR code:`, err);
      io.emit('account-error', { accountId, error: 'Failed to generate QR code: ' + err.message });
    }
  });
  
  client.on('ready', async () => {
    console.log(`[${accountId}] ✅ Client is ready!`);
    accountData.isReady = true;
    
    // Get profile information
    try {
      const info = client.info;
      accountData.phoneNumber = info.wid.user || info.pushname || 'Unknown';
      accountData.name = info.pushname || info.wid.user || 'Unknown';
      
      // Get profile picture
      try {
        const profilePic = await client.getProfilePicUrl(info.wid._serialized || info.wid);
        accountData.profilePicUrl = profilePic;
      } catch (picError) {
        console.log(`[${accountId}] Could not get profile picture:`, picError.message);
        accountData.profilePicUrl = null;
      }
      
      console.log(`[${accountId}] Profile info: ${accountData.name} (${accountData.phoneNumber})`);
      
      io.emit('account-ready', { 
        accountId,
        phoneNumber: accountData.phoneNumber,
        name: accountData.name,
        profilePicUrl: accountData.profilePicUrl
      });
      
      // Auto-show translation panel when account is ready
      io.emit('show-translation-panel', { accountId });
    } catch (error) {
      console.error(`[${accountId}] Error getting profile info:`, error);
      io.emit('account-ready', { accountId });
    }
  });
  
  client.on('authenticated', () => {
    console.log(`[${accountId}] ✅ Client authenticated`);
    io.emit('account-authenticated', { accountId });
  });
  
  client.on('auth_failure', (msg) => {
    console.error(`[${accountId}] ❌ Authentication failure:`, msg);
    io.emit('account-error', { accountId, error: msg });
    clients.delete(accountId);
  });
  
  client.on('disconnected', (reason) => {
    console.log(`[${accountId}] ⚠️ Client disconnected:`, reason);
    io.emit('account-disconnected', { accountId, reason });
    clients.delete(accountId);
  });
  
  client.on('loading_screen', (percent, message) => {
    console.log(`[${accountId}] 📱 Loading: ${percent}% - ${message}`);
    io.emit('account-loading', { accountId, percent, message });
  });
  
  client.on('error', (error) => {
    console.error(`[${accountId}] ❌ Client error:`, error);
    io.emit('account-error', { accountId, error: error.message || 'Unknown error occurred' });
  });
  
  // Listen for incoming messages
  client.on('message_create', async (message) => {
    try {
      const chat = await message.getChat();
      const chatId = chat.id._serialized;
      
      // Find which account this message belongs to
      for (const [accId, account] of clients.entries()) {
        if (account.client === message.client) {
          console.log(`[${accId}] 📨 New message received in chat ${chatId}`);
          
          io.emit('new-message', {
            accountId: accId,
            chatId: chatId,
            message: {
              id: message.id._serialized,
              body: message.body || '',
              from: message.from,
              fromMe: message.fromMe,
              timestamp: message.timestamp
            }
          });
          break;
        }
      }
    } catch (error) {
      console.error(`[${accountId}] Error handling incoming message:`, error);
    }
  });
  
  // Now initialize the client
  console.log(`[${accountId}] 🚀 Starting client initialization...`);
  client.initialize().catch((err) => {
    console.error(`[${accountId}] ❌ Failed to initialize client:`, err);
    io.emit('account-error', { accountId, error: 'Failed to initialize: ' + err.message });
    clients.delete(accountId);
  });
  
  // Force QR code generation check after 5 seconds
  setTimeout(() => {
    if (accountData.qrCode) {
      console.log(`[${accountId}] ✅ QR code already available, re-emitting...`);
      io.emit('qr-code', { accountId, qrCode: accountData.qrCode });
    }
  }, 5000);
  
  res.json({ success: true, accountId, status: 'initializing' });
});

app.post('/api/accounts/:accountId/reload', (req, res) => {
  const { accountId } = req.params;
  const account = clients.get(accountId);
  
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }
  
  account.client.logout().then(() => {
    account.client.destroy();
    clients.delete(accountId);
    
    // Recreate client
    const newClient = createClient(accountId);
    let qrCode = null;
    
    newClient.on('qr', async (qr) => {
      try {
        qrCode = await qrcode.toDataURL(qr);
        io.emit('qr-code', { accountId, qrCode });
      } catch (err) {
        console.error('Error generating QR code:', err);
      }
    });
    
    newClient.on('ready', () => {
      const account = clients.get(accountId);
      if (account) {
        account.isReady = true;
      }
      io.emit('account-ready', { accountId });
    });
    
    newClient.on('authenticated', () => {
      io.emit('account-authenticated', { accountId });
    });
    
    clients.set(accountId, {
      client: newClient,
      accountId,
      qrCode,
      isReady: false,
      chats: []
    });
    
    newClient.initialize();
    
    res.json({ success: true, accountId });
  });
});

app.get('/api/accounts/:accountId/chats', async (req, res) => {
  const { accountId } = req.params;
  const account = clients.get(accountId);
  
  if (!account) {
    return res.status(404).json({ success: false, error: 'Account not found' });
  }
  
  if (!account.isReady) {
    return res.status(400).json({ success: false, error: 'Account not ready. Please wait for connection.' });
  }
  
  try {
    console.log(`[${accountId}] Fetching chats...`);
    const chats = await account.client.getChats();
    console.log(`[${accountId}] Found ${chats.length} chats`);
    
    account.chats = chats.map(chat => ({
      id: chat.id._serialized,
      name: chat.name || 'Unknown',
      isGroup: chat.isGroup,
      unreadCount: chat.unreadCount || 0,
      lastMessage: chat.lastMessage ? {
        body: chat.lastMessage.body || '',
        timestamp: chat.lastMessage.timestamp
      } : null
    }));
    
    res.json({ success: true, chats: account.chats });
  } catch (error) {
    console.error(`[${accountId}] Error fetching chats:`, error);
    res.status(500).json({ success: false, error: error.message || 'Failed to load chats' });
  }
});

app.get('/api/accounts/:accountId/chats/:chatId/messages', async (req, res) => {
  const { accountId, chatId } = req.params;
  const { targetLanguage } = req.query;
  const account = clients.get(accountId);
  
  if (!account || !account.isReady) {
    return res.status(404).json({ error: 'Account not ready' });
  }
  
  try {
    const chat = await account.client.getChatById(chatId);
    const messages = await chat.fetchMessages({ limit: 50 });
    
    const formattedMessages = await Promise.all(messages.map(async (msg) => {
      let translatedBody = msg.body;
      let originalBody = msg.body;
      
      // Translate incoming messages if target language is provided
      if (targetLanguage && targetLanguage !== 'auto' && !msg.fromMe && msg.body) {
        try {
          console.log(`[${accountId}] 🔄 Translating message to ${targetLanguage}: "${msg.body.substring(0, 50)}..."`);
          const translatedText = await translateText(msg.body, targetLanguage);
          translatedBody = translatedText;
          originalBody = msg.body;
          console.log(`[${accountId}] ✅ Translated: "${translatedBody.substring(0, 50)}..."`);
        } catch (translateError) {
          console.error(`[${accountId}] ❌ Translation error for message:`, translateError.message);
          // Keep original if translation fails
          translatedBody = msg.body;
          originalBody = msg.body;
        }
      }
      
      return {
        id: msg.id._serialized,
        body: translatedBody,
        originalBody: originalBody,
        from: msg.from,
        fromMe: msg.fromMe,
        timestamp: msg.timestamp,
        type: msg.type
      };
    }));
    
    res.json({ success: true, messages: formattedMessages });
  } catch (error) {
    console.error(`[${accountId}] Error fetching messages:`, error);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/accounts/:accountId/chats/:chatId/send', async (req, res) => {
  const { accountId, chatId } = req.params;
  const { message, targetLanguage } = req.body;
  const account = clients.get(accountId);
  
  if (!account || !account.isReady) {
    return res.status(404).json({ error: 'Account not ready' });
  }
  
  try {
    let messageToSend = message;
    let originalMessage = message;
    
    // Translate message if target language is provided and not 'auto'
    if (targetLanguage && targetLanguage !== 'auto' && targetLanguage !== '') {
      try {
        console.log(`[${accountId}] 🔄 Translating outgoing message to ${targetLanguage}: "${message}"`);
        const translatedText = await translateText(message, targetLanguage);
        messageToSend = translatedText;
        originalMessage = message;
        console.log(`[${accountId}] ✅ Translated message: "${message}" -> "${messageToSend}" (${targetLanguage})`);
      } catch (translateError) {
        console.error(`[${accountId}] ❌ Translation error:`, translateError.message);
        // Continue with original message if translation fails
        messageToSend = message;
        originalMessage = message;
        console.log(`[${accountId}] ⚠️ Sending original message due to translation failure`);
      }
    } else {
      console.log(`[${accountId}] No translation (targetLanguage: ${targetLanguage}), sending original: "${message}"`);
    }
    
    const chat = await account.client.getChatById(chatId);
    const sentMessage = await chat.sendMessage(messageToSend);
    
    // Emit the message with both original and translated text
    io.emit('new-message', {
      accountId,
      chatId,
      message: {
        id: sentMessage.id._serialized,
        body: messageToSend, // The translated/sent message
        originalBody: originalMessage, // The original message typed by user
        from: sentMessage.from,
        fromMe: sentMessage.fromMe,
        timestamp: sentMessage.timestamp
      }
    });
    
    res.json({ success: true, messageId: sentMessage.id._serialized });
  } catch (error) {
    console.error(`[${accountId}] Error sending message:`, error);
    res.status(500).json({ error: error.message });
  }
});

// Translation endpoint with reliable HTTP fallback
app.post('/api/translate', async (req, res) => {
  const { text, targetLanguage, sourceLanguage } = req.body;
  
  if (!text || !targetLanguage) {
    return res.status(400).json({ error: 'Text and target language are required' });
  }
  
  if (targetLanguage === 'auto') {
    return res.json({
      success: true,
      originalText: text,
      translatedText: text,
      sourceLanguage: 'auto',
      targetLanguage: 'auto'
    });
  }
  
  try {
    console.log(`🔄 API Translate: "${text.substring(0, 50)}..." to ${targetLanguage}`);
    const translatedText = await translateText(text, targetLanguage, sourceLanguage);
    
    console.log(`✅ API Translation successful: "${translatedText.substring(0, 50)}..."`);
    
    res.json({
      success: true,
      originalText: text,
      translatedText: translatedText,
      sourceLanguage: sourceLanguage || 'auto',
      targetLanguage: targetLanguage
    });
  } catch (error) {
    console.error('❌ Translation error:', error.message);
    return res.status(500).json({ 
      success: false,
      error: error.message || 'Translation failed',
      originalText: text,
      translatedText: text // Return original on failure
    });
  }
});

app.get('/api/accounts', (req, res) => {
  const accounts = Array.from(clients.values()).map(account => ({
    accountId: account.accountId,
    isReady: account.isReady,
    chatCount: account.chats.length,
    phoneNumber: account.phoneNumber,
    name: account.name,
    profilePicUrl: account.profilePicUrl
  }));
  
  res.json({ success: true, accounts });
});

app.get('/api/accounts/:accountId/qr', (req, res) => {
  const { accountId } = req.params;
  const account = clients.get(accountId);
  
  if (!account) {
    return res.status(404).json({ error: 'Account not found' });
  }
  
  if (account.qrCode) {
    res.json({ success: true, qrCode: account.qrCode });
  } else {
    // Wait a bit and check again, or return pending status
    res.json({ success: false, message: 'QR code not yet generated', status: 'waiting' });
  }
});

app.delete('/api/accounts/:accountId', (req, res) => {
  const { accountId } = req.params;
  const account = clients.get(accountId);
  
  if (account) {
    account.client.logout().then(() => {
      account.client.destroy();
      clients.delete(accountId);
      res.json({ success: true });
    }).catch(() => {
      account.client.destroy();
      clients.delete(accountId);
      res.json({ success: true });
    });
  } else {
    res.status(404).json({ error: 'Account not found' });
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Load existing sessions when server starts
loadExistingSessions();

const PORT = process.env.PORT || 8002;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`========================================`);
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 Open your browser at: http://localhost:${PORT}`);
  console.log(`========================================`);
});

