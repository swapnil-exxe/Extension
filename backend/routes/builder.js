import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import JSZip from 'jszip';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

const makeSvg = (bg1, bg2, inner, id) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128"><defs><linearGradient id="g${id}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#g${id})"/>${inner}</svg>`;

export const STUDIO_ICONS = [
  {
    id: 'obsidian-shield',
    name: 'Shield',
    svg: makeSvg('#1E293B', '#0F172A', '<path d="M64 22L30 36v28c0 22.5 14.5 42.4 34 48 19.5-5.6 34-25.5 34-48V36L64 22z" fill="rgba(255,255,255,0.1)" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><path d="M51 64l9 9 18-19" fill="none" stroke="#30D158" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', '1')
  },
  {
    id: 'neural-spark',
    name: 'AI Spark',
    svg: makeSvg('#5E5CE6', '#2B2490', '<path d="M64 22l9 28 28 9-28 9-9 28-9-28-28-9 28-9 9-28z" fill="#FFFFFF"/><circle cx="96" cy="34" r="6" fill="#64D2FF"/>', '2')
  },
  {
    id: 'bolt-pro',
    name: 'Flash Bolt',
    svg: makeSvg('#FF9F0A', '#FF375F', '<polygon points="72,20 34,70 60,70 54,108 94,56 66,56" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="3" stroke-linejoin="round"/>', '3')
  },
  {
    id: 'prism-hex',
    name: 'Prism',
    svg: makeSvg('#007AFF', '#00C7BE', '<polygon points="64,22 98,42 98,86 64,106 30,86 30,42" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linejoin="round"/><polygon points="64,42 82,53 82,75 64,86 46,75 46,53" fill="#FFFFFF"/>', '4')
  },
  {
    id: 'crimson-aegis',
    name: 'Aegis',
    svg: makeSvg('#FF3B30', '#B91C1C', '<path d="M64 24L32 37v25c0 21 13.7 39.7 32 45 18.3-5.3 32-24 32-45V37L64 24z" fill="rgba(255,255,255,0.16)" stroke="#FFFFFF" stroke-width="5"/><rect x="48" y="59" width="32" height="10" rx="5" fill="#FFFFFF"/>', '5')
  },
  {
    id: 'zen-reticle',
    name: 'Focus',
    svg: makeSvg('#0D9488', '#115E59', '<circle cx="64" cy="64" r="30" fill="none" stroke="#FFFFFF" stroke-width="5"/><circle cx="64" cy="64" r="10" fill="#FFFFFF"/><path d="M64 20v14M64 94v14M20 64h14M94 64h14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>', '6')
  }
];

const BROWSER_DEFS = {
  edge: {
    id: 'edge',
    name: 'Microsoft Edge',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf',
    storeButtonLabel: 'Get from Edge Add-ons',
    installSteps: [
      'Unzip the downloaded package folder.',
      'Open edge://extensions in Microsoft Edge.',
      'Enable "Developer mode" and click "Load unpacked".',
      'Select the unzipped folder (or install directly from Edge Add-ons).'
    ]
  },
  chrome: {
    id: 'chrome',
    name: 'Google Chrome',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open chrome://extensions in Google Chrome.',
      'Toggle "Developer mode" ON in the top-right corner.',
      'Click "Load unpacked" and select the extracted folder.'
    ]
  },
  brave: {
    id: 'brave',
    name: 'Brave',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open brave://extensions in Brave Browser.',
      'Enable "Developer mode" in the top-right corner.',
      'Click "Load unpacked" and select the extracted folder.'
    ]
  },
  opera: {
    id: 'opera',
    name: 'Opera',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open opera://extensions in Opera.',
      'Toggle "Developer mode" ON and click "Load unpacked".',
      'Select the extracted folder.'
    ]
  },
  firefox: {
    id: 'firefox',
    name: 'Mozilla Firefox',
    installSteps: [
      'Unzip the downloaded Firefox package.',
      'Open about:debugging#/runtime/this-firefox in Firefox.',
      'Click "Load Temporary Add-on..." and select manifest.json.'
    ],
    signingNotice: 'Permanent Firefox installation requires signing on addons.mozilla.org (AMO).'
  },
  safari: {
    id: 'safari',
    name: 'Safari',
    installSteps: [
      'Unzip the downloaded Safari Web Extension bundle on macOS.',
      'Run: xcrun safari-web-extension-converter <folder> in Terminal.',
      'Build & sign in Xcode, then enable in Safari -> Settings -> Extensions.'
    ],
    signingNotice: 'Apple Safari requires signing the extension inside an Xcode app bundle.'
  }
};

const buildCache = new Map();
const BUILD_TTL_MS = 15 * 60 * 1000;

function collectFilesRecursive(rootDir, currentDir = rootDir) {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(rootDir, fullPath));
    } else if (entry.isFile()) {
      results.push({
        relPath: path.relative(rootDir, fullPath).split(path.sep).join('/'),
        fullPath
      });
    }
  }
  return results;
}

