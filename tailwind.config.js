/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark theme with vibrant accents
        primary: {
          DEFAULT: '#FF714B', // orange
          light: '#FF8A6B',   // lighter orange
          dark: '#E55A3A',    // darker orange
        },
        secondary: {
          DEFAULT: '#C71E64', // magenta
          light: '#D94A7A',   // lighter magenta
          dark: '#A01852',    // darker magenta
        },
        accent: {
          DEFAULT: '#4D2D8C', // purple
          light: '#5F3A9E',   // lighter purple
          dark: '#3D2370',    // darker purple
        },
        background: {
          DEFAULT: '#0A0A0A', // very dark grey/black
          light: '#1A1A1A',   // dark grey
          dark: '#000000',    // pure black
          card: '#1F1F1F',    // slightly lighter dark grey for cards
        },
        text: {
          DEFAULT: '#FFFFFF', // white
          muted: '#CCCCCC',   // light grey
          dark: '#999999',    // medium grey
        },
        black: '#000000',
      },
      gradientColorStops: {
        'primary-start': '#FF714B',
        'primary-end': '#C71E64',
        'accent-start': '#4D2D8C',
        'accent-end': '#C71E64',
        'dark-start': '#0A0A0A',
        'dark-end': '#1A1A1A',
      },
    },
  },
  plugins: [],
}
