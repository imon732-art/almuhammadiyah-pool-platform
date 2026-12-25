/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: v('navy-950'), 900: v('navy-900'), 800: v('navy-800'), 700: v('navy-700'), 600: v('navy-600') },
        gold: { 300: v('gold-300'), 400: v('gold-400'), 500: v('gold-500'), 600: v('gold-600') },
      },
      fontFamily: { sans: ['Inter', 'Cairo', 'system-ui', 'sans-serif'], ar: ['Cairo', 'Tahoma', 'sans-serif'], royal: ['"Cormorant Garamond"', 'Amiri', 'Georgia', 'serif'] },
    },
  },
  plugins: [],
};
