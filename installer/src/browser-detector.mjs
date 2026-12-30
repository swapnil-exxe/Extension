import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/**
 * Detect installed supported browsers and management posture (Personal Unmanaged vs Enterprise-Managed)
 * on macOS and Windows.
 */
export function detectSystemEnvironment() {
  const platform = process.platform; // 'darwin', 'win32', 'linux'
  const browsers = [];

  if (platform === 'darwin') {
    const macCandidates = [
      { id: 'chrome', name: 'Google Chrome', appPath: '/Applications/Google Chrome.app', plistId: 'com.google.Chrome' },
      { id: 'edge', name: 'Microsoft Edge', appPath: '/Applications/Microsoft Edge.app', plistId: 'com.microsoft.Edge' },
      { id: 'brave', name: 'Brave', appPath: '/Applications/Brave Browser.app', plistId: 'com.brave.Browser' },
      { id: 'opera', name: 'Opera', appPath: '/Applications/Opera.app', plistId: 'com.operasoftware.Opera' },
      { id: 'firefox', name: 'Mozilla Firefox', appPath: '/Applications/Firefox.app', plistId: 'org.mozilla.firefox' },
      { id: 'safari', name: 'Safari', appPath: '/Applications/Safari.app', plistId: 'com.apple.Safari' }
    ];

    for (const b of macCandidates) {
      const installed = fs.existsSync(b.appPath);
      const managedPlist = `/Library/Managed Preferences/${b.plistId}.plist`;
      const isEnterpriseManaged = fs.existsSync(managedPlist);
      browsers.push({
        id: b.id,
        name: b.name,
        installed,
        installPath: installed ? b.appPath : null,
        managementMode: isEnterpriseManaged ? 'enterprise_managed' : 'personal_unmanaged'
      });
    }
  } else if (platform === 'win32') {
    const pf = process.env.ProgramFiles || 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)';
    const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');

    const winCandidates = [
      {
        id: 'chrome',
        name: 'Google Chrome',
        paths: [
          path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
          path.join(localApp, 'Google', 'Chrome', 'Application', 'chrome.exe')
        ]
      },
      {
        id: 'edge',
        name: 'Microsoft Edge',
        paths: [
          path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
          path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
        ]
      },
      {
        id: 'brave',
        name: 'Brave',
        paths: [
          path.join(pf, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe'),
          path.join(localApp, 'BraveSoftware', 'Brave-Browser', 'Application', 'brave.exe')
        ]
      },
      {
        id: 'opera',
        name: 'Opera',
        paths: [
          path.join(localApp, 'Programs', 'Opera', 'opera.exe'),
          path.join(pf, 'Opera', 'opera.exe')
        ]
      },
      {
        id: 'firefox',
        name: 'Mozilla Firefox',
        paths: [
          path.join(pf, 'Mozilla Firefox', 'firefox.exe'),
          path.join(pf86, 'Mozilla Firefox', 'firefox.exe')
        ]
      }
    ];

    for (const b of winCandidates) {
      const foundPath = b.paths.find((p) => fs.existsSync(p)) || null;
      browsers.push({
        id: b.id,
        name: b.name,
        installed: Boolean(foundPath),
        installPath: foundPath,
        managementMode: 'personal_unmanaged'
      });
    }
  }

  let hasXcodeConverter = false;
  if (platform === 'darwin') {
    try {
      execFileSync('xcrun', ['--find', 'safari-web-extension-converter'], { stdio: 'ignore', timeout: 2000 });
      hasXcodeConverter = true;
    } catch (_) {}
  }

  return {
    platform,
    osName: platform === 'darwin' ? 'macOS' : platform === 'win32' ? 'Windows' : platform,
    arch: process.arch,
    browsers,
    hasXcodeConverter
  };
}
