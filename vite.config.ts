import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
};

const MAX_LAB_BODY_BYTES = 25 * 1024 * 1024;
const LAB_IMAGE_PATH_RE = /^images\/lab\/[a-z0-9_-]+(\.thumb)?\.webp$/;

function benelgaLabDevApi(): Plugin {
  return {
    name: 'benelga-lab-dev-api',
    configureServer(server) {
      server.middlewares.use('/__benelga_lab/ping', (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, mode: 'local-disk' }));
      });

      server.middlewares.use('/__benelga_lab/publish', (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
          return;
        }

        const chunks: Buffer[] = [];
        let total = 0;
        let aborted = false;

        req.on('data', (chunk: Buffer) => {
          total += chunk.length;
          if (total > MAX_LAB_BODY_BYTES) {
            aborted = true;
            res.statusCode = 413;
            res.end(JSON.stringify({ ok: false, error: 'Payload too large (max 25 MB)' }));
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });

        req.on('end', () => {
          if (aborted) return;
          try {
            const raw = Buffer.concat(chunks).toString('utf-8');
            const body = JSON.parse(raw) as {
              catalog?: unknown;
              images?: Array<{ relPath: string; base64: string }>;
            };

            if (!body || typeof body.catalog !== 'object' || body.catalog === null) {
              res.statusCode = 400;
              res.end(JSON.stringify({ ok: false, error: 'Missing catalog payload' }));
              return;
            }

            const publicDir = path.resolve(process.cwd(), 'public');
            let writtenImages = 0;

            if (Array.isArray(body.images)) {
              for (const img of body.images) {
                if (!img || typeof img.relPath !== 'string' || typeof img.base64 !== 'string') {
                  continue;
                }
                const cleanRel = img.relPath.replace(/^\/+/, '');
                if (!LAB_IMAGE_PATH_RE.test(cleanRel)) {
                  res.statusCode = 400;
                  res.end(JSON.stringify({ ok: false, error: `Invalid image path: ${cleanRel}` }));
                  return;
                }
                const targetPath = path.resolve(publicDir, cleanRel);
                const labRoot = path.resolve(publicDir, 'images', 'lab');
                if (!targetPath.startsWith(labRoot + path.sep)) {
                  res.statusCode = 400;
                  res.end(JSON.stringify({ ok: false, error: 'Unsafe image path' }));
                  return;
                }
                fs.mkdirSync(path.dirname(targetPath), { recursive: true });
                const base64Clean = img.base64.replace(/^data:image\/webp;base64,/, '');
                fs.writeFileSync(targetPath, Buffer.from(base64Clean, 'base64'));
                writtenImages += 1;
              }
            }

            const catalogPath = path.resolve(publicDir, 'data', 'lab-catalog.json');
            fs.mkdirSync(path.dirname(catalogPath), { recursive: true });
            fs.writeFileSync(catalogPath, JSON.stringify(body.catalog, null, 2) + '\n', 'utf-8');

            res.statusCode = 200;
            res.end(JSON.stringify({ ok: true, writtenImages }));
          } catch (err) {
            res.statusCode = 500;
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Write failed',
              })
            );
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), benelgaLabDevApi()],
  build: {
    target: 'es2020',
    cssMinify: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'motion-vendor': ['gsap', 'lenis'],
          'firebase-vendor': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    headers: securityHeaders,
  },
  preview: {
    headers: securityHeaders,
  },
});
