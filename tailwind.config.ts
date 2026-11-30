/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}", // Just in case
  ],
  theme: {
    extend: {
      // School colour. 600 is the main green; 900 is the deep green used for
      // the sidebar and footer.
      colors: {
        brand: {
          50: '#F3F7F4',
          100: '#E3ECE6',
          200: '#CFE2D6',
          300: '#9FD4B4',
          400: '#4FAE7B',
          500: '#1E8A5A',
          600: '#0F6B45',
          700: '#0C5A3A',
          800: '#0A4A33',
          900: '#0B3D2C',
          950: '#072A1F',
        },
      },
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-body)', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
