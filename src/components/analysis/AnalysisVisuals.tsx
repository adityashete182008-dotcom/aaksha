import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Aperture,
  Compass,
  Eye,
  Focus,
  Grid3X3,
  Lightbulb,
  Palette,
  Sparkles,
  Sun,
} from 'lucide-react';
import { DEFAULT_PROFILE } from '../../data/coachingData';
import type { GridOverlayMode, PhotoSession, PhotographerProfile } from '../../types/photography';
import { PoseGuidancePanel } from './PoseGuidancePanel';

interface AnalysisVisualsProps {
  session: PhotoSession;
  profile?: PhotographerProfile;
  allSessions?: PhotoSession[];
}

export function AnalysisVisuals({
  session,
  profile = DEFAULT_PROFILE,
  allSessions = [session],
}: AnalysisVisualsProps) {
  const [overlayMode, setOverlayMode] = useState<GridOverlayMode>('thirds');
  const [showFocalGuide, setShowFocalGuide] = useState(true);
  const [showLightVector, setShowLightVector] = useState(true);

  const { telemetry, analysis } = session;

  const keyLightCoords: Record<typeof telemetry.keyLightDirection, { x: number; y: number }> = {
    'Top-Left': { x: 14, y: 14 },
    'Top-Right': { x: 86, y: 14 },
    'Bottom-Left': { x: 14, y: 86 },
    'Bottom-Right': { x: 86, y: 86 },
    Balanced: { x: 50, y: 12 },
  };

  const lightOrigin = keyLightCoords[telemetry.keyLightDirection];
  const focalX = telemetry.focalPoint.x * 100;
  const focalY = telemetry.focalPoint.y * 100;

  return (
    <div className="space-y-6">
      {/* Top Grid: Annotated Photo Frame + Score & Camera Settings */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Annotated Photo with SVG Framing Overlays */}
        <div className="lg:col-span-7">
          <div className="rounded-3xl glass-panel border-gradient-glow p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#FF72A8] shadow-[0_0_10px_#FF72A8]" />
                <span className="font-display text-sm font-semibold text-white">
                  {session.title}
                </span>
                <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] text-white/70">
                  {analysis.styleTag}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['thirds', 'golden', 'crosshair', 'none'] as GridOverlayMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setOverlayMode(mode)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                      overlayMode === mode
                        ? 'bg-gradient-to-r from-[#FF72A8]/30 to-[#A855F7]/30 text-white ring-1 ring-[#FF72A8]/50'
                        : 'bg-white/[0.04] text-white/60 hover:text-white'
                    }`}
                  >
                    {mode === 'thirds' ? '3rds Grid' : mode === 'golden' ? 'Phi' : mode}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowFocalGuide((v) => !v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    showFocalGuide
                      ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/50'
                      : 'bg-white/[0.04] text-white/60 hover:text-white'
                  }`}
                >
                  Focal
                </button>
                <button
                  type="button"
                  onClick={() => setShowLightVector((v) => !v)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    showLightVector
                      ? 'bg-[#FFB36B]/25 text-white ring-1 ring-[#FFB36B]/50'
                      : 'bg-white/[0.04] text-white/60 hover:text-white'
                  }`}
                >
                  Light
                </button>
              </div>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-[#09090F]">
              <img
                src={session.imageUrl}
                alt={session.title}
                className="aspect-[16/10] w-full object-cover"
              />

              {/* SVG Composition & Telemetry Overlay */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full"
              >
                <defs>
                  <marker
                    id="lightArrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="4"
                    refY="3"
                    orient="auto"
                  >
                    <path d="M0,0 L6,3 L0,6 Z" fill="#FFB36B" />
                  </marker>
                </defs>

                {overlayMode === 'thirds' && (
                  <g stroke="rgba(255,255,255,0.34)" strokeWidth="0.28">
                    <line x1="33.33" y1="0" x2="33.33" y2="100" />
                    <line x1="66.66" y1="0" x2="66.66" y2="100" />
                    <line x1="0" y1="33.33" x2="100" y2="33.33" />
                    <line x1="0" y1="66.66" x2="100" y2="66.66" />
                    {[
                      { x: 33.33, y: 33.33, score: telemetry.powerPoints.topLeft },
                      { x: 66.66, y: 33.33, score: telemetry.powerPoints.topRight },
                      { x: 33.33, y: 66.66, score: telemetry.powerPoints.bottomLeft },
                      { x: 66.66, y: 66.66, score: telemetry.powerPoints.bottomRight },
                    ].map((pt, idx) => (
                      <g key={idx}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={1.6 + (pt.score / 100) * 1.4}
                          fill="rgba(255, 114, 168, 0.22)"
                          stroke="#FF72A8"
                          strokeWidth="0.35"
                        />
                        <circle cx={pt.x} cy={pt.y} r="0.6" fill="#FFFFFF" />
                      </g>
                    ))}
                  </g>
                )}

                {overlayMode === 'golden' && (
                  <g stroke="rgba(168, 85, 247, 0.55)" strokeWidth="0.3" fill="none">
                    <line x1="38.2" y1="0" x2="38.2" y2="100" />
                    <line x1="61.8" y1="0" x2="61.8" y2="100" />
                    <line x1="0" y1="38.2" x2="100" y2="38.2" />
                    <line x1="0" y1="61.8" x2="100" y2="61.8" />
                    <path
                      d="M 61.8 38.2 Q 61.8 61.8 38.2 61.8 Q 22 61.8 22 38.2 Q 22 15 55 15 Q 88 15 88 68"
                      stroke="#FF72A8"
                      strokeWidth="0.45"
                      strokeDasharray="1.4 1"
                    />
                  </g>
                )}

                {overlayMode === 'crosshair' && (
                  <g stroke="rgba(255,255,255,0.4)" strokeWidth="0.3" fill="none">
                    <line x1="50" y1="6" x2="50" y2="94" strokeDasharray="1.5 1.5" />
                    <line x1="6" y1="50" x2="94" y2="50" strokeDasharray="1.5 1.5" />
                    <circle cx="50" cy="50" r="14" stroke="#A855F7" strokeWidth="0.38" />
                  </g>
                )}

                {/* Detected Saliency / Focal Guide */}
                {showFocalGuide && (
                  <g>
                    <circle
                      cx={focalX}
                      cy={focalY}
                      r="5.5"
                      fill="rgba(168, 85, 247, 0.14)"
                      stroke="#A855F7"
                      strokeWidth="0.45"
                    />
                    <circle
                      cx={focalX}
                      cy={focalY}
                      r="1.4"
                      fill="#FF72A8"
                    />
                  </g>
                )}

                {/* Key Light Direction Vector */}
                {showLightVector && (
                  <g>
                    <circle
                      cx={lightOrigin.x}
                      cy={lightOrigin.y}
                      r="3.2"
                      fill="rgba(255, 179, 107, 0.25)"
                      stroke="#FFB36B"
                      strokeWidth="0.4"
                    />
                    <line
                      x1={lightOrigin.x}
                      y1={lightOrigin.y}
                      x2={focalX}
                      y2={focalY}
                      stroke="#FFB36B"
                      strokeWidth="0.45"
                      strokeDasharray="1.6 1.2"
                      markerEnd="url(#lightArrow)"
                    />
                  </g>
                )}

                {/* Horizon Tilt Center Reference */}
                <line
                  x1="40"
                  y1="50"
                  x2="60"
                  y2="50"
                  stroke="#34d399"
                  strokeWidth="0.35"
                  transform={`rotate(${telemetry.horizonTiltDeg} 50 50)`}
                  opacity="0.7"
                />
              </svg>

              {/* Corner Telemetry Badge */}
              <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-2">
                <span className="rounded-lg glass-pill px-2.5 py-1 font-mono text-[11px] text-white/90">
                  Key: {telemetry.keyLightDirection}
                </span>
                <span className="rounded-lg glass-pill px-2.5 py-1 font-mono text-[11px] text-white/90">
                  Horizon: {telemetry.horizonTiltDeg > 0 ? `+${telemetry.horizonTiltDeg}` : telemetry.horizonTiltDeg}°
                </span>
                <span className="rounded-lg glass-pill px-2.5 py-1 font-mono text-[11px] text-white/90">
                  {telemetry.colorTempKelvin}K
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary, Score Rings & Recommended Settings */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="rounded-3xl glass-panel p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#FF72A8]">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {analysis.source === 'gemini'
                      ? 'AAKSHA Gemini Vision Critique'
                      : analysis.source === 'sample'
                        ? 'Curated Master Analysis'
                        : 'AAKSHA Optical Analysis'}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Coach Assessment
                </h3>
              </div>

              {/* Overall Score Radial */}
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                  <circle
                    cx="40"
                    cy="40"
                    r="33"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="6"
                    fill="none"
                  />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="33"
                    stroke="url(#scoreGrad)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={207.3}
                    initial={{ strokeDashoffset: 207.3 }}
                    animate={{
                      strokeDashoffset: 207.3 * (1 - analysis.overallScore / 100),
                    }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#FF72A8" />
                      <stop offset="55%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#FFB36B" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute text-center">
                  <div className="font-display text-xl font-bold text-white">
                    {analysis.overallScore}
                  </div>
                  <div className="text-[9px] uppercase tracking-widest text-white/50">Score</div>
                </div>
              </div>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-white/75">{analysis.summary}</p>

            {/* 4 Sub-Score Bars */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              {[
                { label: 'Lighting', score: analysis.lightingScore, color: '#FFB36B' },
                { label: 'Composition', score: analysis.compositionScore, color: '#FF72A8' },
                { label: 'Focus & Sharp', score: analysis.focusScore, color: '#A855F7' },
                { label: 'Color Harmony', score: analysis.colorScore, color: '#34d399' },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06]">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-white/65">{item.label}</span>
                    <span className="font-mono font-semibold text-white">{item.score}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.score}%` }}
                      transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Exposure Triangle & Angle Indicator */}
          <div className="rounded-3xl glass-panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/80">
                <Aperture className="h-4 w-4 text-[#A855F7]" />
                Recommended Camera Recipe
              </div>
              <span className="font-mono text-xs text-[#FFB36B]">
                {analysis.recommendedSettings.focalLength}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'Aperture', val: analysis.recommendedSettings.aperture },
                { label: 'Shutter', val: analysis.recommendedSettings.shutter },
                { label: 'ISO', val: analysis.recommendedSettings.iso },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-[#09090F]/75 px-3 py-2.5 text-center ring-1 ring-white/[0.07]"
                >
                  <div className="text-[10px] uppercase tracking-wider text-white/45">{s.label}</div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-white">{s.val}</div>
                </div>
              ))}
            </div>

            {/* Camera Angle SVG Pitch Gauge */}
            <div className="mt-4 flex items-center gap-3.5 rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06]">
              <svg viewBox="0 0 64 40" className="h-10 w-16 shrink-0">
                <path
                  d="M 8 32 A 24 24 0 0 1 56 32"
                  fill="none"
                  stroke="rgba(255,255,255,0.14)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <line
                  x1="14"
                  y1="26"
                  x2="50"
                  y2="26"
                  stroke="#FF72A8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  transform={`rotate(${telemetry.horizonTiltDeg} 32 26)`}
                />
                <circle cx="32" cy="26" r="2.6" fill="#FFFFFF" />
              </svg>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Compass className="h-3.5 w-3.5 text-[#FF72A8]" />
                  Angle & Horizon Coach
                </div>
                <p className="mt-0.5 text-xs leading-snug text-white/65">
                  {analysis.cameraAngleAdvice}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Middle Row: Luminance Histogram + Lighting & Composition Diagnostics */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-12">
        {/* Lighting & Luminance Histogram */}
        <div className="rounded-3xl glass-panel p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sun className="h-4 w-4 text-[#FFB36B]" />
              <h4 className="font-display text-base font-semibold text-white">
                Lighting & Luminance Distribution
              </h4>
            </div>
            <span className="font-mono text-xs text-white/60">
              Mean {telemetry.meanLuminance}% · Contrast {telemetry.contrastScore}
            </span>
          </div>

          {/* 32-bin SVG Histogram */}
          <div className="relative h-32 w-full rounded-2xl bg-[#09090F]/85 p-3 ring-1 ring-white/[0.06]">
            <svg viewBox="0 0 320 100" preserveAspectRatio="none" className="h-full w-full">
              <defs>
                <linearGradient id="histGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#A855F7" stopOpacity="0.85" />
                  <stop offset="50%" stopColor="#FF72A8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#FFB36B" stopOpacity="0.9" />
                </linearGradient>
              </defs>
              {telemetry.histogram.map((val, idx) => {
                const barH = Math.max(4, val * 92);
                return (
                  <rect
                    key={idx}
                    x={idx * 10 + 1}
                    y={98 - barH}
                    width="7.5"
                    height={barH}
                    rx="2"
                    fill="url(#histGrad)"
                    opacity={0.7 + val * 0.3}
                  />
                );
              })}
            </svg>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/60">
            <span>Shadows Clipped: {telemetry.shadowClipPercent}%</span>
            <span>Highlights Clipped: {telemetry.highlightClipPercent}%</span>
            <span className="flex items-center gap-1.5">
              Palette:
              {telemetry.dominantColors.map((hex) => (
                <span
                  key={hex}
                  title={hex}
                  className="inline-block h-3.5 w-3.5 rounded-full ring-1 ring-white/25"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          </div>

          <p className="mt-3 rounded-2xl bg-white/[0.03] p-3.5 text-xs leading-relaxed text-white/70 ring-1 ring-white/[0.05]">
            {analysis.lightingDiagnosis}
          </p>
        </div>

        {/* Composition Power-Points & Framing Breakdown */}
        <div className="rounded-3xl glass-panel p-5 sm:p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Grid3X3 className="h-4 w-4 text-[#FF72A8]" />
              <h4 className="font-display text-base font-semibold text-white">
                Composition & Saliency Balance
              </h4>
            </div>
            <span className="font-mono text-xs text-[#A855F7]">
              Sharpness {telemetry.sharpnessScore}/100
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Top-Left Third', value: telemetry.powerPoints.topLeft },
              { label: 'Top-Right Third', value: telemetry.powerPoints.topRight },
              { label: 'Bottom-Left Third', value: telemetry.powerPoints.bottomLeft },
              { label: 'Bottom-Right Third', value: telemetry.powerPoints.bottomRight },
            ].map((node) => (
              <div
                key={node.label}
                className="rounded-2xl bg-[#09090F]/75 p-3 ring-1 ring-white/[0.06]"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/65">{node.label}</span>
                  <span className="font-mono font-semibold text-white">{node.value}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#FF72A8] to-[#A855F7]"
                    style={{ width: `${node.value}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-3 rounded-2xl bg-white/[0.03] p-3.5 text-xs leading-relaxed text-white/70 ring-1 ring-white/[0.05]">
            {analysis.compositionNotes}
          </p>

          <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-gradient-to-r from-[#FF72A8]/12 via-[#A855F7]/10 to-transparent p-3.5 ring-1 ring-[#FF72A8]/25">
            <Focus className="mt-0.5 h-4 w-4 shrink-0 text-[#FF72A8]" />
            <div className="text-xs leading-relaxed text-white/85">
              <span className="font-semibold text-white">Next-Shot Challenge: </span>
              {analysis.nextShotPrompt}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Photography Recommendation Cards */}
      <div>
        <div className="mb-3 flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-[#FFB36B]" />
          <h4 className="font-display text-base font-semibold text-white">
            Actionable Coaching Recommendations
          </h4>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {analysis.recommendations.map((rec, idx) => {
            const Icon =
              rec.category === 'Lighting'
                ? Sun
                : rec.category === 'Color'
                  ? Palette
                  : rec.category === 'Angle'
                    ? Compass
                    : Eye;
            const impactColor =
              rec.impact === 'High'
                ? 'bg-[#FF72A8]/20 text-[#FF72A8] ring-[#FF72A8]/40'
                : rec.impact === 'Medium'
                  ? 'bg-[#A855F7]/20 text-[#A855F7] ring-[#A855F7]/40'
                  : 'bg-[#FFB36B]/20 text-[#FFB36B] ring-[#FFB36B]/40';

            return (
              <motion.div
                key={`${rec.title}-${idx}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: idx * 0.06 }}
                className="group rounded-2xl glass-panel p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#FF72A8]/35"
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white/70">
                    <Icon className="h-3.5 w-3.5 text-[#FF72A8]" />
                    {rec.category}
                  </span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${impactColor}`}>
                    {rec.impact}
                  </span>
                </div>
                <h5 className="font-display text-sm font-semibold text-white">{rec.title}</h5>
                <p className="mt-1.5 text-xs leading-relaxed text-white/65">{rec.insight}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
      {/* AI Pose Direction & Personalized Style Suggestions */}
      <PoseGuidancePanel session={session} profile={profile} allSessions={allSessions} />
    </div>
  );
}

