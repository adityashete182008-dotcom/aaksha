import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { LucideIcon } from 'lucide-react';

interface AnimatedStatCardProps {
  label: string;
  value: number;
  suffix?: string;
  delta: string;
  icon: LucideIcon;
  accent: string;
  progress: number;
  delay?: number;
}

export function AnimatedStatCard({
  label,
  value,
  suffix = '',
  delta,
  icon: Icon,
  accent,
  progress,
  delay = 0,
}: AnimatedStatCardProps) {
  const [displayVal, setDisplayVal] = useState(0);

  useEffect(() => {
    let raf = 0;
    const duration = 700;
    const start = performance.now();

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayVal(Math.round(value * eased));
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      className="group relative overflow-hidden rounded-3xl glass-panel p-5 transition hover:border-white/20"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-20 blur-2xl transition-opacity group-hover:opacity-40"
        style={{ backgroundColor: accent }}
      />

      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-xs font-medium text-white/60">{label}</span>
          <div className="mt-1.5 font-display text-3xl font-bold tracking-tight text-white">
            {displayVal}
            <span className="text-lg font-medium text-white/65">{suffix}</span>
          </div>
        </div>

        <div
          className="flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ring-white/10"
          style={{ backgroundColor: `${accent}20` }}
        >
          <Icon className="h-5 w-5" style={{ color: accent }} />
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="text-white/55">Mastery Progress</span>
          <span className="font-mono font-medium" style={{ color: accent }}>
            {delta}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, Math.max(4, progress))}%` }}
            transition={{ duration: 0.8, delay: delay + 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{ backgroundColor: accent }}
          />
        </div>
      </div>
    </motion.div>
  );
}

