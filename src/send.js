#!/usr/bin/env node

'use strict';

const fs = require('fs');
const path = require('path');
const https = require('https');

// Load .env manually
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8')
    .split('\n')
    .filter(line => line.trim() && !line.startsWith('#'))
    .forEach(line => {
      const [key, ...vals] = line.split('=');
      if (key && vals.length) process.env[key.trim()] = vals.join('=').trim();
    });
}

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function httpsPost(url, data) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(data);
    const urlObj = new URL(url);
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    };
    const req = https.request(options, res => {
      let raw = '';
      res.on('data', chunk => (raw += chunk));
      res.on('end', () => {
        try { resolve(JSON.parse(raw)); }
        catch { resolve(raw); }
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function sendTip() {
  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = process.env;

  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    throw new Error('TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID must be set in .env');
  }

  const today = getTodayKey();
  const tipFile = path.join(__dirname, '..', 'data', `tip-${today}.json`);

  if (!fs.existsSync(tipFile)) {
    throw new Error(`Tip file not found: ${tipFile} — run generate.js first`);
  }

  const { tip, ageMonths } = JSON.parse(fs.readFileSync(tipFile, 'utf8'));

  const now = new Date();
  const dateStr = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일`;
  const message = `👶 아기 꿀팁 - 생후 ${ageMonths}개월 (${dateStr})\n\n${tip}`;

  const apiUrl = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  const result = await httpsPost(apiUrl, {
    chat_id: TELEGRAM_CHAT_ID,
    text: message,
  });

  if (result.ok) {
    console.log(`[send] Telegram message sent successfully (${today})`);
  } else {
    throw new Error(`Telegram API error: ${JSON.stringify(result)}`);
  }
}

sendTip().catch(err => {
  console.error('[send] ERROR:', err.message);
  process.exit(1);
});
