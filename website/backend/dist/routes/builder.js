import { Router } from 'express';
import { ICON_CATALOG } from '../icons/catalog.js';
import { generateIconsFromPreset, generateIconsFromUpload } from '../services/icon-processor.js';
import { BROWSER_CATALOG, buildPersonalizedPackage, validateBrowserId, validateExtensionName } from '../services/browser-packager.js';
const router = Router();
// Short-lived in-memory build store (TTL 15 minutes, max 50 packages)
const buildCache = new Map();
const BUILD_TTL_MS = 15 * 60 * 1000;
const MAX_BUILDS = 50;
function pruneBuildCache() {
    const now = Date.now();
    for (const [id, pkg] of buildCache.entries()) {
        if (now - pkg.createdAt > BUILD_TTL_MS) {
            buildCache.delete(id);
        }
    }
    while (buildCache.size >= MAX_BUILDS) {
        const oldest = buildCache.keys().next().value;
        if (!oldest)
            break;
        buildCache.delete(oldest);
    }
}
router.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'adblockersan-extension-studio', timestamp: Date.now() });
});
router.get('/browsers', (_req, res) => {
    res.json({ ok: true, browsers: BROWSER_CATALOG });
});
router.get('/icons', (_req, res) => {
    res.json({ ok: true, count: ICON_CATALOG.length, icons: ICON_CATALOG });
});
router.post('/build', async (req, res) => {
    try {
        const { extensionName, browser, iconType, iconId, uploadedImageBase64 } = req.body || {};
        const validName = validateExtensionName(extensionName);
        const validBrowser = validateBrowserId(browser);
        let icons;
        if (iconType === 'upload') {
            icons = await generateIconsFromUpload(uploadedImageBase64);
        }
        else {
            const targetIconId = typeof iconId === 'string' && iconId ? iconId : ICON_CATALOG[0].id;
            icons = await generateIconsFromPreset(targetIconId);
        }
        const built = await buildPersonalizedPackage({
            extensionName: validName,
            browser: validBrowser,
            icons
        });
        pruneBuildCache();
        buildCache.set(built.buildId, built);
        res.json({
            ok: true,
            buildId: built.buildId,
            fileName: built.fileName,
            downloadUrl: `/api/builder/download/${built.buildId}`,
            extensionName: built.extensionName,
            browser: built.browser,
            fileCount: built.fileCount,
            sizeBytes: built.sizeBytes,
            manifestPreview: {
                name: built.manifest.name,
                version: built.manifest.version,
                manifest_version: built.manifest.manifest_version,
                permissions: built.manifest.permissions,
                icons: built.manifest.icons
            }
        });
    }
    catch (err) {
        res.status(400).json({
            ok: false,
            error: err?.message || 'Failed to build custom extension package.'
        });
    }
});
router.get('/download/:buildId', (req, res) => {
    const buildId = String(req.params.buildId || '');
    const pkg = buildCache.get(buildId);
    if (!pkg) {
        res.status(404).json({ ok: false, error: 'Build expired or not found. Please generate your package again.' });
        return;
    }
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${pkg.fileName}"`);
    res.setHeader('Content-Length', String(pkg.zipBuffer.length));
    res.send(pkg.zipBuffer);
});
export default router;
