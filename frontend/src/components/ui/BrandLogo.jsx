import { Zap } from "lucide-react";

export default function BrandLogo({ compact = false }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div className="relative flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-b from-[#FBBF5B] to-[#EC8A22] shadow-glow transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
        <Zap className="w-[18px] h-[18px] text-white fill-current" />
      </div>
      {!compact && (
        <div className="font-display font-bold tracking-tight text-[22px] leading-none text-white">
          Placement AI<span className="text-[#F6A33B]">.</span>
        </div>
      )}
    </div>
  );
}
