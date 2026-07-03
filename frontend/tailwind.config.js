/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 24px 80px rgba(2, 6, 23, 0.42)',
        glow: '0 0 32px rgba(34, 211, 238, 0.22)',
      },
    },
  },
  plugins: [],
};
