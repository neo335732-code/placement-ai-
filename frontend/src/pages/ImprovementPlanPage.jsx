import { useEffect, useState } from "react";
import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircle2, Circle, Loader2, Sparkles, Target } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";

export default function ImprovementPlanPage() {
  const [data, setData] = useState(null);
  const [roleTitle, setRoleTitle] = useState("Full Stack Developer");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/improvement-plan").then(setData).catch(() => setData(null));
  }, []);

  const handleToggleTask = async (taskId) => {
    try {
      const res = await api.patch(`/improvement-plan/tasks/${taskId}/toggle`, {});
      setData((prev) => ({
        ...prev,
        plan: {
          ...prev.plan,
          tasks: prev.plan.tasks.map((t) =>
            t.id === taskId ? { ...t, is_completed: res.is_completed } : t
          ),
        },
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGeneratePlan = async () => {
    setGenerating(true);
    setError("");
    try {
      const res = await api.post("/improvement-plan/generate", { role_title: roleTitle });
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const plan = data?.plan;
  const tasks = plan?.tasks || [];
  const completedCount = tasks.filter((t) => t.is_completed).length;
  const pct = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <DashboardLayout
      title="AI Improvement Plan"
      subtitle="Your personalized 7-day daily coaching roadmap driven by interview telemetry"
    >
      <PageReveal className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="glass-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4 border border-[#9D8CFF]/35">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-[#F6A33B]" />
              Adaptive Career Coaching Plan
            </h2>
            <p className="text-xs sm:text-sm text-[#9CA3AF]">
              {plan?.daily_plan_summary ||
                "Generate an AI-tailored 7-day schedule targeting your weakest placement skills."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="input-field text-xs w-48"
              placeholder="Target Role"
            />
            <button
              type="button"
              onClick={handleGeneratePlan}
              disabled={generating}
              className="btn-primary text-xs"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Building Plan...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate 7-Day Plan
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Daily Action Checklist</h3>
              <span className="text-xs font-mono text-[#F6A33B]">
                {completedCount} / {tasks.length} Done ({pct}%)
              </span>
            </div>

            <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#F6A33B] to-[#9D8CFF] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>

            {tasks.length === 0 ? (
              <p className="text-sm text-[#9CA3AF] py-6">
                No tasks generated yet. Click "Generate 7-Day Plan" or complete a live AI interview.
              </p>
            ) : (
              <div className="space-y-3">
                {tasks.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleToggleTask(t.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
                      t.is_completed
                        ? "bg-emerald-500/15 border-emerald-600/35"
                        : "bg-white/[0.04] border-white/10 hover:border-[#F6A33B]/35"
                    }`}
                  >
                    {t.is_completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#9CA3AF] shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={`text-sm font-semibold ${
                            t.is_completed ? "line-through text-[#9CA3AF]" : "text-white"
                          }`}
                        >
                          Day {t.day_number}: {t.title}
                        </p>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F6A33B] text-[#16191E] font-bold">
                          {t.skill_tag}
                        </span>
                      </div>
                      <p className="text-xs text-[#9CA3AF] mt-1">{t.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="glass-card rounded-2xl p-6 space-y-3">
              <h3 className="text-base font-bold text-white">Detected Weak Skills & Topics</h3>
              <div className="flex flex-wrap gap-2">
                {(plan?.weak_skills || []).map((sk) => (
                  <span
                    key={sk}
                    className="text-xs px-3 py-1 rounded-full bg-amber-500/15 text-amber-200 border border-amber-600/35"
                  >
                    {sk}
                  </span>
                ))}
                {(plan?.recommended_topics || []).map((tp) => (
                  <span
                    key={tp}
                    className="text-xs px-3 py-1 rounded-full bg-[#9D8CFF]/18 text-[#C4B5FD] font-semibold border border-[#9D8CFF]/35"
                  >
                    {tp}
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-6">
              <h3 className="text-base font-bold text-white mb-3">Score Progression</h3>
              {data?.score_trend?.length ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.score_trend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                      <XAxis dataKey="session" stroke="#9CA3AF" fontSize={11} />
                      <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={11} />
                      <Tooltip
                        contentStyle={{
                          background: "#1E2229",
                          color: "#FFFFFF",
                          border: "1px solid rgba(246, 163, 59,0.45)",
                          borderRadius: "12px",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="#F6A33B"
                        strokeWidth={2.5}
                        dot={{ fill: "#F6A33B", r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-xs text-[#9CA3AF]">
                  Complete multiple mock interviews to track score improvement velocity.
                </p>
              )}
            </div>
          </div>
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
