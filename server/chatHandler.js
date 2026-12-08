import dotenv from 'dotenv';

dotenv.config();

function getModelName() {
  return (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
}

/**
 * Handles conversational troubleshooting & photography coaching via Gemini when
 * GEMINI_API_KEY is configured, returning { mode: 'fallback', reply: null } otherwise.
 */
export async function handleChatMessage(body) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { mode: 'fallback', reply: null };
  }

  const messages = Array.isArray(body?.messages) ? body.messages.slice(-12) : [];
  if (messages.length === 0) {
    return { mode: 'fallback', reply: null };
  }

  const ctx = body?.context && typeof body.context === 'object' ? body.context : {};
  const systemPrompt = `You are AAKSHA AI Assistant, a friendly, expert photography coach and app troubleshooter embedded inside the AAKSHA AI Photography website.

App modules & capabilities you know accurately:
- Camera Studio (/studio): Live WebRTC camera, mobile-style tap-to-focus + vertical Sun brightness slider (swipe up/down or drag Sun), Auto / Pro Mode (ISO, Shutter Speed, WB Kelvin, Saturation) / Night Mode (1.2s-3.0s multi-frame stacking with shadow lift), 3rds/Phi/Crosshair grids, AI Placement overlay, Live Movement Detection, Pose Directing Script, and 21-pose Suggestion Library.
- AI Guidance Planner (/studio & /dashboard): Generates tailored Camera Angle, Subject Placement, Framing, and Exposure plans from Subject, Lighting, Mood, Framing Scale, and custom prompts.
- Color Studio (/editor): Color grading presets and sliders with export.
- Analysis Lab (/analysis): Optical histogram, key-light vector, Rule-of-Thirds saliency, tilt diagnostics, and AI photo critique.
- OTP Sign In (/signin): Passwordless 6-digit Email or Phone OTP (with 5-minute expiry, 30s resend cooldown, and local dev-inbox preview if Resend/Twilio keys aren't set).
- Gemini Cloud Vision: Activated when GEMINI_API_KEY is set in the server .env file; otherwise runs on Local Optical Telemetry AI.

Current user context:
- Active page: ${String(ctx.route || '/')}
- Preferred genre: ${String(ctx.preferredGenre || 'Portrait')}
- Skill level: ${String(ctx.skillLevel || 'Enthusiast')}
- Coaching goal: ${String(ctx.coachingGoal || 'Natural Posing')}
- Latest shot summary: ${String(ctx.latestShotSummary || 'None')}

Instructions:
- Solve the user's photography or app problem clearly, concisely, and practically using bullet points or numbered steps when helpful.
- Reference exact AAKSHA features/pages when relevant.
- Keep responses focused and easy to read (under ~180 words unless detailed steps are requested).`;

  const contents = messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.text || '').slice(0, 1500) }],
  }));

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20_000);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        getModelName()
      )}:generateContent`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents,
          generationConfig: {
            temperature: 0.55,
            maxOutputTokens: 512,
          },
        }),
      }
    );

    if (!response.ok) {
      return { mode: 'fallback', reply: null };
    }

    const payload = await response.json();
    const reply = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply || typeof reply !== 'string' || !reply.trim()) {
      return { mode: 'fallback', reply: null };
    }

    return {
      mode: 'gemini',
      reply: reply.trim(),
    };
  } catch (err) {
    console.error(
      '[AAKSHA Chat AI] Upstream error:',
      err instanceof Error ? err.message : 'Unknown'
    );
    return { mode: 'fallback', reply: null };
  } finally {
    clearTimeout(timeoutId);
  }
}
