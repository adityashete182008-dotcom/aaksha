import type { PhotoSession, PhotographerProfile } from '../types/photography';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  source?: 'gemini' | 'assistant';
  suggestedAction?: {
    label: string;
    to: string;
  };
  timestamp: string;
}

export interface ChatContextPayload {
  route: string;
  profile: PhotographerProfile;
  latestSession: PhotoSession | null;
}

export async function sendChatPrompt(
  history: ChatMessage[],
  context: ChatContextPayload
): Promise<{
  text: string;
  source: 'gemini' | 'assistant';
  suggestedAction?: { label: string; to: string };
}> {
  const latestShotSummary = context.latestSession
    ? `${context.latestSession.title} (Overall ${context.latestSession.analysis.overallScore}/100, Light ${context.latestSession.analysis.lightingScore}, Comp ${context.latestSession.analysis.compositionScore}, Focus ${context.latestSession.analysis.focusScore}, Color ${context.latestSession.analysis.colorScore})`
    : 'No photo analyzed yet';

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history.map((m) => ({ role: m.role, text: m.text })),
        context: {
          route: context.route,
          preferredGenre: context.profile.preferredGenre,
          skillLevel: context.profile.skillLevel,
          coachingGoal: context.profile.coachingGoal,
          latestShotSummary,
        },
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { mode?: string; reply?: string | null };
      if (data.mode === 'gemini' && data.reply) {
        return {
          text: data.reply,
          source: 'gemini',
          suggestedAction: inferSuggestedAction(
            history[history.length - 1]?.text || '',
            context.route
          ),
        };
      }
    }
  } catch {
    // Fall back gracefully to built-in troubleshooting assistant
  }

  const lastUserMsg = history[history.length - 1]?.text || '';
  return buildSmartTroubleshootingReply(lastUserMsg, context);
}

function inferSuggestedAction(
  query: string,
  currentRoute: string
): { label: string; to: string } | undefined {
  const q = query.toLowerCase();
  if (/otp|sign\s*in|login|account|code|email|phone/.test(q) && currentRoute !== '/signin') {
    return { label: 'Open OTP Sign In', to: '/signin' };
  }
  if (/color|grade|preset|lut|edit|saturation|tint|warm/.test(q) && currentRoute !== '/editor') {
    return { label: 'Open Color Studio', to: '/editor' };
  }
  if (/histogram|telemetry|score|analysis|lab|clipping/.test(q) && currentRoute !== '/analysis') {
    return { label: 'Open Analysis Lab', to: '/analysis' };
  }
  if (
    /camera|blur|dark|night|pro mode|bright|pose|angle|framing|shoot|focus/.test(q) &&
    currentRoute !== '/studio'
  ) {
    return { label: 'Open Camera Studio', to: '/studio' };
  }
  return undefined;
}

