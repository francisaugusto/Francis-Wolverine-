import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const uploadsDir = path.resolve(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_MEDIA_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024; // 12MB

function isSameOrigin(req: express.Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true; // Direct or same-origin navigation
  const host = req.headers.host;
  const appUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  try {
    const originUrl = new URL(origin);
    if (appUrl && originUrl.origin === new URL(appUrl).origin) return true;
    if (host && originUrl.host === host) return true;
  } catch {
    return false;
  }
  return false;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '18mb' }));

  // Serve user-uploaded media safely
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      next();
    },
    express.static(uploadsDir),
  );

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Instagram Graph API configuration status (no secret leakage)
  app.get('/api/instagram/status', (_req, res) => {
    const configured = Boolean(process.env.INSTAGRAM_ACCESS_TOKEN?.trim());
    res.json({ configured });
  });

  // Server-side proxy for Instagram Graph API recent media
  app.get('/api/instagram/feed', async (req, res) => {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN?.trim();
    const userId = (process.env.INSTAGRAM_USER_ID?.trim() || 'me').replace(/[^a-zA-Z0-9._-]/g, '');
    const requestedLimit = Number(req.query.limit);
    const limit = Number.isFinite(requestedLimit)
      ? Math.max(1, Math.min(50, Math.round(requestedLimit)))
      : 25;

    if (!token) {
      res.json({
        connected: false,
        reason: 'missing_token',
        posts: [],
      });
      return;
    }

    try {
      const fields = 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp';
      const apiUrl = `https://graph.instagram.com/${encodeURIComponent(userId)}/media?fields=${fields}&limit=${limit}&access_token=${encodeURIComponent(token)}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(apiUrl, { signal: controller.signal });
      clearTimeout(timeout);

      if (!response.ok) {
        const errPayload = await response.text();
        console.error('Instagram Graph API error:', response.status, errPayload.slice(0, 300));
        res.status(502).json({
          connected: false,
          reason: 'api_error',
          status: response.status,
          posts: [],
        });
        return;
      }

      const data = (await response.json()) as {
        data?: Array<{
          id: string;
          caption?: string;
          media_type?: string;
          media_url?: string;
          thumbnail_url?: string;
          permalink?: string;
          timestamp?: string;
        }>;
      };

      const posts = (data.data || [])
        .filter((item) => Boolean(item.permalink))
        .map((item) => {
          const match = item.permalink?.match(/\/(p|reel|tv)\/([A-Za-z0-9_-]+)/);
          return {
            id: item.id,
            caption: (item.caption || '').slice(0, 1000),
            mediaType: item.media_type === 'VIDEO' ? 'REEL' : item.media_type || 'IMAGE',
            thumbnailUrl: item.thumbnail_url || item.media_url || '',
            mediaUrl: item.media_url || '',
            permalink: item.permalink || '',
            shortcode: match ? match[2] : item.id,
            postedAt: item.timestamp ? new Date(item.timestamp).toLocaleDateString('pt-BR') : '',
          };
        });

      res.json({
        connected: true,
        posts,
      });
    } catch (error) {
      console.error('Instagram feed fetch failed:', error);
      res.status(500).json({
        connected: false,
        reason: 'network_error',
        posts: [],
      });
    }
  });

  // Upload endpoint for photos and short videos
  app.post('/api/upload', (req, res) => {
    if (!isSameOrigin(req)) {
      res.status(403).json({ error: 'Origem não autorizada.' });
      return;
    }

    const body = req.body as { mimeType?: string; dataBase64?: string };
    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.toLowerCase().trim() : '';
    const ext = ALLOWED_MEDIA_TYPES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Formato não suportado. Use JPG, PNG, WebP, GIF, MP4 ou WebM.' });
      return;
    }

    const raw = typeof body?.dataBase64 === 'string' ? body.dataBase64 : '';
    const stripped = raw.replace(/^data:[^;]+;base64,/, '');
    if (!stripped) {
      res.status(400).json({ error: 'Arquivo vazio.' });
      return;
    }

    const buffer = Buffer.from(stripped, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      res.status(400).json({ error: 'O arquivo deve ter no máximo 12 MB.' });
      return;
    }

    const safeName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    const targetPath = path.resolve(uploadsDir, safeName);
    if (!targetPath.startsWith(uploadsDir + path.sep)) {
      res.status(400).json({ error: 'Caminho inválido.' });
      return;
    }

    fs.writeFileSync(targetPath, buffer);
    res.json({
      url: `/uploads/${safeName}`,
      mimeType,
      size: buffer.length,
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
