import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { detectSystemEnvironment } from '../../installer/src/browser-detector.mjs';
import { verifyAndExtractPackage, verifySha256 } from '../../installer/src/package-verifier.mjs';
import { runDesktopInstallation } from '../../installer/src/installer-engine.mjs';
import { createInstallerAgentServer } from '../../installer/src/local-agent.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Desktop Installer: Detects real installed browsers and management posture on macOS', () => {
  const env = detectSystemEnvironment();
  assert.equal(env.osName, 'macOS');
  const chrome = env.browsers.find((b) => b.id === 'chrome');
  const safari = env.browsers.find((b) => b.id === 'safari');
  assert.ok(chrome && chrome.installed, 'Google Chrome should be detected on this Mac');
  assert.ok(safari && safari.installed, 'Safari should be detected on this Mac');
  assert.equal(chrome.managementMode, 'personal_unmanaged');
});

test('Desktop Installer Security: Verifies SHA-256 integrity and rejects tampered packages', () => {
  const sample = Buffer.from('hello-extension');
  const digest = verifySha256(sample, null);
  assert.equal(verifySha256(sample, digest), digest);
  assert.throws(() => verifySha256(sample, '0000deadbeef'), /integrity check failed/i);
});

test('Desktop Installer Consent: Rejects installation without explicit user consent', async () => {
  await assert.rejects(
    () =>
      runDesktopInstallation({
        zipBuffer: Buffer.from(''),
        expectedSha256: null,
        browserId: 'chrome',
        extensionName: 'Focus Mode',
        userConsented: false
      }),
    /Explicit user consent is required/i
  );
});

test('Desktop Installer E2E: Builds verified package via Builder API and installs via Local Agent', async () => {
  process.env.NODE_ENV = 'test';
  const { default: backendApp } = await import('../server.js');
  const backendSrv = backendApp.listen(0, '127.0.0.1');
  const agentSrv = createInstallerAgentServer().listen(0, '127.0.0.1');
  await Promise.all([
    new Promise((r) => backendSrv.once('listening', r)),
    new Promise((r) => agentSrv.once('listening', r))
  ]);

  try {
    const backendBase = `http://127.0.0.1:${backendSrv.address().port}`;
    const agentBase = `http://127.0.0.1:${agentSrv.address().port}`;

    // 1. Check local agent /status
    const statusRes = await (await fetch(`${agentBase}/status`)).json();
    assert.equal(statusRes.ok, true);
    assert.equal(statusRes.agent, 'adblockersan-desktop-installer');

    // 2. Build personalized package with SHA-256
    const buildRes = await (
      await fetch(`${backendBase}/api/builder/build`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          extensionName: 'Focus Studio Test',
          browser: 'chrome',
          iconType: 'preset',
          iconId: 'neural-spark'
        })
      })
    ).json();
    assert.equal(buildRes.ok, true);
    assert.ok(buildRes.sha256 && buildRes.sha256.length === 64);

    // 3. Test installer script download endpoint
    const macDl = await fetch(`${backendBase}/api/builder/installer/macos`);
    assert.equal(macDl.status, 200);
    const winDl = await fetch(`${backendBase}/api/builder/installer/windows`);
    assert.equal(winDl.status, 200);

    // 4. Execute /install via Local Agent with explicit user consent
    const installRes = await (
      await fetch(`${agentBase}/install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          downloadUrl: `${backendBase}${buildRes.downloadUrl}`,
          expectedSha256: buildRes.sha256,
          browserId: 'chrome',
          extensionName: 'Focus Studio Test',
          userConsented: true
        })
      })
    ).json();

    assert.equal(installRes.ok, true);
    assert.equal(installRes.status, 'prepared_awaiting_browser_confirm');
    assert.equal(installRes.installedSilently, false);
    assert.equal(installRes.sha256, buildRes.sha256);
    assert.ok(fs.existsSync(path.join(installRes.installDir, 'manifest.json')));

    const extractedManifest = JSON.parse(
      fs.readFileSync(path.join(installRes.installDir, 'manifest.json'), 'utf8')
    );
    assert.equal(extractedManifest.name, 'Focus Studio Test');

    // Clean up test install directory
    fs.rmSync(installRes.installDir, { recursive: true, force: true });
  } finally {
    backendSrv.close();
    agentSrv.close();
  }
});
