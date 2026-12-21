import { useEffect, useState } from "react";
import { Building2, Info, Play, Sparkles } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { useNavigate } from "../utils/router";

export default function CompanyPreparationPage() {
  const navigate = useNavigate();
  const [companies, setCompanies] = useState([]);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get("/companies").then((list) => {
      setCompanies(list);
      if (list.length) setSelected(list[0]);
    });
  }, []);

  return (
    <DashboardLayout
      title="Company Placement Preparation"
      subtitle="Dedicated preparation tracks for TCS, Infosys, Wipro, Accenture, Cognizant, Capgemini & Zoho"
    >
      <PageReveal className="space-y-6">
        <div className="rounded-2xl border border-[#C8FF32]/30 bg-[#C8FF32]/10 px-5 py-3.5 flex items-start gap-3 text-xs text-[#9CA3AF]">
          <Info className="w-4 h-4 text-[#C8FF32] shrink-0 mt-0.5" />
          <span>
            <strong className="text-white">Transparency Notice:</strong> All company prep questions
            and patterns below are{" "}
            <strong className="text-[#C8FF32]">AI-generated & curated practice material</strong> for
            student readiness and are NOT presented as verified official past exam questions.
          </span>
        </div>

        {/* Company Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {companies.map((c) => {
            const active = selected?.slug === c.slug;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setSelected(c)}
                className={`rounded-2xl p-4 text-center border transition-all ${
                  active
                    ? "bg-gradient-to-br from-[#C8FF32]/18 to-[#9D8CFF]/15 border-[#C8FF32] shadow-glow"
                    : "glass-card-hover border-white/10"
                }`}
              >
                <Building2
                  className={`w-5 h-5 mx-auto mb-2 ${active ? "text-[#C8FF32]" : "text-[#9CA3AF]"}`}
                />
                <p className="text-sm font-bold text-white">{c.name}</p>
                <p className="text-[10px] text-[#9CA3AF] mt-0.5">{c.tracks.length} tracks</p>
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="space-y-6">
            <div className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border border-[#9D8CFF]/35">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-bold text-white">{selected.name} Prep Track</h2>
                  {selected.tracks.map((tr) => (
                    <span
                      key={tr}
                      className="text-xs px-2.5 py-0.5 rounded-full bg-[#C8FF32] text-[#090B0E] font-bold border border-[#C8FF32]/25"
                    >
                      {tr}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-[#9CA3AF]">
                  <strong className="text-white">Typical Assessment Structure:</strong>{" "}
                  {selected.pattern}
                </p>
                <div className="flex flex-wrap gap-2">
                  {selected.focus_areas.map((f) => (
                    <span
                      key={f}
                      className="text-xs px-3 py-1 rounded-full bg-white/[0.04] border border-white/10 text-white"
                    >
                      {f}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate(`/interview/setup?company=${encodeURIComponent(selected.name)}`)
                }
                className="btn-primary shrink-0 px-6 py-3"
              >
                <Play className="w-4 h-4 fill-current" />
                Simulate {selected.name} Interview
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(selected.questions || []).map((q) => (
                <div key={q.id} className="glass-card rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#9D8CFF]/18 text-[#C4B5FD] font-semibold">
                      {q.category} · {q.difficulty}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#C8FF32]">
                      <Sparkles className="w-3 h-3" /> AI-Generated Practice
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white">{q.title}</h3>
                  <p className="text-sm text-[#9CA3AF]">{q.question_text}</p>
                  <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-xs text-white">
                    <strong className="text-[#C8FF32]">Approach: </strong>
                    {q.sample_answer}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </PageReveal>
    </DashboardLayout>
  );
}
