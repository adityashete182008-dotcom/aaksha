import { useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Aperture,
  ArrowUpRight,
  Camera,
  Compass,
  Grid3X3,
  Layers,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CinematicHero } from '../components/hero/CinematicHero';
import type { PhotoSession } from '../types/photography';

interface LandingPageProps {
  sessions: PhotoSession[];
  onSelectSession: (id: string) => void;
}

const AI_FEATURES = [
  {
    icon: Camera,
    title: 'Pro Camera Studio',
    desc: 'Real WebRTC viewfinder with click-to-focus brackets, horizon pitch reference, and Rule-of-Thirds / Golden Spiral guides.',
    accent: '#FF72A8',
    to: '/studio',
  },
  {
    icon: Sparkles,
    title: 'Gemini Vision Coaching',
    desc: 'Multimodal AI critique evaluating lighting ratios, lens recipe, subject separation, and exact next-shot framing adjustments.',
    accent: '#A855F7',
    to: '/studio',
  },
  {
    icon: Sun,
    title: 'Luminance & Color Telemetry',
    desc: 'Real-time 32-bin optical histogram, shadow/highlight clipping checks, Kelvin estimation, and dominant palette extraction.',
    accent: '#FFB36B',
    to: '/analysis',
  },
  {
    icon: Compass,
    title: 'Composition & Angle Guides',
    desc: 'Automated edge saliency mapping across Rule-of-Thirds power points with SVG key-light vectors and tilt diagnostics.',
    accent: '#34d399',
    to: '/dashboard',
  },
];

export function LandingPage({ sessions, onSelectSession }: LandingPageProps) {
  const featuresRef = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();

  const scrollToFeatures = () => {
    featuresRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const inspectSample = (id: string) => {
    onSelectSession(id);
    navigate('/analysis');
  };

  return (
    <div className="pb-20">
      <CinematicHero onExploreFeatures={scrollToFeatures} />

      {/* AI Features Showcase */}
      <section
        ref={featuresRef}
        id="features"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="mb-10 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#FF72A8]">
              <Layers className="h-3.5 w-3.5" />
              Intelligent Photography Architecture
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Crafted for Optical Precision
            </h2>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 transition hover:text-[#FF72A8]"
          >
            Open AI Dashboard
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {AI_FEATURES.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.48, delay: idx * 0.08 }}
              >
                <Link
                  to={feat.to}
                  className="group relative flex h-full flex-col justify-between overflow-hidden rounded-3xl glass-panel p-6 transition duration-300 hover:-translate-y-1 hover:border-white/20"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-15 blur-2xl transition-opacity duration-300 group-hover:opacity-35"
                    style={{ backgroundColor: feat.accent }}
                  />
                  <div>
                    <div
                      className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ring-white/10"
                      style={{ backgroundColor: `${feat.accent}1f` }}
                    >
                      <Icon className="h-5 w-5" style={{ color: feat.accent }} />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">{feat.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-white/65">{feat.desc}</p>
                  </div>
                  <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 transition group-hover:text-white">
                    <span>Explore module</span>
                    <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Curated Interactive Photography Gallery */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55 }}
          className="mb-8 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#A855F7]">
              <Grid3X3 className="h-3.5 w-3.5" />
              Curated Studio Frames
            </div>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Inspect AI Composition Overlays
            </h2>
          </div>
          <Link
            to="/analysis"
            className="inline-flex items-center gap-2 rounded-full glass-pill px-5 py-2.5 text-xs font-semibold text-white transition hover:border-[#FF72A8]/50"
          >
            <Aperture className="h-3.5 w-3.5 text-[#FF72A8]" />
            Open Analysis Lab
          </Link>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {sessions.slice(0, 4).map((shot, idx) => (
            <motion.button
              key={shot.id}
              type="button"
              onClick={() => inspectSample(shot.id)}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.07 }}
              className="group relative overflow-hidden rounded-3xl glass-panel text-left transition duration-300 hover:-translate-y-1 hover:border-[#FF72A8]/40"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-[#15131C]">
                <img
                  src={shot.imageUrl}
                  alt={shot.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#09090F] via-transparent to-transparent opacity-80" />
                <span className="absolute right-3 top-3 rounded-full glass-pill px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                  {shot.analysis.overallScore} pts
                </span>
              </div>
              <div className="p-4">
                <div className="text-[11px] font-medium uppercase tracking-wider text-[#FF72A8]">
                  {shot.category}
                </div>
                <div className="mt-1 font-display text-base font-semibold text-white">
                  {shot.title}
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-white/60">
                  <span>{shot.analysis.recommendedSettings.aperture}</span>
                  <span className="inline-flex items-center gap-1 text-white/80 group-hover:text-[#FFB36B]">
                    Inspect <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </section>
    </div>
  );
}

