import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

/**
 * Sophisticated dark obsidian backdrop with animated aurora gradients,
 * radial light blooms, subtle light sweep, and a lightweight particle canvas
 * that automatically scales for mobile and respects reduced-motion preferences.
 */
export function AmbientBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || shouldReduceMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const isMobile = width < 768;
    const particleCount = isMobile ? 22 : 46;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const palette = ['rgba(255, 114, 168, ', 'rgba(168, 85, 247, ', 'rgba(255, 179, 107, '];
    const particles = Array.from({ length: particleCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.24,
      alpha: 0.16 + Math.random() * 0.34,
      color: palette[i % palette.length],
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.alpha})`;
        ctx.fill();
      }

      animationId = window.requestAnimationFrame(render);
    };

    animationId = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(animationId);
    };
  }, [shouldReduceMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#09090F]"
    >
      {/* Animated gradient mesh & aurora radial blooms */}
      <div
        className="animate-aurora-slow absolute -left-[18%] -top-[22%] h-[68vh] w-[68vw] rounded-full opacity-35 blur-[130px]"
        style={{
          background:
            'radial-gradient(circle at 40% 40%, rgba(255, 114, 168, 0.55), rgba(168, 85, 247, 0.22) 55%, transparent 75%)',
        }}
      />
      <div
        className="animate-aurora-reverse absolute -right-[15%] top-[12%] h-[64vh] w-[62vw] rounded-full opacity-30 blur-[140px]"
        style={{
          background:
            'radial-gradient(circle at 55% 45%, rgba(168, 85, 247, 0.52), rgba(21, 19, 28, 0.35) 58%, transparent 78%)',
        }}
      />
      <div
        className="animate-aurora-slow absolute -bottom-[24%] left-[22%] h-[54vh] w-[56vw] rounded-full opacity-25 blur-[135px]"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(255, 179, 107, 0.4), rgba(255, 114, 168, 0.16) 52%, transparent 74%)',
        }}
      />

      {/* Precision optical dot grid */}
      <div
        className="absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.28) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse 80% 70% at 50% 35%, black 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 70% at 50% 35%, black 35%, transparent 100%)',
        }}
      />

      {/* Floating ambient particles */}
      {!shouldReduceMotion && (
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full opacity-80" />
      )}

      {/* Vignette edge depth */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, transparent 45%, rgba(9, 9, 15, 0.72) 100%)',
        }}
      />
    </div>
  );
}

