import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: [
          "var(--font-space-grotesk)",
          "Space Grotesk",
          "var(--font-inter)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "var(--font-jetbrains-mono)",
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "Liberation Mono",
          "Courier New",
          "monospace",
        ],
      },
      colors: {
        atmosyn: {
          bg: "#171329",
          surface: "#211C39",
          elevated: "#2A2447",
          violet: "#8057E8",
          cyan: "#35D9F2",
          lavender: "#B7A3F5",
          white: "#F3F1FA",
          amber: "#FFB547",
          border: "#342D57",
        },
        eco: {
          DEFAULT: "#35D9F2",
        },
        theme: {
          main: "var(--bg-main)",
          sidebar: "var(--bg-sidebar)",
          card: "var(--bg-card)",
          secondary: "var(--bg-surface-secondary)",
          accent: "var(--accent-primary)",
          mint: "var(--accent-secondary)",
          eco: "var(--accent-eco)",
          lavender: "var(--accent-lavender)",
          amber: "var(--accent-amber)",
          text: "var(--text-main)",
          muted: "var(--text-secondary)",
          border: "var(--border-subtle)",
        },
      },
    },
  },
  plugins: [],
};

export default config;
