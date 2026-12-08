import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Aperture,
  Camera,
  Compass,
  Crosshair,
  Frame,
  Lightbulb,
  Loader2,
  Sparkles,
  Sun,
  Wand2,
} from 'lucide-react';
import {
  buildOpticalGuidancePlan,
  DEFAULT_SHOT_REQUIREMENTS,
  generateShotGuidance,
} from '../../services/guidanceService';
import type {
  RequirementFraming,
  RequirementLighting,
  RequirementMood,
  RequirementSubject,
  ShotGuidancePlan,
  ShotRequirements,
} from '../../types/photography';

interface AIGuidancePlannerProps {
  activePlan: ShotGuidancePlan | null;
  onApplyToStudio: (plan: ShotGuidancePlan, requirements: ShotRequirements) => void;
  applyButtonLabel?: string;
}

const SUBJECT_OPTIONS: RequirementSubject[] = [
  'Solo Portrait',
  'Couple / Duo',
  'Street Candid',
  'Architecture',
  'Landscape',
  'Macro / Product',
];

const MOOD_OPTIONS: RequirementMood[] = [
  'Natural & Candid',
  'Cinematic Dramatic',
  'Editorial Aesthetic',
  'Hero / Power',
  'Intimate & Soft',
];

const LIGHTING_OPTIONS: RequirementLighting[] = [
  'Golden Hour Backlight',
  'Window Side-Light',
  'Night Neon / Low Light',
  'Overcast / Shade',
  'Harsh Midday Sun',
];

const FRAMING_OPTIONS: RequirementFraming[] = [
  'Close-Up Headshot',
  'Waist-Up 3/4',
  'Full Body',
  'Wide Environment',
];

const QUICK_SCENARIOS: Array<{ label: string; req: ShotRequirements }> = [
  {
    label: 'Look taller in full-body street shot',
    req: {
      subjectType: 'Solo Portrait',
      mood: 'Hero / Power',
      lighting: 'Golden Hour Backlight',
      framing: 'Full Body',
      customPrompt: 'Want subject to look taller with clean street background blur',
    },
  },
  {
    label: 'Dreamy sunset couple silhouette',
    req: {
      subjectType: 'Couple / Duo',
      mood: 'Intimate & Soft',
      lighting: 'Golden Hour Backlight',
      framing: 'Waist-Up 3/4',
      customPrompt: 'Couple laughing mid-walk with glowing rim light',
    },
  },
  {
    label: 'Moody cafe window portrait',
    req: {
      subjectType: 'Solo Portrait',
      mood: 'Editorial Aesthetic',
      lighting: 'Window Side-Light',
      framing: 'Waist-Up 3/4',
      customPrompt: 'Seated near cafe window with soft creamy bokeh',
    },
  },
  {
    label: 'Crisp night neon portrait',
    req: {
      subjectType: 'Street Candid',
      mood: 'Cinematic Dramatic',
      lighting: 'Night Neon / Low Light',
      framing: 'Waist-Up 3/4',
      customPrompt: 'Avoid motion blur in low light neon alley',
    },
  },
];

