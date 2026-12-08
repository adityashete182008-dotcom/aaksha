import type { PhotoSession } from '../types/photography';

const SESSIONS_STORAGE_KEY = 'aaksha_photo_sessions_v2';

export const CURATED_SAMPLES: PhotoSession[] = [
  {
    id: 'sample-neon-portrait',
    title: 'Shinjuku Rain Rangefinder',
    imageUrl: '/samples/neon-portrait.jpg',
    capturedAt: '2026-12-07T20:15:00Z',
    category: 'Night Portrait',
    telemetry: {
      histogram: [
        0.58, 0.85, 0.96, 0.82, 0.64, 0.49, 0.42, 0.39, 0.35, 0.33, 0.31, 0.29, 0.27, 0.25,
        0.24, 0.22, 0.2, 0.19, 0.17, 0.16, 0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.09, 0.08,
        0.07, 0.06, 0.05, 0.04,
      ],
      meanLuminance: 36,
      contrastScore: 84,
      sharpnessScore: 89,
      shadowClipPercent: 4.2,
      highlightClipPercent: 1.8,
      colorTempKelvin: 6400,
      keyLightDirection: 'Top-Left',
      horizonTiltDeg: -0.6,
      focalPoint: { x: 0.38, y: 0.36 },
      powerPoints: { topLeft: 94, topRight: 62, bottomLeft: 58, bottomRight: 41 },
      dominantColors: ['#15131c', '#ff72a8', '#a855f7', '#2b1b3d'],
    },
    analysis: {
      overallScore: 94,
      lightingScore: 96,
      compositionScore: 92,
      focusScore: 95,
      colorScore: 93,
      styleTag: 'Neon Noir Portrait',
      summary:
        'Exceptional dual-tone magenta and violet rim separation sculpts the subject cleanly from the wet street bokeh. Dropping shutter to 1/200s preserves micro-sharpness on the rangefinder.',
      lightingDiagnosis:
        'Strong top-left neon signage creates crisp specular edge wrap while wet asphalt bounces soft ambient fill into shadow pockets.',
      compositionNotes:
        'Subject eyes align cleanly with the upper-left Rule-of-Thirds power point while receding street lights guide depth diagonally.',
      cameraAngleAdvice:
        'Eye-level 50mm perspective feels intimate and cinematic; tilting up 3° would include more vertical neon bokeh.',
      recommendedSettings: {
        aperture: 'f/1.4',
        shutter: '1/200s',
        iso: 'ISO 640',
        focalLength: '50mm',
      },
      recommendations: [
        {
          category: 'Lighting',
          title: 'Preserve Magenta Specular Edge',
          insight: 'Hold exposure at -0.3 EV so neon highlights retain rich magenta saturation.',
          impact: 'High',
        },
        {
          category: 'Composition',
          title: 'Anchor Gaze Space',
          insight: 'Leave 35% negative space in the direction the subject looks to amplify narrative tension.',
          impact: 'Medium',
        },
        {
          category: 'Framing',
          title: 'Clean Foreground Bokeh',
          insight: 'Step 15cm right to keep foreground rain reflections out of the lower lens edge.',
          impact: 'Polish',
        },
        {
          category: 'Color',
          title: 'Subtle Teal Shadow Split',
          insight: 'Add -4 tint in deep shadows to complement the warm pink skin highlights.',
          impact: 'Polish',
        },
      ],
      nextShotPrompt:
        'Shoot through a rain-streaked shop window from a 30° oblique angle for layered foreground reflections.',
      poseRecommendation: {
        detectedSubjectType: 'Portrait / Person',
        poseTitle: '45° Rangefinder Candid Turn',
        stanceAndHands:
          'Hold the camera slightly below chest/eye level with elbows tucked and shoulders turned 45° toward the pink neon storefront.',
        chinAndGaze:
          'Drop chin 1cm and angle gaze toward the viewfinder or neon reflection for strong jaw definition.',
        cameraElevation: 'Eye Level (0°)',
        silhouetteTip:
          'Dark wool coat contrasts cleanly against wet street bokeh—keep hands distinct from the coat torso.',
        suggestedOverlay: 'editorial-turn',
      },
      liveGuidanceCues: [
        'Turn shoulders 45° toward top-left neon rim light.',
        'Place eyes on upper-left Rule-of-Thirds intersection.',
        'Leave open rain-bokeh space in front of the subject’s gaze.',
      ],
      source: 'sample',
    },
  },
  {
    id: 'sample-golden-arch',
    title: 'Solstice Concrete Atrium',
    imageUrl: '/samples/golden-architecture.jpg',
    capturedAt: '2026-12-06T17:40:00Z',
    category: 'Architecture',
    telemetry: {
      histogram: [
        0.48, 0.62, 0.78, 0.72, 0.56, 0.44, 0.36, 0.31, 0.28, 0.27, 0.29, 0.33, 0.38, 0.41,
        0.44, 0.46, 0.42, 0.37, 0.33, 0.29, 0.24, 0.21, 0.18, 0.16, 0.14, 0.12, 0.11, 0.1,
        0.09, 0.08, 0.07, 0.05,
      ],
      meanLuminance: 47,
      contrastScore: 91,
      sharpnessScore: 93,
      shadowClipPercent: 3.1,
      highlightClipPercent: 2.4,
      colorTempKelvin: 3900,
      keyLightDirection: 'Top-Right',
      horizonTiltDeg: 0.2,
      focalPoint: { x: 0.64, y: 0.44 },
      powerPoints: { topLeft: 49, topRight: 91, bottomLeft: 66, bottomRight: 78 },
      dominantColors: ['#1b161d', '#ffb36b', '#523446', '#f7d6b5'],
    },
    analysis: {
      overallScore: 92,
      lightingScore: 94,
      compositionScore: 95,
      focusScore: 91,
      colorScore: 89,
      styleTag: 'Golden Minimalism',
      summary:
        'Sculptural diagonal sunlight slashes through deep architectural shadow with razor-sharp geometric discipline. Stopping down to f/8 keeps every brutalist edge crisp.',
      lightingDiagnosis:
        'Low-angle golden hour key beam from top-right establishes a 5-stop chiaroscuro contrast ratio across raw concrete.',
      compositionNotes:
        'Converging architectural ribs terminate near the right golden-ratio line, giving effortless visual momentum.',
      cameraAngleAdvice:
        'Ultra-clean 0.2° level horizon; lowering camera height by 30cm exaggerates the sweeping atrium ceiling.',
      recommendedSettings: {
        aperture: 'f/8.0',
        shutter: '1/320s',
        iso: 'ISO 100',
        focalLength: '24mm',
      },
      recommendations: [
        {
          category: 'Composition',
          title: 'Wait for Human Scale',
          insight: 'Introduce a lone silhouette walking into the bright amber diagonal to anchor scale.',
          impact: 'High',
        },
        {
          category: 'Exposure',
          title: 'Expose for Amber Beam',
          insight: 'Spot-meter on the sunlit concrete wall so warm highlights keep full texture.',
          impact: 'Medium',
        },
        {
          category: 'Angle',
          title: 'Keep Verticals Plumb',
          insight: 'Engage the studio horizon overlay to eliminate wide-angle keystoning.',
          impact: 'Polish',
        },
        {
          category: 'Color',
          title: 'Deepen Indigo Shadows',
          insight: 'Push shadow white balance slightly cool to intensify warm-cool contrast.',
          impact: 'Polish',
        },
      ],
      nextShotPrompt:
        'Rotate 45° toward the shadowed colonnade and frame a single sunlit pillar against pure obsidian void.',
      poseRecommendation: {
        detectedSubjectType: 'Architecture / Geometry',
        poseTitle: 'Lone Figure in Light Beam',
        stanceAndHands:
          'If adding a human subject, position them mid-stride inside the sunlit amber diagonal with arms relaxed.',
        chinAndGaze:
          'Have the subject look along the sweeping concrete curve rather than at the camera.',
        cameraElevation: 'Low Angle (-15°)',
        silhouetteTip:
          'Expose for the bright wall so the figure reads as a crisp sculptural silhouette.',
        suggestedOverlay: 'power-stance',
      },
      liveGuidanceCues: [
        'Keep vertical concrete lines strictly plumb (0.2° tilt).',
        'Wait for a single silhouette to enter the amber shaft.',
        'Anchor leading ribs toward the right golden-ratio line.',
      ],
      source: 'sample',
    },
  },
  {
    id: 'sample-misty-peaks',
    title: 'Twilight Alpine Mirror',
    imageUrl: '/samples/misty-peaks.jpg',
    capturedAt: '2026-12-05T18:10:00Z',
    category: 'Landscape',
    telemetry: {
      histogram: [
        0.31, 0.44, 0.56, 0.68, 0.79, 0.84, 0.76, 0.65, 0.54, 0.46, 0.42, 0.39, 0.37, 0.35,
        0.33, 0.31, 0.29, 0.28, 0.25, 0.23, 0.21, 0.19, 0.17, 0.15, 0.13, 0.11, 0.09, 0.08,
        0.07, 0.06, 0.05, 0.04,
      ],
      meanLuminance: 44,
      contrastScore: 76,
      sharpnessScore: 87,
      shadowClipPercent: 1.4,
      highlightClipPercent: 0.9,
      colorTempKelvin: 6900,
      keyLightDirection: 'Balanced',
      horizonTiltDeg: -0.3,
      focalPoint: { x: 0.52, y: 0.38 },
      powerPoints: { topLeft: 74, topRight: 86, bottomLeft: 69, bottomRight: 72 },
      dominantColors: ['#131729', '#a855f7', '#ff72a8', '#ffb36b'],
    },
    analysis: {
      overallScore: 91,
      lightingScore: 90,
      compositionScore: 91,
      focusScore: 88,
      colorScore: 94,
      styleTag: 'Alpenglow Reflection',
      summary:
        'Silky glacial lake reflection doubles the visual drama of the mist-wrapped alpine ridge. Foreground stones establish strong three-layer depth.',
      lightingDiagnosis:
        'Soft post-sunset atmospheric scatter illuminates upper peaks in subtle rose-amber while valley shadows stay velvety.',
      compositionNotes:
        'Symmetrical mountain-lake reflection sits slightly above center, giving breathing room to foreground shoreline rocks.',
      cameraAngleAdvice:
        'Low tripod stance ~40cm above water surface amplifies mirror symmetry and foreground texture.',
      recommendedSettings: {
        aperture: 'f/11',
        shutter: '4.0s',
        iso: 'ISO 100',
        focalLength: '28mm',
      },
      recommendations: [
        {
          category: 'Exposure',
          title: 'Use Graduated ND Filter',
          insight: 'Balance sky luminance by -1 stop to reveal crisp cloud striations above the ridge.',
          impact: 'Medium',
        },
        {
          category: 'Framing',
          title: 'Anchor Corner Stone',
          insight: 'Place the largest foreground boulder cleanly inside the bottom-left third.',
          impact: 'High',
        },
        {
          category: 'Lighting',
          title: 'Wait for Alpenglow Peak',
          insight: 'Capture 6 minutes later as twilight purple deepens the mist contrast.',
          impact: 'Polish',
        },
        {
          category: 'Color',
          title: 'Protect Pastel Horizon',
          insight: 'Avoid over-saturating magenta skies so transitions into indigo remain organic.',
          impact: 'Polish',
        },
      ],
      nextShotPrompt:
        'Switch to a 70-200mm telephoto to isolate a single sunlit spire piercing the valley mist.',
      poseRecommendation: {
        detectedSubjectType: 'Landscape / Scene',
        poseTitle: 'Explorer Scale on Foreground Ridge',
        stanceAndHands:
          'Position a hiker three-quarters away on the bottom-left boulder facing the misty peaks.',
        chinAndGaze:
          'Keep profile clean against the pastel glacial lake reflection.',
        cameraElevation: 'Low Angle (-15°)',
        silhouetteTip:
          'Avoid overlapping the subject’s head with the dark horizon line—place them cleanly in the reflection plane.',
        suggestedOverlay: 'over-shoulder',
      },
      liveGuidanceCues: [
        'Lower tripod ~40cm above water for mirror symmetry.',
        'Place foreground boulder cleanly in bottom-left third.',
        'Use 4s shutter or ND filter to smooth water ripples.',
      ],
      source: 'sample',
    },
  },
  {
    id: 'sample-macro-prism',
    title: 'Optical Prism Caustics',
    imageUrl: '/samples/macro-prism.jpg',
    capturedAt: '2026-12-04T22:05:00Z',
    category: 'Macro Studio',
    telemetry: {
      histogram: [
        0.82, 0.94, 0.76, 0.58, 0.42, 0.34, 0.28, 0.24, 0.21, 0.19, 0.18, 0.16, 0.15, 0.14,
        0.13, 0.12, 0.12, 0.11, 0.1, 0.1, 0.09, 0.09, 0.08, 0.08, 0.08, 0.09, 0.1, 0.11,
        0.12, 0.11, 0.09, 0.06,
      ],
      meanLuminance: 32,
      contrastScore: 93,
      sharpnessScore: 95,
      shadowClipPercent: 6.2,
      highlightClipPercent: 2.1,
      colorTempKelvin: 5100,
      keyLightDirection: 'Top-Left',
      horizonTiltDeg: 0.0,
      focalPoint: { x: 0.47, y: 0.49 },
      powerPoints: { topLeft: 82, topRight: 79, bottomLeft: 75, bottomRight: 88 },
      dominantColors: ['#09090f', '#ff72a8', '#a855f7', '#ffb36b'],
    },
    analysis: {
      overallScore: 96,
      lightingScore: 97,
      compositionScore: 94,
      focusScore: 98,
      colorScore: 96,
      styleTag: 'Refractive Macro Art',
      summary:
        'Razor-sharp glass bevels paired with luminous spectral caustics on matte obsidian deliver museum-grade optical drama. Focus stacking would extend clarity to the rear bezel.',
      lightingDiagnosis:
        'Pinpoint hard optical snoot from top-left produces clean internal refraction rainbows without muddying the dark slate surface.',
      compositionNotes:
        'Lens barrel and crystal prism form an interlocking diagonal arc guiding the eye directly through the spectral flare.',
      cameraAngleAdvice:
        'Three-quarter macro elevation (25°) maximizes surface reflections across multi-coated glass elements.',
      recommendedSettings: {
        aperture: 'f/5.6',
        shutter: '1/125s',
        iso: 'ISO 100',
        focalLength: '90mm Macro',
      },
      recommendations: [
        {
          category: 'Framing',
          title: 'Focus Stack Rear Glass',
          insight: 'Combine 3 focus planes at f/5.6 to keep both front prism edge and rear coating crisp.',
          impact: 'High',
        },
        {
          category: 'Lighting',
          title: 'Feather Caustic Tail',
          insight: 'Angle the snoot 5° flatter to stretch amber-pink light caustics further right.',
          impact: 'Medium',
        },
        {
          category: 'Exposure',
          title: 'Protect Specular Glints',
          insight: 'Keep highlight clipping under 3% so glass refractions stay jewel-toned.',
          impact: 'Polish',
        },
        {
          category: 'Composition',
          title: 'Leave Breathing Margin',
          insight: 'Maintain dark obsidian negative space around the caustic trail for gallery polish.',
          impact: 'Polish',
        },
      ],
      nextShotPrompt:
        'Drop aperture to f/2.8 and focus solely on the suspended magenta caustic inside the crystal core.',
      poseRecommendation: {
        detectedSubjectType: 'Macro / Product',
        poseTitle: 'Diagonal Prism & Barrel Pairing',
        stanceAndHands:
          'Rotate the glass prism 12° clockwise until internal pink-amber caustics stretch evenly across the dark slate.',
        chinAndGaze:
          'Shoot from a 25° elevated macro pitch to balance front bevel sharpness with background lens bokeh.',
        cameraElevation: 'Three-Quarter Macro',
        silhouetteTip:
          'Keep dark slate borders uncluttered so luminous refraction rays carry the entire frame.',
        suggestedOverlay: 'none',
      },
      liveGuidanceCues: [
        'Angle snoot light 110° behind prism for spectral flare.',
        'Focus on nearest bevel edge and stack 3 frames at f/5.6.',
        'Protect specular highlights under 3% clipping.',
      ],
      source: 'sample',
    },
  },
];

export function loadSessions(): PhotoSession[] {
  if (typeof window === 'undefined') return CURATED_SAMPLES;
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return CURATED_SAMPLES;
    const parsed = JSON.parse(raw) as PhotoSession[];
    if (!Array.isArray(parsed) || parsed.length === 0) return CURATED_SAMPLES;
    return parsed;
  } catch {
    return CURATED_SAMPLES;
  }
}

export function saveSession(session: PhotoSession): PhotoSession[] {
  const existing = loadSessions().filter((s) => s.id !== session.id);
  const updated = [session, ...existing].slice(0, 16);
  try {
    window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Handle storage quota gracefully if large base64 captures accumulate
    const trimmed = [session, ...existing].slice(0, 6);
    try {
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore if private browsing blocks storage
    }
  }
  return updated;
}

export function resetSessions(): PhotoSession[] {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SESSIONS_STORAGE_KEY);
  }
  return CURATED_SAMPLES;
}

