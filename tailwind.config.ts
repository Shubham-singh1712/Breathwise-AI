import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        earth: {
          nearBlack: "#080D12",
          midnight: "#0B1420",
          deepForest: "#10231D",
          surface: "#0D1826",
          surfaceLight: "#122033",
          border: "rgba(240, 239, 230, 0.08)",
          borderHover: "rgba(120, 168, 206, 0.25)",
        },
        sage: {
          DEFAULT: "#9BAF9C",
          dark: "#6F8571",
          light: "#B8C9B9",
        },
        emerald: {
          muted: "#477B60",
          deep: "#244333",
        },
        ivory: {
          DEFAULT: "#F0EFE6",
          muted: "#D1D0C5",
          dim: "#9E9D93",
        },
        atmo: {
          blue: "#78A8CE",
          cyan: "#5FA0C7",
          glow: "rgba(120, 168, 206, 0.18)",
        },
        cosmic: {
          950: "#080D12",
          900: "#0B1420",
          850: "#0D1826",
          800: "#122033",
          750: "#182C45",
          700: "#1F3858",
          600: "#2B4C74",
        },
        card: {
          dark: "rgba(16, 24, 48, 0.75)",
          border: "rgba(99, 130, 200, 0.15)",
          glow: "rgba(59, 130, 246, 0.15)",
        },
        electric: {
          300: "#93c5fd",
          400: "#60a5fa",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
        amber: {
          brand: "#f59e0b",
          glow: "#fbbf24",
        },
        aqi: {
          good: "#10b981",
          moderate: "#f59e0b",
          sensitive: "#f97316",
          unhealthy: "#ef4444",
          veryUnhealthy: "#8b5cf6",
          hazardous: "#7f1d1d",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Helvetica Neue"',
          "Arial",
          "sans-serif",
        ],
        serif: [
          '"Charter"',
          '"Cambria"',
          '"Georgia"',
          "serif",
        ],
      },
      boxShadow: {
        cosmic: "0 10px 30px -5px rgba(2, 6, 23, 0.8), 0 4px 12px -2px rgba(2, 6, 23, 0.6)",
        "blue-glow": "0 0 25px rgba(59, 130, 246, 0.25)",
        "amber-glow": "0 0 20px rgba(245, 158, 11, 0.3)",
      },
      backgroundImage: {
        "cosmic-radial": "radial-gradient(circle at 20% 15%, rgba(59, 130, 246, 0.15), transparent 50%), radial-gradient(circle at 80% 85%, rgba(139, 92, 246, 0.1), transparent 50%)",
        "card-glass": "linear-gradient(135deg, rgba(22, 32, 64, 0.8) 0%, rgba(12, 18, 38, 0.8) 100%)",
      },
    },
  },
  plugins: [],
};
export default config;
