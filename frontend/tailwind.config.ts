import type { Config } from "tailwindcss";

/**
 * AdadiNEXT design tokens — Stitch design system (adadinext_design_system.md).
 * Primary #FF7A00 with Dark Slate #1E293B text on it (never white on #FF7A00).
 * The legacy `brand` palette is kept as an alias of the Stitch tokens so
 * existing `brand-*` classes keep working with the new values.
 */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "Inter",
          "Noto Sans Ethiopic",
          "Noto Sans Arabic",
          "sans-serif",
        ],
        heading: [
          "var(--font-heading)",
          "Inter",
          "Noto Sans Ethiopic",
          "Noto Sans Arabic",
          "sans-serif",
        ],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      fontSize: {
        "display-lg": [
          "36px",
          { lineHeight: "44px", letterSpacing: "-0.5px", fontWeight: "700" },
        ],
        "display-lg-mobile": [
          "28px",
          { lineHeight: "36px", letterSpacing: "-0.25px", fontWeight: "700" },
        ],
        "headline-lg": [
          "28px",
          { lineHeight: "36px", letterSpacing: "-0.25px", fontWeight: "700" },
        ],
        "headline-md": ["22px", { lineHeight: "30px", fontWeight: "600" }],
        "headline-sm": ["18px", { lineHeight: "26px", fontWeight: "600" }],
        "body-lg": ["16px", { lineHeight: "26px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "22px", fontWeight: "400" }],
        "label-lg": ["14px", { lineHeight: "20px", fontWeight: "600" }],
        caption: [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.2px", fontWeight: "500" },
        ],
        overline: [
          "12px",
          { lineHeight: "16px", letterSpacing: "0.96px", fontWeight: "600" },
        ],
        "mono-md": ["13px", { lineHeight: "20px", fontWeight: "500" }],
      },
      colors: {
        // Stitch primary — Brand Orange. Text on primary fills is Dark Slate.
        primary: {
          DEFAULT: "#FF7A00",
          hover: "#C2410C",
          light: "#FFB366",
          tint: "#FFEDD5",
        },
        "on-primary": "#1E293B",
        "on-primary-hover": "#FFFFFF",
        "on-primary-tint": "#9A3412",
        // Stitch chrome — Dark Slate navigation surfaces.
        chrome: {
          DEFAULT: "#1E293B",
          muted: "#CBD5E1",
          active: "#334155",
        },
        "on-chrome": "#F8FAFC",
        "slate-deep": "#0F172A",
        "on-slate-deep": "#F8FAFC",
        // Stitch role identity — Indigo.
        indigo: {
          accent: "#4F46E5",
          tint: "#EEF2FF",
        },
        "on-indigo-accent": "#FFFFFF",
        "on-indigo-tint": "#4F46E5",
        // Stitch status colors.
        success: {
          DEFAULT: "#059669",
          solid: "#047857",
          tint: "#D1FAE5",
        },
        "on-success-solid": "#FFFFFF",
        "on-success-tint": "#047857",
        warning: {
          DEFAULT: "#D97706",
          tint: "#FEF3C7",
        },
        "on-warning-tint": "#92400E",
        error: {
          DEFAULT: "#DC2626",
          tint: "#FEE2E2",
        },
        "on-error": "#FFFFFF",
        "on-error-tint": "#991B1B",
        // Stitch light surfaces.
        light: {
          canvas: "#F8FAFC",
          surface: "#FFFFFF",
          "surface-subtle": "#F8FAFC",
          "on-canvas": "#1E293B",
          "on-surface": "#1E293B",
          "on-surface-secondary": "#475569",
          "on-surface-muted": "#64748B",
          border: "#E2E8F0",
          "border-strong": "#CBD5E1",
        },
        // Legacy `brand` palette, remapped to the Stitch tokens so existing
        // `brand-*` classes keep working with the new values.
        brand: {
          orange: "#FF7A00",
          "orange-hover": "#C2410C",
          "orange-light": "#FFEDD5",
          "orange-50": "#FFEDD5",
          "orange-100": "#FFEDD5",
          dark: "#1E293B",
          navy: "#0F172A",
          muted: "#64748B",
          cream: "#F8FAFC",
          border: "#E2E8F0",
        },
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "8px",
        md: "12px",
        lg: "16px",
        full: "9999px",
      },
      boxShadow: {
        // Stitch elevation: flat cards by default; hover and modal shadows.
        soft: "0 2px 8px rgba(15, 23, 42, 0.08)",
        card: "0 2px 8px rgba(15, 23, 42, 0.08)",
        modal: "0 12px 32px rgba(15, 23, 42, 0.18)",
        button: "0 8px 20px -4px rgba(255, 122, 0, 0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
