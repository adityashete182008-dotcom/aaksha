import dotenv from 'dotenv';

dotenv.config();

function getModelName() {
  return (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
}

function clampScore(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 75;
  return Math.max(0, Math.min(100, Math.round(value)));
}

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error('Malformed AI JSON response');
  }
}

/**
 * Checks whether server-side Gemini credentials are present without exposing
 * any key material.
 */
export function isGeminiConfigured() {
  const key = process.env.GEMINI_API_KEY;
  return typeof key === 'string' && key.trim().length > 0;
}

export function getGeminiStatus() {
  return {
    aiConfigured: isGeminiConfigured(),
    model: getModelName(),
  };
}

/**
 * Calls Google Gemini Vision strictly on the server using process.env.GEMINI_API_KEY.
 * Returns either { mode: 'gemini', analysis } or { mode: 'fallback', analysis: null }.
 * Never leaks keys, headers, or raw credential errors to the client.
 */
export async function analyzeWithServerGemini({
  imageBase64,
  mimeType,
  telemetry,
  profile,
}) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { mode: 'fallback', analysis: null };
  }

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    throw new Error('Invalid image payload.');
  }

  const safeMime =
    mimeType === 'image/png' || mimeType === 'image/webp' ? mimeType : 'image/jpeg';

  const safeTelemetry = telemetry && typeof telemetry === 'object' ? telemetry : {};
  const safeProfile = profile && typeof profile === 'object' ? profile : {};

  const prompt = `You are AAKSHA, a world-class personal AI photography coach, posing director, and director of photography.
Analyze the attached photograph carefully.

Photographer personal profile:
- Preferred genre: ${safeProfile.preferredGenre || 'Portrait'}
- Skill level: ${safeProfile.skillLevel || 'Enthusiast'}
- Coaching goal: ${safeProfile.coachingGoal || 'Natural Posing'}

Pixel telemetry measured from the frame:
- Mean luminance: ${safeTelemetry.meanLuminance ?? 50}/100
- Contrast score: ${safeTelemetry.contrastScore ?? 50}/100
- Edge sharpness: ${safeTelemetry.sharpnessScore ?? 50}/100
- Shadow clipping: ${safeTelemetry.shadowClipPercent ?? 0}%
- Highlight clipping: ${safeTelemetry.highlightClipPercent ?? 0}%
- Estimated color temp: ${safeTelemetry.colorTempKelvin ?? 5600}K
- Detected key light quadrant: ${safeTelemetry.keyLightDirection ?? 'Balanced'}
- Horizon tilt estimate: ${safeTelemetry.horizonTiltDeg ?? 0} deg

Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "overallScore": number (0-100),
  "lightingScore": number (0-100),
  "compositionScore": number (0-100),
  "focusScore": number (0-100),
  "colorScore": number (0-100),
  "styleTag": string (2-3 words, e.g. "Neon Noir Portrait" or "Golden Minimalism"),
  "summary": string (2 concise sentences praising strengths and naming the #1 upgrade),
  "lightingDiagnosis": string (1-2 specific sentences on key light, falloff, and dynamic range),
  "compositionNotes": string (1-2 sentences on subject placement, rule of thirds, and leading lines),
  "cameraAngleAdvice": string (1-2 sentences on pitch, focal perspective, and framing distance),
  "recommendedSettings": {
    "aperture": string,
    "shutter": string,
    "iso": string,
    "focalLength": string
  },
  "recommendations": [
    {
      "category": "Lighting" | "Composition" | "Framing" | "Exposure" | "Color" | "Angle",
      "title": string,
      "insight": string,
      "impact": "High" | "Medium" | "Polish"
    }
  ],
  "poseRecommendation": {
    "detectedSubjectType": "Portrait / Person" | "Street / Candid" | "Architecture / Geometry" | "Landscape / Scene" | "Macro / Product",
    "poseTitle": string (3-5 words, e.g. "45-Degree Editorial Shoulder Turn" or "Low-Angle Leading Line Stance"),
    "stanceAndHands": string (1-2 actionable sentences on posture, shoulder/body angle, hands, or subject positioning),
    "chinAndGaze": string (1 crisp sentence on chin angle, head tilt, gaze direction, or focal direction),
    "cameraElevation": "Low Angle (-15°)" | "Eye Level (0°)" | "High Angle (+15°)" | "Three-Quarter Macro",
    "silhouetteTip": string (1 sentence on separating subject silhouette from background),
    "suggestedOverlay": "editorial-turn" | "over-shoulder" | "seated-portrait" | "power-stance" | "none"
  },
  "personalizedSuggestions": [
    {
      "title": string (3-5 words),
      "reason": string (tailored to photographer profile and frame),
      "actionStep": string (concrete step for the next 3 shots),
      "focusMetric": "Lighting" | "Composition" | "Posing" | "Focus" | "Color"
    }
  ],
  "liveGuidanceCues": [string, string, string],
  "nextShotPrompt": string
}
Provide 4 items in "recommendations", 3 items in "personalizedSuggestions", and 3 concise directives in "liveGuidanceCues".`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20_000);

  let response;
  try {
    response = await fetch(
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
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType: safeMime,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.4,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
  } catch (err) {
    console.error(
      `[AAKSHA AI] Network/timeout error during Gemini call:`,
      err instanceof Error ? err.message : 'Unknown'
    );
    return { mode: 'fallback', analysis: null };
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    console.error(`[AAKSHA AI] Upstream inference failed with status ${response.status}`);
    return { mode: 'fallback', analysis: null };
  }

  let parsed;
  try {
    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== 'string') {
      return { mode: 'fallback', analysis: null };
    }
    parsed = extractJsonObject(rawText);
  } catch (err) {
    console.error(
      '[AAKSHA AI] Failed to parse Gemini JSON output:',
      err instanceof Error ? err.message : 'Unknown'
    );
    return { mode: 'fallback', analysis: null };
  }

  return {
    mode: 'gemini',
    analysis: {
      overallScore: clampScore(parsed.overallScore),
      lightingScore: clampScore(parsed.lightingScore),
      compositionScore: clampScore(parsed.compositionScore),
      focusScore: clampScore(parsed.focusScore),
      colorScore: clampScore(parsed.colorScore),
      styleTag: String(parsed.styleTag || 'AI Studio Frame'),
      summary: String(parsed.summary || ''),
      lightingDiagnosis: String(parsed.lightingDiagnosis || ''),
      compositionNotes: String(parsed.compositionNotes || ''),
      cameraAngleAdvice: String(parsed.cameraAngleAdvice || ''),
      recommendedSettings: {
        aperture: String(parsed.recommendedSettings?.aperture || 'f/2.8'),
        shutter: String(parsed.recommendedSettings?.shutter || '1/200s'),
        iso: String(parsed.recommendedSettings?.iso || 'ISO 200'),
        focalLength: String(parsed.recommendedSettings?.focalLength || '50mm'),
      },
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations.slice(0, 4)
        : [],
      poseRecommendation: parsed.poseRecommendation || undefined,
      personalizedSuggestions: Array.isArray(parsed.personalizedSuggestions)
        ? parsed.personalizedSuggestions.slice(0, 3)
        : undefined,
      liveGuidanceCues: Array.isArray(parsed.liveGuidanceCues)
        ? parsed.liveGuidanceCues.slice(0, 3)
        : undefined,
      nextShotPrompt: String(parsed.nextShotPrompt || ''),
      source: 'gemini',
    },
  };
}
