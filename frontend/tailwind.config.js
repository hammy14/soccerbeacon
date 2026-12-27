/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Single source of truth for the SoccerBeacon brand accent (blue family,
        // matching the logo beacon #2563eb). Use brand-* instead of blue-*.
        // Values mirror Tailwind's blue scale so the migration is visually
        // identical; change the brand here and the whole app follows.
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a',
          950: '#172554',
        },
        primary: '#1f2937',
        secondary: '#3b82f6',
        accent: '#10b981',
      },
    },
  },
  plugins: [],
};
