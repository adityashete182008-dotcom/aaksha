import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWithServerGemini, getGeminiStatus } from '../server/geminiHandler.js';
import { generateRequirementsGuidance } from '../server/guidanceHandler.js';
import { handleChatMessage } from '../server/chatHandler.js';

test('getGeminiStatus returns boolean aiConfigured and non-empty model without leaking secrets', () => {
  const status = getGeminiStatus();
  assert.equal(typeof status.aiConfigured, 'boolean');
  assert.ok(status.model.length > 0);
  assert.equal('apiKey' in status, false);
});

test('server AI handlers fall back gracefully when GEMINI_API_KEY is unset', async () => {
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = '';

  try {
    const analyzeRes = await analyzeWithServerGemini({
      imageBase64: 'AA==',
      mimeType: 'image/jpeg',
      telemetry: {},
      profile: {},
    });
    assert.deepEqual(analyzeRes, { mode: 'fallback', analysis: null });

    const guidanceRes = await generateRequirementsGuidance({
      subjectType: 'Solo Portrait',
      mood: 'Editorial Aesthetic',
      lighting: 'Golden Hour Backlight',
      framing: 'Waist-Up 3/4',
      customPrompt: '',
    });
    assert.deepEqual(guidanceRes, { mode: 'fallback', guidance: null });

    const chatRes = await handleChatMessage({
      messages: [{ role: 'user', text: 'Why are my photos blurry?' }],
      context: { route: '/studio' },
    });
    assert.deepEqual(chatRes, { mode: 'fallback', reply: null });
  } finally {
    process.env.GEMINI_API_KEY = prevKey;
  }
});
