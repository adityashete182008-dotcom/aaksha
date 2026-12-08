import dotenv from 'dotenv';

dotenv.config();

function getModelName() {
  return (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim() || 'gemini-2.5-flash';
}

function clampNumber(val, min, max, fallback) {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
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
 * Generates requirement-tailored camera angle, subject placement, framing,
 * and intelligent photography guidance via Gemini when GEMINI_API_KEY is configured.
 * Falls back cleanly to { mode: 'fallback', guidance: null } otherwise.
 */
export async function generateRequirementsGuidance(requirements) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return { mode: 'fallback', guidance: null };
  }

  const safeReq = requirements && typeof requirements === 'object' ? requirements : {};
  const subjectType = String(safeReq.subjectType || 'Solo Portrait');
  const mood = String(safeReq.mood || 'Editorial Aesthetic');
  const lighting = String(safeReq.lighting || 'Golden Hour Backlight');
  const framing = String(safeReq.framing || 'Waist-Up 3/4');
  const customPrompt = String(safeReq.customPrompt || '').trim().slice(0, 400);

  const prompt = `You are AAKSHA, an expert Director of Photography and AI Photography Coach.
A photographer wants precise guidance on camera angles, subject placement, and framing based on these requirements:
- Subject: ${subjectType}
- Desired Mood: ${mood}
- Lighting / Environment: ${lighting}
- Framing Scale: ${framing}
- Custom User Note: ${customPrompt || 'None provided'}

Return ONLY valid JSON matching this exact schema (no markdown fences):
{
  "planTitle": string (4-6 words),
  "summary": string (1-2 concise sentences tailored directly to the user's requirements),
  "cameraAngle": {
    "elevationLabel": string (e.g. "Low Angle (-12°)" or "Eye Level (0°)" or "Slightly Above Eye (+10°)"),
    "pitchDeg": number (between -35 and 35),
    "cameraHeight": string (e.g. "Chest / Waist height (~110cm)" or "Exact eye level"),
    "focalLength": string (e.g. "50mm" or "35mm" or "85mm"),
    "distanceHint": string (e.g. "1.8m – 2.4m from subject"),
    "whyItWorks": string (1-2 sentences explaining the optical perspective effect)
  },
  "subjectPlacement": {
    "anchorZone": string (e.g. "Left Upper Third (33%, 35%)"),
    "anchorCoords": { "x": number (15-85), "y": number (20-80) },
    "gazeDirection": "left" | "right" | "center",
    "leadSpacePercent": number (20-55),
    "placementTip": string (1-2 actionable sentences on rule-of-thirds, negative space, or background separation)
  },
  "framingAndCrop": {
    "framingLabel": string,
    "headroomPercent": number (5-22),
    "cropSafeZone": string (where to cleanly cut frame without slicing joints),
    "horizonRule": string (e.g. "Lower third line" or "Level at eye-line"),
    "aperture": string,
    "shutter": string,
    "iso": string,
    "evOffset": string
  },
  "intelligentSuggestions": [
    {
      "title": string (3-5 words),
      "category": "Camera Angle" | "Subject Placement" | "Framing" | "Lighting",
      "suggestion": string (concrete step),
      "reason": string (why it matches the user's requirement)
    }
  ],
  "commonMistakeToAvoid": string (1 crisp sentence warning against the top pitfall for this setup)
}
Provide exactly 4 items in "intelligentSuggestions" covering Camera Angle, Subject Placement, Framing, and Lighting.`;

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
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.45,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
  } catch (err) {
    console.error(
      '[AAKSHA Guidance AI] Network/timeout error:',
      err instanceof Error ? err.message : 'Unknown'
    );
    return { mode: 'fallback', guidance: null };
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    return { mode: 'fallback', guidance: null };
  }

  let parsed;
  try {
    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText || typeof rawText !== 'string') {
      return { mode: 'fallback', guidance: null };
    }
    parsed = extractJsonObject(rawText);
  } catch (err) {
    console.error(
      '[AAKSHA Guidance AI] JSON parse error:',
      err instanceof Error ? err.message : 'Unknown'
    );
    return { mode: 'fallback', guidance: null };
  }
  const gaze =
    parsed?.subjectPlacement?.gazeDirection === 'left' ||
    parsed?.subjectPlacement?.gazeDirection === 'right'
      ? parsed.subjectPlacement.gazeDirection
      : 'center';

  return {
    mode: 'gemini',
    guidance: {
      planTitle: String(parsed.planTitle || `${subjectType} Framing Blueprint`),
      summary: String(parsed.summary || ''),
      cameraAngle: {
        elevationLabel: String(parsed.cameraAngle?.elevationLabel || 'Eye Level (0°)'),
        pitchDeg: clampNumber(parsed.cameraAngle?.pitchDeg, -35, 35, 0),
        cameraHeight: String(parsed.cameraAngle?.cameraHeight || 'Subject eye level'),
        focalLength: String(parsed.cameraAngle?.focalLength || '50mm'),
        distanceHint: String(parsed.cameraAngle?.distanceHint || '1.8m – 2.5m'),
        whyItWorks: String(parsed.cameraAngle?.whyItWorks || ''),
      },
      subjectPlacement: {
        anchorZone: String(parsed.subjectPlacement?.anchorZone || 'Upper Left Third'),
        anchorCoords: {
          x: clampNumber(parsed.subjectPlacement?.anchorCoords?.x, 15, 85, 33),
          y: clampNumber(parsed.subjectPlacement?.anchorCoords?.y, 20, 80, 38),
        },
        gazeDirection: gaze,
        leadSpacePercent: clampNumber(parsed.subjectPlacement?.leadSpacePercent, 15, 60, 35),
        placementTip: String(parsed.subjectPlacement?.placementTip || ''),
      },
      framingAndCrop: {
        framingLabel: String(parsed.framingAndCrop?.framingLabel || framing),
        headroomPercent: clampNumber(parsed.framingAndCrop?.headroomPercent, 4, 25, 10),
        cropSafeZone: String(parsed.framingAndCrop?.cropSafeZone || ''),
        horizonRule: String(parsed.framingAndCrop?.horizonRule || ''),
        aperture: String(parsed.framingAndCrop?.aperture || 'f/2.2'),
        shutter: String(parsed.framingAndCrop?.shutter || '1/250s'),
        iso: String(parsed.framingAndCrop?.iso || 'ISO 200'),
        evOffset: String(parsed.framingAndCrop?.evOffset || '0.0 EV'),
      },
      intelligentSuggestions: Array.isArray(parsed.intelligentSuggestions)
        ? parsed.intelligentSuggestions.slice(0, 4)
        : [],
      commonMistakeToAvoid: String(parsed.commonMistakeToAvoid || ''),
      source: 'gemini',
    },
  };
}
