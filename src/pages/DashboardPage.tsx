import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Aperture,
  ArrowUpRight,
  Award,
  Camera,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Target,
  Wand2,
} from 'lucide-react';
import { AnimatedStatCard } from '../components/dashboard/AnimatedStatCard';
import { AIGuidancePlanner } from '../components/guidance/AIGuidancePlanner';
import { PhotoSuggestionsBrowser } from '../components/guidance/PhotoSuggestionsBrowser';
import { buildPersonalizedSuggestions } from '../data/coachingData';
import type {
  CoachingGoal,
  PhotoSession,
  PhotographerProfile,
  PhotographyGenre,
  ShotGuidancePlan,
  SkillLevel,
} from '../types/photography';
import type { AuthUser } from '../utils/authSession';

interface DashboardPageProps {
  sessions: PhotoSession[];
  profile: PhotographerProfile;
  activeSuggestionId: string;
  activeGuidance: ShotGuidancePlan | null;
  currentUser?: AuthUser | null;
  onSelectSuggestion: (id: string) => void;
  onApplyGuidance: (plan: ShotGuidancePlan | null) => void;
  onUpdateProfile: (profile: PhotographerProfile) => void;
  onSelectSession: (id: string) => void;
  onResetSamples: () => void;
}

const GENRES: PhotographyGenre[] = ['Portrait', 'Street', 'Architecture', 'Landscape', 'Macro'];
const LEVELS: SkillLevel[] = ['Beginner', 'Enthusiast', 'Pro'];
const GOALS: CoachingGoal[] = [
  'Natural Posing',
  'Dramatic Lighting',
  'Editorial Framing',
  'Color & Mood',
];

