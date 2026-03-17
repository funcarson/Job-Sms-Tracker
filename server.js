/**
 * Job Alert Web Dashboard
 * Displays job application email updates in a simple web interface
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const config = require('./config');

const app = express();
const PORT = 3000;

const TOKEN_PATH = path.join(__dirname, 'token.json');
const CREDENTIALS_PATH = path.join(__dirname, 'credentials.json');

// Category definitions with keywords and styling
const CATEGORIES = {
  interview: {
    name: '📅 Interview',
    color: '#4285f4',
    keywords: ['interview', 'scheduling', 'meet with', 'phone screen', 'video call', 'zoom', 'teams meeting', 'calendar invite', 'availability']
  },
  offer: {
    name: '🎉 Offer',
    color: '#0f9d58',
    keywords: ['offer letter', 'we are pleased', 'congratulations', 'excited to offer', 'job offer', 'welcome aboard', 'start date']
  },
  rejected: {
    name: '❌ Rejected',
    color: '#db4437',
    keywords: ['unfortunately', 'not moving forward', 'other candidates', 'position has been filled', 'not selected', 'regret to inform', 'will not be moving', 'decided not to']
  },
  moreInfo: {
    name: '📋 Needs Info',
    color: '#f4b400',
    keywords: ['additional information', 'please provide', 'complete your', 'assessment', 'questionnaire', 'background check', 'references', 'next steps', 'action required']
  },
  applied: {
    name: '📨 Applied',
    color: '#9e9e9e',
    keywords: ['thank you for applying', 'application received', 'your application', 'successfully submitted', 'we have received']
  }
};

// Categorize an email based on subject
function categorizeEmail(email) {
  const text = (email.subject + ' ' + email.from).toLowerCase();

  // Check categories in priority order (offer > interview > rejected > moreInfo > applied)
  for (const [key, cat] of Object.entries(CATEGORIES)) {
    if (cat.keywords.some(kw => text.includes(kw.toLowerCase()))) {
      return key;
    }
  }
  return 'applied'; // Default category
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

// Fetch all job emails
async function fetchJobEmails() {
  const gmail = await getGmailClient();
  const query = buildSearchQuery();

  const res = await gmail.users.messages.list({
    userId: 'me',
    q: query,
    maxResults: 50
  });

  const messages = res.data.messages || [];
  const emails = [];

  for (const msg of messages) {
    const email = await getEmailDetails(gmail, msg.id);
    emails.push(email);
  }

  return emails;
}

// Group emails by category
function groupByCategory(emails) {
  const groups = {};
  for (const key of Object.keys(CATEGORIES)) {
    groups[key] = [];
  }
  for (const email of emails) {
    const cat = categorizeEmail(email);
    groups[cat].push(email);
  }
  return groups;
}

// Main page
app.get('/', async (req, res) => {
  try {
    const emails = await fetchJobEmails();
    const grouped = groupByCategory(emails);

    const html = `
<!DOCTYPE html>
<html>
<head>
  <title>Job Alert Dashboard</title>
  <meta http-equiv="refresh" content="300">
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 1200px; margin: 0 auto; padding: 20px; background: #f0f2f5; }
    h1 { color: #333; margin-bottom: 5px; }
    .header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 20px; }
    .refresh { background: #4285f4; color: white; padding: 10px 20px; border: none; border-radius: 5px; cursor: pointer; font-size: 14px; }
    .refresh:hover { background: #3367d6; }
    .meta { color: #666; font-size: 13px; }
    .pipeline { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 15px; }
    .category { background: #fff; border-radius: 10px; padding: 15px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
    .category-header { font-weight: bold; font-size: 16px; padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; color: white; display: flex; justify-content: space-between; }
    .category-count { background: rgba(255,255,255,0.3); padding: 2px 8px; border-radius: 10px; font-size: 13px; }
    .email { background: #f8f9fa; padding: 10px; margin-bottom: 8px; border-radius: 6px; border-left: 3px solid #ddd; }
    .subject { font-weight: 500; font-size: 13px; color: #1a0dab; margin-bottom: 4px; line-height: 1.3; }
    .from { color: #006621; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .date { color: #999; font-size: 10px; margin-top: 3px; }
    .empty-cat { color: #999; font-size: 12px; text-align: center; padding: 20px 10px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>📧 Job Application Tracker</h1>
      <p class="meta">Last checked: ${new Date().toLocaleString()} • ${emails.length} emails • Auto-refreshes every 5 min</p>
    </div>
    <button class="refresh" onclick="location.reload()">🔄 Refresh</button>
  </div>

  <div class="pipeline">
    ${Object.entries(CATEGORIES).map(([key, cat]) => `
      <div class="category">
        <div class="category-header" style="background: ${cat.color}">
          ${cat.name}
          <span class="category-count">${grouped[key].length}</span>
        </div>
        ${grouped[key].length === 0
          ? '<div class="empty-cat">No emails</div>'
          : grouped[key].map(e => `
            <div class="email" style="border-left-color: ${cat.color}">
              <div class="subject">${escapeHtml(e.subject)}</div>
              <div class="from">${escapeHtml(e.from.replace(/<[^>]+>/g, '').trim())}</div>
              <div class="date">${escapeHtml(e.date)}</div>
            </div>
          `).join('')
        }
      </div>
    `).join('')}
  </div>
</body>
</html>`;

    res.send(html);
  } catch (error) {
    res.status(500).send(`<h1>Error</h1><pre>${error.message}</pre>`);
  }
});

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

app.listen(PORT, () => {
  console.log(`\n🚀 Job Alert Dashboard running at: http://localhost:${PORT}\n`);
  console.log('Press Ctrl+C to stop\n');
});

