/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tw: {
          navy: '#141C2B',
          'navy-deep': '#0E1420',
          'navy-elevated': '#1B2538',
          blue: '#304B63',
          teal: '#5B91A3',
          mint: '#CDE8DF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 30px -8px rgba(91, 145, 163, 0.35)',
        'glow-mint': '0 0 24px -6px rgba(205, 232, 223, 0.28)',
      },
    },
  },
  plugins: [],
};
