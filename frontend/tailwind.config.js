/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        void: "#090B0E",
        obsidian: "#11141A",
        electric: "#C8FF32",
        neon: "#9D8CFF",
        cyanpulse: "#82F7D8",
        mutedtext: "#9CA3AF",
        ink: "#090B0E",
      },
      fontFamily: {
        sans: ["Inter", "Manrope", "system-ui", "-apple-system", "sans-serif"],
        display: ["Manrope", "Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "Consolas", "monospace"],
      },
      boxShadow: {
        glow: "0 14px 38px -12px rgba(200, 255, 50, 0.35)",
        neon: "0 16px 42px -12px rgba(157, 140, 255, 0.38)",
        cyan: "0 10px 28px -10px rgba(200, 255, 50, 0.28)",
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #C8FF32 0%, #9D8CFF 100%)",
        "lime-gradient": "linear-gradient(135deg, #D8FF4E 0%, #C8FF32 55%, #A9EA1A 100%)",
        "surface-gradient": "linear-gradient(180deg, rgba(19,23,31,0.92) 0%, rgba(12,15,20,0.96) 100%)",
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
