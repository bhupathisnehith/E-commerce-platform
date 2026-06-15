/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        loop: {
          50: "#f4f7f2",
          100: "#e6ede0",
          200: "#cddcc2",
          300: "#aec79b",
          400: "#8bae74",
          500: "#6b9352",
          600: "#52753f",
          700: "#405c33",
          800: "#34492b",
          900: "#2c3d25",
        },
      },
      fontFamily: {
        display: ["Georgia", "serif"],
      },
    },
  },
  plugins: [],
};
