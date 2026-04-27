/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./{app,components,libs,pages,hooks}/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        beiruti: ['Beiruti', 'sans-serif'],
      },
      animation: {
        'slide-in-right': 'slideInRight 0.3s ease-out',
      },
      keyframes: {
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(-24px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
      colors: {
        primary: '#2D648B',
        secondary: '#ECF3F9',
        'text-primary': '#0C1A26',
        'text-secondary': '#868C96',
        'dark-navy': '#1B2A3B',
      },
    },
  },
  plugins: [],
}

