import { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Camera, Sparkles, SlidersHorizontal, Zap } from 'lucide-react';

const HeroCameraScene = lazy(() =>
  import('../three/HeroCameraScene').then((m) => ({ default: m.HeroCameraScene }))
);

interface CinematicHeroProps {
  onExploreFeatures: () => void;
}

export function CinematicHero({ onExploreFeatures }: CinematicHeroProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pb-24 lg:pt-12">
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-6">
        {/* Left Typography & Actions */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 lg:col-span-6"
        >
          <div className="mb-5 inline-flex items-center gap-2.5 rounded-full glass-pill px-4 py-1.5 text-xs font-medium text-white/85">
            <span className="flex h-2 w-2 rounded-full bg-[#FF72A8] shadow-[0_0_12px_#FF72A8]" />
            <span>AAKSHA Vision Engine · Powered by Gemini AI</span>
          </div>

          <h1 className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
            See Your Style.{' '}
            <span className="text-gradient-brand block sm:inline">Capture Your Story.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/70 sm:text-lg">
            Your Personal AI Photography Coach. Perfect Every Shot with Intelligent Guidance.
          </p>

          {/* Primary & Secondary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/studio"
              className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-[#FF72A8] via-[#A855F7] to-[#FFB36B] px-7 py-3.5 text-sm font-semibold text-[#09090F] shadow-neonPink transition duration-300 hover:scale-[1.02] hover:brightness-110 active:scale-[0.98]"
            >
              <Camera className="h-4 w-4" />
              <span>Start Photography</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>

            <button
              type="button"
              onClick={onExploreFeatures}
              className="group inline-flex items-center gap-2.5 rounded-full glass-pill px-7 py-3.5 text-sm font-semibold text-white transition duration-300 hover:border-[#A855F7]/60 hover:bg-white/[0.06]"
            >
              <Sparkles className="h-4 w-4 text-[#FF72A8]" />
              <span>Explore AI Features</span>
            </button>
          </div>

          {/* Live Optical Telemetry Highlights */}
          <div className="mt-10 grid grid-cols-3 gap-3 sm:max-w-lg">
            {[
              { icon: Zap, label: 'Real-Time Framing', value: 'Thirds + Golden' },
              { icon: SlidersHorizontal, label: 'Optical Telemetry', value: '32-Bin Luma' },
              { icon: Sparkles, label: 'AI Coaching', value: 'Gemini Vision' },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-2xl glass-panel px-3.5 py-3 transition hover:border-white/20"
              >
                <Icon className="mb-1.5 h-4 w-4 text-[#FFB36B]" />
                <div className="text-[11px] text-white/55">{label}</div>
                <div className="font-display text-xs font-semibold text-white sm:text-sm">
                  {value}
                </div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Right Interactive 3D Camera & Floating Frames */}
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-6"
        >
          <Suspense
            fallback={
              <div className="flex h-[400px] w-full items-center justify-center rounded-3xl glass-panel border-gradient-glow sm:h-[480px] lg:h-[560px]">
                <div className="inline-flex items-center gap-2.5 rounded-full glass-pill px-4 py-2 text-xs text-white/75">
                  <Camera className="h-4 w-4 animate-pulse text-[#FF72A8]" />
                  <span>Initializing 3D Optical Rig...</span>
                </div>
              </div>
            }
          >
            <HeroCameraScene reducedMotion={shouldReduceMotion} />
          </Suspense>
        </motion.div>
      </div>
    </section>
  );
}

