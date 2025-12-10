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
          DEFAULT: '#0079bf',
          dark: '#026aa7',
          light: '#e4f0f6',
        },
        success: '#61bd4f',
        warning: '#f2d600',
        danger: '#eb5a46',
        info: '#00c2e0',
        purple: '#c377e0',
        pink: '#ff80ce',
        lime: '#51e898',
        sky: '#00c2e0',
        grey: {
          light: '#f4f5f7',
          DEFAULT: '#9fadbc',
          dark: '#5e6c84',
        }
      },
    },
  },
  plugins: [],
}
