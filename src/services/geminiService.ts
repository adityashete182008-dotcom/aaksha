import { buildPersonalizedSuggestions, DEFAULT_PROFILE } from '../data/coachingData';
import type {
  AIAnalysisResult,
  PhotoSession,
  PhotographerProfile,
  PixelTelemetry,
  PoseRecommendation,
} from '../types/photography';

/**
 * Converts an image URL or data URL into a compressed base64 JPEG payload
 * for server-side AI analysis.
 */
async function imageToBase64Jpeg(imageSrc: string): Promise<{ base64: string; mimeType: string }> {
  if (imageSrc.startsWith('data:image/jpeg;base64,') && imageSrc.length < 1_800_000) {
    return {
      base64: imageSrc.split(',')[1],
      mimeType: 'image/jpeg',
    };
  }

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    if (!imageSrc.startsWith('data:') && !imageSrc.startsWith('blob:')) {
      el.crossOrigin = 'anonymous';
    }
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Failed to load image for analysis'));
    el.src = imageSrc;
  });

  const maxDim = 1280;
  const natW = Math.max(1, img.naturalWidth || 1);
  const natH = Math.max(1, img.naturalHeight || 1);
  const scale = Math.min(1, maxDim / Math.max(natW, natH));
  const width = Math.max(1, Math.round(natW * scale));
  const height = Math.max(1, Math.round(natH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
  return {
    base64: dataUrl.split(',')[1],
    mimeType: 'image/jpeg',
  };
}

/**
 * Sends the captured or uploaded photograph along with the photographer's personal
 * profile to AAKSHA's server-side /api/analyze endpoint.
 */
export async function analyzePhotoWithGemini(
  imageSrc: string,
  telemetry: PixelTelemetry,
  profile: PhotographerProfile = DEFAULT_PROFILE,
  sessions: PhotoSession[] = []
): Promise<AIAnalysisResult> {
  try {
    const { base64, mimeType } = await imageToBase64Jpeg(imageSrc);

    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageBase64: base64,
        mimeType,
        telemetry,
        profile,
      }),
    });

    if (response.ok) {
      const payload = (await response.json()) as {
        mode?: string;
        analysis?: AIAnalysisResult | null;
      };
      if (payload.mode === 'gemini' && payload.analysis) {
        return {
          ...payload.analysis,
          overallScore: clampScore(payload.analysis.overallScore),
          lightingScore: clampScore(payload.analysis.lightingScore),
          compositionScore: clampScore(payload.analysis.compositionScore),
          focusScore: clampScore(payload.analysis.focusScore),
          colorScore: clampScore(payload.analysis.colorScore),
          source: 'gemini',
        };
      }
    }
  } catch {
    // Gracefully fall through to optical pixel telemetry without exposing internal errors
  }

  return buildTelemetryCoaching(telemetry, profile, sessions);
}

