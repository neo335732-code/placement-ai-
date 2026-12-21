import { Zap } from "lucide-react";

export default function BrandLogo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-[#C8FF32] border border-[#C8FF32] shadow-glow transition-transform duration-300 group-hover:scale-105 group-hover:rotate-3">
        <Zap className="w-5 h-5 text-[#090B0E] fill-current" />
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="inline-flex items-center gap-1.5 font-display font-extrabold tracking-tight text-lg">
            <span className="text-[#C8FF32]">PLACEMENT</span>
            <span className="text-white">AI</span>
          </div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#9CA3AF] mt-0.5 font-semibold">
            Adaptive AI Coach
          </p>
        </div>
      )}
    </div>
  );
}
