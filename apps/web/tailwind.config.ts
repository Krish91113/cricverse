import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        cv: {
          bg: '#080A08',
          surface: '#121510',
          card: '#191D17',
          elevated: '#22271F',
          lime: '#C8FF45',
          lime2: '#91C92E',
          ink: '#F3F3ED',
          dim: '#999E94',
          muted: '#666B62',
          border: '#30362B',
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
