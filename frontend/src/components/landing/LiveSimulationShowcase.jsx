import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  CheckCircle2,
  Cpu,
  FileSearch,
  Mic,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const SIM_STAGES = [
  {
    id: "resume",
    badge: "STAGE 01 · RESUME INTELLIGENCE",
    title: "Parsing PDF/DOCX & Extracting Project Graph",
    aiPrompt:
      "Detected FastAPI, PostgreSQL, React & IoT ESP32 project. Generating tailored technical deep-dive...",
    candidateText: "Candidate uploaded Aarav_Resume.pdf — 14 verified skills extracted.",
    difficulty: "MEDIUM",
    scores: [
      { label: "Technical (35%)", val: 88, color: "#9D8CFF" },
      { label: "Relevance (25%)", val: 92, color: "#9D8CFF" },
      { label: "Completeness (20%)", val: 84, color: "#9D8CFF" },
      { label: "Clarity (10%)", val: 90, color: "#9D8CFF" },
      { label: "Problem-Solving (10%)", val: 86, color: "#9D8CFF" },
    ],
    concepts: ["FastAPI Async", "PostgreSQL Indexing", "React Hooks"],
    missing: ["Redis Caching"],
  },
  {
    id: "voice",
    badge: "STAGE 02 · LIVE VOICE INTERVIEW",
    title: "Real-Time Speech Transcription & Adaptive Probing",
    aiPrompt:
      '"How did you prevent N+1 database queries and handle connection pooling in your FastAPI backend?"',
    candidateText:
      '"We used SQLAlchemy eager loading with joinedload() and configured pool_pre_ping with indexed foreign keys..."',
    difficulty: "ADAPTIVE → HARD",
    scores: [
      { label: "Technical (35%)", val: 94, color: "#9D8CFF" },
      { label: "Relevance (25%)", val: 95, color: "#9D8CFF" },
      { label: "Completeness (20%)", val: 87, color: "#9D8CFF" },
      { label: "Clarity (10%)", val: 91, color: "#9D8CFF" },
      { label: "Problem-Solving (10%)", val: 93, color: "#9D8CFF" },
    ],
    concepts: ["Eager Loading", "Connection Pool", "Foreign Key Index"],
    missing: ["EXPLAIN ANALYZE metrics"],
  },
  {
    id: "followup",
    badge: "STAGE 03 · CONTEXTUAL FOLLOW-UP",
    title: "AI Evaluates & Raises Difficulty Dynamically",
    aiPrompt:
      '"Strong answer (92.3%). Follow-up: What happens if a composite index (user_id, created_at) is queried by created_at alone?"',
    candidateText:
      '"Due to the leftmost prefix rule in B-Trees, Postgres skips the composite index unless created_at has its own index..."',
    difficulty: "HARD (BAR-RAISER)",
    scores: [
      { label: "Technical (35%)", val: 96, color: "#9D8CFF" },
      { label: "Relevance (25%)", val: 94, color: "#9D8CFF" },
      { label: "Completeness (20%)", val: 90, color: "#9D8CFF" },
      { label: "Clarity (10%)", val: 92, color: "#9D8CFF" },
      { label: "Problem-Solving (10%)", val: 95, color: "#9D8CFF" },
    ],
    concepts: ["B-Tree Leftmost Prefix", "Composite Index Scan"],
    missing: ["BRIN vs B-Tree tradeoff"],
  },
  {
    id: "report",
    badge: "STAGE 04 · REPORT & 7-DAY ROADMAP",
    title: "Precision Rubric Report, PDF Export & Daily Coaching Plan",
    aiPrompt:
      'Readiness Verdict: "PLACEMENT READY" (93.8/100) · Auto-generated 7-day SQL & System Design drill schedule.',
    candidateText:
      "PDF Performance Report ready · Campus Placement Cell analytics updated securely.",
    difficulty: "COMPLETED",
    scores: [
      { label: "Technical (35%)", val: 93, color: "#9D8CFF" },
      { label: "Relevance (25%)", val: 94, color: "#9D8CFF" },
      { label: "Completeness (20%)", val: 89, color: "#9D8CFF" },
      { label: "Clarity (10%)", val: 91, color: "#9D8CFF" },
      { label: "Problem-Solving (10%)", val: 92, color: "#9D8CFF" },
    ],
    concepts: ["Strong Systems Mindset", "Clear STAR Structure"],
    missing: ["Day 1 Task: Query Plan Tuning"],
  },
];

