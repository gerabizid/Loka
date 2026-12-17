/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      colors: {
        loka: {
          orange: '#FF621E',
          ink: '#111111',
          bg: '#F7F7F7',
          border: '#E5E5E5',
        },
      },
    },
  },
  plugins: [],
}
