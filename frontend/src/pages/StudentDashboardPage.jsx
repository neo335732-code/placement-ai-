import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Brain,
  CheckCircle2,
  FileText,
  MessageSquare,
  Mic,
  Play,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { GlassStatCard, PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Link } from "../utils/router";

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/student").catch(() => null),
      api.get("/student/campaigns").catch(() => []),
    ]).then(([dash, camps]) => {
      setData(dash);
      setCampaigns(Array.isArray(camps) ? camps : []);
      setLoading(false);
    });
  }, []);

  const stats = data?.stats || {
    total_interviews: 0,
    completed_interviews: 0,
    average_score: 0,
    best_score: 0,
    technical_knowledge: 0,
    communication_clarity: 0,
  };

  return (
    <DashboardLayout
      title="Student Command Center"
      subtitle={`Welcome back, ${user?.full_name || "Student"} · ${user?.department || "Campus"}`}
    >
      <PageReveal className="space-y-6">
        {/* Hero Welcome Card */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 relative overflow-hidden border border-[#F6A33B]/25">
          <div className="absolute right-0 top-0 w-72 h-72 bg-gradient-to-br from-[#F6A33B]/15 to-[#9D8CFF]/15 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#F6A33B] text-[#16191E] font-bold border border-[#F6A33B]/25">
                <Sparkles className="w-3.5 h-3.5" />
                PERSONAL AI PLACEMENT READINESS
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Ready for your next breakthrough interview?
              </h2>
              <p className="text-sm text-[#9CA3AF]">
                Target roles:{" "}
                <span className="text-white font-medium">
                  {(user?.target_roles || ["Full Stack Developer"]).join(" · ")}
                </span>{" "}
                · Upload a resume, pick a role, and train with adaptive voice & coding rounds.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/resume" className="btn-secondary">
                <FileText className="w-4 h-4 text-[#F6A33B]" />
                Analyse Resume
              </Link>
              <Link to="/interview/setup" className="btn-primary">
                <Play className="w-4 h-4 fill-current" />
                Launch Mock Interview
              </Link>
            </div>
          </div>
        </div>

        {/* Second Round Judge Demo Guided Flow */}
        <div className="glass-card rounded-2xl p-4 sm:p-5 border border-[#F6A33B]/30 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F6A33B]">
              Second Round Judge Demonstration Flow
            </p>
            <p className="text-xs text-[#9CA3AF]">
              Follow these 4 steps to demo Resume Parsing → Full Stack Technical Interview → Live Human AI → Report:
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/resume" className="btn-secondary text-xs px-3 py-1.5">
              1. Sample Resume
            </Link>
            <Link
              to="/interview/setup?role=Full%20Stack%20Developer"
              className="btn-secondary text-xs px-3 py-1.5"
            >
              2. Full Stack Setup
            </Link>
            <Link to="/interview/live" className="btn-primary text-xs px-3 py-1.5">
              3. Live Human Studio
            </Link>
            <Link to="/performance" className="btn-secondary text-xs px-3 py-1.5">
              4. Evaluation Report
            </Link>
          </div>
        </div>

        {/* 5 Primary KPI Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <GlassStatCard
            label="Total Interviews"
            value={stats.total_interviews}
            sublabel={`${stats.completed_interviews} completed`}
            icon={Mic}
            accent="blue"
          />
          <GlassStatCard
            label="Average Score"
            value={stats.average_score}
            suffix="%"
            sublabel="Weighted 5-axis"
            icon={TrendingUp}
            accent="cyan"
          />
          <GlassStatCard
            label="Best Score"
            value={stats.best_score}
            suffix="%"
            sublabel="Personal peak"
            icon={Award}
            accent="purple"
          />
          <GlassStatCard
            label="Technical Knowledge"
            value={stats.technical_knowledge}
            suffix="%"
            sublabel="35% rubric weight"
            icon={Brain}
            accent="blue"
          />
          <GlassStatCard
            label="Communication Clarity"
            value={stats.communication_clarity}
            suffix="%"
            sublabel="Voice & structure"
            icon={MessageSquare}
            accent="cyan"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 glass-card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">Progress Trajectory</h3>
                <p className="text-xs text-[#9CA3AF]">
                  Overall vs Technical & Communication trend across sessions
                </p>
              </div>
              <Link to="/performance" className="text-xs text-[#F6A33B] hover:underline">
                Full Analytics →
              </Link>
            </div>

            {loading ? (
              <div className="h-64 flex items-center justify-center text-sm text-[#9CA3AF]">
                Loading telemetry...
              </div>
            ) : data?.weekly_progress?.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.weekly_progress}>
                    <defs>
                      <linearGradient id="gradOverall" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F6A33B" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#F6A33B" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="gradTech" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#9D8CFF" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#9D8CFF" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis dataKey="date" stroke="#9CA3AF" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        background: "#1E2229",
                        color: "#FFFFFF",
                        border: "1px solid rgba(246, 163, 59,0.45)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="overall"
                      name="Overall"
                      stroke="#F6A33B"
                      strokeWidth={2.5}
                      fill="url(#gradOverall)"
                    />
                    <Area
                      type="monotone"
                      dataKey="technical"
                      name="Technical"
                      stroke="#9D8CFF"
                      strokeWidth={2.5}
                      fill="url(#gradTech)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-white/10 rounded-xl p-6">
                <p className="text-sm font-medium text-white">No completed interviews yet</p>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  Complete your first live AI interview to see real score trajectories.
                </p>
                <Link to="/interview/setup" className="btn-primary text-xs mt-4">
                  Start First Interview
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 glass-card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-white">Skill Gap Analysis</h3>
                <p className="text-xs text-[#9CA3AF]">
                  Recurring gaps flagged by your AI evaluation reports
                </p>
              </div>
              <Link to="/improvement-plan" className="text-xs text-[#F6A33B] hover:underline">
                Open Plan →
              </Link>
            </div>

            {data?.skill_gap_analysis?.length ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.skill_gap_analysis} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                    <XAxis type="number" stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                    <YAxis dataKey="skill" type="category" width={115} stroke="#9CA3AF" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        background: "#1E2229",
                        color: "#FFFFFF",
                        border: "1px solid rgba(246, 163, 59,0.45)",
                        borderRadius: "12px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="frequency" name="Mentions" fill="#9D8CFF" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-white/10 rounded-xl p-6">
                <Target className="w-8 h-8 text-[#F6A33B] mb-2" />
                <p className="text-sm text-white font-medium">No skill gaps recorded yet</p>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  After an interview finishes, your top focus areas appear here automatically.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Grid: Recent Interviews + Recommended Practice + Campaigns */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 glass-card rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white">Recent Interviews</h3>
              <Link to="/history" className="text-xs text-[#F6A33B] hover:underline">
                View All
              </Link>
            </div>
            {data?.recent_interviews?.length ? (
              <div className="space-y-3">
                {data.recent_interviews.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.04] border border-white/10"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{s.role_title}</p>
                      <p className="text-xs text-[#9CA3AF]">
                        {s.company_name || "General"} · {s.interview_category} ·{" "}
                        <span className="capitalize text-[#F6A33B]">{s.status}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {s.overall_score !== null && (
                        <span className="text-sm font-bold text-white">
                          {Math.round(s.overall_score)}%
                        </span>
                      )}
                      <Link
                        to={s.status === "completed" ? `/reports/${s.id}` : `/interview/live/${s.id}`}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        {s.status === "completed" ? "Report" : "Resume"}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#9CA3AF]">No sessions started yet.</p>
            )}
          </div>

          <div className="lg:col-span-6 glass-card rounded-2xl p-6 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-white">Recommended Practice</h3>
                <Link to="/improvement-plan" className="text-xs text-[#F6A33B] hover:underline">
                  7-Day Plan
                </Link>
              </div>
              {data?.recommended_practice?.length ? (
                <div className="space-y-2.5">
                  {data.recommended_practice.map((task) => (
                    <div
                      key={task.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-white/[0.04] border border-white/10"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2
                          className={`w-4 h-4 shrink-0 ${
                            task.is_completed ? "text-emerald-300" : "text-[#9CA3AF]"
                          }`}
                        />
                        <span className="text-xs sm:text-sm text-white truncate">{task.title}</span>
                      </div>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F6A33B] text-[#16191E] font-bold shrink-0">
                        {task.skill_tag}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#9CA3AF]">
                  Complete an interview or visit Improvement Plan to generate personalized daily tasks.
                </p>
              )}
            </div>

            {campaigns.length > 0 && (
              <div className="pt-4 border-t border-white/10">
                <h4 className="text-sm font-bold text-white mb-2">Campus Placement Campaigns</h4>
                <div className="space-y-2">
                  {campaigns.slice(0, 2).map((c) => (
                    <div
                      key={c.assignment_id}
                      className="p-3 rounded-xl bg-[#9D8CFF]/10 border border-[#9D8CFF]/35 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-xs font-semibold text-white">{c.title}</p>
                        <p className="text-[11px] text-[#9CA3AF]">
                          {c.target_role} · {c.company_focus}
                        </p>
                      </div>
                      <Link
                        to={`/interview/setup?role=${encodeURIComponent(c.target_role)}&company=${encodeURIComponent(c.company_focus)}`}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        Practice
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
