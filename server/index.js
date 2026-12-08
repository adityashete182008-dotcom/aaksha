import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { analyzeWithServerGemini, getGeminiStatus } from './geminiHandler.js';
import { handleChatMessage } from './chatHandler.js';
import { generateRequirementsGuidance } from './guidanceHandler.js';
import {
  handleSendOtp,
  handleVerifyOtp,
  verifySessionToken,
} from './otpAuthHandler.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const port = Number(process.env.PORT || 8787);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', ...getGeminiStatus() });
});

app.post('/api/auth/send-otp', async (req, res) => {
  try {
    const result = await handleSendOtp(req.body || {});
    res.status(result.statusCode).json(result.payload);
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to send OTP.',
    });
  }
});

app.post('/api/auth/verify-otp', async (req, res) => {
  try {
    const result = await handleVerifyOtp(req.body || {});
    res.status(result.statusCode).json(result.payload);
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to verify OTP.',
    });
  }
});

app.get('/api/auth/session', (req, res) => {
  const authHeader = String(req.headers.authorization || '');
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = verifySessionToken(token);
  if (!claims) {
    res.status(401).json({ ok: false, authenticated: false });
    return;
  }
  res.json({ ok: true, authenticated: true, session: claims });
});

app.post('/api/guidance', async (req, res) => {
  try {
    const result = await generateRequirementsGuidance(req.body || {});
    res.json(result);
  } catch (err) {
    console.error('[AAKSHA API] Guidance error:', err instanceof Error ? err.message : 'Unknown');
    res.status(200).json({ mode: 'fallback', guidance: null });
  }
});

app.post('/api/chat', async (req, res) => {
  try {
    const result = await handleChatMessage(req.body || {});
    res.json(result);
  } catch (err) {
    console.error('[AAKSHA API] Chat error:', err instanceof Error ? err.message : 'Unknown');
    res.status(200).json({ mode: 'fallback', reply: null });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const result = await analyzeWithServerGemini(req.body || {});
    res.json(result);
  } catch (err) {
    console.error('[AAKSHA API] Analyze error:', err instanceof Error ? err.message : 'Unknown');
    res.status(200).json({ mode: 'fallback', analysis: null });
  }
});

app.use(express.static(distDir));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(port, '127.0.0.1', () => {
  console.log(`AAKSHA server listening at http://127.0.0.1:${port}`);
});

