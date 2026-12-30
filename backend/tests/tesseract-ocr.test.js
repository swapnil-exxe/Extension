import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const {
  findTesseractBinary,
  getTesseractVersion,
  recognizePngBuffer,
  parseTSV
} = require(path.join(rootDir, 'native-host/tesseract-ocr.js'));
const { decodePNG, assessImageQuality, makeEnhancedPng } = require(path.join(rootDir, 'native-host/png-processor.js'));
const { formatWithLayout } = require(path.join(rootDir, 'native-host/text-formatter.js'));

/**
 * Generate a real PNG buffer in memory using Python PIL (no temp files written to disk).
 */
function renderTestPngInMemory(spec) {
  const pyScript = `
import io, json, sys, base64
from PIL import Image, ImageDraw, ImageFont

spec = json.loads(sys.stdin.read())
w = spec.get("width", 900)
h = spec.get("height", 360)
bg = tuple(spec.get("bg", [255, 255, 255]))
img = Image.new("RGB", (w, h), bg)
draw = ImageDraw.Draw(img)

def load_font(size):
    for fp in [
        "/System/Library/Fonts/Helvetica.ttc",
        "/System/Library/Fonts/SFNSMono.ttf",
        "/Library/Fonts/Arial.ttf"
    ]:
        try:
            return ImageFont.truetype(fp, size)
        except Exception:
            pass
    return ImageFont.load_default()

for item in spec.get("items", []):
    font = load_font(item.get("size", 24))
    fg = tuple(item.get("color", [0, 0, 0]))
    draw.text((item["x"], item["y"]), item["text"], fill=fg, font=font)

buf = io.BytesIO()
img.save(buf, format="PNG")
sys.stdout.write(base64.b64encode(buf.getvalue()).decode("ascii"))
`;
  const b64 = execFileSync('python3', ['-c', pyScript], {
    input: JSON.stringify(spec),
    encoding: 'utf8',
    timeout: 10000
  });
  return Buffer.from(b64, 'base64');
}

function sendNativeFrame(proc, msg) {
  return new Promise((resolve, reject) => {
    const payload = Buffer.from(JSON.stringify(msg), 'utf8');
    const header = Buffer.alloc(4);
    header.writeUInt32LE(payload.length, 0);

    let outBuf = Buffer.alloc(0);
    const onData = (chunk) => {
      outBuf = Buffer.concat([outBuf, chunk]);
      if (outBuf.length >= 4) {
        const len = outBuf.readUInt32LE(0);
        if (outBuf.length >= 4 + len) {
          proc.stdout.off('data', onData);
          const jsonStr = outBuf.subarray(4, 4 + len).toString('utf8');
          resolve(JSON.parse(jsonStr));
        }
      }
    };
    proc.stdout.on('data', onData);
    proc.once('error', reject);
    proc.stdin.write(Buffer.concat([header, payload]));
  });
}

test('Tesseract Binary: Detects local Tesseract 5.5.5 binary', () => {
  const bin = findTesseractBinary();
  assert.ok(bin, 'Tesseract binary should be installed on Mac');
  const ver = getTesseractVersion(bin);
  assert.ok(ver && ver.startsWith('5.'), `Expected Tesseract 5.x, got ${ver}`);
});

test('Tesseract OCR (Normal Screenshot): Extracts clear MCQ question and all options via fast path', async () => {
  const png = renderTestPngInMemory({
    width: 960,
    height: 360,
    bg: [255, 255, 255],
    items: [
      { x: 30, y: 30, size: 24, color: [15, 23, 42], text: 'Which protocol is used for secure web browsing?' },
      { x: 30, y: 100, size: 22, color: [15, 23, 42], text: 'A. FTP' },
      { x: 30, y: 150, size: 22, color: [15, 23, 42], text: 'B. HTTPS' },
      { x: 30, y: 200, size: 22, color: [15, 23, 42], text: 'C. Telnet' },
      { x: 30, y: 250, size: 22, color: [15, 23, 42], text: 'D. SMTP' }
    ]
  });

  const res = await recognizePngBuffer(png);
  assert.equal(res.ok, true);
  assert.equal(res.winningPass, 'fast_psm6');
  assert.ok(res.meanConfidence >= 0.70, `Expected high confidence, got ${res.meanConfidence}`);
  assert.match(res.text, /Which protocol is used for secure web browsing/i);
  assert.match(res.text, /A\.\s*FTP/);
  assert.match(res.text, /B\.\s*HTTPS/);
  assert.match(res.text, /C\.\s*Telnet/);
  assert.match(res.text, /D\.\s*SMTP/);
});

