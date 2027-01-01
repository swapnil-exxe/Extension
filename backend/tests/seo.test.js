import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../..');

const PUBLIC_ROUTES = [
  '/',
  '/screenshot-question-solver',
  '/ai-study-assistant',
  '/ocr-text-extraction',
  '/supported-browsers',
  '/installation-guide',
  '/local-vs-cloud-ai',
  '/faq'
];

test('SEO Technical Files: robots.txt and sitemap.xml are present and valid', () => {
  const robotsPath = path.join(rootDir, 'website/frontend/dist/robots.txt');
  const sitemapPath = path.join(rootDir, 'website/frontend/dist/sitemap.xml');

  assert.ok(fs.existsSync(robotsPath), 'robots.txt must exist in dist');
  assert.ok(fs.existsSync(sitemapPath), 'sitemap.xml must exist in dist');

  const robots = fs.readFileSync(robotsPath, 'utf8');
  assert.match(robots, /User-agent:\s*\*/);
  assert.match(robots, /User-agent:\s*OAI-SearchBot/);
  assert.match(robots, /User-agent:\s*PerplexityBot/);
  assert.match(robots, /Disallow:\s*\/api\//);
  assert.match(robots, /Disallow:\s*\/studio/);
  assert.match(robots, /Sitemap:\s*https:\/\/extension-w1ac\.onrender\.com\/sitemap\.xml/);

  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  for (const route of PUBLIC_ROUTES) {
    const loc = `https://extension-w1ac.onrender.com${route}`;
    assert.ok(sitemap.includes(`<loc>${loc}</loc>`), `sitemap.xml missing ${loc}`);
  }
  assert.ok(!sitemap.includes('/studio'), 'sitemap.xml must not list noindex /studio');
});

test('SEO HTTP Routes: Unique titles, descriptions, canonicals, JSON-LD, noindex /studio, and strict 404s', async () => {
  process.env.NODE_ENV = 'test';
  const { default: app } = await import('../server.js');
  const srv = app.listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));

  try {
    const base = `http://127.0.0.1:${srv.address().port}`;
    const seenTitles = new Set();

    for (const route of PUBLIC_ROUTES) {
      const res = await fetch(`${base}${route}`);
      assert.equal(res.status, 200, `Expected 200 for ${route}`);
      const html = await res.text();

      const titleMatch = html.match(/<title>(.*?)<\/title>/i);
      assert.ok(titleMatch && titleMatch[1], `Missing title on ${route}`);
      assert.ok(!seenTitles.has(titleMatch[1]), `Duplicate title on ${route}`);
      seenTitles.add(titleMatch[1]);

      assert.match(html, new RegExp(`<link rel="canonical" href="https://extension-w1ac\\.onrender\\.com${route}"`));
      assert.match(html, /<meta name="robots" content="index, follow"/);
      assert.match(html, /<meta property="og:title"/);
      assert.match(html, /<meta name="twitter:card"/);

      assert.match(html, /<meta name="google-site-verification" content="PdqhVcHqTWiII3E5WQgGk1t7_F5s8SJ58Ow_O3dW-uo"/);
      assert.ok(!/ad blocker/i.test(html), `Public route ${route} must not contain "Ad Blocker" terminology`);
      assert.match(html, /Beyonder AI|BEYON AI/, `Public route ${route} must include Beyonder AI / BEYON AI branding`);

      const ldMatch = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
      assert.ok(ldMatch, `Missing JSON-LD on ${route}`);
      const jsonLd = JSON.parse(ldMatch[1]);
      assert.equal(jsonLd['@context'], 'https://schema.org');
      assert.ok(Array.isArray(jsonLd['@graph']));
      assert.ok(!JSON.stringify(jsonLd).includes('aggregateRating'), 'Must not include fake aggregateRating');
      const org = jsonLd['@graph'].find((n) => n['@type'] === 'Organization');
      assert.equal(org?.name, 'Beyonder AI');
      assert.equal(org?.alternateName, 'BEYON AI');
    }

    // /studio should be noindex
    const studioRes = await fetch(`${base}/studio`);
    assert.equal(studioRes.status, 200);
    const studioHtml = await studioRes.text();
    assert.match(studioHtml, /<meta name="robots" content="noindex, nofollow"/);

    // Unknown route should return 404 (no soft-404)
    const missingRes = await fetch(`${base}/nonexistent-seo-route-404`);
    assert.equal(missingRes.status, 404);
  } finally {
    srv.close();
  }
});