export function buildSmartTroubleshootingReply(
  rawQuery: string,
  context: ChatContextPayload
): {
  text: string;
  source: 'assistant';
  suggestedAction?: { label: string; to: string };
} {
  const q = rawQuery.toLowerCase().trim();
  const { profile, latestSession, route } = context;

  // 1. Camera access / hardware / black screen issues
  if (/camera.*(not|won't|wont|fail|error|black|open|work|permission)|webcam|mic|device/.test(q)) {
    return {
      text: [
        'Here is how to fix live camera issues:',
        '1. Make sure you are accessing the site on `localhost` or `https://` (browsers block camera hardware on plain HTTP).',
        '2. Click the lock/camera icon in your browser address bar and set **Camera** to **Allow**, then click **Start Live Camera** again.',
        '3. If another app (Zoom, Teams, Discord, OBS) is holding your webcam, close it first or pick another lens under **Studio Optics Controls → Camera Lens Source**.',
        '4. Still testing without a webcam? Click **Upload Photo** or pick any shot under **Test With Curated Shots** to run full AI analysis.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Go to Camera Studio', to: '/studio' } : undefined,
    };
  }

  // 2. Blurry / shaky / out-of-focus photos
  if (/blur|shaky|shake|soft|out of focus|sharp|focus/.test(q)) {
    return {
      text: [
        'To get razor-sharp photos right away:',
        '1. In **Camera Studio**, tap directly on your subject’s eyes or edge in the viewfinder to lock the **Focus Reticle**.',
        '2. Switch to **Pro Mode** below the viewfinder and set **Shutter Speed** to `1/250s` or `1/500s` (or `1/125s` for still portraits).',
        '3. Enable **Live Movement Detection** and toggle **Auto-Shoot When Steady** so the shutter fires automatically only when your hand stability reaches 86%+.',
        '4. Step slightly back (at least 0.5m) if your lens cannot focus too close.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Open Camera Studio', to: '/studio' } : undefined,
    };
  }

  // 3. Dark / low-light / Night Mode
  if (/dark|night|low light|dim|shadow|grain|noise|midnight/.test(q)) {
    return {
      text: [
        'For clean, bright low-light & night shots:',
        '1. Select **Night Mode** right below the live viewfinder in Camera Studio and choose **2.0s Night (6f)** or **3.0s Deep (9f)**.',
        '2. Raise **Low-Light Shadow Lift** (`+30%` to `+45%`) and hold steady while Night Mode stacks multiple frames to cut digital noise.',
        '3. You can also tap the viewfinder and drag the **vertical Sun (`☀️`) slider** upward (or swipe up) for instant live brightness boost.',
        '4. Position your subject facing a shop window, streetlamp, or phone screen bounce rather than standing in total darkness.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Try Night Mode in Studio', to: '/studio' } : undefined,
    };
  }

  // 4. Brightness adjuster / overexposed / washed out
  if (/bright|exposure|overexpos|too light|washed|sun slider|ev\b/.test(q)) {
    return {
      text: [
        'How to control live brightness & prevent blown highlights:',
        '1. Tap anywhere on the live viewfinder to reveal the **mobile vertical Sun (`☀️`) bar** right next to the focus square.',
        '2. Drag the Sun handle up/down (or swipe vertically anywhere on the viewfinder) from `-1.4 EV` to `+1.4 EV`. Double-tap the Sun or click **Reset** to return to `0.0 EV`.',
        '3. If skies or neon signs look washed out, pull brightness down to `-0.4 EV` (`80%`) to preserve highlight detail.',
        '4. After adjusting brightness on an uploaded photo, click **Re-Analyze Frame** so AI evaluates your adjusted exposure.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Open Camera Studio', to: '/studio' } : undefined,
    };
  }

  // 5. Pro Mode settings (ISO / Shutter / Kelvin)
  if (/pro mode|iso|shutter|kelvin|white balance|manual/.test(q)) {
    return {
      text: [
        'Quick **Pro Mode** cheat-sheet for live shooting:',
        '• **ISO**: Keep `100–200` outdoors in bright sun, `400` indoors/window light, `800–1600` at night.',
        '• **Shutter**: `1/500s` for walking/candid motion, `1/125s–1/250s` for portraits, `1/60s` only with very steady hands.',
        '• **WB Kelvin**: `3200K–4200K` cools down overly orange indoor bulbs; `5600K` is neutral daylight; `6500K–7500K` adds warm golden-hour glow.',
        'Switch to **Pro Mode** right below the live viewfinder in Camera Studio to dial these live.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Open Pro Mode', to: '/studio' } : undefined,
    };
  }

  // 6. Camera angles, subject placement & framing
  if (/angle|placement|fram|rule of thirds|composition|headroom|crop|taller|tall/.test(q)) {
    return {
      text: [
        'Key rules for stronger angles, placement, and framing:',
        '• **Camera Angle**: Shoot from waist/chest height (`-12° Low Angle`) to make subjects look taller and heroic; use `Eye Level (0°)` for natural portraits; tilt `+8°` slightly downward for flattering seated shots.',
        '• **Subject Placement**: Anchor eyes or hero edges on a **Rule-of-Thirds (33% / 67%)** intersection and leave `35–40%` open **lead space** in the direction the subject looks.',
        '• **Crop Safety**: Never slice across knees, elbows, wrists, or ankles—crop mid-thigh, mid-forearm, or leave 8–10% ground margin below shoes.',
        'Use the **AI Framing & Angle Coach** in Studio or Dashboard to project a live placement target directly onto your camera!',
      ].join('\n'),
      source: 'assistant',
      suggestedAction:
        route !== '/studio' ? { label: 'Open AI Framing Coach', to: '/studio' } : undefined,
    };
  }

  // 7. Pose suggestions
  if (/pose|posing|couple|girl|boy|solo|sitting|standing|hand/.test(q)) {
    return {
      text: [
        `For natural, editorial posing (${profile.preferredGenre} · ${profile.coachingGoal}):`,
        '• **Hands**: Give hands a job—hook a thumb in a pocket, hold a coffee mug, tuck hair behind an ear, or rest lightly on a doorframe.',
        '• **Angles**: Turn shoulders 35–45° away from the lens and shift weight to the back foot instead of standing flat square-on.',
        '• **Couple Poses**: Walk mid-stride holding hands without looking at the lens, or sit one step apart for natural diagonal levels.',
        'Browse all **21 real pose examples** with camera recipes and click **Use in Studio** to load the cue onto your viewfinder!',
      ].join('\n'),
      source: 'assistant',
      suggestedAction:
        route !== '/dashboard' ? { label: 'Browse 21 Pose Examples', to: '/dashboard' } : undefined,
    };
  }

  // 8. OTP sign-in / login / account issues
  if (/otp|sign\s*in|login|password|code|verify|email|phone|sms/.test(q)) {
    return {
      text: [
        'Troubleshooting **OTP Sign In**:',
        '• Choose **Email OTP** or **Phone OTP** (include country code like `+91 9876543210`).',
        '• Codes expire after **5 minutes**, allow up to **5 attempts**, and have a **30-second resend cooldown**.',
        '• Running locally without an external email/SMS API key? A **Local Dev OTP Inbox** banner automatically appears on the verify screen with a one-click **Auto-Fill** button.',
        '• To send real emails or SMS in production, add `RESEND_API_KEY` or `TWILIO_*` credentials in `.env`.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/signin' ? { label: 'Go to Sign In', to: '/signin' } : undefined,
    };
  }

  // 9. Color grading / Color Studio
  if (/color|grade|preset|filter|edit|export|download|tone|warm|cool/.test(q)) {
    return {
      text: [
        'How to grade and export your photos in **Color Studio**:',
        '• Pick cinematic presets like **Cine Teal & Amber**, **Coral & Violet 35mm**, **Golden Hour**, or **Midnight Neon**.',
        '• Fine-tune Exposure, Contrast, Highlights, Shadows, Temperature, and Saturation with live before/after comparison.',
        '• Save your graded result back to your session history or download the final JPEG.',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/editor' ? { label: 'Open Color Studio', to: '/editor' } : undefined,
    };
  }

  // 10. AI score / Gemini API / why is my score low
  if (/gemini|api key|ai|score|low|improve|better|feedback|result/.test(q)) {
    if (latestSession) {
      const a = latestSession.analysis;
      const metrics = [
        { name: 'Lighting', score: a.lightingScore },
        { name: 'Composition', score: a.compositionScore },
        { name: 'Focus', score: a.focusScore },
        { name: 'Color', score: a.colorScore },
      ].sort((x, y) => x.score - y.score);
      const weakest = metrics[0];
      return {
        text: [
          `Looking at your latest shot (**${latestSession.title}**, overall **${a.overallScore}/100**):`,
          `• Your biggest improvement opportunity is **${weakest.name} (${weakest.score}/100)**. ${a.recommendations[0]?.insight || a.summary}`,
          `• Recommended settings: \`${a.recommendedSettings.aperture}\` · \`${a.recommendedSettings.shutter}\` · \`${a.recommendedSettings.iso}\` · \`${a.recommendedSettings.focalLength}\`.`,
          '• Tip: To upgrade from Local Optical Telemetry AI to Google Cloud **Gemini Vision**, add your `GEMINI_API_KEY` to `.env` and restart the server.',
        ].join('\n'),
        source: 'assistant',
        suggestedAction:
          route !== '/analysis' ? { label: 'Inspect in Analysis Lab', to: '/analysis' } : undefined,
      };
    }

    return {
      text: [
        'About **AAKSHA AI Analysis & Gemini Vision**:',
        '• Every photo runs real pixel telemetry (32-bin histogram, edge sharpness, key-light quadrant, horizon tilt, Rule-of-Thirds saliency) plus AI coaching.',
        '• Currently running on **Local Optical Telemetry AI** when `GEMINI_API_KEY` is blank in `.env`—adding your key enables live **Gemini Vision** multimodal analysis and chat.',
        '• Upload or capture a photo in **Camera Studio** or **Analysis Lab** to get your full score breakdown!',
      ].join('\n'),
      source: 'assistant',
      suggestedAction: route !== '/studio' ? { label: 'Analyze a Shot', to: '/studio' } : undefined,
    };
  }

  // 11. General help / catch-all problem solver
  return {
    text: [
      `I'm **AAKSHA AI**, ready to help with your **${profile.preferredGenre}** shoot or any app issue! Ask me things like:`,
      '• *"My photos look blurry or dark — how do I fix it?"*',
      '• *"Camera won’t open in the browser"*',
      '• *"Best Pro Mode ISO & shutter for portraits?"*',
      '• *"How do I adjust live brightness or use Night Mode?"*',
      '• *"Give me pose & framing tips for a couple sunset shot"*',
      '• *"How does OTP sign-in work?"*',
    ].join('\n'),
    source: 'assistant',
    suggestedAction:
      route !== '/studio' ? { label: 'Open Camera Studio', to: '/studio' } : undefined,
  };
}
