#!/usr/bin/env node
'use strict';

const crypto = require('crypto');
const {
  findTesseractBinary,
  getTesseractVersion,
  listInstalledLanguages,
  recognizePngBuffer
} = require('./tesseract-ocr');

// Small in-memory OCR cache (max 20 entries, TTL 30s) to avoid duplicate OCR executions
const ocrCache = new Map();
const OCR_CACHE_TTL_MS = 30000;
const OCR_CACHE_MAX = 20;

function getCachedOCR(hash) {
  const entry = ocrCache.get(hash);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > OCR_CACHE_TTL_MS) {
    ocrCache.delete(hash);
    return null;
  }
  return entry.result;
}

function setCachedOCR(hash, result) {
  if (ocrCache.size >= OCR_CACHE_MAX) {
    const oldestKey = ocrCache.keys().next().value;
    ocrCache.delete(oldestKey);
  }
  ocrCache.set(hash, { result, timestamp: Date.now() });
}

function writeNativeMessage(obj) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  const header = Buffer.alloc(4);
  header.writeUInt32LE(payload.length, 0);
  process.stdout.write(Buffer.concat([header, payload]));
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    return { ok: false, error: 'Invalid native message payload' };
  }

  if (msg.action === 'ping' || msg.action === 'status') {
    const binaryPath = findTesseractBinary();
    const version = getTesseractVersion(binaryPath);
    const languages = listInstalledLanguages();
    return {
      ok: Boolean(binaryPath),
      engine: 'tesseract',
      binaryPath,
      version,
      languages
    };
  }

  if (msg.action === 'ocr') {
    const rawBase64 = typeof msg.imageBase64 === 'string'
      ? msg.imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '').trim()
      : '';

    if (!rawBase64) {
      return { ok: false, error: 'Missing imageBase64 payload' };
    }

    const pngBuffer = Buffer.from(rawBase64, 'base64');
    const hash = crypto.createHash('sha256').update(pngBuffer).digest('hex');

    if (!msg.skipCache) {
      const cached = getCachedOCR(hash);
      if (cached) {
        return { ...cached, cached: true };
      }
    }

    const result = await recognizePngBuffer(pngBuffer, {
      language: msg.language || 'eng',
      tableMode: msg.tableMode || 'automatic',
      ignoreLineBreaks: Boolean(msg.ignoreLineBreaks)
    });

    if (result.ok) {
      setCachedOCR(hash, result);
    }
    return result;
  }

  return { ok: false, error: `Unknown action: ${msg.action}` };
}

// Chrome Native Messaging stdin reader (handles arbitrarily chunked stdin streams)
let inputBuffer = Buffer.alloc(0);
let processing = Promise.resolve();

process.stdin.on('data', (chunk) => {
  inputBuffer = Buffer.concat([inputBuffer, chunk]);

  while (inputBuffer.length >= 4) {
    const msgLen = inputBuffer.readUInt32LE(0);
    if (msgLen === 0 || msgLen > 32 * 1024 * 1024) {
      writeNativeMessage({ ok: false, error: `Invalid message length: ${msgLen}` });
      process.exit(1);
    }
    if (inputBuffer.length < 4 + msgLen) {
      break; // Wait for remaining bytes
    }

    const msgBytes = inputBuffer.subarray(4, 4 + msgLen);
    inputBuffer = inputBuffer.subarray(4 + msgLen);

    processing = processing.then(async () => {
      try {
        const parsed = JSON.parse(msgBytes.toString('utf8'));
        const response = await handleMessage(parsed);
        writeNativeMessage(response);
      } catch (err) {
        writeNativeMessage({ ok: false, error: err.message || 'Native host error' });
      }
    });
  }
});

process.stdin.on('end', () => {
  processing.finally(() => process.exit(0));
});
