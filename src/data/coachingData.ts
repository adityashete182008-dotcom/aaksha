import type {
  PersonalizedSuggestion,
  PhotoSession,
  PhotographerProfile,
  PoseOverlayMode,
} from '../types/photography';

const PROFILE_STORAGE_KEY = 'aaksha_photographer_profile_v1';

export const DEFAULT_PROFILE: PhotographerProfile = {
  preferredGenre: 'Portrait',
  skillLevel: 'Enthusiast',
  coachingGoal: 'Natural Posing',
};

export function loadPhotographerProfile(): PhotographerProfile {
  if (typeof window === 'undefined') return DEFAULT_PROFILE;
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PhotographerProfile>;
    return {
      preferredGenre: parsed.preferredGenre || DEFAULT_PROFILE.preferredGenre,
      skillLevel: parsed.skillLevel || DEFAULT_PROFILE.skillLevel,
      coachingGoal: parsed.coachingGoal || DEFAULT_PROFILE.coachingGoal,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function savePhotographerProfile(profile: PhotographerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export interface PosePreset {
  id: Exclude<PoseOverlayMode, 'none'>;
  name: string;
  genre: string;
  postureCue: string;
  handCue: string;
  gazeCue: string;
  cameraHint: string;
}

export const POSE_PRESETS: PosePreset[] = [
  {
    id: 'editorial-turn',
    name: '45° Editorial Turn',
    genre: 'Portrait / Fashion',
    postureCue: 'Angle torso 45° away from lens and drop the front shoulder slightly.',
    handCue: 'Rest front fingertips lightly on collar, pocket edge, or camera strap.',
    gazeCue: 'Bring chin forward 1cm and look across the bridge toward the key light.',
    cameraHint: '50–85mm at eye level · f/1.8–f/2.4',
  },
  {
    id: 'over-shoulder',
    name: 'Over-the-Shoulder Glance',
    genre: 'Street / Candid',
    postureCue: 'Face 70% away in mid-stride, rotating only the upper neck toward the lens.',
    handCue: 'Keep one arm relaxed in motion or holding coat lapel to create diagonal energy.',
    gazeCue: 'Lock eyes onto the lens or glance just past the right frame edge.',
    cameraHint: '35–50mm slightly below eye level · 1/250s',
  },
  {
    id: 'seated-portrait',
    name: 'Seated Asymmetric Lean',
    genre: 'Studio / Cafe',
    postureCue: 'Sit near the edge of the seat and lean 15° forward toward the camera.',
    handCue: 'Rest forearm lightly on thigh; keep fingers soft and turned edge-on to lens.',
    gazeCue: 'Tilt head gently toward the higher shoulder to elongate the jawline.',
    cameraHint: '50mm eye-level · soften background at f/2.0',
  },
  {
    id: 'power-stance',
    name: 'Low-Angle Hero Stance',
    genre: 'Editorial / Environmental',
    postureCue: 'Shift weight onto the rear foot and open chest diagonally to architectural lines.',
    handCue: 'Thumb hooked cleanly in pocket or hand framing jacket edge for silhouette space.',
    gazeCue: 'Chin slightly elevated, looking past camera horizon for cinematic authority.',
    cameraHint: '24–35mm low angle (-15°) · align horizon',
  },
];

/**
 * Generates personalized photography coaching suggestions tailored to the user's
 * selected style profile and historical performance across stored sessions.
 */
export function buildPersonalizedSuggestions(
  sessions: PhotoSession[],
  profile: PhotographerProfile
): PersonalizedSuggestion[] {
  const count = Math.max(1, sessions.length);
  const avgLight = sessions.reduce((s, x) => s + x.analysis.lightingScore, 0) / count;
  const avgComp = sessions.reduce((s, x) => s + x.analysis.compositionScore, 0) / count;
  const avgFocus = sessions.reduce((s, x) => s + x.analysis.focusScore, 0) / count;
  const avgColor = sessions.reduce((s, x) => s + x.analysis.colorScore, 0) / count;

  const weakest = [
    { metric: 'Lighting' as const, score: avgLight },
    { metric: 'Composition' as const, score: avgComp },
    { metric: 'Focus' as const, score: avgFocus },
    { metric: 'Color' as const, score: avgColor },
  ].sort((a, b) => a.score - b.score)[0];

  const suggestions: PersonalizedSuggestion[] = [];

  if (weakest.metric === 'Lighting') {
    suggestions.push({
      title: 'Shape 45° Key-to-Fill Contrast',
      reason: `Your average lighting score (${Math.round(avgLight)}/100) has the highest upside across recent frames.`,
      actionStep:
        'Position your subject 45° to window or neon light so one cheek receives warm falloff while shadows stay textured.',
      focusMetric: 'Lighting',
    });
  } else if (weakest.metric === 'Composition') {
    suggestions.push({
      title: 'Anchor Subjects on Thirds Intersections',
      reason: `Composition averages ${Math.round(avgComp)}/100—tighter subject placement will immediately lift visual impact.`,
      actionStep:
        'Enable the 3rds Grid in Camera Studio and place eyes or focal edges directly on an upper intersection.',
      focusMetric: 'Composition',
    });
  } else if (weakest.metric === 'Focus') {
    suggestions.push({
      title: 'Boost Shutter Margin for Micro-Sharpness',
      reason: `Sharpness averages ${Math.round(avgFocus)}/100; faster shutter discipline will lock crisp eye and texture detail.`,
      actionStep:
        'Use at least 1/(2 × focal length) shutter speed and tap the Studio focus reticle on the nearest eye.',
      focusMetric: 'Focus',
    });
  } else {
    suggestions.push({
      title: 'Separate Subject via Complementary Tones',
      reason: `Color harmony averages ${Math.round(avgColor)}/100—deliberate warm/cool contrast will make your frames pop.`,
      actionStep:
        'Pair warm skin or amber highlights (#FFB36B) against cooler indigo or violet background shadows.',
      focusMetric: 'Color',
    });
  }

  // Goal-driven personalized suggestion
  const goalMap: Record<PhotographerProfile['coachingGoal'], PersonalizedSuggestion> = {
    'Natural Posing': {
      title: 'Use Micro-Movement Over Static Poses',
      reason: `Matched to your "${profile.coachingGoal}" goal for ${profile.preferredGenre} photography.`,
      actionStep:
        'Ask your subject to walk slowly, adjust a cuff, or exhale while turning their chin toward the light—shoot bursts on motion.',
      focusMetric: 'Posing',
    },
    'Dramatic Lighting': {
      title: 'Expose for Specular Highlights First',
      reason: `Tailored to your "${profile.coachingGoal}" goal (${profile.skillLevel} tier).`,
      actionStep:
        'Drop exposure -0.5 EV in bright rims to keep neon and golden highlights saturated while sculpting deep shadows.',
      focusMetric: 'Lighting',
    },
    'Editorial Framing': {
      title: 'Add Foreground Depth Layering',
      reason: `Designed for your "${profile.coachingGoal}" goal in ${profile.preferredGenre} sessions.`,
      actionStep:
        'Shoot past a blurred doorway edge, glass prism, or shoulder frame at f/2.0 to create immediate three-plane depth.',
      focusMetric: 'Composition',
    },
    'Color & Mood': {
      title: 'Lock Kelvin White Balance Intentionally',
      reason: `Aligned with your "${profile.coachingGoal}" goal across ${profile.preferredGenre} shoots.`,
      actionStep:
        'Avoid auto white balance shifts during golden hour or neon nights; preserve warm amber or cool twilight hues.',
      focusMetric: 'Color',
    },
  };
  suggestions.push(goalMap[profile.coachingGoal]);

  // Genre & skill level practice prompt
  const genreTip: Record<PhotographerProfile['preferredGenre'], PersonalizedSuggestion> = {
    Portrait: {
      title: 'Create Negative Space in the Gaze Direction',
      reason: `Personalized for ${profile.preferredGenre} (${profile.skillLevel}).`,
      actionStep:
        'Leave ~35% open frame in front of the subject’s eyes and activate the 45° Editorial Turn pose overlay in Studio.',
      focusMetric: 'Posing',
    },
    Street: {
      title: 'Pre-Focus a Architectural Light Pool',
      reason: `Personalized for ${profile.preferredGenre} (${profile.skillLevel}).`,
      actionStep:
        'Pick a dramatic beam of light first, lock horizon level, and wait for a subject to cross the illuminated zone.',
      focusMetric: 'Composition',
    },
    Architecture: {
      title: 'Introduce Scale & Plumb Verticals',
      reason: `Personalized for ${profile.preferredGenre} (${profile.skillLevel}).`,
      actionStep:
        'Keep camera pitch within ±0.5° using the Studio horizon line and add a lone figure for dramatic scale.',
      focusMetric: 'Composition',
    },
    Landscape: {
      title: 'Anchor a Tactile Foreground Third',
      reason: `Personalized for ${profile.preferredGenre} (${profile.skillLevel}).`,
      actionStep:
        'Lower tripod height to ~40cm so foreground rocks or reflections occupy the lower third cleanly.',
      focusMetric: 'Composition',
    },
    Macro: {
      title: 'Sweep Rim Light for Edge Refraction',
      reason: `Personalized for ${profile.preferredGenre} (${profile.skillLevel}).`,
      actionStep:
        'Angle a hard directional light 110° behind your subject to reveal glass bevels, texture, and crisp specular lines.',
      focusMetric: 'Lighting',
    },
  };
  suggestions.push(genreTip[profile.preferredGenre]);

  return suggestions;
}

