import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,html}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Cormorant Garamond", "ui-serif", "Georgia", "serif"],
        sans: ["Outfit", "system-ui", "sans-serif"],
        mono: ["DM Mono", "ui-monospace", "monospace"],
      },
      colors: {
        ink: {
          900: "#0E0D0B",
          800: "#161512",
          700: "#1E1C18",
          600: "#2A2720",
          500: "#352F25",
          300: "#7A7060",
          200: "#9A8E78",
          100: "#F0EAD8",
        },
        gold: { 500: "#C9963A", 400: "#E8B855" },
        ok: "#4A8C5C",
        warn: "#9B3A2A",
      },
    },
  },
  plugins: [],
} satisfies Config;