export function DashboardPage({
  sessions,
  profile,
  activeSuggestionId,
  activeGuidance,
  currentUser,
  onSelectSuggestion,
  onApplyGuidance,
  onUpdateProfile,
  onSelectSession,
  onResetSamples,
}: DashboardPageProps) {
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const count = Math.max(1, sessions.length);
    const avgOverall = Math.round(
      sessions.reduce((acc, s) => acc + s.analysis.overallScore, 0) / count
    );
    const avgLight = Math.round(
      sessions.reduce((acc, s) => acc + s.analysis.lightingScore, 0) / count
    );
    const avgComp = Math.round(
      sessions.reduce((acc, s) => acc + s.analysis.compositionScore, 0) / count
    );
    const avgFocus = Math.round(
      sessions.reduce((acc, s) => acc + s.analysis.focusScore, 0) / count
    );
    const avgColor = Math.round(
      sessions.reduce((acc, s) => acc + s.analysis.colorScore, 0) / count
    );
    return { avgOverall, avgLight, avgComp, avgFocus, avgColor, total: sessions.length };
  }, [sessions]);

  const personalizedMissions = useMemo(
    () => buildPersonalizedSuggestions(sessions, profile),
    [sessions, profile]
  );

  const categories = useMemo(() => {
    const set = new Set(sessions.map((s) => s.category));
    return ['All', ...Array.from(set)];
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    if (activeCategory === 'All') return sessions;
    return sessions.filter((s) => s.category === activeCategory);
  }, [sessions, activeCategory]);

  const latest = sessions[0];

  const handleInspect = (id: string) => {
    onSelectSession(id);
    navigate('/analysis');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 pb-20 pt-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF72A8]">
            <Sparkles className="h-3.5 w-3.5" />
            AI Performance Telemetry
          </div>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            {currentUser ? `Welcome back, ${currentUser.name}` : 'Photography Coaching Dashboard'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveCategory('All');
              onResetSamples();
            }}
            className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-xs font-medium text-white/75 transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Curated Samples
          </button>
          <Link
            to="/studio"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-5 py-2.5 text-xs font-semibold text-[#09090F] shadow-neonPink transition hover:brightness-110"
          >
            <Camera className="h-3.5 w-3.5" />
            New Studio Session
          </Link>
        </div>
      </div>

      {/* Animated KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatedStatCard
          label="Shot Quality Index"
          value={stats.avgOverall}
          suffix="/100"
          delta="+4.2% vs baseline"
          icon={Award}
          accent="#FF72A8"
          progress={stats.avgOverall}
          delay={0}
        />
        <AnimatedStatCard
          label="Lighting Mastery"
          value={stats.avgLight}
          suffix="%"
          delta="Optimal Dynamic Range"
          icon={Sun}
          accent="#FFB36B"
          progress={stats.avgLight}
          delay={0.07}
        />
        <AnimatedStatCard
          label="Composition Accuracy"
          value={stats.avgComp}
          suffix="%"
          delta="Thirds & Golden Ratio"
          icon={Target}
          accent="#A855F7"
          progress={stats.avgComp}
          delay={0.14}
        />
        <AnimatedStatCard
          label="Analyzed Sessions"
          value={stats.total}
          suffix=" frames"
          delta="AAKSHA Vision Ready"
          icon={Aperture}
          accent="#34d399"
          progress={Math.min(100, stats.total * 18)}
          delay={0.21}
        />
      </div>

      {/* Personalized Style Profile & Tailored Suggestions */}
      <div className="rounded-3xl glass-panel border-gradient-glow p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF72A8]/25 to-[#A855F7]/25 ring-1 ring-white/10">
              <Wand2 className="h-5 w-5 text-[#FF72A8]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-white">
                Personalized AI Coaching & Style Focus
              </h2>
              <p className="text-xs text-white/60">
                Customize your photography focus to adapt pose cues and next-shot missions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/60">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#A855F7]" />
            <span>Active Profile Synced</span>
          </div>
        </div>

        {/* Profile Selectors */}
        <div className="mb-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl bg-[#09090F]/70 p-3.5 ring-1 ring-white/[0.06]">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/55">
              Primary Genre
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GENRES.map((genre) => (
                <button
                  key={genre}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, preferredGenre: genre })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    profile.preferredGenre === genre
                      ? 'bg-[#FF72A8]/25 text-white ring-1 ring-[#FF72A8]/55'
                      : 'bg-white/[0.04] text-white/60 hover:text-white'
                  }`}
                >
                  {genre}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#09090F]/70 p-3.5 ring-1 ring-white/[0.06]">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/55">
              Experience Tier
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, skillLevel: level })}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    profile.skillLevel === level
                      ? 'bg-[#A855F7]/25 text-white ring-1 ring-[#A855F7]/55'
                      : 'bg-white/[0.04] text-white/60 hover:text-white'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#09090F]/70 p-3.5 ring-1 ring-white/[0.06]">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/55">
              Coaching Goal
            </div>
            <div className="flex flex-wrap gap-1.5">
              {GOALS.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => onUpdateProfile({ ...profile, coachingGoal: goal })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    profile.coachingGoal === goal
                      ? 'bg-[#FFB36B]/25 text-white ring-1 ring-[#FFB36B]/55'
                      : 'bg-white/[0.04] text-white/60 hover:text-white'
                  }`}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Personalized Recommendations Row */}
        <div className="grid gap-4 md:grid-cols-3">
          {personalizedMissions.map((mission, idx) => (
            <motion.div
              key={`${mission.title}-${idx}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.07]"
            >
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-[#FF72A8]">
                  {mission.focusMetric} Focus
                </span>
                <span className="text-white/45">Tailored</span>
              </div>
              <h3 className="font-display text-sm font-semibold text-white">{mission.title}</h3>
              <p className="mt-1 text-[11px] text-white/55">{mission.reason}</p>
              <p className="mt-2.5 rounded-xl bg-[#09090F]/75 p-2.5 text-xs leading-relaxed text-white/80">
                {mission.actionStep}
              </p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Requirement-Based AI Photography Guidance (Camera Angles, Subject Placement & Framing) */}
      <AIGuidancePlanner
        activePlan={activeGuidance}
        applyButtonLabel="Open Guide in Camera Studio"
        onApplyToStudio={(plan) => {
          onApplyGuidance(plan);
          navigate('/studio');
        }}
      />

      {/* Photo & Pose Suggestion Library (Aesthetic, Natural, Sitting, Standing, Couple, Solo, Girls, Boys) */}
      <PhotoSuggestionsBrowser
        activeSuggestionId={activeSuggestionId}
        onSelectForStudio={(item) => {
          onSelectSuggestion(item.id);
          navigate('/studio');
        }}
      />

      {/* Mastery Breakdown + Featured Latest AI Analysis */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Skill Rings & Category Bars */}
        <div className="rounded-3xl glass-panel p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-semibold text-white">
            Optical Skill Matrix
          </h2>
          <p className="mt-1 text-xs text-white/60">
            Aggregated telemetry across your {stats.total} stored photography sessions
          </p>

          <div className="mt-6 space-y-4">
            {[
              { label: 'Lighting & Key Control', val: stats.avgLight, color: '#FFB36B' },
              { label: 'Framing & Composition', val: stats.avgComp, color: '#FF72A8' },
              { label: 'Focus & Micro-Sharpness', val: stats.avgFocus, color: '#A855F7' },
              { label: 'Color & Tonal Harmony', val: stats.avgColor, color: '#34d399' },
            ].map((row) => (
              <div key={row.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-white/80">{row.label}</span>
                  <span className="font-mono font-semibold text-white">{row.val}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${row.val}%` }}
                    transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Latest Analyzed Frame Spotlight */}
        {latest && (
          <div className="rounded-3xl glass-panel border-gradient-glow p-6 lg:col-span-7">
            <div className="grid items-center gap-5 sm:grid-cols-12">
              <div className="relative overflow-hidden rounded-2xl sm:col-span-5">
                <img
                  src={latest.imageUrl}
                  alt={latest.title}
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="absolute bottom-2.5 left-2.5 rounded-full glass-pill px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                  {latest.analysis.overallScore}/100
                </div>
              </div>

              <div className="sm:col-span-7">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#A855F7]">
                  Latest AI Critique · {latest.analysis.styleTag}
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  {latest.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-white/70">
                  {latest.analysis.summary}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-white/80">
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 ring-1 ring-white/10">
                    {latest.analysis.recommendedSettings.aperture}
                  </span>
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 ring-1 ring-white/10">
                    {latest.analysis.recommendedSettings.shutter}
                  </span>
                  <span className="rounded-lg bg-white/5 px-2.5 py-1 ring-1 ring-white/10">
                    {latest.analysis.recommendedSettings.iso}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleInspect(latest.id)}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  Open Pose & SVG Telemetry
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#FF72A8]" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Recent Photography Sessions Grid */}
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Recent Photography Sessions
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activeCategory === cat
                    ? 'bg-gradient-to-r from-[#FF72A8]/30 to-[#A855F7]/30 text-white ring-1 ring-[#FF72A8]/50'
                    : 'bg-white/[0.04] text-white/60 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredSessions.map((shot, idx) => (
            <motion.button
              key={shot.id}
              type="button"
              onClick={() => handleInspect(shot.id)}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="group overflow-hidden rounded-3xl glass-panel text-left transition duration-300 hover:-translate-y-1 hover:border-[#FF72A8]/40"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#15131C]">
                <img
                  src={shot.imageUrl}
                  alt={shot.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-transparent to-transparent opacity-80" />
                <div className="absolute left-3 top-3 rounded-full glass-pill px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/85">
                  {shot.category}
                </div>
                <div className="absolute right-3 top-3 rounded-full bg-[#09090F]/80 px-2.5 py-0.5 font-mono text-xs font-semibold text-[#FF72A8] ring-1 ring-[#FF72A8]/35">
                  {shot.analysis.overallScore}
                </div>
              </div>

              <div className="p-4">
                <h3 className="truncate font-display text-sm font-semibold text-white">
                  {shot.title}
                </h3>
                <p className="mt-1 truncate text-xs text-white/55">{shot.analysis.styleTag}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-white/60">
                  <span className="font-mono">
                    {shot.telemetry.keyLightDirection} · {shot.telemetry.colorTempKelvin}K
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-white/75 group-hover:text-[#FF72A8]" />
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
