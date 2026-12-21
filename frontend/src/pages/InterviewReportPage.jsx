import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, Camera, CheckCircle2, Download, Sparkles, AlertTriangle } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { GlassStatCard, PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { Link, useNavigate, useParams } from "../utils/router";

export default function InterviewReportPage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [reportsList, setReportsList] = useState([]);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    setLoading(true);
    if (sessionId === "demo") {
      try {
        const raw = sessionStorage.getItem("placement_ai_demo_report");
        setDetail(raw ? JSON.parse(raw) : null);
      } catch {
        setDetail(null);
      }
      setLoading(false);
      return;
    }
    if (sessionId) {
      api
        .get(`/reports/${sessionId}`)
        .then(setDetail)
        .finally(() => setLoading(false));
    } else {
      api
        .get("/reports")
        .then(async (list) => {
          setReportsList(list);
          if (list.length > 0) {
            const d = await api.get(`/reports/${list[0].session_id}`);
            setDetail(d);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [sessionId]);

  const handleDownloadPdf = async () => {
    if (!detail?.session?.id) return;
    if (detail.is_demo || detail.session.id === "demo") {
      window.print();
      return;
    }
    setDownloading(true);
    try {
      await api.downloadBlob(
        `/reports/${detail.session.id}/pdf`,
        `placement-ai-report-${detail.session.id.slice(0, 8)}.pdf`
      );
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout title="Performance & Report" subtitle="Loading interview analytics...">
        <div className="glass-card rounded-2xl p-10 text-center text-[#9CA3AF]">
          Loading evaluation report...
        </div>
      </DashboardLayout>
    );
  }

  if (!detail) {
    return (
      <DashboardLayout title="Performance Analytics" subtitle="No completed reports yet">
        <div className="glass-card rounded-3xl p-10 text-center space-y-4">
          <Award className="w-12 h-12 text-[#F6A33B] mx-auto" />
          <h2 className="text-xl font-bold text-white">Complete Your First AI Interview</h2>
          <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
            Once you finish an interview session, your weighted 5-axis rubric scores, radar graphs,
            improved sample answers, and downloadable PDF report appear here.
          </p>
          <Link to="/interview/setup" className="btn-primary">
            Start AI Interview
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const { session, report, turns } = detail;
  const visualMetrics = detail.visual_metrics || session?.visual_metrics || {};

  const radarData = [
    { metric: "Technical (35%)", score: Math.round(session.technical_score || 0) },
    { metric: "Relevance (25%)", score: Math.round(session.relevance_score || 0) },
    { metric: "Completeness (20%)", score: Math.round(session.completeness_score || 0) },
    { metric: "Clarity (10%)", score: Math.round(session.communication_score || 0) },
    { metric: "Problem-Solving (10%)", score: Math.round(session.problem_solving_score || 0) },
  ];

  const turnChartData = (turns || [])
    .filter((t) => t.weighted_score !== null)
    .map((t) => ({
      name: `Q${t.turn_number}`,
      score: Math.round(t.weighted_score || 0),
    }));

  return (
    <DashboardLayout
      title="Interview Performance Report"
      subtitle={`${session.role_title}${session.company_name ? ` · ${session.company_name}` : ""} · Verdict: ${report.readiness_verdict}`}
    >
      <PageReveal className="space-y-6">
        {detail.is_demo && (
          <div className="rounded-2xl border border-amber-600/35 bg-amber-500/15 px-5 py-3.5 text-xs text-amber-200">
            <strong>DEMO SIMULATION REPORT:</strong> This report summarizes your local Demo Mode interview flow. Connect a live LLM key (<code className="text-[#F6A33B]">GEMINI_API_KEY</code> or <code className="text-[#F6A33B]">OPENAI_API_KEY</code>) for real LLM evaluation and server-generated PDF export.
          </div>
        )}
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3 text-xs text-[#9CA3AF]">
          <strong className="text-white">Rubric Transparency:</strong> Scores use an initial configurable rubric (35% Technical Accuracy, 25% Relevance, 20% Completeness, 10% Clarity, 10% Problem-Solving) intended as structured AI coaching feedback rather than a standardized psychometric test, and are distinct from objective coding test-case results.
        </div>
        {/* Selector & PDF Export Bar */}
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 border border-[#F6A33B]/25">
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FBBF5B] via-[#F6A33B] to-[#9D8CFF] border border-[#16191E] flex flex-col items-center justify-center shadow-glow">
              <span className="text-xl font-extrabold text-[#16191E]">
                {Math.round(report.overall_score)}
              </span>
              <span className="text-[10px] font-bold text-[#16191E]/80">/ 100</span>
            </div>
            <div>
              <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#F6A33B] text-[#16191E] font-bold border border-[#F6A33B]/30">
                {report.readiness_verdict}
              </span>
              <p className="text-sm text-[#9CA3AF] mt-1.5 max-w-2xl">{report.executive_summary}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {reportsList.length > 1 && (
              <select
                value={session.id}
                onChange={(e) => navigate(`/reports/${e.target.value}`)}
                className="input-field text-xs py-2"
              >
                {reportsList.map((r) => (
                  <option key={r.session_id} value={r.session_id}>
                    {r.role_title} ({Math.round(r.overall_score)}%)
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloading}
              className="btn-primary text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" />
              {downloading ? "Generating PDF..." : "Export PDF Report"}
            </button>
          </div>
        </div>

        {/* 5 Rubric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <GlassStatCard label="Technical Accuracy" value={Math.round(session.technical_score || 0)} suffix="%" sublabel="Weight: 35%" accent="blue" />
          <GlassStatCard label="Relevance" value={Math.round(session.relevance_score || 0)} suffix="%" sublabel="Weight: 25%" accent="cyan" />
          <GlassStatCard label="Completeness" value={Math.round(session.completeness_score || 0)} suffix="%" sublabel="Weight: 20%" accent="purple" />
          <GlassStatCard label="Communication" value={Math.round(session.communication_score || 0)} suffix="%" sublabel="Weight: 10%" accent="cyan" />
          <GlassStatCard label="Problem-Solving" value={Math.round(session.problem_solving_score || 0)} suffix="%" sublabel="Weight: 10%" accent="blue" />
        </div>

        {/* Radar & Turn Score Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 glass-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-white mb-2">5-Axis Competency Radar</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(255,255,255,0.14)" />
                  <PolarAngleAxis dataKey="metric" stroke="#9CA3AF" fontSize={11} />
                  <PolarRadiusAxis domain={[0, 100]} stroke="rgba(255,255,255,0.22)" fontSize={10} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#F6A33B"
                    fill="#F6A33B"
                    fillOpacity={0.35}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#1E2229",
                      color: "#FFFFFF",
                      border: "1px solid rgba(246, 163, 59,0.45)",
                      borderRadius: "12px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 glass-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-white mb-2">Question-by-Question Scores</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={turnChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={12} />
                  <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      background: "#1E2229",
                      color: "#FFFFFF",
                      border: "1px solid rgba(246, 163, 59,0.45)",
                      borderRadius: "12px",
                    }}
                  />
                  <Bar dataKey="score" fill="#9D8CFF" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Visual Body Language & Camera Presence Analysis */}
        <div className="glass-card rounded-2xl p-6 border border-[#F6A33B]/25 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#F6A33B]" />
                Visual Body Language &amp; Video Presence Analysis
              </h3>
              <p className="text-xs text-[#9CA3AF] mt-0.5">
                {visualMetrics.privacy_note ||
                  "Processed locally in browser memory via frame posture & lighting analysis; no camera video was uploaded."}
              </p>
            </div>
            {visualMetrics.camera_enabled && (visualMetrics.samples_analyzed || 0) > 0 && (
              <div className="px-3.5 py-1.5 rounded-full bg-[#F6A33B]/15 border border-[#F6A33B]/35 text-xs font-bold text-[#F6A33B]">
                Visual Score: {Math.round(visualMetrics.overall_visual_score || 0)}/100 ({visualMetrics.samples_analyzed} frames)
              </div>
            )}
          </div>

          {visualMetrics.camera_enabled && (visualMetrics.samples_analyzed || 0) > 0 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                {[
                  ["Posture Stability", visualMetrics.posture_stability],
                  ["Framing & Presence", visualMetrics.framing_presence],
                  ["Eye-Line Alignment", visualMetrics.eye_camera_alignment],
                  ["Lighting Clarity", visualMetrics.lighting_clarity],
                  ["Face In-Frame", visualMetrics.face_detected_ratio],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5">
                    <p className="text-[11px] text-[#9CA3AF]">{label}</p>
                    <p className="text-lg font-bold text-white mt-0.5">{Math.round(val || 0)}%</p>
                    <div className="h-1.5 rounded-full bg-white/[0.08] mt-2 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F6A33B] to-[#9D8CFF]"
                        style={{ width: `${Math.min(100, Math.round(val || 0))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-3.5 space-y-1">
                  <p className="font-semibold text-emerald-300">Visual Presence Strengths</p>
                  {(visualMetrics.strengths || []).map((s, idx) => (
                    <p key={idx} className="text-white">• {s}</p>
                  ))}
                </div>
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 p-3.5 space-y-1">
                  <p className="font-semibold text-amber-300">Camera &amp; Posture Coaching</p>
                  {(visualMetrics.improvements || []).map((s, idx) => (
                    <p key={idx} className="text-white">• {s}</p>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 text-xs text-[#9CA3AF]">
              Webcam was disabled during this session. Turn on <strong className="text-white">Camera</strong> inside the Live Interview Studio to include Posture Stability, Framing, Lighting Clarity, and Eye-Line Alignment inside your interview report &amp; PDF export.
            </div>
          )}
        </div>

        {/* Strengths, Weaknesses, Gaps & Recommendations */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ["Strengths", report.strengths, "text-emerald-300", CheckCircle2],
            ["Weaknesses", report.weaknesses, "text-rose-300", AlertTriangle],
            ["Skill Gaps", report.skill_gaps, "text-amber-300", Sparkles],
            ["Next Learning Steps", report.learning_recommendations, "text-[#F6A33B]", Award],
          ].map(([title, items, color, Icon]) => (
            <div key={title} className="glass-card rounded-2xl p-5 space-y-2.5">
              <h4 className={`text-sm font-bold flex items-center gap-2 ${color}`}>
                <Icon className="w-4 h-4" />
                {title}
              </h4>
              <ul className="space-y-1.5 text-xs text-[#9CA3AF]">
                {(items || []).map((it, i) => (
                  <li key={i} className="leading-relaxed">
                    • {it}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Per-Question Detailed Coaching Audit */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-white">Detailed Answer & Coaching Breakdown</h3>
          {(turns || []).map((t) => (
            <div key={t.id} className="glass-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#F6A33B] text-[#16191E] font-bold">
                  Q{t.turn_number} · {t.question_type} · {t.difficulty_level}
                </span>
                <span className="text-base font-bold text-white">
                  Score: {Math.round(t.weighted_score || 0)}/100
                </span>
              </div>

              <p className="text-base font-semibold text-white">{t.question_text}</p>

              <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4">
                <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
                  Your Answer
                </p>
                <p className="text-sm text-white">{t.answer_text || "(Skipped)"}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 p-3">
                  <p className="font-semibold text-emerald-300 mb-1">Correct Concepts</p>
                  <p className="text-white">{(t.correct_concepts || []).join(", ") || "—"}</p>
                </div>
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 p-3">
                  <p className="font-semibold text-amber-300 mb-1">Missing Concepts</p>
                  <p className="text-white">{(t.missing_concepts || []).join(", ") || "None"}</p>
                </div>
                <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 p-3">
                  <p className="font-semibold text-rose-300 mb-1">Inaccuracies</p>
                  <p className="text-white">{(t.incorrect_info || []).join(", ") || "None detected"}</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#F6A33B]/10 border border-[#F6A33B]/25 p-4 space-y-2 text-xs sm:text-sm">
                <p className="font-semibold text-[#F6A33B]">Improved Model Answer</p>
                <p className="text-white leading-relaxed">{t.improved_sample_answer}</p>
                <p className="text-[#9CA3AF] pt-1">
                  <strong className="text-white">Coach Note:</strong> {t.explanation}{" "}
                  {t.suggested_next_topic && (
                    <span className="text-[#F6A33B]">· Next topic: {t.suggested_next_topic}</span>
                  )}
                </p>
              </div>
            </div>
          ))}
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
