import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // ── Accent colour (not Google blue #1A73E8) ───────────────────────
      colors: {
        brand: {
          50:  "#f0f4ff",
          100: "#e0eaff",
          200: "#c2d4ff",
          300: "#93b4fd",
          400: "#6090fa",
          500: "#3b6ef5", // primary — blue-indigo
          600: "#2550e0",
          700: "#1c3fcc",
          800: "#1830a6",
          900: "#172c84",
          950: "#0f1d5a",
        },
      },
      // ── Typography ────────────────────────────────────────────────────
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "ui-sans-serif", "sans-serif"],
      },
      // ── Additional radii ──────────────────────────────────────────────
      borderRadius: {
        "4xl": "2rem",
      },
      // ── Soft shadow scale ─────────────────────────────────────────────
      boxShadow: {
        card:         "0 1px 3px 0 rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.08)",
        "card-hover": "0 4px 12px 0 rgb(0 0 0 / 0.10)",
        elevated:     "0 8px 24px 0 rgb(0 0 0 / 0.08)",
      },
      // ── Motion ────────────────────────────────────────────────────────
      transitionTimingFunction: {
        smooth: "cubic-bezier(0.4, 0, 0.2, 1)",
      },
    },
  },
  plugins: [],
};
export default config;
