// Portfolio backend: serves the frontend and handles contact form submissions.
// Run: npm install && npm start   then open http://localhost:3000
require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');
const MESSAGES_FILE = path.join(__dirname, 'messages.json');

app.use(express.json({ limit: '20kb' }));
app.use(express.static(FRONTEND_DIR));

// Limit contact submissions to protect against spam
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent. Please try again later.' },
});

// Basic validation and sanitization
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContact(body) {
  const clean = {
    name: String(body.name || '').trim().slice(0, 100),
    email: String(body.email || '').trim().slice(0, 150),
    subject: String(body.subject || '').trim().slice(0, 150),
    message: String(body.message || '').trim().slice(0, 2000),
  };

  if (!clean.name) return { error: 'Name is required.' };
  if (!EMAIL_RE.test(clean.email)) return { error: 'A valid email is required.' };
  if (clean.message.length < 5) return { error: 'Message must be at least 5 characters.' };
  return { data: clean };
}

// Optional: email notifications through SMTP (configure in .env)
async function notifyByEmail(msg) {
  if (!process.env.SMTP_HOST) return; // skip when SMTP is not configured

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: process.env.MAIL_TO,
    replyTo: msg.email,
    subject: `[Portfolio] ${msg.subject || 'New message'} from ${msg.name}`,
    text: `From: ${msg.name} <${msg.email}>\n\n${msg.message}`,
  });
}

// Save each message to a local JSON file (simple storage for a portfolio)
function saveMessage(msg) {
  const existing = fs.existsSync(MESSAGES_FILE)
    ? JSON.parse(fs.readFileSync(MESSAGES_FILE, 'utf8') || '[]')
    : [];
  existing.push({ ...msg, receivedAt: new Date().toISOString() });
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify(existing, null, 2));
}

app.post('/api/contact', contactLimiter, async (req, res) => {
  const { error, data } = validateContact(req.body || {});
  if (error) return res.status(400).json({ error });

  try {
    saveMessage(data);
    await notifyByEmail(data);
    res.status(201).json({ message: 'Message received. Thank you!' });
  } catch (err) {
    console.error('Contact submission failed:', err);
    res.status(500).json({ error: 'Could not save your message. Please try again later.' });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Send the single-page frontend for any other route
app.get('*', (req, res) => res.sendFile(path.join(FRONTEND_DIR, 'index.html')));

app.listen(PORT, () => {
  console.log(`Portfolio running at http://localhost:${PORT}`);
});
