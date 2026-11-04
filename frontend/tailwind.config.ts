import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "Plus Jakarta Sans", "sans-serif"],
        heading: ["var(--font-heading)", "Outfit", "sans-serif"],
      },
      colors: {
        brand: {
          orange: "#FF6000",
          "orange-hover": "#E85500",
          "orange-light": "#FFF7ED",
          "orange-50": "#FFF9F5",
          "orange-100": "#FFEDD5",
          dark: "#111827",
          navy: "#0F172A",
          muted: "#64748B",
          cream: "#FFFBF7",
          border: "#E2E8F0",
        },
      },
      borderRadius: {
        "2xl": "1.25rem",
        "3xl": "1.75rem",
        "4xl": "2.25rem",
      },
      boxShadow: {
        soft: "0 10px 30px -5px rgba(0, 0, 0, 0.04), 0 5px 15px -3px rgba(0, 0, 0, 0.02)",
        card: "0 14px 34px -8px rgba(15, 23, 42, 0.06), 0 4px 12px -2px rgba(15, 23, 42, 0.03)",
        button: "0 8px 20px -4px rgba(255, 96, 0, 0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