function FramingPlacementDiagram({ plan }: { plan: ShotGuidancePlan }) {
  const { anchorCoords, gazeDirection, leadSpacePercent } = plan.subjectPlacement;
  const { headroomPercent } = plan.framingAndCrop;

  const arrowEndX =
    gazeDirection === 'right'
      ? Math.min(90, anchorCoords.x + 26)
      : gazeDirection === 'left'
        ? Math.max(10, anchorCoords.x - 26)
        : anchorCoords.x;

  return (
    <div className="rounded-2xl bg-[#09090F]/85 p-3.5 ring-1 ring-white/[0.08]">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-white/85">Subject Placement & Framing Blueprint</span>
        <span className="font-mono text-[10px] text-[#FF72A8]">
          ({Math.round(anchorCoords.x)}%, {Math.round(anchorCoords.y)}%)
        </span>
      </div>

      <svg
        viewBox="0 0 160 100"
        className="w-full overflow-hidden rounded-xl bg-[#12101A] ring-1 ring-white/10"
      >
        <defs>
          <marker
            id="gazeGuideArrow"
            markerWidth="6"
            markerHeight="6"
            refX="4"
            refY="3"
            orient="auto"
          >
            <path d="M0,0 L6,3 L0,6 Z" fill="#FFB36B" />
          </marker>
        </defs>

        {/* Headroom Safety Margin Band */}
        <rect
          x="0"
          y="0"
          width="160"
          height={Math.max(4, headroomPercent)}
          fill="rgba(168, 85, 247, 0.14)"
        />
        <line
          x1="0"
          y1={Math.max(4, headroomPercent)}
          x2="160"
          y2={Math.max(4, headroomPercent)}
          stroke="rgba(168, 85, 247, 0.55)"
          strokeWidth="0.6"
          strokeDasharray="2.5 2"
        />
        <text
          x="4"
          y={Math.max(3.5, headroomPercent - 1.5)}
          fill="#d8b4fe"
          fontSize="4.2"
          fontFamily="monospace"
        >
          HEADROOM ~{headroomPercent}%
        </text>

        {/* Rule of Thirds Grid */}
        <g stroke="rgba(255,255,255,0.18)" strokeWidth="0.5">
          <line x1="53.3" y1="0" x2="53.3" y2="100" />
          <line x1="106.6" y1="0" x2="106.6" y2="100" />
          <line x1="0" y1="33.3" x2="160" y2="33.3" />
          <line x1="0" y1="66.6" x2="160" y2="66.6" />
        </g>

        {/* Lead Space Zone Highlight */}
        {gazeDirection !== 'center' && (
          <rect
            x={gazeDirection === 'right' ? anchorCoords.x * 1.6 : 0}
            y="14"
            width={
              gazeDirection === 'right'
                ? Math.max(20, 160 - anchorCoords.x * 1.6 - 4)
                : Math.max(20, anchorCoords.x * 1.6 - 4)
            }
            height="72"
            rx="4"
            fill="rgba(255, 179, 107, 0.06)"
            stroke="rgba(255, 179, 107, 0.25)"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
        )}

        {/* Subject Silhouette + Placement Anchor */}
        <g transform={`translate(${anchorCoords.x * 1.6}, ${anchorCoords.y})`}>
          <circle r="11" fill="rgba(255, 114, 168, 0.14)" stroke="#FF72A8" strokeWidth="0.8" />
          <circle r="5" fill="rgba(255, 114, 168, 0.28)" stroke="#FF72A8" strokeWidth="0.9" />
          <circle r="1.8" fill="#FFFFFF" />
          <path
            d="M -7 24 C -7 12, 7 12, 7 24"
            fill="rgba(255, 114, 168, 0.16)"
            stroke="rgba(255, 114, 168, 0.55)"
            strokeWidth="0.8"
          />
        </g>

        {/* Gaze / Negative Space Arrow */}
        {gazeDirection !== 'center' && (
          <line
            x1={anchorCoords.x * 1.6}
            y1={anchorCoords.y}
            x2={arrowEndX * 1.6}
            y2={anchorCoords.y}
            stroke="#FFB36B"
            strokeWidth="1.2"
            strokeDasharray="2.2 1.8"
            markerEnd="url(#gazeGuideArrow)"
          />
        )}

        <text x="6" y="94" fill="rgba(255,255,255,0.65)" fontSize="4.5" fontFamily="monospace">
          LEAD SPACE ~{leadSpacePercent}% · {plan.framingAndCrop.framingLabel.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

function CameraAngleDiagram({ plan }: { plan: ShotGuidancePlan }) {
  const { pitchDeg, elevationLabel, focalLength, distanceHint } = plan.cameraAngle;
  // Map pitch (-35..+35): negative pitch means camera is low aiming upward
  const camY = Math.max(18, Math.min(80, 48 - pitchDeg * 1.1));
  const subjectHeadY = 40;

  return (
    <div className="rounded-2xl bg-[#09090F]/85 p-3.5 ring-1 ring-white/[0.08]">
      <div className="mb-2 flex items-center justify-between text-[11px]">
        <span className="font-semibold text-white/85">Camera Angle & Elevation</span>
        <span className="font-mono text-[10px] text-[#FFB36B]">{elevationLabel}</span>
      </div>

      <svg
        viewBox="0 0 160 100"
        className="w-full overflow-hidden rounded-xl bg-[#12101A] ring-1 ring-white/10"
      >
        {/* Ground Plane */}
        <line x1="8" y1="86" x2="152" y2="86" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
        {/* Eye-level reference dashed line */}
        <line
          x1="12"
          y1={subjectHeadY}
          x2="138"
          y2={subjectHeadY}
          stroke="rgba(168,85,247,0.3)"
          strokeWidth="0.6"
          strokeDasharray="2.5 2.5"
        />

        {/* Optical Field-of-View Cone */}
        <polygon
          points={`34,${camY} 128,22 128,80`}
          fill="rgba(168, 85, 247, 0.1)"
          stroke="rgba(255, 114, 168, 0.25)"
          strokeWidth="0.6"
        />

        {/* Subject Figure */}
        <circle
          cx="124"
          cy={subjectHeadY}
          r="6.5"
          fill="rgba(255, 179, 107, 0.2)"
          stroke="#FFB36B"
          strokeWidth="1"
        />
        <rect
          x="116"
          y="48"
          width="16"
          height="36"
          rx="5"
          fill="rgba(255, 114, 168, 0.14)"
          stroke="#FF72A8"
          strokeWidth="1"
        />

        {/* Camera Body */}
        <g transform={`translate(14, ${camY - 7})`}>
          <rect
            x="0"
            y="0"
            width="20"
            height="14"
            rx="3.5"
            fill="#15131C"
            stroke="#A855F7"
            strokeWidth="1.2"
          />
          <circle cx="15" cy="7" r="3" fill="#FF72A8" />
        </g>

        {/* Optical Sightline */}
        <line
          x1="34"
          y1={camY}
          x2="117"
          y2={subjectHeadY + 2}
          stroke="#FFB36B"
          strokeWidth="1.2"
          strokeDasharray="3 2"
        />

        <text x="10" y="95" fill="rgba(255,255,255,0.65)" fontSize="4.5" fontFamily="monospace">
          {focalLength} · {distanceHint}
        </text>
      </svg>
    </div>
  );
}

export function AIGuidancePlanner({
  activePlan,
  onApplyToStudio,
  applyButtonLabel = 'Apply Guide to Live Viewfinder',
}: AIGuidancePlannerProps) {
  const [requirements, setRequirements] = useState<ShotRequirements>(DEFAULT_SHOT_REQUIREMENTS);
  const [plan, setPlan] = useState<ShotGuidancePlan>(
    () => activePlan ?? buildOpticalGuidancePlan(DEFAULT_SHOT_REQUIREMENTS)
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Keep instant optical blueprint in sync as user switches requirements
  useEffect(() => {
    setPlan(buildOpticalGuidancePlan(requirements));
  }, [
    requirements.subjectType,
    requirements.mood,
    requirements.lighting,
    requirements.framing,
  ]);

  const handleGenerateAI = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsGenerating(true);
    try {
      const next = await generateShotGuidance(requirements);
      setPlan(next);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleQuickScenario = async (scenarioReq: ShotRequirements) => {
    setRequirements(scenarioReq);
    setIsGenerating(true);
    try {
      const next = await generateShotGuidance(scenarioReq);
      setPlan(next);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="rounded-3xl glass-panel border-gradient-glow p-5 sm:p-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#FF72A8]">
            <Compass className="h-3.5 w-3.5" />
            AI Camera Angle, Placement & Framing Coach
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-white sm:text-xl">
            Requirement-Based AI Photography Guidance
          </h2>
          <p className="mt-1 text-xs text-white/60">
            Tell AAKSHA what you are shooting and your desired look to get exact camera elevation,
            subject placement coordinates, crop boundaries, and exposure settings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onApplyToStudio(plan, requirements)}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-4 py-2 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
        >
          <Crosshair className="h-3.5 w-3.5" />
          {applyButtonLabel}
        </button>
      </div>

      {/* Quick Scenario Chips */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium text-white/50">Quick scenarios:</span>
        {QUICK_SCENARIOS.map((sc) => (
          <button
            key={sc.label}
            type="button"
            onClick={() => void handleQuickScenario(sc.req)}
            className="rounded-full bg-white/[0.04] px-3 py-1 text-[11px] text-white/75 ring-1 ring-white/10 transition hover:border-[#FF72A8]/45 hover:text-white"
          >
            {sc.label}
          </button>
        ))}
      </div>

      {/* Requirements Input Grid */}
      <form
        onSubmit={handleGenerateAI}
        className="mb-6 space-y-4 rounded-2xl bg-[#09090F]/70 p-4 ring-1 ring-white/[0.07]"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
              1. Subject / Scene
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECT_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRequirements((r) => ({ ...r, subjectType: opt }))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    requirements.subjectType === opt
                      ? 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/60'
                      : 'bg-white/[0.04] text-white/65 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
              2. Lighting / Environment
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LIGHTING_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRequirements((r) => ({ ...r, lighting: opt }))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    requirements.lighting === opt
                      ? 'bg-[#FFB36B]/25 text-white ring-1 ring-[#FFB36B]/60'
                      : 'bg-white/[0.04] text-white/65 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
              3. Mood & Style Goal
            </div>
            <div className="flex flex-wrap gap-1.5">
              {MOOD_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRequirements((r) => ({ ...r, mood: opt }))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    requirements.mood === opt
                      ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/60'
                      : 'bg-white/[0.04] text-white/65 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/60">
              4. Framing Scale
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FRAMING_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setRequirements((r) => ({ ...r, framing: opt }))}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    requirements.framing === opt
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/50'
                      : 'bg-white/[0.04] text-white/65 hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
          <input
            type="text"
            value={requirements.customPrompt}
            onChange={(e) => setRequirements((r) => ({ ...r, customPrompt: e.target.value }))}
            placeholder="Describe specific requirements (e.g. 'make subject look taller', 'creamy bokeh', 'narrow cafe stairs')..."
            aria-label="Custom photography requirements"
            className="flex-1 rounded-full border border-white/10 bg-[#09090F] px-4 py-2 text-xs text-white placeholder:text-white/40 outline-none transition focus:border-[#FF72A8]/60"
          />
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 rounded-full glass-pill px-5 py-2 text-xs font-semibold text-white transition hover:border-[#FF72A8]/55 disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF72A8]" />
                <span>Generating AI Plan...</span>
              </>
            ) : (
              <>
                <Wand2 className="h-3.5 w-3.5 text-[#FF72A8]" />
                <span>Generate AI Guidance</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Output Blueprint */}
      <motion.div
        key={plan.planTitle + plan.summary}
        initial={{ opacity: 0.6, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="space-y-5"
      >
        {/* Plan Summary Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-[#FF72A8]/12 via-[#A855F7]/10 to-transparent px-4 py-3 ring-1 ring-white/10">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#FF72A8]" />
              <span className="font-display text-sm font-semibold text-white">
                {plan.planTitle}
              </span>
              <span className="rounded-full bg-white/[0.08] px-2 py-0.5 font-mono text-[10px] text-white/70">
                {plan.source === 'gemini' ? 'Gemini AI' : 'Optical Engine'}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-white/75">{plan.summary}</p>
          </div>
        </div>

        {/* Visual Blueprint Diagrams */}
        <div className="grid gap-4 lg:grid-cols-2">
          <FramingPlacementDiagram plan={plan} />
          <CameraAngleDiagram plan={plan} />
        </div>

        {/* 3 Core Pillars: Camera Angle | Subject Placement | Framing & Exposure */}
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl bg-[#09090F]/75 p-4 ring-1 ring-white/[0.07]">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FFB36B]">
              <Camera className="h-3.5 w-3.5" />
              Camera Angle
            </div>
            <div className="font-display text-sm font-bold text-white">
              {plan.cameraAngle.elevationLabel}
            </div>
            <div className="mt-1 font-mono text-[11px] text-white/60">
              Height: {plan.cameraAngle.cameraHeight} · {plan.cameraAngle.focalLength}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              {plan.cameraAngle.whyItWorks}
            </p>
          </div>

          <div className="rounded-2xl bg-[#09090F]/75 p-4 ring-1 ring-white/[0.07]">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF72A8]">
              <Crosshair className="h-3.5 w-3.5" />
              Subject Placement
            </div>
            <div className="font-display text-sm font-bold text-white">
              {plan.subjectPlacement.anchorZone}
            </div>
            <div className="mt-1 font-mono text-[11px] text-white/60">
              Lead Space: ~{plan.subjectPlacement.leadSpacePercent}% ({plan.subjectPlacement.gazeDirection})
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              {plan.subjectPlacement.placementTip}
            </p>
          </div>

          <div className="rounded-2xl bg-[#09090F]/75 p-4 ring-1 ring-white/[0.07]">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
              <Frame className="h-3.5 w-3.5" />
              Framing & Exposure
            </div>
            <div className="font-display text-sm font-bold text-white">
              {plan.framingAndCrop.framingLabel} · {plan.framingAndCrop.aperture}
            </div>
            <div className="mt-1 font-mono text-[11px] text-white/60">
              {plan.framingAndCrop.shutter} · {plan.framingAndCrop.iso} ·{' '}
              {plan.framingAndCrop.evOffset}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/75">
              {plan.framingAndCrop.cropSafeZone}
            </p>
          </div>
        </div>

        {/* 4 Intelligent Suggestions Tailored to User Requirements */}
        <div>
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70">
            <Lightbulb className="h-3.5 w-3.5 text-[#FFB36B]" />
            Intelligent Suggestions for Better Photographs
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {plan.intelligentSuggestions.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="rounded-2xl bg-white/[0.03] p-3.5 ring-1 ring-white/[0.07]"
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-semibold text-white">
                    {item.title}
                  </span>
                  <span className="rounded-full bg-[#FF72A8]/15 px-2 py-0.5 text-[10px] font-medium text-[#FF72A8]">
                    {item.category}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-white/80">{item.suggestion}</p>
                <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-white/55">
                  <Sun className="mt-0.5 h-3 w-3 shrink-0 text-[#FFB36B]" />
                  <span>{item.reason}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Mistake Warning + Apply CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-500/10 px-4 py-3 text-xs ring-1 ring-amber-400/30">
          <div className="flex items-start gap-2.5 text-amber-100/90">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB36B]" />
            <span>
              <strong className="text-white">Avoid this mistake: </strong>
              {plan.commonMistakeToAvoid}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onApplyToStudio(plan, requirements)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-white/20"
          >
            <Aperture className="h-3.5 w-3.5 text-[#FF72A8]" />
            {applyButtonLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
