/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#09090F',
        plum: '#15131C',
        pinkAccent: '#FF72A8',
        purpleAccent: '#A855F7',
        orangeAccent: '#FFB36B',
      },
      fontFamily: {
        display: ['"Space Grotesk"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        neonPink: '0 0 32px -6px rgba(255, 114, 168, 0.45)',
        neonPurple: '0 0 36px -6px rgba(168, 85, 247, 0.45)',
        glass: '0 20px 60px -15px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      },
    },
  },
  plugins: [],
};

