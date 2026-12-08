import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { analyzeWithServerGemini, getGeminiStatus } from './server/geminiHandler.js';
import { handleChatMessage } from './server/chatHandler.js';
import { generateRequirementsGuidance } from './server/guidanceHandler.js';
import {
  handleSendOtp,
  handleVerifyOtp,
  verifySessionToken,
} from './server/otpAuthHandler.js';

function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes <= maxBytes) {
        chunks.push(chunk);
      }
    });

    req.on('end', () => {
      if (totalBytes > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { statusCode: 400 }));
      }
    });

    req.on('error', reject);
  });
}

function aakshaApiPlugin() {
  const attachMiddleware = (middlewares) => {
    middlewares.use('/api/health', (_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ status: 'ok', ...getGeminiStatus() }));
    });

    middlewares.use('/api/auth/send-otp', async (req, res, next) => {
      if (req.method !== 'POST') {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      try {
        const body = await readJsonBody(req, 64 * 1024);
        const result = await handleSendOtp(body);
        res.statusCode = result.statusCode;
        res.end(JSON.stringify(result.payload));
      } catch (err) {
        res.statusCode = err?.statusCode || 400;
        res.end(
          JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unable to send OTP.',
          })
        );
      }
    });

    middlewares.use('/api/auth/verify-otp', async (req, res, next) => {
      if (req.method !== 'POST') {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      try {
        const body = await readJsonBody(req, 64 * 1024);
        const result = await handleVerifyOtp(body);
        res.statusCode = result.statusCode;
        res.end(JSON.stringify(result.payload));
      } catch (err) {
        res.statusCode = err?.statusCode || 400;
        res.end(
          JSON.stringify({
            ok: false,
            error: err instanceof Error ? err.message : 'Unable to verify OTP.',
          })
        );
      }
    });

    middlewares.use('/api/auth/session', (req, res, next) => {
      if (req.method !== 'GET') {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      const authHeader = String(req.headers.authorization || '');
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = verifySessionToken(token);
      if (!claims) {
        res.statusCode = 401;
        res.end(JSON.stringify({ ok: false, authenticated: false }));
        return;
      }
      res.statusCode = 200;
      res.end(JSON.stringify({ ok: true, authenticated: true, session: claims }));
    });

    middlewares.use('/api/guidance', async (req, res, next) => {
      if (req.method !== 'POST') {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      try {
        const body = await readJsonBody(req, 64 * 1024);
        const result = await generateRequirementsGuidance(body);
        res.statusCode = 200;
        res.end(JSON.stringify(result));
      } catch (err) {
        console.error(
          '[AAKSHA Dev API] Guidance error:',
          err instanceof Error ? err.message : 'Unknown'
        );
        res.statusCode = 200;
        res.end(JSON.stringify({ mode: 'fallback', guidance: null }));
      }
    });

    middlewares.use('/api/chat', async (req, res, next) => {
      if (req.method !== 'POST') {
        next();
        return;
      }
      res.setHeader('Content-Type', 'application/json');
      try {
        const body = await readJsonBody(req, 128 * 1024);
        const result = await handleChatMessage(body);
        res.statusCode = 200;
        res.end(JSON.stringify(result));
      } catch (err) {
        console.error(
          '[AAKSHA Dev API] Chat error:',
          err instanceof Error ? err.message : 'Unknown'
        );
        res.statusCode = 200;
        res.end(JSON.stringify({ mode: 'fallback', reply: null }));
      }
    });

    middlewares.use('/api/analyze', async (req, res, next) => {
      if (req.method !== 'POST') {
        next();
        return;
      }

      res.setHeader('Content-Type', 'application/json');
      try {
        const body = await readJsonBody(req, 8 * 1024 * 1024);
        const result = await analyzeWithServerGemini(body);
        res.statusCode = 200;
        res.end(JSON.stringify(result));
      } catch (err) {
        if (err?.statusCode === 413) {
          res.statusCode = 413;
          res.end(JSON.stringify({ mode: 'fallback', analysis: null }));
          return;
        }
        console.error(
          '[AAKSHA Dev API] Analyze error:',
          err instanceof Error ? err.message : 'Unknown'
        );
        res.statusCode = 200;
        res.end(JSON.stringify({ mode: 'fallback', analysis: null }));
      }
    });
  };

  return {
    name: 'aaksha-server-api',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), aakshaApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three', '@react-three/fiber', '@react-three/drei'],
          motion: ['framer-motion'],
          router: ['react-router-dom'],
        },
      },
    },
  },
});
