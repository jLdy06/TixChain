import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { registerLocalTestnetRoutes } from './server/localTestnet.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  const isDev = process.env.SERVE_DEV === 'true';

  app.use(express.json());

  app.get('/healthz', (_req, res) => {
    res.status(200).json({ ok: true });
  });

  registerLocalTestnetRoutes(app);

  if (isDev) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtmlPath = path.join(distDir, 'index.html');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        if (fs.existsSync(indexHtmlPath)) {
          res.sendFile(indexHtmlPath);
        } else {
          res.status(404).send('Build output not found.');
        }
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `TixChain server (${isDev ? 'dev' : 'prod'}) listening on http://0.0.0.0:${PORT}`
    );
  });
}

void startServer();
