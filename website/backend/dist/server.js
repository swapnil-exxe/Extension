import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import builderRouter from './routes/builder.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export function createApp() {
    const app = express();
    app.use(helmet({
        contentSecurityPolicy: false
    }));
    app.use(cors());
    app.use(express.json({ limit: '8mb' }));
    app.use('/api/builder', builderRouter);
    const frontendDist = path.resolve(__dirname, '../../frontend/dist');
    if (fs.existsSync(frontendDist)) {
        app.use(express.static(frontendDist));
        app.get('*', (_req, res) => {
            res.sendFile(path.join(frontendDist, 'index.html'));
        });
    }
    return app;
}
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
    const PORT = Number(process.env.STUDIO_PORT || 3001);
    const app = createApp();
    app.listen(PORT, '127.0.0.1', () => {
        console.log(`[Ad Blocker San Studio] Backend listening on http://127.0.0.1:${PORT}`);
    });
}
