'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { decodePNG, assessImageQuality, makeEnhancedPng } = require('./png-processor');
const { formatWithLayout } = require('./text-formatter');

const BINARY_CANDIDATES = [
  '/opt/homebrew/bin/tesseract',
  '/usr/local/bin/tesseract',
  '/usr/bin/tesseract'
];

function getTessdataCandidates() {
  const sniperHatDir = path.join(os.homedir(), 'Library', 'Application Support', 'SniperHAT', 'tessdata');
  return [
    sniperHatDir,
    '/opt/homebrew/share/tessdata',
    '/usr/local/share/tessdata'
  ];
}

function findTesseractBinary() {
  for (const candidate of BINARY_CANDIDATES) {
    try {
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch (_) {}
  }
  return null;
}

function getTesseractVersion(binaryPath) {
  if (!binaryPath) return null;
  try {
    const out = execFileSync(binaryPath, ['--version'], { encoding: 'utf8', timeout: 3000 });
    const firstLine = (out || '').split(/\r?\n/)[0] || '';
    const match = firstLine.match(/tesseract\s+([^\s]+)/i);
    return match ? match[1] : firstLine.trim();
  } catch (_) {
    return null;
  }
}

function resolveTessdataDir(languageCode = 'eng') {
  const packName = `${languageCode}.traineddata`;
  for (const dir of getTessdataCandidates()) {
    try {
      if (fs.existsSync(path.join(dir, packName))) {
        return dir;
      }
    } catch (_) {}
  }
  return null;
}

function listInstalledLanguages() {
  const codes = new Set();
  for (const dir of getTessdataCandidates()) {
    try {
      const files = fs.readdirSync(dir);
      for (const f of files) {
        if (f.endsWith('.traineddata')) {
          codes.add(f.slice(0, -'.traineddata'.length));
        }
      }
    } catch (_) {}
  }
  return Array.from(codes).sort();
}

/**
 * Port of SniperHAT's parseTSV(_:imageWidth:imageHeight:)
 */
function parseTSV(tsv, imageWidth, imageHeight) {
  if (!tsv || imageWidth <= 0 || imageHeight <= 0) return [];
  const lines = tsv.split(/\r?\n/);
  if (lines.length <= 1) return [];

  const wordsByLine = [];
  for (let i = 1; i < lines.length; i++) {
    const row = lines[i];
    if (!row) continue;
    const cols = row.split('\t');
    if (cols.length < 12) continue;

    const level = parseInt(cols[0], 10);
    if (level !== 5) continue;

    const word = (cols[11] || '').trim();
    if (!word) continue;

    const left = parseFloat(cols[6]);
    const top = parseFloat(cols[7]);
    const width = parseFloat(cols[8]);
    const height = parseFloat(cols[9]);
    if (![left, top, width, height].every(Number.isFinite)) continue;

    const rawConf = parseFloat(cols[10]);
    const confValue = Number.isFinite(rawConf) ? rawConf : 80.0;
    const confidence = Math.max(0, Math.min(1, confValue / 100.0));

    // Normalized bottom-left Vision-style coordinates (0..1)
    const normX = left / imageWidth;
    const normW = width / imageWidth;
    const normH = height / imageHeight;
    const normY = 1.0 - ((top + height) / imageHeight);

    const lineKey = `${cols[1]}_${cols[2]}_${cols[3]}_${cols[4]}`;
    wordsByLine.push({
      lineKey,
      block: {
        text: word,
        boundingBox: { x: normX, y: normY, width: normW, height: normH },
        confidence
      }
    });
  }

  // Merge adjacent words on the same Tesseract line unless separated by a column-sized gap
  const merged = [];
  for (const entry of wordsByLine) {
    if (merged.length > 0 && merged[merged.length - 1].lineKey === entry.lineKey) {
      const last = merged[merged.length - 1];
      const lastBox = last.block.boundingBox;
      const curBox = entry.block.boundingBox;
      const gap = curBox.x - (lastBox.x + lastBox.width);
      const lineH = Math.max(lastBox.height, curBox.height);

      if (gap <= Math.max(lineH * 1.8, 0.022)) {
        const minX = Math.min(lastBox.x, curBox.x);
        const minY = Math.min(lastBox.y, curBox.y);
        const maxX = Math.max(lastBox.x + lastBox.width, curBox.x + curBox.width);
        const maxY = Math.max(lastBox.y + lastBox.height, curBox.y + curBox.height);

        merged[merged.length - 1] = {
          lineKey: entry.lineKey,
          block: {
            text: `${last.block.text} ${entry.block.text}`,
            boundingBox: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
            confidence: (last.block.confidence + entry.block.confidence) * 0.5
          }
        };
        continue;
      }
    }
    merged.push(entry);
  }

  return merged.map(m => m.block);
}

/**
 * Execute Tesseract in memory via stdin/stdout (zero temp disk files).
 */
function runTesseractTSV(pngBuffer, imageWidth, imageHeight, { binaryPath, tessdataDir, languageCode = 'eng', psm = '6', timeoutMs = 5000 }) {
  return new Promise((resolve, reject) => {
    const args = [
      'stdin',
      'stdout',
      '--tessdata-dir', tessdataDir,
      '-l', languageCode,
      '--oem', '1',
      '--psm', String(psm),
      '--loglevel', 'OFF',
      'tsv'
    ];

    const proc = spawn(binaryPath, args, { stdio: ['pipe', 'pipe', 'pipe'] });
    const stdoutChunks = [];
    const stderrChunks = [];
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        try { proc.kill('SIGKILL'); } catch (_) {}
        reject(new Error(`Tesseract timed out after ${timeoutMs}ms`));
      }
    }, timeoutMs);

    proc.stdout.on('data', chunk => stdoutChunks.push(chunk));
    proc.stderr.on('data', chunk => stderrChunks.push(chunk));

    proc.on('error', err => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    proc.on('close', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);

      const stderrStr = Buffer.concat(stderrChunks).toString('utf8').trim();
      if (code !== 0) {
        reject(new Error(stderrStr || `Tesseract exited with code ${code}`));
        return;
      }
      const tsv = Buffer.concat(stdoutChunks).toString('utf8');
      const blocks = parseTSV(tsv, imageWidth, imageHeight);
      resolve({ tsv, blocks });
    });

    proc.stdin.on('error', () => {});
    proc.stdin.write(pngBuffer);
    proc.stdin.end();
  });
}

