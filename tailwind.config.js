/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: '#090D16',
        slatepanel: '#111827',
        slateelevated: '#1A2333',
        slateborder: '#263248',
        amberaccent: '#F59E0B',
        cyanaccent: '#22D3EE',
      },
    },
  },
  plugins: [],
};
