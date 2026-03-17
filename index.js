/**
 * Job Alert SMS Notifier
 * Searches Gmail for job application updates and sends SMS notifications
 */

const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const config = require('./config');

const TOKEN_PATH = path.join(__dirname, 'token.json');
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');
const PROCESSED_PATH = path.join(__dirname, config.processedFile);

// Load processed email IDs
function loadProcessed() {
  if (fs.existsSync(PROCESSED_PATH)) {
    return JSON.parse(fs.readFileSync(PROCESSED_PATH, 'utf8'));
  }
  return [];
}

// Save processed email IDs
function saveProcessed(ids) {
  fs.writeFileSync(PROCESSED_PATH, JSON.stringify(ids, null, 2));
}

// Initialize Gmail API client
async function getGmailClient() {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH, 'utf8'));
  const { client_id, client_secret } = credentials.installed || credentials.web;

  const oauth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    'http://localhost:3000/oauth2callback'
  );

  const token = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
  oauth2Client.setCredentials(token);

  return google.gmail({ version: 'v1', auth: oauth2Client });
}

// Build search query from keywords
function buildSearchQuery() {
  const keywordQuery = config.keywords.map(k => `"${k}"`).join(' OR ');
  const afterDate = new Date(Date.now() - config.hoursToLookBack * 60 * 60 * 1000);
  const dateStr = afterDate.toISOString().split('T')[0].replace(/-/g, '/');
  return `(${keywordQuery}) after:${dateStr}`;
}

// Get email details
async function getEmailDetails(gmail, messageId) {
  const res = await gmail.users.messages.get({
    userId: 'me',
    id: messageId,
    format: 'metadata',
    metadataHeaders: ['Subject', 'From', 'Date']
  });

  const headers = res.data.payload.headers;
  return {
    id: messageId,
    subject: headers.find(h => h.name === 'Subject')?.value || '(No subject)',
    from: headers.find(h => h.name === 'From')?.value || '(Unknown sender)',
    date: headers.find(h => h.name === 'Date')?.value || ''
  };
}

// Send SMS via email gateway
async function sendSMS(subject, from) {
  // Extract just the sender name/email
  const senderMatch = from.match(/^([^<]+)/) || [null, from];
  const senderName = senderMatch[1].trim().substring(0, 30);

  // Truncate subject for SMS (160 char limit)
  const shortSubject = subject.substring(0, 100);

  const message = `JOB ALERT\nFrom: ${senderName}\n${shortSubject}`;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: config.gmailAddress,
      pass: process.env.GMAIL_APP_PASSWORD
    },
    tls: {
      rejectUnauthorized: false // Allow self-signed certs (work network)
    }
  });

  await transporter.sendMail({
    from: config.gmailAddress,
    to: config.smsEmail,
    subject: 'Job Alert',
    text: message
  });

  console.log(`📱 SMS sent: ${shortSubject.substring(0, 50)}...`);
}

// Main function
async function main() {
  console.log(`\n🔍 Checking for job updates... (${new Date().toLocaleString()})\n`);

  try {
    const gmail = await getGmailClient();
    const query = buildSearchQuery();
    console.log(`Search query: ${query}\n`);

    // Search for matching emails
    const res = await gmail.users.messages.list({
      userId: 'me',
      q: query,
      maxResults: 20
    });

    const messages = res.data.messages || [];
    console.log(`Found ${messages.length} matching emails`);

    if (messages.length === 0) {
      console.log('No new job-related emails found.');
      return;
    }

    // Load already-processed IDs
    const processed = loadProcessed();
    let newCount = 0;

    for (const msg of messages) {
      if (processed.includes(msg.id)) {
        continue; // Skip already processed
      }

      const email = await getEmailDetails(gmail, msg.id);
      console.log(`\n📧 New: ${email.subject}`);
      console.log(`   From: ${email.from}`);

      // Send SMS notification
      await sendSMS(email.subject, email.from);

      // Mark as processed
      processed.push(msg.id);
      newCount++;

      // Small delay between SMS to avoid rate limiting
      await new Promise(r => setTimeout(r, 2000));
    }

    // Save updated processed list (keep last 500)
    saveProcessed(processed.slice(-500));

    console.log(`\n✅ Done! Sent ${newCount} new notifications.`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

main();