async function generateIcons(iconType, iconId, uploadedImageBase64) {
  const sizes = [16, 32, 48, 128];
  if (iconType === 'upload') {
    const match = typeof uploadedImageBase64 === 'string' &&
      uploadedImageBase64.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      throw new Error('Please upload a valid PNG, JPG, JPEG, or WEBP image.');
    }
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length === 0 || buf.length > 5 * 1024 * 1024) {
      throw new Error('Uploaded image must be under 5 MB.');
    }
    const [icon16, icon32, icon48, icon128] = await Promise.all(
      sizes.map((s) =>
        sharp(buf)
          .rotate()
          .resize(s, s, { fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 })
          .png({ compressionLevel: 9 })
          .toBuffer()
      )
    );
    return { icon16, icon32, icon48, icon128 };
  }

  const preset = STUDIO_ICONS.find((i) => i.id === iconId) || STUDIO_ICONS[0];
  const svgBuf = Buffer.from(preset.svg, 'utf8');
  const [icon16, icon32, icon48, icon128] = await Promise.all(
    sizes.map((s) =>
      sharp(svgBuf, { density: 300 })
        .resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png({ compressionLevel: 9 })
        .toBuffer()
    )
  );
  return { icon16, icon32, icon48, icon128 };
}

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'adblockersan-studio-builder', timestamp: Date.now() });
});

router.get('/icons', (_req, res) => {
  res.json({ ok: true, icons: STUDIO_ICONS });
});

router.post('/build', async (req, res) => {
  try {
    const { extensionName, browser, iconType, iconId, uploadedImageBase64 } = req.body || {};
    const cleanedName = String(extensionName || 'Ad Blocker San')
      .replace(/[\r\n\t<>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (cleanedName.length < 2 || cleanedName.length > 45) {
      return res.status(400).json({ ok: false, error: 'Extension name must be 2–45 characters.' });
    }

    const browserKey = BROWSER_DEFS[browser] ? browser : 'chrome';
    const browserDef = BROWSER_DEFS[browserKey];
    const icons = await generateIcons(iconType, iconId, uploadedImageBase64);

    const extDir = path.resolve(__dirname, '../../extension');
    const manifest = JSON.parse(fs.readFileSync(path.join(extDir, 'manifest.json'), 'utf8'));

    manifest.name = cleanedName;
    if (manifest.action && typeof manifest.action === 'object') {
      manifest.action.default_title = cleanedName;
    }
    if (browserKey === 'firefox') {
      const slug = cleanedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
      manifest.browser_specific_settings = {
        gecko: { id: `${slug}@adblockersan.local`, strict_min_version: '109.0' }
      };
    }

    const zip = new JSZip();
    for (const file of collectFilesRecursive(extDir)) {
      if (
        file.relPath === 'manifest.json' ||
        file.relPath === 'icons/icon16.png' ||
        file.relPath === 'icons/icon32.png' ||
        file.relPath === 'icons/icon48.png' ||
        file.relPath === 'icons/icon128.png'
      ) {
        continue;
      }
      zip.file(file.relPath, fs.readFileSync(file.fullPath));
    }

    zip.file('manifest.json', JSON.stringify(manifest, null, 2));
    zip.file('icons/icon16.png', icons.icon16);
    zip.file('icons/icon32.png', icons.icon32);
    zip.file('icons/icon48.png', icons.icon48);
    zip.file('icons/icon128.png', icons.icon128);

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } });
    const sha256 = crypto.createHash('sha256').update(zipBuffer).digest('hex');
    const buildId = crypto.randomBytes(12).toString('hex');
    const safeSlug = cleanedName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'extension';
    const fileName = `${safeSlug}-${browserKey}-v${manifest.version}.zip`;

    // Prune expired builds
    const now = Date.now();
    for (const [k, v] of buildCache.entries()) {
      if (now - v.createdAt > BUILD_TTL_MS) buildCache.delete(k);
    }
    buildCache.set(buildId, { fileName, zipBuffer, sha256, createdAt: now });

    res.json({
      ok: true,
      buildId,
      sha256,
      fileName,
      downloadUrl: `/api/builder/download/${buildId}`,
      extensionName: cleanedName,
      browser: browserDef,
      fileCount: Object.keys(zip.files).length,
      sizeBytes: zipBuffer.length,
      manifestPreview: {
        name: manifest.name,
        version: manifest.version,
        manifest_version: manifest.manifest_version,
        permissions: manifest.permissions,
        icons: manifest.icons
      }
    });
  } catch (err) {
    res.status(400).json({ ok: false, error: err?.message || 'Failed to build custom extension package.' });
  }
});

router.get('/download/:buildId', (req, res) => {
  const pkg = buildCache.get(String(req.params.buildId || ''));
  if (!pkg) {
    return res.status(404).json({ ok: false, error: 'Build expired or not found. Please build again.' });
  }
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${pkg.fileName}"`);
  res.setHeader('Content-Length', String(pkg.zipBuffer.length));
  res.send(pkg.zipBuffer);
});

