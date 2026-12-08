export type GridOverlayMode = 'thirds' | 'golden' | 'crosshair' | 'none';

export type PoseOverlayMode =
  | 'none'
  | 'editorial-turn'
  | 'over-shoulder'
  | 'seated-portrait'
  | 'power-stance';

export type AnalysisSource = 'gemini' | 'telemetry' | 'sample';

export type PhotographyGenre =
  | 'Portrait'
  | 'Street'
  | 'Architecture'
  | 'Landscape'
  | 'Macro';

export type SkillLevel = 'Beginner' | 'Enthusiast' | 'Pro';

export type CoachingGoal =
  | 'Natural Posing'
  | 'Dramatic Lighting'
  | 'Editorial Framing'
  | 'Color & Mood';

export interface PhotographerProfile {
  preferredGenre: PhotographyGenre;
  skillLevel: SkillLevel;
  coachingGoal: CoachingGoal;
}

export interface PoseRecommendation {
  detectedSubjectType: 'Portrait / Person' | 'Street / Candid' | 'Architecture / Geometry' | 'Landscape / Scene' | 'Macro / Product';
  poseTitle: string;
  stanceAndHands: string;
  chinAndGaze: string;
  cameraElevation: 'Low Angle (-15°)' | 'Eye Level (0°)' | 'High Angle (+15°)' | 'Three-Quarter Macro';
  silhouetteTip: string;
  suggestedOverlay: PoseOverlayMode;
}

export interface PersonalizedSuggestion {
  title: string;
  reason: string;
  actionStep: string;
  focusMetric: 'Lighting' | 'Composition' | 'Posing' | 'Focus' | 'Color';
}

export type RequirementSubject =
  | 'Solo Portrait'
  | 'Couple / Duo'
  | 'Street Candid'
  | 'Architecture'
  | 'Landscape'
  | 'Macro / Product';

export type RequirementMood =
  | 'Natural & Candid'
  | 'Cinematic Dramatic'
  | 'Editorial Aesthetic'
  | 'Hero / Power'
  | 'Intimate & Soft';

export type RequirementLighting =
  | 'Golden Hour Backlight'
  | 'Window Side-Light'
  | 'Night Neon / Low Light'
  | 'Overcast / Shade'
  | 'Harsh Midday Sun';

export type RequirementFraming =
  | 'Close-Up Headshot'
  | 'Waist-Up 3/4'
  | 'Full Body'
  | 'Wide Environment';

export interface ShotRequirements {
  subjectType: RequirementSubject;
  mood: RequirementMood;
  lighting: RequirementLighting;
  framing: RequirementFraming;
  customPrompt: string;
}

export interface ShotGuidancePlan {
  planTitle: string;
  summary: string;
  cameraAngle: {
    elevationLabel: string;
    pitchDeg: number;
    cameraHeight: string;
    focalLength: string;
    distanceHint: string;
    whyItWorks: string;
  };
  subjectPlacement: {
    anchorZone: string;
    anchorCoords: { x: number; y: number }; // 0..100 percentages
    gazeDirection: 'left' | 'right' | 'center';
    leadSpacePercent: number;
    placementTip: string;
  };
  framingAndCrop: {
    framingLabel: string;
    headroomPercent: number;
    cropSafeZone: string;
    horizonRule: string;
    aperture: string;
    shutter: string;
    iso: string;
    evOffset: string;
  };
  intelligentSuggestions: Array<{
    title: string;
    category: 'Camera Angle' | 'Subject Placement' | 'Framing' | 'Lighting';
    suggestion: string;
    reason: string;
  }>;
  commonMistakeToAvoid: string;
  source: 'gemini' | 'optical-engine';
}

export interface PixelTelemetry {
  histogram: number[]; // 32 normalized bins (0..1)
  meanLuminance: number; // 0..100
  contrastScore: number; // 0..100
  sharpnessScore: number; // 0..100
  shadowClipPercent: number; // 0..100
  highlightClipPercent: number; // 0..100
  colorTempKelvin: number; // estimated ~2800..9000K
  keyLightDirection: 'Top-Left' | 'Top-Right' | 'Bottom-Left' | 'Bottom-Right' | 'Balanced';
  horizonTiltDeg: number; // -15..15
  focalPoint: { x: number; y: number }; // normalized 0..1
  powerPoints: {
    topLeft: number;
    topRight: number;
    bottomLeft: number;
    bottomRight: number;
  };
  dominantColors: string[];
}

export interface CoachingRecommendation {
  category: 'Lighting' | 'Composition' | 'Framing' | 'Exposure' | 'Color' | 'Angle';
  title: string;
  insight: string;
  impact: 'High' | 'Medium' | 'Polish';
}

export interface AIAnalysisResult {
  overallScore: number; // 0..100
  lightingScore: number; // 0..100
  compositionScore: number; // 0..100
  focusScore: number; // 0..100
  colorScore: number; // 0..100
  styleTag: string;
  summary: string;
  lightingDiagnosis: string;
  compositionNotes: string;
  cameraAngleAdvice: string;
  recommendedSettings: {
    aperture: string;
    shutter: string;
    iso: string;
    focalLength: string;
  };
  recommendations: CoachingRecommendation[];
  nextShotPrompt: string;
  poseRecommendation?: PoseRecommendation;
  personalizedSuggestions?: PersonalizedSuggestion[];
  liveGuidanceCues?: string[];
  source: AnalysisSource;
}

export interface PhotoSession {
  id: string;
  title: string;
  imageUrl: string;
  capturedAt: string;
  category: string;
  telemetry: PixelTelemetry;
  analysis: AIAnalysisResult;
}