test('Tesseract OCR (Dark Background): Detects dark background and extracts light text via inversion', async () => {
  const png = renderTestPngInMemory({
    width: 960,
    height: 320,
    bg: [17, 24, 39],
    items: [
      { x: 30, y: 30, size: 24, color: [243, 244, 246], text: 'What is the time complexity of binary search?' },
      { x: 30, y: 100, size: 22, color: [229, 231, 235], text: 'A. O(n)' },
      { x: 30, y: 145, size: 22, color: [229, 231, 235], text: 'B. O(log n)' },
      { x: 30, y: 190, size: 22, color: [229, 231, 235], text: 'C. O(n^2)' },
      { x: 30, y: 235, size: 22, color: [229, 231, 235], text: 'D. O(1)' }
    ]
  });

  const decoded = decodePNG(png);
  const quality = assessImageQuality(decoded);
  assert.equal(quality.isDarkBackground, true);

  const res = await recognizePngBuffer(png);
  assert.equal(res.ok, true);
  assert.match(res.text, /time complexity of binary search/i);
  assert.match(res.text, /B\.\s*O\(log n\)/i);
});

test('Tesseract OCR (Small Text): Upscaling recovers compact low-res text', async () => {
  const png = renderTestPngInMemory({
    width: 520,
    height: 160,
    bg: [255, 255, 255],
    items: [
      { x: 16, y: 16, size: 13, color: [20, 20, 20], text: 'Select all prime numbers below 10:' },
      { x: 16, y: 48, size: 13, color: [20, 20, 20], text: 'A. 2' },
      { x: 16, y: 72, size: 13, color: [20, 20, 20], text: 'B. 3' },
      { x: 16, y: 96, size: 13, color: [20, 20, 20], text: 'C. 4' },
      { x: 16, y: 120, size: 13, color: [20, 20, 20], text: 'D. 5' }
    ]
  });

  const res = await recognizePngBuffer(png);
  assert.equal(res.ok, true);
  assert.match(res.text, /prime numbers/i);
  assert.match(res.text, /A\.\s*2/);
  assert.match(res.text, /D\.\s*5/);
});

test('Tesseract OCR (Low Contrast): Contrast enhancement recovers faint text', async () => {
  const png = renderTestPngInMemory({
    width: 820,
    height: 240,
    bg: [215, 218, 222],
    items: [
      { x: 30, y: 40, size: 24, color: [155, 160, 166], text: 'Which layer handles IP routing?' },
      { x: 30, y: 100, size: 22, color: [155, 160, 166], text: 'A. Physical Layer' },
      { x: 30, y: 145, size: 22, color: [155, 160, 166], text: 'B. Network Layer' }
    ]
  });

  const decoded = decodePNG(png);
  const quality = assessImageQuality(decoded);
  assert.equal(quality.isLowContrast, true);

  const enhanced = makeEnhancedPng(decoded, { invertColors: false, upscale: true });
  assert.equal(enhanced.width, 1640);

  const res = await recognizePngBuffer(png);
  assert.equal(res.ok, true);
  assert.match(res.text, /Network Layer/i);
});

