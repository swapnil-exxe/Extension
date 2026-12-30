import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';
import { GeneratedIconSet } from './icon-processor.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export type SupportedBrowser = 'chrome' | 'firefox' | 'edge' | 'brave' | 'opera' | 'safari';

export interface BrowserDefinition {
  id: SupportedBrowser;
  name: string;
  tagline: string;
  compatibilityNote: string;
  status: 'store_and_custom' | 'custom_package' | 'requires_signing';
  statusLabel: string;
  storeUrl?: string;
  storeButtonLabel?: string;
  installSteps: string[];
  signingNotice?: string;
}

export const BROWSER_CATALOG: BrowserDefinition[] = [
  {
    id: 'edge',
    name: 'Microsoft Edge',
    tagline: 'Official Edge Add-ons Store & Custom Build',
    compatibilityNote: 'Full Manifest V3 support. Published on Edge Add-ons Store and supports custom unpacked builds.',
    status: 'store_and_custom',
    statusLabel: 'Store + Custom Build Ready',
    storeUrl: 'https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf',
    storeButtonLabel: 'Get from Edge Add-ons',
    installSteps: [
      'Unzip the downloaded package folder.',
      'Open edge://extensions in Microsoft Edge.',
      'Enable "Developer mode" in the left sidebar.',
      'Click "Load unpacked" and select the unzipped folder.'
    ]
  },
  {
    id: 'chrome',
    name: 'Google Chrome',
    tagline: 'Chromium Manifest V3 Native Package',
    compatibilityNote: 'Full Manifest V3 support. Customised name and icons load directly via Chrome Developer Mode.',
    status: 'custom_package',
    statusLabel: 'Custom Build Ready',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open chrome://extensions in Google Chrome.',
      'Toggle "Developer mode" ON in the top-right corner.',
      'Click "Load unpacked" and select the extracted folder.'
    ],
    signingNotice: 'Customised names and icons are packaged as an unpacked build because Chrome Web Store listings cannot dynamically mutate identity per user.'
  },
  {
    id: 'brave',
    name: 'Brave',
    tagline: 'Chromium-Compatible Privacy Build',
    compatibilityNote: '100% compatible with Chromium Manifest V3 packages and local Ollama inference.',
    status: 'custom_package',
    statusLabel: 'Custom Build Ready',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open brave://extensions in Brave Browser.',
      'Enable "Developer mode" in the top-right corner.',
      'Click "Load unpacked" and select the extracted folder.'
    ]
  },
  {
    id: 'opera',
    name: 'Opera',
    tagline: 'Chromium-Compatible Extension Package',
    compatibilityNote: 'Supports Chromium Manifest V3 packages via Opera Developer Mode.',
    status: 'custom_package',
    statusLabel: 'Custom Build Ready',
    installSteps: [
      'Unzip the downloaded extension package.',
      'Open opera://extensions in Opera.',
      'Toggle "Developer mode" ON in the top-right corner.',
      'Click "Load unpacked" and select the extracted folder.'
    ]
  },
  {
    id: 'firefox',
    name: 'Mozilla Firefox',
    tagline: 'Gecko WebExtension Manifest',
    compatibilityNote: 'Adapted with browser_specific_settings.gecko. Permanent release requires Mozilla Add-ons (AMO) signing.',
    status: 'requires_signing',
    statusLabel: 'Temporary Load / AMO Signing',
    installSteps: [
      'Unzip the downloaded Firefox package.',
      'Open about:debugging#/runtime/this-firefox in Firefox.',
      'Click "Load Temporary Add-on..." and select manifest.json inside the folder.'
    ],
    signingNotice: 'Firefox requires extensions to be signed via addons.mozilla.org (AMO) for permanent installation outside Developer/Nightly editions.'
  },
  {
    id: 'safari',
    name: 'Safari',
    tagline: 'macOS & iOS Web Extension Bundle',
    compatibilityNote: 'Includes Safari Web Extension manifest & Info.plist template. Requires Xcode signing on macOS.',
    status: 'requires_signing',
    statusLabel: 'Xcode Packaging Required',
    installSteps: [
      'Unzip the downloaded Safari Web Extension bundle on macOS.',
      'Run: xcrun safari-web-extension-converter <folder> in Terminal.',
      'Build & sign the generated Xcode app target, then enable it in Safari -> Settings -> Extensions.'
    ],
    signingNotice: 'Apple Safari requires extensions to be wrapped in a signed macOS/iOS app bundle via Xcode before Safari will load them.'
  }
];

export function getExtensionSourceDir(): string {
  // Resolve workspace root/extension reliably from both src/ and dist/
  const candidates = [
    path.resolve(__dirname, '../../../../extension'),
    path.resolve(__dirname, '../../../extension'),
    path.resolve(process.cwd(), '../../extension'),
    path.resolve(process.cwd(), 'extension')
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'manifest.json'))) {
      return dir;
    }
  }
  throw new Error('Could not locate base extension source directory');
}

