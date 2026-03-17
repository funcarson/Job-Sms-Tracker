# 📧 Job Alert Dashboard

A simple web app that monitors your Gmail for job application updates and displays them in a Kanban-style pipeline.

![Categories: Interview, Offer, Rejected, Needs Info, Applied]

## Features

- ✅ Connects to your Gmail account
- ✅ Searches for job-related emails (applications, interviews, offers, rejections)
- ✅ Categorizes emails into pipeline stages
- ✅ Auto-refreshes every 5 minutes
- ✅ Runs locally on your machine

---

## Prerequisites

- **Node.js** (v18 or higher) - [Download here](https://nodejs.org/)
- **A Gmail account**

---

## Setup Instructions

### Step 1: Download the Code

Download or clone this folder to your computer.

### Step 2: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Sign in with your Gmail account
3. Click the project dropdown (top-left) → **New Project**
4. Name it `job-alert-dashboard` → Click **Create**
5. Make sure that project is selected

### Step 3: Enable the Gmail API

1. Go to [Gmail API Library](https://console.cloud.google.com/apis/library/gmail.googleapis.com)
2. Click **Enable**

### Step 4: Configure OAuth Consent Screen

1. Go to [OAuth Consent Screen](https://console.cloud.google.com/apis/credentials/consent)
2. Choose **External** → Click **Create**
3. Fill in:
   - **App name:** `Job Alert Dashboard`
   - **User support email:** your Gmail address
   - **Developer contact email:** your Gmail address
4. Click **Save and Continue** through the remaining screens
5. On the **Test users** screen: Click **Add Users** → add your Gmail address
6. Click **Save and Continue**

### Step 5: Create OAuth Credentials

1. Go to [Credentials](https://console.cloud.google.com/apis/credentials)
2. Click **+ Create Credentials** → **OAuth client ID**
3. Application type: **Desktop app**
4. Name: `Job Alert Dashboard`
5. Click **Create**
6. Click **Download JSON**
7. Rename the file to `credentials.json` and put it in this folder

### Step 6: Update Your Settings

Open `config.js` and change the Gmail address to yours:

```javascript
gmailAddress: 'YOUR_EMAIL@gmail.com',
```

### Step 7: Install Dependencies

Open a terminal in this folder and run:

```bash
npm install
```

### Step 8: Authorize Gmail Access

Run the authorization script:

```bash
npm run auth
```

- A browser window will open
- Sign in with your Gmail account
- You may see "Google hasn't verified this app" → Click **Continue**
- Click **Allow** to grant access
- You should see "Authorization successful!" in the browser

### Step 9: Start the Dashboard

```bash
npm start
```

Then open your browser to: **http://localhost:3000**

---

## Usage

| Command | Description |
|---------|-------------|
| `npm start` | Start the dashboard |
| `npm run auth` | Re-authorize Gmail access |

- The dashboard auto-refreshes every 5 minutes
- Click the 🔄 Refresh button for manual refresh
- Press `Ctrl+C` in the terminal to stop the server

---

## Customization

### Change time window

In `config.js`, change `hoursToLookBack`:

```javascript
hoursToLookBack: 48,  // Check last 48 hours instead of 24
```

### Add more keywords

In `config.js`, add keywords to the `keywords` array:

```javascript
keywords: [
  'your application',
  'interview',
  // add more here...
]
```

### Change categories

In `server.js`, edit the `CATEGORIES` object to add/remove keywords for each category.

---

## Troubleshooting

**"credentials.json not found"**
- Make sure you downloaded the OAuth credentials and named the file exactly `credentials.json`

**"Token expired"**
- Run `npm run auth` again to re-authorize

**Port 3000 already in use**
- Another app is using port 3000. Close it or change the PORT in `server.js`

---

## Files

| File | Purpose |
|------|---------|
| `server.js` | Main web server |
| `config.js` | Your settings (email, keywords) |
| `auth.js` | One-time authorization script |
| `credentials.json` | Google OAuth credentials (you create this) |
| `token.json` | Your auth token (auto-generated) |

---

## Privacy

- All data stays on your local machine
- Your Gmail credentials are stored locally in `token.json`
- Nothing is sent to external servers (except Google's API)

---

## License

MIT - Do whatever you want with it! 🎉

