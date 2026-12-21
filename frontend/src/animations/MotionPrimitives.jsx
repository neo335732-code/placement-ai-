import { useEffect, useState } from "react";
import { motion } from "framer-motion";

export function PageReveal({ children, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GlassStatCard({ label, value, suffix = "", sublabel = "", icon: Icon, accent = "blue" }) {
  const [display, setDisplay] = useState(0);
  const numeric = typeof value === "number" ? value : parseFloat(value) || 0;

  useEffect(() => {
    let start = 0;
    const target = numeric;
    if (target === 0) {
      setDisplay(0);
      return;
    }
    const duration = 620;
    const t0 = performance.now();
    let raf;
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      start = target * eased;
      setDisplay(Number.isInteger(target) ? Math.round(start) : Number(start.toFixed(1)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [numeric]);

  const glowMap = {
    blue: "from-[#C8FF32]/25 to-transparent text-[#C8FF32] border-[#C8FF32]/30",
    purple: "from-[#9D8CFF]/28 to-transparent text-[#9D8CFF] border-[#9D8CFF]/35",
    cyan: "from-[#82F7D8]/24 to-[#9D8CFF]/15 text-[#C8FF32] border-[#C8FF32]/30",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -4, scale: 1.01 }}
      transition={{ type: "spring", stiffness: 280, damping: 22 }}
      className="glass-card-hover rounded-2xl p-5 relative overflow-hidden group"
    >
      <div
        className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${
          glowMap[accent] || glowMap.blue
        } blur-xl opacity-60 group-hover:opacity-95 transition-opacity pointer-events-none`}
      />
      <div className="flex items-start justify-between relative z-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            {label}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-white">
            {typeof value === "number" ? display : value}
            {suffix && <span className="text-lg font-semibold text-[#C8FF32] ml-0.5">{suffix}</span>}
          </p>
          {sublabel && <p className="mt-1 text-xs text-[#9CA3AF]">{sublabel}</p>}
        </div>
        {Icon && (
          <div className="p-2.5 rounded-xl bg-[#C8FF32]/12 border border-[#C8FF32]/30 text-[#C8FF32] group-hover:bg-[#C8FF32] group-hover:text-[#090B0E] transition-colors duration-200">
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
