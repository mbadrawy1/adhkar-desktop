/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./index.html', './toast.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Cairo', 'Segoe UI', 'Tahoma', 'sans-serif'],
        adhkar: ['Amiri', 'Traditional Arabic', 'Segoe UI', 'serif'],
      },
      colors: {
        emerald: {
          50: '#ECF8F4',
          100: '#D1EFE4',
          200: '#A4DEC9',
          300: '#6BC7A8',
          400: '#2EB88A',
          500: '#148F6E',
          600: '#0F6E56',
          700: '#0C5845',
          800: '#0A4637',
          900: '#07352A',
        },
        gold: {
          50: '#FCF7E8',
          100: '#F7ECC8',
          200: '#EFD894',
          300: '#E5C365',
          400: '#DFB44D',
          500: '#C59B38',
          600: '#A37C24',
          700: '#7D5E1B',
        },
      },
    },
  },
  plugins: [],
};
