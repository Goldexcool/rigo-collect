import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        shell: "#F8FAFC",
        surface: "#FFFFFF",
        ink: "#111827",
        accent: "#2563EB",
        accentSoft: "#DBEAFE",
        sidebar: "#0F172A",
        sidebarAlt: "#111827",
        warning: "#f59e0b",
        danger: "#dc2626",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 10px 24px rgba(15, 23, 42, 0.05)",
      },
      fontFamily: {
        sans: ["Avenir Next", "Segoe UI", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