function buildPoseFromTelemetry(
  telemetry: PixelTelemetry,
  profile: PhotographerProfile
): PoseRecommendation {
  const genre = profile.preferredGenre;

  if (genre === 'Architecture') {
    return {
      detectedSubjectType: 'Architecture / Geometry',
      poseTitle: 'Human-Scale Silhouette Anchor',
      stanceAndHands:
        'Position a subject or focal anchor inside the brightest light diagonal with clean separation from columns.',
      chinAndGaze:
        'Direct subject stride along the primary leading line rather than straight at the camera.',
      cameraElevation: 'Low Angle (-15°)',
      silhouetteTip:
        'Keep negative space around limbs and structural edges so silhouettes read crisply against highlights.',
      suggestedOverlay: 'power-stance',
    };
  }

  if (genre === 'Landscape') {
    return {
      detectedSubjectType: 'Landscape / Scene',
      poseTitle: 'Low Tripod Horizon Perspective',
      stanceAndHands:
        'Lower your shooting stance to ~40cm above foreground terrain to amplify depth toward the skyline.',
      chinAndGaze:
        'If including a traveler for scale, face them three-quarters toward the horizon peaks.',
      cameraElevation: 'Low Angle (-15°)',
      silhouetteTip:
        'Place the figure against bright mist or sky reflection rather than dark rock.',
      suggestedOverlay: 'over-shoulder',
    };
  }

  if (genre === 'Macro') {
    return {
      detectedSubjectType: 'Macro / Product',
      poseTitle: '45° Bevel & Refraction Alignment',
      stanceAndHands:
        'Angle the primary object 35–45° toward the key light so specular caustics sweep cleanly across the surface.',
      chinAndGaze:
        'Align camera plane parallel to the hero facet to maximize sharp edge-to-edge clarity.',
      cameraElevation: 'Three-Quarter Macro',
      silhouetteTip:
        'Separate dark hardware from obsidian backdrops using a subtle rim bounce card.',
      suggestedOverlay: 'none',
    };
  }

  if (genre === 'Street') {
    return {
      detectedSubjectType: 'Street / Candid',
      poseTitle: 'Over-the-Shoulder Motion Frame',
      stanceAndHands:
        'Capture mid-stride with torso angled 60° away from the lens and leading shoulder relaxed.',
      chinAndGaze:
        'Turn chin back toward the key light quadrant (' +
        telemetry.keyLightDirection +
        ') to catch natural eye catchlights.',
      cameraElevation: 'Eye Level (0°)',
      silhouetteTip:
        'Ensure arms stay separated from the torso so coat and body lines read cleanly at night.',
      suggestedOverlay: 'over-shoulder',
    };
  }

  // Default: Portrait
  const highFocal = telemetry.focalPoint.y < 0.42;
  return {
    detectedSubjectType: 'Portrait / Person',
    poseTitle: highFocal ? '45° Editorial Shoulder Turn' : 'Seated Asymmetric Lean',
    stanceAndHands:
      'Turn shoulders 45° from the camera, shift weight onto the back hip, and keep front fingers relaxed near collar or pocket.',
    chinAndGaze: `Extend chin gently forward and angle gaze toward the ${telemetry.keyLightDirection} key light for luminous catchlights.`,
    cameraElevation: highFocal ? 'Eye Level (0°)' : 'High Angle (+15°)',
    silhouetteTip:
      'Create subtle air gaps between elbows and waist so the subject silhouette stays sculptural.',
    suggestedOverlay: highFocal ? 'editorial-turn' : 'seated-portrait',
  };
}

export async function fetchAiHealthStatus(): Promise<{
  aiConfigured: boolean;
  model: string;
}> {
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      const data = (await res.json()) as { aiConfigured?: boolean; model?: string };
      return {
        aiConfigured: Boolean(data.aiConfigured),
        model: data.model || 'gemini-2.5-flash',
      };
    }
  } catch {
    // Ignore offline health errors
  }
  return { aiConfigured: false, model: 'gemini-2.5-flash' };
}

/**
 * Deterministic pixel-derived photography coaching, pose direction, and personalized
 * suggestions generated from real Canvas telemetry + photographer profile.
 */
