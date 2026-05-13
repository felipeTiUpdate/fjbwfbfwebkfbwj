/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        bg: {
          primary: '#0f0f11',
          secondary: '#1a1a1c',
          tertiary: '#1e1e20',
          elevated: '#252527',
        },
        surface: {
          1: '#1e1e20',
          2: '#252527',
          3: '#2a2a2c',
          hover: '#2e2e30',
        },
        ink: {
          primary: '#e9e9ea',
          secondary: '#a0a0a8',
          tertiary: '#6b6b75',
          muted: '#4a4a52',
        },
        accent: {
          DEFAULT: '#f5a623',
          light: '#ffcc4d',
          muted: '#e09000',
        },
        // Override Tailwind's orange so existing orange-* classes match the Agenda T.I palette
        orange: {
          50: '#fff7e6',
          100: '#ffe7b8',
          200: '#ffd486',
          300: '#ffc154',
          400: '#ffcc4d',
          500: '#f5a623',
          600: '#e09000',
          700: '#b87600',
          800: '#8f5c00',
          900: '#664200',
        },
      },
      boxShadow: {
        'accent-sm': '0 4px 16px rgba(245,166,35,0.30)',
        'accent-md': '0 8px 24px rgba(245,166,35,0.35)',
        'accent-lg': '0 16px 48px rgba(245,166,35,0.40)',
      },
    },
  },
  plugins: [],
};
