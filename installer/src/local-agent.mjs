import http from 'node:http';
import { detectSystemEnvironment } from './browser-detector.mjs';
import { runDesktopInstallation } from './installer-engine.mjs';

const AGENT_PORT = Number(process.env.ADBLOCKERSAN_AGENT_PORT || 47821);

const ALLOWED_ORIGINS = new Set([
  'https://extension-w1ac.onrender.com',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://localhost:5173'
]);

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > 1024 * 1024) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (err) {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

export function createInstallerAgentServer() {
  return http.createServer(async (req, res) => {
    setCors(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === 'GET' && req.url === '/status') {
      const env = detectSystemEnvironment();
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          agent: 'adblockersan-desktop-installer',
          version: '1.0.3',
          ...env
        })
      );
      return;
    }

    if (req.method === 'POST' && req.url === '/install') {
      try {
        const body = await readJsonBody(req);
        const { downloadUrl, expectedSha256, browserId, extensionName, userConsented } = body;

        // Strictly validate download URL origin (only trusted HTTPS Studio or local dev)
        const parsedUrl = new URL(String(downloadUrl || ''));
        const isTrustedOrigin =
          parsedUrl.origin === 'https://extension-w1ac.onrender.com' ||
          parsedUrl.hostname === '127.0.0.1' ||
          parsedUrl.hostname === 'localhost';
        if (!isTrustedOrigin) {
          throw new Error(`Untrusted package origin: ${parsedUrl.origin}`);
        }

        const pkgRes = await fetch(parsedUrl.toString());
        if (!pkgRes.ok) {
          throw new Error(`Failed to fetch verified package (HTTP ${pkgRes.status})`);
        }
        const zipBuffer = Buffer.from(await pkgRes.arrayBuffer());

        const result = await runDesktopInstallation({
          zipBuffer,
          expectedSha256,
          browserId,
          extensionName,
          userConsented: Boolean(userConsented)
        });

        res.writeHead(result.ok ? 200 : 400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(result));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: false, error: err?.message || 'Installation failed' }));
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, error: 'Not found' }));
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const srv = createInstallerAgentServer();
  srv.listen(AGENT_PORT, '127.0.0.1', () => {
    console.log(`[Ad Blocker San Installer] Listening on http://127.0.0.1:${AGENT_PORT}`);
  });
}