router.get('/installer/:platform', (req, res) => {
  const platform = String(req.params.platform || '').toLowerCase();
  const installerSrcDir = path.resolve(__dirname, '../../installer/src');
  const requiredFiles = [
    'browser-detector.mjs',
    'package-verifier.mjs',
    'installer-engine.mjs',
    'local-agent.mjs'
  ];

  for (const f of requiredFiles) {
    if (!fs.existsSync(path.join(installerSrcDir, f))) {
      return res.status(404).json({ ok: false, error: `Installer module missing: ${f}` });
    }
  }

  const fileContents = Object.fromEntries(
    requiredFiles.map((f) => [f, fs.readFileSync(path.join(installerSrcDir, f), 'utf8')])
  );

  if (platform === 'macos') {
    const b64 = (name) => Buffer.from(fileContents[name], 'utf8').toString('base64');
    const script = `#!/bin/bash
set -e

echo "=================================================="
echo "  Ad Blocker San — macOS Desktop Installer v1.0.3"
echo "=================================================="
echo ""

INSTALL_HOME="$HOME/.adblockersan-installer"
mkdir -p "$INSTALL_HOME"

cat << 'EOF_BD' | base64 -d > "$INSTALL_HOME/browser-detector.mjs"
${b64('browser-detector.mjs')}
EOF_BD

cat << 'EOF_PV' | base64 -d > "$INSTALL_HOME/package-verifier.mjs"
${b64('package-verifier.mjs')}
EOF_PV

cat << 'EOF_IE' | base64 -d > "$INSTALL_HOME/installer-engine.mjs"
${b64('installer-engine.mjs')}
EOF_IE

cat << 'EOF_LA' | base64 -d > "$INSTALL_HOME/local-agent.mjs"
${b64('local-agent.mjs')}
EOF_LA

NODE_BIN=""
for candidate in \\
  "$(command -v node 2>/dev/null)" \\
  "/opt/homebrew/bin/node" \\
  "/usr/local/bin/node" \\
  "$HOME/.nvm/versions/node/"*/bin/node; do
  if [ -n "$candidate" ] && [ -x "$candidate" ]; then
    NODE_BIN="$candidate"
  fi
done

if [ -z "$NODE_BIN" ]; then
  echo "Error: Node.js is required to run the local installer agent."
  echo "Install Node.js from https://nodejs.org or via Homebrew: brew install node"
  exit 1
fi

echo "Detecting installed browsers on macOS..."
for app in \\
  "/Applications/Google Chrome.app" \\
  "/Applications/Microsoft Edge.app" \\
  "/Applications/Brave Browser.app" \\
  "/Applications/Opera.app" \\
  "/Applications/Firefox.app" \\
  "/Applications/Safari.app"; do
  if [ -d "$app" ]; then
    echo "  [FOUND] $app"
  fi
done

echo ""
echo "Starting Ad Blocker San Desktop Installer agent on http://127.0.0.1:47821..."
echo "Return to the website and click Refresh -> Install Automatically."
echo "Keep this window open during installation."
echo ""

exec "$NODE_BIN" "$INSTALL_HOME/local-agent.mjs"
`;
    res.setHeader('Content-Type', 'application/x-sh');
    res.setHeader('Content-Disposition', 'attachment; filename="AdBlockerSan-Installer.command"');
    return res.send(script);
  }

  if (platform === 'windows') {
    const b64 = (name) => Buffer.from(fileContents[name], 'utf8').toString('base64');
    const psScript = `# Ad Blocker San — Self-Contained Windows Desktop Installer v1.0.3
$ErrorActionPreference = "Stop"
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Ad Blocker San - Windows Desktop Installer v1.0.3" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

$installHome = Join-Path $env:LOCALAPPDATA "AdBlockerSan\\installer"
New-Item -ItemType Directory -Force -Path $installHome | Out-Null

[System.IO.File]::WriteAllBytes((Join-Path $installHome "browser-detector.mjs"), [System.Convert]::FromBase64String("${b64('browser-detector.mjs')}"))
[System.IO.File]::WriteAllBytes((Join-Path $installHome "package-verifier.mjs"), [System.Convert]::FromBase64String("${b64('package-verifier.mjs')}"))
[System.IO.File]::WriteAllBytes((Join-Path $installHome "installer-engine.mjs"), [System.Convert]::FromBase64String("${b64('installer-engine.mjs')}"))
[System.IO.File]::WriteAllBytes((Join-Path $installHome "local-agent.mjs"), [System.Convert]::FromBase64String("${b64('local-agent.mjs')}"))

Write-Host "\`nStarting local Desktop Installer agent on http://127.0.0.1:47821..."
Write-Host "Return to the website and click Refresh -> Install Automatically.\`n"
node (Join-Path $installHome "local-agent.mjs")
`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="AdBlockerSan-Installer.ps1"');
    return res.send(psScript);
  }

  return res.status(400).json({ ok: false, error: 'Unsupported installer platform' });
});

export default router;
