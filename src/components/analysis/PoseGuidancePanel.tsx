import { motion } from 'framer-motion';
import { CheckCircle2, Compass, Sparkles, UserCheck, Wand2 } from 'lucide-react';
import { buildPersonalizedSuggestions } from '../../data/coachingData';
import type {
  PhotoSession,
  PhotographerProfile,
  PoseRecommendation,
} from '../../types/photography';

interface PoseGuidancePanelProps {
  session: PhotoSession;
  profile: PhotographerProfile;
  allSessions: PhotoSession[];
}

function PoseBlueprintDiagram({ pose }: { pose: PoseRecommendation }) {
  const isLow = pose.cameraElevation.includes('Low');
  const isHigh = pose.cameraElevation.includes('High');
  const camY = isLow ? 96 : isHigh ? 24 : 58;

  return (
    <div className="relative flex flex-col items-center justify-center rounded-2xl bg-[#09090F]/85 p-4 ring-1 ring-white/[0.07]">
      <svg viewBox="0 0 180 140" className="h-36 w-full max-w-[200px]" fill="none">
        {/* Perspective Base Arc */}
        <path
          d="M 36 120 Q 100 132 156 116"
          stroke="rgba(168,85,247,0.3)"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Optical Field-of-View Cone */}
        <polygon
          points={`42,${camY + 7} 136,24 136,112`}
          fill="rgba(168,85,247,0.08)"
          stroke="rgba(255,114,168,0.28)"
          strokeWidth="1"
        />

        {/* Subject Focal Plane Target (Geometric Optical Frame) */}
        <rect
          x="122"
          y="34"
          width="28"
          height="68"
          rx="6"
          stroke="#FF72A8"
          strokeWidth="1.6"
          fill="rgba(255,114,168,0.08)"
        />
        <circle cx="136" cy="56" r="5" fill="#FFB36B" />
        <line x1="128" y1="74" x2="144" y2="74" stroke="#A855F7" strokeWidth="1.5" />

        {/* Camera Elevation Icon */}
        <g transform={`translate(20, ${camY})`}>
          <rect
            x="0"
            y="0"
            width="22"
            height="14"
            rx="3.5"
            fill="#15131C"
            stroke="#A855F7"
            strokeWidth="1.6"
          />
          <circle cx="16" cy="7" r="3" fill="#FF72A8" />
        </g>

        {/* Optical Axis Sightline */}
        <line
          x1="42"
          y1={camY + 7}
          x2="131"
          y2="56"
          stroke="#FFB36B"
          strokeWidth="1.4"
          strokeDasharray="3 2.5"
        />
      </svg>

      <div className="mt-1 rounded-full bg-white/[0.05] px-3 py-1 font-mono text-[11px] text-[#FFB36B]">
        {pose.cameraElevation}
      </div>
    </div>
  );
}

export function PoseGuidancePanel({
  session,
  profile,
  allSessions,
}: PoseGuidancePanelProps) {
  const { analysis } = session;
  const pose = analysis.poseRecommendation;
  const personalized =
    analysis.personalizedSuggestions && analysis.personalizedSuggestions.length > 0
      ? analysis.personalizedSuggestions
      : buildPersonalizedSuggestions(allSessions, profile);

  return (
    <div className="space-y-6">
      {/* Pose Recommendation & Subject Direction */}
      {pose && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="rounded-3xl glass-panel border-gradient-glow p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#FF72A8]" />
              <h4 className="font-display text-base font-semibold text-white">
                AI Pose & Subject Direction
              </h4>
            </div>
            <span className="rounded-full bg-[#FF72A8]/15 px-3 py-1 text-[11px] font-medium text-[#FF72A8] ring-1 ring-[#FF72A8]/35">
              {pose.detectedSubjectType}
            </span>
          </div>

          <div className="grid items-center gap-5 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <PoseBlueprintDiagram pose={pose} />
            </div>

            <div className="space-y-3 lg:col-span-8">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#A855F7]">
                  Recommended Pose Blueprint
                </div>
                <h5 className="font-display text-xl font-bold text-white">{pose.poseTitle}</h5>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-white/[0.03] p-3.5 ring-1 ring-white/[0.06]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FF72A8]">
                    Stance & Hands
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    {pose.stanceAndHands}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.03] p-3.5 ring-1 ring-white/[0.06]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#FFB36B]">
                    Chin & Gaze Line
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    {pose.chinAndGaze}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl bg-[#09090F]/70 p-3.5 text-xs text-white/75 ring-1 ring-white/[0.06]">
                <Compass className="mt-0.5 h-4 w-4 shrink-0 text-[#A855F7]" />
                <div>
                  <span className="font-semibold text-white">Silhouette Separation: </span>
                  {pose.silhouetteTip}
                </div>
              </div>

              {analysis.liveGuidanceCues && analysis.liveGuidanceCues.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {analysis.liveGuidanceCues.map((cue, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1.5 text-[11px] text-white/80 ring-1 ring-white/[0.07]"
                    >
                      <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                      {cue}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Personalized Suggestions Tailored to User Style */}
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Wand2 className="h-4 w-4 text-[#A855F7]" />
            <h4 className="font-display text-base font-semibold text-white">
              Personalized Suggestions For Your Style
            </h4>
          </div>
          <span className="text-xs text-white/55">
            Tailored for {profile.preferredGenre} · {profile.skillLevel} · {profile.coachingGoal}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {personalized.map((item, idx) => (
            <motion.div
              key={`${item.title}-${idx}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.06 }}
              className="rounded-2xl glass-panel p-4 transition hover:border-[#A855F7]/45"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#FFB36B]">
                  <Sparkles className="h-3 w-3" />
                  {item.focusMetric}
                </span>
                <span className="rounded-full bg-white/[0.05] px-2 py-0.5 text-[10px] text-white/60">
                  For You
                </span>
              </div>
              <h5 className="font-display text-sm font-semibold text-white">{item.title}</h5>
              <p className="mt-1 text-[11px] text-white/55">{item.reason}</p>
              <p className="mt-2.5 rounded-xl bg-[#09090F]/65 p-2.5 text-xs leading-relaxed text-white/80 ring-1 ring-white/[0.05]">
                {item.actionStep}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

