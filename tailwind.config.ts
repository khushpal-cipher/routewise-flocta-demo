import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "system-ui", "sans-serif"] },
      colors: {
        brand: { 50: "#f0fdf4", 600: "#16a34a", 700: "#15803d" },
      },
    },
  },
  plugins: [],
};
export default config;
