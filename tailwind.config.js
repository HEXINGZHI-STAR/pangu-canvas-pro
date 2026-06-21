/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6fe',
          300: '#a5b8fc',
          400: '#8193f8',
          500: '#6670f1',
          600: '#534ce5',
          700: '#453bc8',
          800: '#3931a2',
          900: '#322d80',
        }
      }
    },
  },
  plugins: [],
}