export default function LiveSimulationShowcase() {
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [waveTick, setWaveTick] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const iv = setInterval(() => {
      setStepIndex((i) => (i + 1) % SIM_STAGES.length);
    }, 4200);
    return () => clearInterval(iv);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const w = setInterval(() => setWaveTick((t) => t + 1), 110);
    return () => clearInterval(w);
  }, [playing]);

  const active = SIM_STAGES[stepIndex];

  return (
    <section
      id="live-simulation"
      className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-20 border-t border-white/[0.08]"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-[0.22em] text-[#F6A33B] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            INTERACTIVE PLATFORM SIMULATION PREVIEW
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-2">
            Watch How PLACEMENT AI Coaches in Real Time
          </h2>
          <p className="text-[#9CA3AF] mt-2 text-sm sm:text-base max-w-2xl">
            Simulated walkthrough of our real backend pipeline—from PDF/DOCX extraction to voice
            transcription, 5-axis rubric scoring, and adaptive follow-up questions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          className="btn-secondary text-xs px-4 py-2"
        >
          {playing ? <Pause className="w-3.5 h-3.5 text-[#F6A33B]" /> : <Play className="w-3.5 h-3.5 text-[#F6A33B]" />}
          {playing ? "Pause Simulation" : "Play Simulation"}
        </button>
      </div>

      {/* Stage Stepper Pills */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        {SIM_STAGES.map((st, idx) => {
          const isCur = idx === stepIndex;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStepIndex(idx)}
              className={`text-left p-4 rounded-2xl border transition-all relative overflow-hidden ${
                isCur
                  ? "bg-[#F6A33B] text-[#16191E] border-[#F6A33B] shadow-glow"
                  : "glass-card border-white/10 hover:border-[#F6A33B]/40"
              }`}
            >
              <p className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isCur ? "text-[#16191E]/80" : "text-[#F6A33B]"}`}>
                Step 0{idx + 1}
              </p>
              <p className={`text-sm font-bold mt-1 line-clamp-1 ${isCur ? "text-[#16191E]" : "text-white"}`}>{st.title}</p>
              {isCur && playing && (
                <motion.div
                  key={`bar-${stepIndex}`}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 4.1, ease: "linear" }}
                  style={{ transformOrigin: "left" }}
                  className="absolute bottom-0 left-0 right-0 h-1 bg-[#16191E]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Animated Simulation Console */}
      <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#F6A33B]/25 relative overflow-hidden">
        <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#9D8CFF]/15 blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Simulated Live Conversation + Animated Voice Wave */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-mono px-3 py-1 rounded-full bg-[#F6A33B]/15 text-[#F6A33B] border border-[#F6A33B]/30">
                <span className="w-2 h-2 rounded-full bg-[#F6A33B] animate-ping" />
                {active.badge}
              </span>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-[#9D8CFF]/20 text-[#C4B5FD] border border-[#9D8CFF]/35">
                DIFFICULTY: {active.difficulty}
              </span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={active.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.32 }}
                className="space-y-4"
              >
                <div className="rounded-2xl bg-[#1B1F25] text-white border border-[#F6A33B]/30 p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#F6A33B] mb-2">
                    <Brain className="w-4 h-4" />
                    AI INTERVIEWER ENGINE
                  </div>
                  <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
                    {active.aiPrompt}
                  </p>
                </div>

                <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#9D8CFF]">
                      <Mic className="w-4 h-4 text-[#F6A33B]" />
                      CANDIDATE LIVE STREAM
                    </span>
                    <div className="flex items-end gap-0.5 h-5">
                      {Array.from({ length: 16 }).map((_, i) => {
                        const h = 4 + Math.round((Math.sin(waveTick * 0.5 + i * 0.9) * 0.5 + 0.5) * 14);
                        return (
                          <span
                            key={i}
                            className={`w-1 rounded-full transition-all duration-100 ${i % 2 === 0 ? "bg-[#F6A33B]" : "bg-[#9D8CFF]"}`}
                            style={{ height: `${h}px` }}
                          />
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-sm text-[#D1D5DB] leading-relaxed">{active.candidateText}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {active.concepts.map((c) => (
                    <span
                      key={c}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-[#F6A33B]/15 text-[#F6A33B] border border-[#F6A33B]/35"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {c}
                    </span>
                  ))}
                  {active.missing.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-[#9D8CFF]/15 text-[#C4B5FD] border border-[#9D8CFF]/35"
                    >
                      <FileSearch className="w-3.5 h-3.5" />+ {m}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Right: Animated 5-Axis Rubric Meter */}
          <div className="lg:col-span-5 rounded-2xl p-6 space-y-4 bg-[#1B1F25]/90 border border-white/10">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#F6A33B]" />
                <span className="text-xs font-bold uppercase tracking-wider text-white">
                  5-Axis Evaluation Engine
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F6A33B]">
                <TrendingUp className="w-3.5 h-3.5" />
                Live Telemetry
              </span>
            </div>

            <div className="space-y-3.5 pt-1">
              {active.scores.map((sc, i) => (
                <div key={sc.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#9CA3AF]">{sc.label}</span>
                    <span className="font-mono font-bold text-white">{sc.val}/100</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${sc.val}%` }}
                      transition={{ duration: 0.65, ease: "easeOut" }}
                      className="h-full rounded-full"
                      style={{
                        background:
                          i % 2 === 0
                            ? "linear-gradient(90deg, #F6A33B, #FBBF5B)"
                            : "linear-gradient(90deg, #9D8CFF, #F6A33B)",
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