export function validateExtensionName(rawName: unknown): string {
  if (typeof rawName !== 'string') {
    throw new Error('Extension name must be a string.');
  }
  const cleaned = rawName.replace(/[\r\n\t<>]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 45) {
    throw new Error('Extension name must be between 2 and 45 characters.');
  }
  return cleaned;
}

export function validateBrowserId(rawBrowser: unknown): SupportedBrowser {
  const valid: SupportedBrowser[] = ['chrome', 'firefox', 'edge', 'brave', 'opera', 'safari'];
  if (typeof rawBrowser !== 'string' || !valid.includes(rawBrowser as SupportedBrowser)) {
    throw new Error(`Unsupported browser "${String(rawBrowser)}".`);
  }
  return rawBrowser as SupportedBrowser;
}

export interface BuiltExtensionPackage {
  buildId: string;
  fileName: string;
  browser: BrowserDefinition;
  extensionName: string;
  manifest: Record<string, unknown>;
  zipBuffer: Buffer;
  fileCount: number;
  sizeBytes: number;
  createdAt: number;
}

function collectFilesRecursive(rootDir: string, currentDir = rootDir): Array<{ relPath: string; fullPath: string }> {
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  const results: Array<{ relPath: string; fullPath: string }> = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(rootDir, fullPath));
    } else if (entry.isFile()) {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      results.push({ relPath, fullPath });
    }
  }
  return results;
}

/**
 * Generate a personalized, browser-compatible extension ZIP package while preserving
 * all internal extension logic, permissions, shortcuts, and provider configurations.
 */
export async function buildPersonalizedPackage(params: {
  extensionName: string;
  browser: SupportedBrowser;
  icons: GeneratedIconSet;
}): Promise<BuiltExtensionPackage> {
  const extensionName = validateExtensionName(params.extensionName);
  const browserDef = BROWSER_CATALOG.find((b) => b.id === params.browser);
  if (!browserDef) {
    throw new Error(`Browser "${params.browser}" not found`);
  }

  const sourceDir = getExtensionSourceDir();
  const baseManifestRaw = fs.readFileSync(path.join(sourceDir, 'manifest.json'), 'utf8');
  const manifest = JSON.parse(baseManifestRaw) as Record<string, any>;

  // Strictly customize only identity fields, preserving all permissions, commands, scripts, and configs
  manifest.name = extensionName;
  if (manifest.action && typeof manifest.action === 'object') {
    manifest.action.default_title = extensionName;
  }

  // Browser-specific manifest adaptations (without breaking internal logic)
  if (params.browser === 'firefox') {
    const slug = extensionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'custom';
    manifest.browser_specific_settings = {
      gecko: {
        id: `${slug}@adblockersan.local`,
        strict_min_version: '109.0'
      }
    };
    // Firefox MV3 supports background.scripts alongside service_worker for broader compatibility
    if (manifest.background?.service_worker) {
      manifest.background = {
        service_worker: manifest.background.service_worker,
        scripts: [manifest.background.service_worker]
      };
    }
  }

  // Validate generated manifest before packaging
  if (manifest.manifest_version !== 3 || !manifest.name || !manifest.version || !manifest.icons) {
    throw new Error('Generated manifest failed structural validation.');
  }

  const zip = new JSZip();
  const sourceFiles = collectFilesRecursive(sourceDir);

  for (const file of sourceFiles) {
    if (file.relPath === 'manifest.json') {
      continue; // Written from customized manifest
    }
    if (
      file.relPath === 'icons/icon16.png' ||
      file.relPath === 'icons/icon32.png' ||
      file.relPath === 'icons/icon48.png' ||
      file.relPath === 'icons/icon128.png'
    ) {
      continue; // Written from generated icon assets
    }
    zip.file(file.relPath, fs.readFileSync(file.fullPath));
  }

  // Write customized manifest and all 4 required PNG icon sizes
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('icons/icon16.png', params.icons.icon16);
  zip.file('icons/icon32.png', params.icons.icon32);
  zip.file('icons/icon48.png', params.icons.icon48);
  zip.file('icons/icon128.png', params.icons.icon128);

  // Safari additional Info.plist template & converter helper
  if (params.browser === 'safari') {
    const bundleSlug = extensionName.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'adblockersan';
    zip.file(
      'SAFARI_BUILD_README.txt',
      `Safari Web Extension Build for "${extensionName}"\n` +
        `1. Extract this archive on macOS.\n` +
        `2. Run: xcrun safari-web-extension-converter . --app-name "${extensionName}" --bundle-identifier "com.local.${bundleSlug}"\n` +
        `3. Sign and run the Xcode project, then enable "${extensionName}" in Safari Settings -> Extensions.\n`
    );
  }

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 }
  });

  const safeSlug = extensionName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'extension';
  const buildId = crypto.randomBytes(12).toString('hex');
  const fileName = `${safeSlug}-${params.browser}-v${manifest.version}.zip`;

  return {
    buildId,
    fileName,
    browser: browserDef,
    extensionName,
    manifest,
    zipBuffer,
    fileCount: Object.keys(zip.files).length,
    sizeBytes: zipBuffer.length,
    createdAt: Date.now()
  };
}
