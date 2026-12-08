import type { ShotGuidancePlan, ShotRequirements } from '../types/photography';

export const DEFAULT_SHOT_REQUIREMENTS: ShotRequirements = {
  subjectType: 'Solo Portrait',
  mood: 'Editorial Aesthetic',
  lighting: 'Golden Hour Backlight',
  framing: 'Waist-Up 3/4',
  customPrompt: '',
};

/**
 * Requests AI photography guidance from /api/guidance (server-side Gemini when configured),
 * falling back seamlessly to AAKSHA's deterministic optical guidance engine.
 */
export async function generateShotGuidance(
  requirements: ShotRequirements
): Promise<ShotGuidancePlan> {
  try {
    const res = await fetch('/api/guidance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requirements),
    });
    if (res.ok) {
      const payload = (await res.json()) as {
        mode?: string;
        guidance?: ShotGuidancePlan | null;
      };
      if (payload.mode === 'gemini' && payload.guidance) {
        return {
          ...payload.guidance,
          source: 'gemini',
        };
      }
    }
  } catch {
    // Fall back to deterministic optical engine
  }

  return buildOpticalGuidancePlan(requirements);
}

/**
 * Deterministic optical guidance engine that synthesizes Camera Angle,
 * Subject Placement, Framing/Crop, and Exposure suggestions from user requirements.
 */