test('TextFormatter (Multi-Column & Diagram): Reconstructs multi-column prose and sparse diagram labels', () => {
  // Two-column prose blocks in normalized bottom-left Vision coordinates
  const multiColBlocks = [
    { text: 'Left column line one', boundingBox: { x: 0.05, y: 0.80, width: 0.35, height: 0.05 }, confidence: 0.95 },
    { text: 'Left column line two', boundingBox: { x: 0.05, y: 0.70, width: 0.35, height: 0.05 }, confidence: 0.95 },
    { text: 'Right column line one', boundingBox: { x: 0.55, y: 0.80, width: 0.35, height: 0.05 }, confidence: 0.95 },
    { text: 'Right column line two', boundingBox: { x: 0.55, y: 0.70, width: 0.35, height: 0.05 }, confidence: 0.95 }
  ];
  const colFormatted = formatWithLayout({ blocks: multiColBlocks }, { tableMode: 'automatic' });
  assert.equal(colFormatted.layout, 'multiColumn');
  assert.ok(
    colFormatted.text.indexOf('Left column line two') < colFormatted.text.indexOf('Right column line one'),
    'Left column should be read completely before right column'
  );

  // Sparse diagram labels
  const diagramBlocks = [
    { text: 'CPU', boundingBox: { x: 0.10, y: 0.85, width: 0.08, height: 0.04 }, confidence: 0.90 },
    { text: 'ALU', boundingBox: { x: 0.32, y: 0.65, width: 0.08, height: 0.04 }, confidence: 0.90 },
    { text: 'Cache', boundingBox: { x: 0.58, y: 0.45, width: 0.10, height: 0.04 }, confidence: 0.90 },
    { text: 'RAM', boundingBox: { x: 0.82, y: 0.25, width: 0.08, height: 0.04 }, confidence: 0.90 }
  ];
  const diagFormatted = formatWithLayout({ blocks: diagramBlocks }, { tableMode: 'automatic' });
  assert.equal(diagFormatted.layout, 'diagramOrChart');
  assert.match(diagFormatted.text, /CPU[\s\S]*ALU[\s\S]*Cache[\s\S]*RAM/);
});

test('Tesseract Unavailable & Corrupted Image: Fails gracefully without throwing', async () => {
  const png = renderTestPngInMemory({
    width: 400,
    height: 120,
    bg: [255, 255, 255],
    items: [{ x: 20, y: 30, size: 22, color: [0, 0, 0], text: 'Test question' }]
  });

  const missingBin = await recognizePngBuffer(png, { binaryPath: '/nonexistent/tesseract' });
  assert.equal(missingBin.ok, false);
  assert.match(missingBin.error, /not found|ENOENT/i);

  const badPng = await recognizePngBuffer(Buffer.from('not-a-png'));
  assert.equal(badPng.ok, false);
  assert.match(badPng.error, /Invalid PNG/i);
});

test('Chrome Native Messaging Host (ocr_host.js): Handles framed ping, OCR, and caching over stdio', async () => {
  const hostPath = path.join(rootDir, 'native-host/ocr_host.js');
  const proc = spawn(process.execPath, [hostPath], { stdio: ['pipe', 'pipe', 'pipe'] });

  try {
    const pingRes = await sendNativeFrame(proc, { action: 'ping' });
    assert.equal(pingRes.ok, true);
    assert.equal(pingRes.engine, 'tesseract');
    assert.ok(pingRes.version && pingRes.version.startsWith('5.'));

    const png = renderTestPngInMemory({
      width: 760,
      height: 180,
      bg: [255, 255, 255],
      items: [
        { x: 20, y: 20, size: 24, color: [0, 0, 0], text: 'What is 2 + 2?' },
        { x: 20, y: 70, size: 22, color: [0, 0, 0], text: 'A. 3' },
        { x: 20, y: 110, size: 22, color: [0, 0, 0], text: 'B. 4' }
      ]
    });
    const dataUrl = `data:image/png;base64,${png.toString('base64')}`;

    const ocrRes1 = await sendNativeFrame(proc, { action: 'ocr', imageBase64: dataUrl });
    assert.equal(ocrRes1.ok, true);
    assert.match(ocrRes1.text, /What is 2\s*\+\s*2\?/);
    assert.match(ocrRes1.text, /B\.\s*4/);

    // Duplicate request should hit in-memory OCR cache
    const ocrRes2 = await sendNativeFrame(proc, { action: 'ocr', imageBase64: dataUrl });
    assert.equal(ocrRes2.ok, true);
    assert.equal(ocrRes2.cached, true);
  } finally {
    proc.stdin.end();
    proc.kill();
  }
});

