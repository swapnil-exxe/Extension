import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import JSZip from 'jszip';
import { ICON_CATALOG } from '../src/icons/catalog.js';
import { generateIconsFromPreset, generateIconsFromUpload } from '../src/services/icon-processor.js';
import {
  BROWSER_CATALOG,
  buildPersonalizedPackage,
  getExtensionSourceDir,
  SupportedBrowser,
  validateExtensionName
} from '../src/services/browser-packager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Icon Catalog: Contains at least 20 unique professionally designed SVG icons', () => {
  assert.ok(ICON_CATALOG.length >= 20, `Expected >=20 icons, got ${ICON_CATALOG.length}`);
  const ids = new Set(ICON_CATALOG.map((i) => i.id));
  assert.equal(ids.size, ICON_CATALOG.length, 'Icon IDs must be unique');
});

test('Preset Icons: All 24 icons render cleanly to 16x16, 32x32, 48x48, and 128x128 PNGs', async () => {
  for (const icon of ICON_CATALOG) {
    const set = await generateIconsFromPreset(icon.id);
    for (const [key, expectedSize] of [
      ['icon16', 16],
      ['icon32', 32],
      ['icon48', 48],
      ['icon128', 128]
    ] as const) {
      const meta = await sharp(set[key]).metadata();
      assert.equal(meta.format, 'png');
      assert.equal(meta.width, expectedSize, `${icon.id} ${key} width`);
      assert.equal(meta.height, expectedSize, `${icon.id} ${key} height`);
    }
  }
});

test('Custom Upload Processing: Non-square PNG/JPG/WEBP uploads are square-cropped and resized to 16, 32, 48, 128 PNGs', async () => {
  const rectPng = await sharp({
    create: { width: 320, height: 180, channels: 4, background: { r: 10, g: 132, b: 255, alpha: 1 } }
  })
    .png()
    .toBuffer();
  const dataUrl = `data:image/png;base64,${rectPng.toString('base64')}`;

  const set = await generateIconsFromUpload(dataUrl);
  for (const [key, expectedSize] of [
    ['icon16', 16],
    ['icon32', 32],
    ['icon48', 48],
    ['icon128', 128]
  ] as const) {
    const meta = await sharp(set[key]).metadata();
    assert.equal(meta.format, 'png');
    assert.equal(meta.width, expectedSize);
    assert.equal(meta.height, expectedSize);
  }

  // Reject invalid format
  await assert.rejects(() => generateIconsFromUpload('data:image/gif;base64,R0lGODlhAQABAIAAAAUEBAAAACwAAAAAAQABAAACAkQBADs='), /Unsupported image format/i);
});

test('Extension Name Validation: Sanitizes whitespace and enforces 2-45 character bounds', () => {
  assert.equal(validateExtensionName('  Focus   Mode  '), 'Focus Mode');
  assert.throws(() => validateExtensionName('A'), /between 2 and 45/);
  assert.throws(() => validateExtensionName('A'.repeat(46)), /between 2 and 45/);
});

test('Multi-Browser Packager: Generates valid packages for all 6 browsers while preserving extension logic and permissions', async () => {
  const sourceDir = getExtensionSourceDir();
  const originalManifest = JSON.parse(fs.readFileSync(path.join(sourceDir, 'manifest.json'), 'utf8'));
  const icons = await generateIconsFromPreset('neural-spark');

  const browsers: SupportedBrowser[] = ['chrome', 'firefox', 'edge', 'brave', 'opera', 'safari'];
  assert.equal(BROWSER_CATALOG.length, 6);

  for (const browser of browsers) {
    const customName = `Focus AI (${browser})`;
    const built = await buildPersonalizedPackage({
      extensionName: customName,
      browser,
      icons
    });

    assert.ok(built.zipBuffer.length > 20000);
    const zip = await JSZip.loadAsync(built.zipBuffer);
    const manifestFile = zip.file('manifest.json');
    assert.ok(manifestFile, `${browser} package must include manifest.json`);

    const parsedManifest = JSON.parse(await manifestFile.async('string'));
    assert.equal(parsedManifest.name, customName);
    assert.equal(parsedManifest.action.default_title, customName);
    assert.deepEqual(parsedManifest.permissions, originalManifest.permissions);
    assert.deepEqual(parsedManifest.commands, originalManifest.commands);
    assert.ok(zip.file('background.js'));
    assert.ok(zip.file('moodle-content.js'));
    assert.ok(zip.file('icons/icon16.png'));
    assert.ok(zip.file('icons/icon32.png'));
    assert.ok(zip.file('icons/icon48.png'));
    assert.ok(zip.file('icons/icon128.png'));

    if (browser === 'firefox') {
      assert.ok(parsedManifest.browser_specific_settings?.gecko?.id);
    }
    if (browser === 'safari') {
      assert.ok(zip.file('SAFARI_BUILD_README.txt'));
    }
  }
});
