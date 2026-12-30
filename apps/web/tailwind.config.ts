import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cv: {
          bg: '#080A08',
          surface: '#101310',
          card: '#171B16',
          elevated: '#20251E',
          lime: '#C8FF45',
          lime2: '#91C92E',
          ink: '#F1F0E8',
          dim: '#9A9E94',
          muted: '#666B62',
          border: '#343A30',
          gold: '#FFB547',
          blue: '#6B8CFF',
          danger: '#FF5A5F',
        },
      },
      fontFamily: {
        display: ['"Archivo Black"', '"Space Grotesk"', 'system-ui', 'sans-serif'],
        heading: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        lime: '0 0 28px -8px rgba(200, 255, 69, 0.42)',
        gold: '0 0 28px -8px rgba(255, 181, 71, 0.4)',
        blue: '0 0 28px -8px rgba(107, 140, 255, 0.4)',
        brutal: '4px 4px 0px 0px #C8FF45',
        'brutal-gold': '4px 4px 0px 0px #FFB547',
        'brutal-dark': '4px 4px 0px 0px #000000',
      },
      backgroundImage: {
        'cv-grid':
          'linear-gradient(to right, rgba(200,255,69,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(200,255,69,0.04) 1px, transparent 1px)',
        'cv-halftone':
          'radial-gradient(rgba(200,255,69,0.14) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};

export default config;
