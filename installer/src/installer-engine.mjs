import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { detectSystemEnvironment } from './browser-detector.mjs';
import { verifyAndExtractPackage } from './package-verifier.mjs';

export function getExtensionsInstallBaseDir() {
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'AdBlockerSan', 'Extensions');
  }
  if (process.platform === 'win32') {
    const localApp = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localApp, 'AdBlockerSan', 'Extensions');
  }
  return path.join(os.homedir(), '.local', 'share', 'adblockersan', 'extensions');
}

/**
 * Generate legitimate Enterprise Policy artifacts (macOS .mobileconfig / Windows .reg / Firefox policies.json)
 * without attempting to bypass OS or browser security on unmanaged personal machines.
 */
export function generateEnterprisePolicyArtifact(browserId, extensionId, updateUrl) {
  if (process.platform === 'darwin' && ['chrome', 'edge', 'brave'].includes(browserId)) {
    const domain =
      browserId === 'edge'
        ? 'com.microsoft.Edge'
        : browserId === 'brave'
          ? 'com.brave.Browser'
          : 'com.google.Chrome';
    return {
      format: 'mobileconfig',
      fileName: `${browserId}-enterprise-policy.mobileconfig`,
      note: 'Requires MDM or macOS Admin approval to enforce ExtensionInstallForcelist.',
      content: `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>PayloadContent</key>
  <array>
    <dict>
      <key>PayloadType</key>
      <string>${domain}</string>
      <key>PayloadIdentifier</key>
      <string>com.adblockersan.policy.${browserId}</string>
      <key>PayloadVersion</key>
      <integer>1</integer>
      <key>ExtensionInstallForcelist</key>
      <array>
        <string>${extensionId};${updateUrl}</string>
      </array>
    </dict>
  </array>
  <key>PayloadDisplayName</key>
  <string>Ad Blocker San Enterprise Policy (${browserId})</string>
  <key>PayloadIdentifier</key>
  <string>com.adblockersan.profile.${browserId}</string>
  <key>PayloadType</key>
  <string>Configuration</string>
  <key>PayloadVersion</key>
  <integer>1</integer>
</dict>
</plist>`
    };
  }

  if (browserId === 'firefox') {
    return {
      format: 'json',
      fileName: 'policies.json',
      note: 'Place in Firefox distribution/policies.json (requires signed XPI URL and Admin privileges).',
      content: JSON.stringify(
        {
          policies: {
            ExtensionSettings: {
              [extensionId]: {
                installation_mode: 'force_installed',
                install_url: updateUrl
              }
            }
          }
        },
        null,
        2
      )
    };
  }

  return {
    format: 'reg',
    fileName: `${browserId}-enterprise-policy.reg`,
    note: 'Requires Windows Administrator or Group Policy deployment.',
    content:
      `Windows Registry Editor Version 5.00\r\n\r\n` +
      `[HKEY_LOCAL_MACHINE\\SOFTWARE\\Policies\\${
        browserId === 'edge' ? 'Microsoft\\Edge' : 'Google\\Chrome'
      }\\ExtensionInstallForcelist]\r\n` +
      `"1"="${extensionId};${updateUrl}"\r\n`
  };
}

/**
 * Execute the desktop-assisted installation workflow with explicit user consent.
 */
export async function runDesktopInstallation({
  zipBuffer,
  expectedSha256,
  browserId,
  extensionName,
  userConsented
}) {
  if (!userConsented) {
    throw new Error('Explicit user consent is required before preparing or modifying browser configuration.');
  }

  const env = detectSystemEnvironment();
  const targetBrowser = env.browsers.find((b) => b.id === browserId);
  if (!targetBrowser || !targetBrowser.installed) {
    return {
      ok: false,
      status: 'browser_not_installed',
      browserId,
      osName: env.osName,
      error: `${browserId} was not detected on this ${env.osName} machine.`,
      detectedBrowsers: env.browsers
    };
  }

  const safeSlug = String(extensionName || 'ad-blocker-san')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'ad-blocker-san';

  const installDir = path.join(getExtensionsInstallBaseDir(), `${safeSlug}-${browserId}`);
  const verified = await verifyAndExtractPackage(zipBuffer, installDir, expectedSha256);

  // Determine honest browser deployment state
  const isEnterprise = targetBrowser.managementMode === 'enterprise_managed';

  if (browserId === 'safari') {
    return {
      ok: true,
      status: 'requires_xcode_signing',
      installedSilently: false,
      browser: targetBrowser,
      osName: env.osName,
      installDir,
      sha256: verified.sha256,
      manifest: verified.manifest,
      hasXcodeConverter: env.hasXcodeConverter,
      message:
        'Package verified and extracted. Apple Safari requires wrapping and signing via Xcode (xcrun safari-web-extension-converter) and user activation in Safari -> Settings -> Extensions.'
    };
  }

  if (browserId === 'firefox') {
    const policy = generateEnterprisePolicyArtifact(
      'firefox',
      verified.manifest.browser_specific_settings?.gecko?.id || 'adblockersan@adblockersan.local',
      'https://addons.mozilla.org/'
    );
    fs.writeFileSync(path.join(installDir, policy.fileName), policy.content, 'utf8');

    return {
      ok: true,
      status: isEnterprise ? 'enterprise_policy_prepared' : 'requires_amo_signing_or_temp_load',
      installedSilently: false,
      browser: targetBrowser,
      osName: env.osName,
      installDir,
      sha256: verified.sha256,
      manifest: verified.manifest,
      enterprisePolicyFile: path.join(installDir, policy.fileName),
      message:
        'Verified Firefox package prepared. Release Firefox requires Mozilla AMO-signed XPIs for permanent installation; enterprise admins can deploy policies.json.'
    };
  }

  // Chromium browsers (Chrome, Edge, Brave, Opera)
  const policy = generateEnterprisePolicyArtifact(
    browserId,
    'bgcclghofegdfifebekhcnnkajoobddf',
    'https://microsoftedge.microsoft.com/addons/detail/bgcclghofegdfifebekhcnnkajoobddf'
  );
  fs.writeFileSync(path.join(installDir, policy.fileName), policy.content, 'utf8');

  return {
    ok: true,
    status: isEnterprise ? 'enterprise_policy_prepared' : 'prepared_awaiting_browser_confirm',
    installedSilently: false,
    browser: targetBrowser,
    osName: env.osName,
    installDir,
    sha256: verified.sha256,
    manifest: verified.manifest,
    enterprisePolicyFile: path.join(installDir, policy.fileName),
    message: isEnterprise
      ? `Enterprise-managed ${targetBrowser.name} detected. Policy profile generated alongside verified extension package.`
      : `Extension verified (SHA-256) and prepared at ${installDir}. On personal unmanaged ${env.osName}, ${targetBrowser.name} requires store approval or user confirmation in the browser to activate.`
  };
}
