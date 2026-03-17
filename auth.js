/**
 * One-time authentication script
 * Run this first: npm run auth
 * It will open a browser for you to authorize access to your Gmail
 */

const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const http = require('http');
const url = require('url');

const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly'];
const TOKEN_PATH = path.join(__dirname, 'token.json');
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');

async function authenticate() {
  // Load client credentials
  if (!fs.existsSync(CREDENTIALS_PATH)) {
    console.error('❌ credentials.json not found!');
    console.log('\nPlease follow these steps:');
    console.log('1. Go to https://console.cloud.google.com/');
    console.log('2. Create a new project (or select existing)');
    console.log('3. Enable the Gmail API');
    console.log('4. Create OAuth 2.0 credentials (Desktop app)');
    console.log('5. Download the JSON and save it as credentials.json in this folder');
    process.exit(1);
  }

  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf8'));
  const { client_id, client_secret } = credentials.installed || credentials.web;

  const oauth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    'http://localhost:3000/oauth2callback'
  );

  // Generate auth URL
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  });

  console.log('🔐 Opening browser for authorization...\n');
  console.log('If browser does not open, visit this URL manually:');
  console.log(authUrl + '\n');

  // Open browser
  const { exec } = require('child_process');
  exec(`start "" "${authUrl}"`);

  // Start local server to receive callback
  const code = await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const query = url.parse(req.url, true).query;
      if (query.code) {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end('<h1>✅ Authorization successful!</h1><p>You can close this window.</p>');
        server.close();
        resolve(query.code);
      }
    }).listen(3000, () => {
      console.log('Waiting for authorization...');
    });

    // Timeout after 2 minutes
    setTimeout(() => {
      server.close();
      reject(new Error('Authorization timeout'));
    }, 120000);
  });

  // Exchange code for tokens
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  // Save token
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens, null, 2));
  console.log('\n✅ Token saved to token.json');
  console.log('You can now run: npm start');
}

authenticate().catch(console.error);

