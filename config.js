module.exports = {
  // Your phone number for SMS (T-Mobile gateway)
  smsEmail: '3035055098@tmomail.net',

  // Your Gmail address
  gmailAddress: 'carsonwork1246@gmail.com',

  // Keywords to search for in emails (case-insensitive)
  keywords: [
    'your application',
    'interview',
    'next steps',
    'we are pleased',
    'move forward',
    'unfortunately',
    'position has been filled',
    'thank you for applying',
    'scheduling',
    'offer letter'
  ],

  // Only check emails from the last N hours
  hoursToLookBack: 24,

  // File to track already-processed email IDs
  processedFile: 'processed_emails.json'
};

