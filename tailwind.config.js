/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pale: "#EFFAFD",
        royal: {
          DEFAULT: "#4A8BDF",
          dark: "#2F6DBE",
          light: "#DCEFFC",
        },
        eggplant: {
          DEFAULT: "#A0006D",
          dark: "#820059",
          light: "#FBEAF4",
        },
        navy: "#1E293B",
        muted: "#64748B",
        line: "#E2E8F0",
        success: "#16A34A",
        warning: { DEFAULT: "#F59E0B", dark: "#B45309", deeper: "#7C3E07" },
        error: { DEFAULT: "#DC2626", dark: "#B91C1C" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
      },
      borderRadius: {
        card: "0.75rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(30, 41, 59, 0.06), 0 1px 3px 0 rgba(30, 41, 59, 0.04)",
        pop: "0 12px 32px -12px rgba(30, 41, 59, 0.25)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.18s ease-out",
      },
    },
  },
  plugins: [],
};
