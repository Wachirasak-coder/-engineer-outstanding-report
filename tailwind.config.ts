import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        aqua: { DEFAULT: "#85C4CC", hover: "#68B0B9", tint: "#F0F8F9", deep: "#2F6F78" },
        ink: { DEFAULT: "#0F172A", soft: "#475569" },
        line: "#E2E8F0",
        canvas: "#F8FAFC",
      },
      fontFamily: { sans: ["var(--font-sarabun)", "sans-serif"] },
    },
  },
  plugins: [],
};
export default config;