export function buildTelemetryCoaching(
  telemetry: PixelTelemetry,
  profile: PhotographerProfile = DEFAULT_PROFILE,
  sessions: PhotoSession[] = []
): AIAnalysisResult {
  const exposureBalance = Math.max(
    42,
    100 -
      Math.abs(telemetry.meanLuminance - 48) * 1.15 -
      telemetry.highlightClipPercent * 1.6 -
      telemetry.shadowClipPercent * 0.7
  );
  const lightingScore = clampScore(exposureBalance * 0.62 + telemetry.contrastScore * 0.38);

  // Measure real Rule-of-Thirds proximity & focal hierarchy (instead of max powerPoint which is always 100)
  const thirdsAnchors = [
    { x: 0.333, y: 0.333 },
    { x: 0.667, y: 0.333 },
    { x: 0.333, y: 0.667 },
    { x: 0.667, y: 0.667 },
  ];
  const minThirdsDist = Math.min(
    ...thirdsAnchors.map((a) =>
      Math.hypot(telemetry.focalPoint.x - a.x, telemetry.focalPoint.y - a.y)
    )
  );
  const thirdsAlignment = Math.max(0, 100 - minThirdsDist * 220);

  const powerArr = [
    telemetry.powerPoints.topLeft,
    telemetry.powerPoints.topRight,
    telemetry.powerPoints.bottomLeft,
    telemetry.powerPoints.bottomRight,
  ].sort((a, b) => b - a);
  const focalIsolation = Math.max(
    0,
    Math.min(100, 100 - (powerArr[1] + powerArr[2] + powerArr[3]) / 3)
  );
  const tiltPenalty = Math.abs(telemetry.horizonTiltDeg) * 2.8;
  const compositionScore = clampScore(
    Math.min(96, 48 + thirdsAlignment * 0.28 + focalIsolation * 0.22 - tiltPenalty)
  );

  const focusScore = clampScore(Math.max(48, telemetry.sharpnessScore * 0.85 + 14));

  // Color score derived from tonal contrast, clipping control, and color temperature balance
  const clipPenalty = telemetry.highlightClipPercent * 1.5 + telemetry.shadowClipPercent * 0.8;
  const kelvinIntentBonus =
    telemetry.colorTempKelvin < 4400 || telemetry.colorTempKelvin > 6500 ? 7 : 3;
  const colorScore = clampScore(
    64 + telemetry.contrastScore * 0.25 + kelvinIntentBonus - clipPenalty
  );

  const overallScore = clampScore(
    lightingScore * 0.3 + compositionScore * 0.3 + focusScore * 0.22 + colorScore * 0.18
  );

  const toneProfile =
    telemetry.colorTempKelvin < 4500
      ? 'Warm Golden Contrast'
      : telemetry.colorTempKelvin > 6300
        ? 'Cool Atmospheric Tone'
        : 'Balanced Neutral Frame';

  const isoGuess =
    telemetry.meanLuminance < 34
      ? 'ISO 800'
      : telemetry.meanLuminance > 62
        ? 'ISO 100'
        : 'ISO 250';
  const shutterGuess = telemetry.sharpnessScore < 55 ? '1/320s' : '1/160s';

  const poseRecommendation = buildPoseFromTelemetry(telemetry, profile);
  const personalizedSuggestions = buildPersonalizedSuggestions(sessions, profile);

  const focalXPercent = Math.round(telemetry.focalPoint.x * 100);
  const focalYPercent = Math.round(telemetry.focalPoint.y * 100);
  const isNearCenter =
    Math.abs(telemetry.focalPoint.x - 0.5) < 0.09 &&
    Math.abs(telemetry.focalPoint.y - 0.5) < 0.1;

  const compRecTitle = isNearCenter
    ? 'Offset Subject to Thirds Anchor'
    : minThirdsDist < 0.12
      ? 'Preserve Clean Lead Space'
      : 'Tighten Framing Around Focal Edge';

  const compRecInsight = isNearCenter
    ? `Saliency sits near center (${focalXPercent}%, ${focalYPercent}%); shifting your subject to a 33% or 67% intersection adds immediate depth.`
    : minThirdsDist < 0.12
      ? `Strong focal alignment at (${focalXPercent}%, ${focalYPercent}%)—keep 35% negative space open toward the ${telemetry.keyLightDirection.toLowerCase()} light.`
      : `Move half a step closer or crop slightly tighter so primary detail locks onto the nearest Rule-of-Thirds node.`;

  const exposureRec =
    telemetry.highlightClipPercent > 4
      ? {
          category: 'Exposure' as const,
          title: 'Recover Highlight Roll-off',
          insight: `Dial exposure compensation -0.7 EV to protect the ${telemetry.highlightClipPercent}% clipped highlights.`,
          impact: 'High' as const,
        }
      : telemetry.meanLuminance < 32
        ? {
            category: 'Exposure' as const,
            title: 'Lift Dim Shadow Exposure',
            insight: `Average luminance is low (${telemetry.meanLuminance}%); switch to Night Mode or raise brightness +0.6 EV toward the ${telemetry.keyLightDirection} key.`,
            impact: 'High' as const,
          }
        : {
            category: 'Exposure' as const,
            title: 'Shape Shadow Contrast',
            insight: `Balanced ${telemetry.meanLuminance}% exposure—add subtle fill opposite the ${telemetry.keyLightDirection} key or drop -0.3 EV for deeper mood.`,
            impact: 'High' as const,
          };

  return {
    overallScore,
    lightingScore,
    compositionScore,
    focusScore,
    colorScore,
    styleTag: toneProfile,
    summary: `Optical telemetry measured ${telemetry.meanLuminance}% average exposure with ${telemetry.contrastScore}/100 tonal contrast and ${telemetry.keyLightDirection.toLowerCase()} key illumination. Pairing a ${poseRecommendation.poseTitle.toLowerCase()} with power-point alignment will elevate your ${profile.preferredGenre.toLowerCase()} frame.`,
    lightingDiagnosis: `Key light originates predominantly from ${telemetry.keyLightDirection}, with ${telemetry.shadowClipPercent}% deep shadow crush and ${telemetry.highlightClipPercent}% highlight clipping across the frame.`,
    compositionNotes: `Primary edge saliency settles around (${focalXPercent}%, ${focalYPercent}%) with a ${Math.abs(
      telemetry.horizonTiltDeg
    )}° horizon variance.`,
    cameraAngleAdvice:
      Math.abs(telemetry.horizonTiltDeg) > 2.2
        ? `Level the pitch axis by ${Math.abs(telemetry.horizonTiltDeg)}° and hold ${poseRecommendation.cameraElevation} to stabilize perspective lines.`
        : `Horizon roll is well-stabilized (${telemetry.horizonTiltDeg}°); ${poseRecommendation.cameraElevation} framing complements this ${profile.preferredGenre.toLowerCase()} geometry.`,
    recommendedSettings: {
      aperture: telemetry.contrastScore > 65 ? 'f/2.2' : 'f/2.8',
      shutter: shutterGuess,
      iso: isoGuess,
      focalLength: profile.preferredGenre === 'Landscape' ? '24mm' : '50mm',
    },
    recommendations: [
      exposureRec,
      {
        category: 'Composition',
        title: compRecTitle,
        insight: compRecInsight,
        impact: 'High',
      },
      {
        category: 'Angle',
        title:
          Math.abs(telemetry.horizonTiltDeg) > 1.5
            ? 'Correct Horizon Tilt'
            : 'Refine Camera Elevation',
        insight:
          Math.abs(telemetry.horizonTiltDeg) > 1.5
            ? `Correct the ${telemetry.horizonTiltDeg}° tilt using the studio horizon overlay before shutter release.`
            : `Hold ${poseRecommendation.cameraElevation} and step slightly closer to tighten negative space.`,
        impact: 'Medium',
      },
      {
        category: 'Color',
        title: 'Calibrate Color Temperature',
        insight: `Scene white balance reads ~${telemetry.colorTempKelvin}K; subtle split-toning can amplify subject separation.`,
        impact: 'Polish',
      },
    ],
    poseRecommendation,
    personalizedSuggestions,
    liveGuidanceCues: [
      `Angle subject toward ${telemetry.keyLightDirection} key light for sculpted catchlights.`,
      `Keep horizon variance under 1° (currently ${telemetry.horizonTiltDeg}°).`,
      `Apply ${poseRecommendation.poseTitle} using ${poseRecommendation.cameraElevation}.`,
    ],
    nextShotPrompt:
      focalXPercent < 50
        ? `Keep subject anchored on the left third (${focalXPercent}%) and open negative space toward the right under ${telemetry.keyLightDirection.toLowerCase()} illumination.`
        : `Keep subject anchored on the right third (${focalXPercent}%) and let leading space breathe toward the left under ${telemetry.keyLightDirection.toLowerCase()} illumination.`,
    source: 'telemetry',
  };
}

function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 75;
  return Math.max(0, Math.min(100, Math.round(value)));
}
