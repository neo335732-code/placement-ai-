/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#16191E",
        obsidian: "#1E2229",
        electric: "#F6A33B",
        neon: "#9D8CFF",
        cyanpulse: "#82F7D8",
        mutedtext: "#9CA3AF",
        ink: "#16191E",
      },
      fontFamily: {
        sans: ["Poppins", "Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Poppins", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 14px 38px -12px rgba(246, 163, 59, 0.35)",
        neon: "0 16px 42px -12px rgba(157, 140, 255, 0.38)",
        cyan: "0 10px 28px -10px rgba(246, 163, 59, 0.28)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #F6A33B 0%, #9D8CFF 100%)",
        "lime-gradient": "linear-gradient(135deg, #FBBF5B 0%, #F6A33B 55%, #EC8A22 100%)",
        "surface-gradient": "linear-gradient(180deg, rgba(37,41,49,0.92) 0%, rgba(29,33,40,0.96) 100%)",
      },
      keyframes: {
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmerSweep: {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
      },
      animation: {
        "float-slow": "floatSlow 5.5s ease-in-out infinite",
        "shimmer-sweep": "shimmerSweep 6s ease infinite",
      },
    },
  },
  plugins: [],
};