test('Extension Fallback & End-to-End Shift+X: Disconnected native host falls back to vision; Connected OCR delivers extracted question & options to AI provider', async () => {
  // 1) Test background.js runNativeTesseractOCR when native host is disconnected
  const bgCode = fs.readFileSync(path.join(rootDir, 'extension/background.js'), 'utf8');
  const bgSandbox = {
    console: { log: () => {}, warn: () => {}, info: () => {}, error: () => {} },
    fetch: async () => ({ ok: false, status: 500, json: async () => ({}) }),
    AbortSignal: { timeout: () => new AbortController().signal },
    AbortController,
    DOMException,
    URL,
    TextDecoder,
    TextEncoder,
    setTimeout,
    clearTimeout,
    chrome: {
      declarativeNetRequest: { getDynamicRules: async () => [], updateDynamicRules: async () => {} },
      runtime: {
        lastError: null,
        onInstalled: { addListener: () => {} },
        onStartup: { addListener: () => {} },
        onMessage: { addListener: () => {} },
        sendNativeMessage: (_host, _msg, cb) => {
          bgSandbox.chrome.runtime.lastError = { message: 'Specified native messaging host not found.' };
          cb(undefined);
          bgSandbox.chrome.runtime.lastError = null;
        }
      },
      commands: { onCommand: { addListener: () => {} } },
      storage: { local: { get: async () => ({}), set: async () => {} } },
      tabs: { query: async () => [] },
      scripting: { executeScript: async () => {} }
    }
  };
  vm.createContext(bgSandbox);
  vm.runInContext(bgCode, bgSandbox);

  const disconnectedRes = await bgSandbox.runNativeTesseractOCR('data:image/png;base64,iVBORw0KGgo=');
  assert.equal(disconnectedRes.ok, false);
  assert.equal(disconnectedRes.fallback, true);
  assert.match(disconnectedRes.error, /native messaging host not found/i);

  // 2) Test moodle-content.js Shift+X end-to-end with Tesseract OCR connected
  const dom = new JSDOM('<!DOCTYPE html><html><body><div>Canvas Quiz</div></body></html>', {
    url: 'https://quiz.example.com',
    runScripts: 'dangerously'
  });
  const sentMessages = [];
  const notifScript = fs.readFileSync(path.join(rootDir, 'extension/notification.js'), 'utf8');
  const contentScript = fs.readFileSync(path.join(rootDir, 'extension/moodle-content.js'), 'utf8');

  dom.window.chrome = {
    runtime: {
      id: 'test-ext',
      onMessage: { addListener: () => {} },
      sendMessage: async (msg) => {
        sentMessages.push(msg);
        if (msg.action === 'CAPTURE_VISIBLE_TAB') {
          return { success: true, dataUrl: 'data:image/jpeg;base64,/9j/4AAQ' };
        }
        if (msg.action === 'OCR_EXTRACT_TEXT') {
          return {
            ok: true,
            engine: 'tesseract',
            layout: 'prose',
            meanConfidence: 0.94,
            latencyMs: 120,
            text: [
              'Which software requirements are essential for SRS?',
              'A. Unambiguous requirements',
              'B. Complete requirements',
              'C. Contradictory requirements',
              'D. Verifiable requirements'
            ].join('\n')
          };
        }
        if (msg.action === 'ANALYZE_QUESTION') {
          return {
            success: true,
            data: {
              option: 'A, B, D',
              options: ['A', 'B', 'D'],
              answer: 'Unambiguous, Complete, Verifiable',
              isMultiple: true,
              provider: 'gemini'
            }
          };
        }
        return null;
      }
    },
    storage: { local: { get: async () => ({}), set: async () => {} } }
  };
  dom.window.MoodleScreenshotHandler = {
    promptUserSelectionArea: async () => ({ x: 10, y: 10, width: 300, height: 200, devicePixelRatio: 2 }),
    cropImage: async () => 'data:image/jpeg;base64,/9j/cropped',
    cropImageForOCR: async () => 'data:image/png;base64,iVBORw0KGgo='
  };

  vm.runInContext(notifScript, dom.getInternalVMContext());
  vm.runInContext(contentScript, dom.getInternalVMContext());

  await dom.window.MoodleAdapter.solveQuestionScreenshot('', true);

  const ocrCall = sentMessages.find(m => m.action === 'OCR_EXTRACT_TEXT');
  assert.ok(ocrCall, 'Shift+X should send OCR_EXTRACT_TEXT');
  assert.ok(ocrCall.image.startsWith('data:image/png'));

  const aiCall = sentMessages.find(m => m.action === 'ANALYZE_QUESTION');
  assert.ok(aiCall, 'Shift+X should forward extracted question and options to AI provider');
  assert.match(aiCall.payload.question, /software requirements are essential for SRS/i);
  assert.equal(aiCall.payload.options.length, 4);
  assert.equal(aiCall.payload.options[0].id, 'A');
  assert.equal(aiCall.payload.options[3].id, 'D');
  dom.window.close();
});
