import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        saffron: {
          50: "#FFF7ED",
          100: "#FFEDD5",
          200: "#FED7AA",
          300: "#FDBA74",
          400: "#FB923C",
          500: "#E86F1F",
          600: "#D45A12",
          700: "#B2430E",
          800: "#8F3512",
          900: "#732D12",
        },
        maroon: {
          50: "#FDF2F3",
          100: "#FCE4E7",
          200: "#F9CCD2",
          300: "#F3A3AE",
          400: "#E66D7E",
          500: "#CE3F54",
          600: "#A82439",
          700: "#851A2B",
          800: "#6E1826",
          900: "#54131E",
          950: "#350910",
        },
        cream: {
          50: "#FFFDF9",
          100: "#FDF7EC",
          200: "#F7EBDA",
          300: "#EEDAC0",
          400: "#DFC09A",
        },
        gold: {
          400: "#D7A94E",
          500: "#C5933E",
          600: "#A7782B",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      boxShadow: {
        warm: "0 2px 12px -2px rgba(110, 24, 38, 0.07), 0 1px 4px -1px rgba(197, 147, 62, 0.08)",
        "warm-lg":
          "0 12px 32px -6px rgba(110, 24, 38, 0.14), 0 4px 12px -4px rgba(197, 147, 62, 0.1)",
      },
    },
  },
  plugins: [],
};

export default config;
