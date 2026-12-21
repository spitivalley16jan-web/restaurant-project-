/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cream: {
          DEFAULT: "#FAF6F0",
          dark: "#F1E8DC",
          card: "#FFFDF9",
        },
        terracotta: {
          DEFAULT: "#C85A32",
          dark: "#A94420",
          light: "#DF7B56",
        },
        peach: {
          DEFAULT: "#FBE8DC",
          deep: "#F3CBB4",
        },
        espresso: "#2B1D17",
        cocoa: "#5D483F",
        clay: "#8F786E",
      },
      fontFamily: {
        serif: ["Fraunces", "Georgia", "serif"],
        sans: ["Plus Jakarta Sans", "system-ui", "-apple-system", "sans-serif"],
      },
      boxShadow: {
        pin: "0 10px 30px -10px rgba(43, 29, 23, 0.12)",
        "pin-hover": "0 22px 45px -12px rgba(200, 90, 50, 0.22)",
      },
    },
  },
  plugins: [],
};