function scoreBlocks(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return { wordCount: 0, meanConfidence: 0, score: 0 };
  }
  let wordCount = 0;
  let confSum = 0;
  for (const b of blocks) {
    const words = b.text.trim().split(/\s+/).filter(Boolean).length;
    wordCount += words;
    confSum += b.confidence;
  }
  const meanConfidence = confSum / blocks.length;
  // Weighted score favoring higher confidence and richer word recovery
  const score = wordCount * Math.pow(meanConfidence, 1.3);
  return { wordCount, meanConfidence, score };
}

/**
 * Full SniperHAT-ported OCR pipeline on an in-memory PNG buffer.
 */
async function recognizePngBuffer(pngBuffer, options = {}) {
  const startTime = Date.now();
  const languageCode = options.language || 'eng';
  const tableMode = options.tableMode || 'automatic';
  const ignoreLineBreaks = Boolean(options.ignoreLineBreaks);

  const binaryPath = options.binaryPath || findTesseractBinary();
  if (!binaryPath) {
    return {
      ok: false,
      error: 'Tesseract binary not found at /opt/homebrew/bin/tesseract or /usr/local/bin/tesseract',
      engine: 'tesseract',
      latencyMs: Date.now() - startTime
    };
  }

  const tessdataDir = options.tessdataDir || resolveTessdataDir(languageCode);
  if (!tessdataDir) {
    return {
      ok: false,
      error: `Tesseract language pack "${languageCode}.traineddata" not found`,
      engine: 'tesseract',
      latencyMs: Date.now() - startTime
    };
  }

  let decoded;
  try {
    decoded = decodePNG(pngBuffer);
  } catch (err) {
    return {
      ok: false,
      error: `Invalid PNG image: ${err.message}`,
      engine: 'tesseract',
      latencyMs: Date.now() - startTime
    };
  }

  if (decoded.width < 4 || decoded.height < 4) {
    return {
      ok: false,
      error: 'Image too small for OCR',
      engine: 'tesseract',
      latencyMs: Date.now() - startTime
    };
  }

  const quality = assessImageQuality(decoded);
  const passesUsed = [];

  // Pass 1: Fast OCR path (raw PNG, psm 6)
  let bestResult = null;
  try {
    passesUsed.push('fast_psm6');
    const pass1 = await runTesseractTSV(pngBuffer, decoded.width, decoded.height, {
      binaryPath,
      tessdataDir,
      languageCode,
      psm: '6'
    });
    const metrics1 = scoreBlocks(pass1.blocks);
    bestResult = { blocks: pass1.blocks, ...metrics1, pass: 'fast_psm6' };
  } catch (err) {
    return {
      ok: false,
      error: `Tesseract execution failed: ${err.message}`,
      engine: 'tesseract',
      latencyMs: Date.now() - startTime
    };
  }

  // Decide if fallback preprocessing passes are needed:
  // Only run inverted/upscaled passes if Pass 1 was empty, dark background with low confidence/few words, or very low confidence
  const needsDarkInvertPass =
    bestResult.wordCount === 0 ||
    (quality.isDarkBackground && (bestResult.meanConfidence < 0.72 || bestResult.wordCount < 4)) ||
    bestResult.meanConfidence < 0.52;

  if (needsDarkInvertPass) {
    try {
      passesUsed.push('inverted_upscaled_psm6');
      const enhancedInv = makeEnhancedPng(decoded, { invertColors: true, upscale: true });
      const pass2 = await runTesseractTSV(enhancedInv.pngBuffer, enhancedInv.width, enhancedInv.height, {
        binaryPath,
        tessdataDir,
        languageCode,
        psm: '6'
      });
      const metrics2 = scoreBlocks(pass2.blocks);
      if (metrics2.wordCount > 0 && (bestResult.wordCount === 0 || metrics2.score > bestResult.score * 1.08)) {
        bestResult = { blocks: pass2.blocks, ...metrics2, pass: 'inverted_upscaled_psm6' };
      }
    } catch (_) {}
  }

  // Pass 2b: Upscaled high-contrast pass for small-text / low-res regions (< 1400x900) when fast pass isn't already very high confidence
  const needsSmallTextUpscale =
    quality.isSmallTextCandidate &&
    bestResult.pass === 'fast_psm6' &&
    bestResult.meanConfidence < 0.88;

  if (needsSmallTextUpscale) {
    try {
      passesUsed.push('upscaled_psm6');
      const enhancedUp = makeEnhancedPng(decoded, { invertColors: false, upscale: true, contrast: 1.6 });
      const passUp = await runTesseractTSV(enhancedUp.pngBuffer, enhancedUp.width, enhancedUp.height, {
        binaryPath,
        tessdataDir,
        languageCode,
        psm: '6'
      });
      const metricsUp = scoreBlocks(passUp.blocks);
      if (metricsUp.wordCount > 0 && (bestResult.wordCount === 0 || metricsUp.score > bestResult.score * 1.04)) {
        bestResult = { blocks: passUp.blocks, ...metricsUp, pass: 'upscaled_psm6' };
      }
    } catch (_) {}
  }

  // Pass 3: Upscaled high-contrast + sparse text mode (psm 11) for scattered diagrams / small low-contrast text
  const needsSparsePass =
    bestResult.wordCount === 0 ||
    bestResult.meanConfidence < 0.55 ||
    (quality.isLowContrast && bestResult.wordCount < 4);

  if (needsSparsePass) {
    try {
      passesUsed.push('enhanced_sparse_psm11');
      const enhancedSparse = makeEnhancedPng(decoded, { invertColors: false, upscale: true });
      const pass3 = await runTesseractTSV(enhancedSparse.pngBuffer, enhancedSparse.width, enhancedSparse.height, {
        binaryPath,
        tessdataDir,
        languageCode,
        psm: '11'
      });
      const metrics3 = scoreBlocks(pass3.blocks);
      if (metrics3.wordCount > 0 && (bestResult.wordCount === 0 || metrics3.score > bestResult.score * 1.08)) {
        bestResult = { blocks: pass3.blocks, ...metrics3, pass: 'enhanced_sparse_psm11' };
      }
    } catch (_) {}
  }

  const formatted = formatWithLayout(
    { blocks: bestResult.blocks, rawText: bestResult.blocks.map(b => b.text).join('\n') },
    { ignoreLineBreaks, tableMode }
  );

  const usable = formatted.text.trim().length >= 3 && bestResult.wordCount > 0 && bestResult.meanConfidence >= 0.25;

  return {
    ok: usable,
    text: formatted.text,
    layout: formatted.layout,
    blocks: bestResult.blocks,
    wordCount: bestResult.wordCount,
    meanConfidence: Math.round(bestResult.meanConfidence * 1000) / 1000,
    uncertainBlockCount: formatted.uncertainBlockCount,
    quality,
    passesUsed,
    winningPass: bestResult.pass,
    engine: 'tesseract',
    binaryPath,
    latencyMs: Date.now() - startTime,
    error: usable ? undefined : 'Tesseract OCR produced no usable high-confidence text'
  };
}

module.exports = {
  findTesseractBinary,
  getTesseractVersion,
  resolveTessdataDir,
  listInstalledLanguages,
  parseTSV,
  runTesseractTSV,
  recognizePngBuffer
};