export function buildOpticalGuidancePlan(req: ShotRequirements): ShotGuidancePlan {
  const promptLower = req.customPrompt.toLowerCase();
  const wantsTaller = /tall|elongate|hero|power|stature|short/.test(promptLower);
  const wantsBokeh = /blur|bokeh|shallow|creamy|background/.test(promptLower);
  const wantsMotion = /walk|run|stride|motion|candid|laugh|action|twirl/.test(promptLower);
  const wantsStairsOrSit = /stair|step|bench|sit|cafe|chair|curb/.test(promptLower);

  // 1. Camera Angle & Elevation
  let elevationLabel = 'Eye Level (0°)';
  let pitchDeg = 0;
  let cameraHeight = 'Aligned with subject eye level';
  let focalLength = '50mm';
  let distanceHint = '1.8m – 2.5m from subject';
  let whyItWorks =
    'Eye-level perspective preserves natural facial proportions and creates immediate emotional connection.';

  if (req.mood === 'Hero / Power' || req.framing === 'Full Body' || wantsTaller) {
    elevationLabel = 'Low Angle (-12°)';
    pitchDeg = -12;
    cameraHeight = 'Waist to hip height (~95–110cm)';
    focalLength = req.subjectType === 'Architecture' ? '24mm' : '35mm';
    distanceHint = '2.4m – 3.5m from subject';
    whyItWorks =
      'Shooting slightly upward from waist height elongates posture and silhouettes the upper frame cleanly against negative space.';
  } else if (req.subjectType === 'Architecture') {
    elevationLabel = 'Level Plumb (0°) or Low (-15°)';
    pitchDeg = -10;
    cameraHeight = 'Chest height with level horizon';
    focalLength = '24mm';
    distanceHint = 'Wide architectural setback';
    whyItWorks =
      'Keeping vertical lines parallel prevents keystoning while showcasing monumental structural scale.';
  } else if (req.subjectType === 'Landscape') {
    elevationLabel = 'Low Foreground Angle (-8°)';
    pitchDeg = -8;
    cameraHeight = 'Knee height (~45–60cm)';
    focalLength = '24mm';
    distanceHint = 'Foreground anchor 1.2m away';
    whyItWorks =
      'Lowering the lens close to rocks, grass, or water reflections amplifies foreground-to-horizon depth.';
  } else if (req.subjectType === 'Macro / Product') {
    elevationLabel = 'Three-Quarter Overhead (+22°)';
    pitchDeg = 22;
    cameraHeight = '25cm above subject plane';
    focalLength = '85mm Macro';
    distanceHint = '0.35m – 0.6m minimum focus';
    whyItWorks =
      'A 22° three-quarter tilt reveals top facets and side texture simultaneously without flattening depth.';
  } else if (wantsStairsOrSit || req.mood === 'Intimate & Soft') {
    elevationLabel = 'Slightly High Angle (+8°)';
    pitchDeg = 8;
    cameraHeight = '15cm above seated eye line';
    focalLength = wantsBokeh ? '85mm' : '50mm';
    distanceHint = '1.5m – 2.2m';
    whyItWorks =
      'A subtle downward angle defines the jawline, keeps eyes lifted toward the key light, and softens background clutter.';
  } else if (req.framing === 'Close-Up Headshot' || wantsBokeh) {
    focalLength = '85mm';
    distanceHint = '1.4m – 1.9m';
    whyItWorks =
      'An 85mm perspective compresses background elements into creamy bokeh while keeping facial features natural.';
  } else if (req.subjectType === 'Street Candid') {
    elevationLabel = 'Chest-Level Candid (-5°)';
    pitchDeg = -5;
    cameraHeight = 'Chest height (~125cm)';
    focalLength = '35mm';
    distanceHint = '2.5m – 4.0m';
    whyItWorks =
      '35mm at chest height captures authentic street motion and architectural context without feeling intrusive.';
  }

  // 2. Subject Placement & Negative Space
  let anchorZone = 'Left Upper Third (33%, 35%)';
  let anchorCoords = { x: 33, y: 35 };
  let gazeDirection: 'left' | 'right' | 'center' = 'right';
  let leadSpacePercent = 40;
  let placementTip =
    'Anchor the subject’s eyes on the left upper Rule-of-Thirds intersection and leave 40% open negative space in the direction they are looking.';

  if (req.mood === 'Hero / Power' || req.subjectType === 'Architecture') {
    anchorZone = 'Center Symmetry Axis (50%, 42%)';
    anchorCoords = { x: 50, y: 42 };
    gazeDirection = 'center';
    leadSpacePercent = 25;
    placementTip =
      'Center the primary subject or architectural vanishing point along the 50% vertical axis so leading lines converge symmetrically.';
  } else if (req.subjectType === 'Couple / Duo') {
    anchorZone = 'Right Third Anchor (62%, 38%)';
    anchorCoords = { x: 62, y: 38 };
    gazeDirection = 'left';
    leadSpacePercent = 38;
    placementTip =
      'Place the couple slightly off-center around the 62% golden line, angled inward toward each other with clean background separation behind their profiles.';
  } else if (req.subjectType === 'Landscape') {
    anchorZone = 'Lower-Left Foreground Third (33%, 67%)';
    anchorCoords = { x: 33, y: 67 };
    gazeDirection = 'right';
    leadSpacePercent = 45;
    placementTip =
      'Anchor your foreground element on the lower-left power point and place the horizon on either the upper or lower 33% line depending on sky drama.';
  } else if (req.framing === 'Close-Up Headshot') {
    anchorZone = 'Upper Third Eye Line (36%, 33%)';
    anchorCoords = { x: 36, y: 33 };
    gazeDirection = 'right';
    leadSpacePercent = 34;
    placementTip =
      'Lock the nearest eye directly onto the upper horizontal third line (33% from top) and give generous breathing room toward the gaze side.';
  } else if (req.subjectType === 'Macro / Product') {
    anchorZone = 'Golden Ratio Sweet Spot (38%, 45%)';
    anchorCoords = { x: 38, y: 45 };
    gazeDirection = 'right';
    leadSpacePercent = 36;
    placementTip =
      'Offset the hero object onto the 38% Phi intersection so reflections and light falloff trail gracefully into the open 62% right zone.';
  }

  // 3. Framing, Crop & Exposure Settings
  const framingSettingsMap: Record<
    ShotRequirements['framing'],
    { headroomPercent: number; cropSafeZone: string; horizonRule: string }
  > = {
    'Close-Up Headshot': {
      headroomPercent: 7,
      cropSafeZone: 'Frame from mid-collarbone up; slight forehead crop is fine, never cut the chin.',
      horizonRule: 'Softly blurred background line behind neck level',
    },
    'Waist-Up 3/4': {
      headroomPercent: 11,
      cropSafeZone: 'Cut mid-forearm or mid-thigh—never crop directly across elbows, wrists, or knees.',
      horizonRule: 'Keep horizon level below shoulder line',
    },
    'Full Body': {
      headroomPercent: 14,
      cropSafeZone: 'Leave at least 8–10% ground margin below shoes so feet never feel pinched at the bottom edge.',
      horizonRule: 'Place horizon near hip/waist height (~55%)',
    },
    'Wide Environment': {
      headroomPercent: 20,
      cropSafeZone: 'Let the environment occupy 65%+ of the frame while keeping the subject cleanly separated from cluttered edges.',
      horizonRule: 'Align horizon strictly on lower 33% or upper 67% line',
    },
  };

  const lightingRecipeMap: Record<
    ShotRequirements['lighting'],
    { aperture: string; shutter: string; iso: string; evOffset: string; lightingTip: string }
  > = {
    'Golden Hour Backlight': {
      aperture: wantsBokeh ? 'f/1.8' : 'f/2.2',
      shutter: wantsMotion ? '1/500s' : '1/320s',
      iso: 'ISO 100',
      evOffset: '-0.3 EV',
      lightingTip:
        'Position the low sun 130° behind the subject for warm hair rim separation while dialing -0.3 EV to protect sky highlights.',
    },
    'Window Side-Light': {
      aperture: 'f/2.0',
      shutter: wantsMotion ? '1/320s' : '1/160s',
      iso: 'ISO 250',
      evOffset: '0.0 EV',
      lightingTip:
        'Angle the subject 45° toward the window so key light wraps across the far cheek (Rembrandt triangle) with rich shadow falloff.',
    },
    'Night Neon / Low Light': {
      aperture: 'f/1.4',
      shutter: wantsMotion ? '1/200s' : '1/125s',
      iso: 'ISO 800',
      evOffset: '-0.5 EV',
      lightingTip:
        'Face your subject toward bright storefront or neon signage so colored speculars illuminate skin without blowing out sign text.',
    },
    'Overcast / Shade': {
      aperture: wantsBokeh ? 'f/1.8' : 'f/2.8',
      shutter: wantsMotion ? '1/400s' : '1/200s',
      iso: 'ISO 200',
      evOffset: '+0.3 EV',
      lightingTip:
        'Open shade acts like a giant softbox—tilt the subject’s chin slightly upward toward open sky to add bright eye catchlights.',
    },
    'Harsh Midday Sun': {
      aperture: 'f/2.8',
      shutter: '1/1000s',
      iso: 'ISO 100',
      evOffset: '-0.7 EV',
      lightingTip:
        'Move under an archway, overhang, or tree edge for directional open shade, or turn subject’s back to the sun and expose for skin.',
    },
  };

  const framingMeta = framingSettingsMap[req.framing];
  const lightMeta = lightingRecipeMap[req.lighting];

  const intelligentSuggestions: ShotGuidancePlan['intelligentSuggestions'] = [
    {
      title: `Use ${elevationLabel} Perspective`,
      category: 'Camera Angle',
      suggestion: `Hold the lens at ${cameraHeight.toLowerCase()} (${distanceHint}) with a ${focalLength} perspective.`,
      reason: whyItWorks,
    },
    {
      title: `Anchor at ${anchorZone.split('(')[0].trim()}`,
      category: 'Subject Placement',
      suggestion: placementTip,
      reason: `Tailored for ${req.subjectType} in a ${req.mood.toLowerCase()} composition.`,
    },
    {
      title: `${req.framing} Crop Discipline`,
      category: 'Framing',
      suggestion: `${framingMeta.cropSafeZone} Keep ~${framingMeta.headroomPercent}% headroom above the subject.`,
      reason: wantsMotion
        ? 'Extra breathing room prevents limbs or hair from clipping during natural movement.'
        : 'Clean joint-safe crop boundaries keep the viewer’s eye locked on expression and geometry.',
    },
    {
      title: `Shape ${req.lighting}`,
      category: 'Lighting',
      suggestion: lightMeta.lightingTip,
      reason: `Pair ${lightMeta.aperture} · ${lightMeta.shutter} · ${lightMeta.iso} (${lightMeta.evOffset}) for balanced tonal depth.`,
    },
  ];

  const customNoteSuffix = req.customPrompt.trim()
    ? ` Custom requirement considered: "${req.customPrompt.trim()}".`
    : '';

  return {
    planTitle: `${req.mood} · ${req.subjectType} Blueprint`,
    summary: `Recommended ${elevationLabel.toLowerCase()} ${focalLength} setup placing your subject at ${anchorZone} with ${req.framing.toLowerCase()} framing for ${req.lighting.toLowerCase()}.${customNoteSuffix}`,
    cameraAngle: {
      elevationLabel,
      pitchDeg,
      cameraHeight,
      focalLength,
      distanceHint,
      whyItWorks,
    },
    subjectPlacement: {
      anchorZone,
      anchorCoords,
      gazeDirection,
      leadSpacePercent,
      placementTip,
    },
    framingAndCrop: {
      framingLabel: req.framing,
      headroomPercent: framingMeta.headroomPercent,
      cropSafeZone: framingMeta.cropSafeZone,
      horizonRule: framingMeta.horizonRule,
      aperture: lightMeta.aperture,
      shutter: lightMeta.shutter,
      iso: lightMeta.iso,
      evOffset: lightMeta.evOffset,
    },
    intelligentSuggestions,
    commonMistakeToAvoid:
      req.framing === 'Full Body'
        ? 'Avoid tilting too steeply upward from ultra-close range with a wide lens or slicing ankles at the bottom frame edge.'
        : req.lighting === 'Harsh Midday Sun'
          ? 'Avoid facing directly into overhead midday sun, which causes harsh raccoon eye shadows and squinting.'
          : 'Avoid centering the subject dead-middle while leaving zero lead space in the direction they face, and never crop directly across joints.',
    source: 'optical-engine',
  };
}
