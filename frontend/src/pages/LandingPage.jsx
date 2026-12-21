import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Code2,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  FileSearch,
  GraduationCap,
  Mic,
  Play,
  ShieldCheck,
  Target,
  Users,
  Waves,
} from "lucide-react";
import { Link } from "../utils/router";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/ui/BrandLogo";
import AIOrb3D from "../components/interview/AIOrb3D";
import DroneCampusIntro from "../components/landing/DroneCampusIntro";
import LiveSimulationShowcase from "../components/landing/LiveSimulationShowcase";

const FEATURE_CARDS = [
  {
    icon: FileSearch,
    title: "Resume Intelligence",
    desc: "Real PDF & DOCX parsing extracts projects, stacks, and generates tailored deep-dive questions.",
    tag: "PyMuPDF + LLM",
  },
  {
    icon: Brain,
    title: "Live AI Interviews",
    desc: "Adaptive HR, Technical, Behavioural, and Coding sessions that probe deeper based on your answers.",
    tag: "Adaptive Context",
  },
  {
    icon: Mic,
    title: "Voice Conversations",
    desc: "Speak naturally with real-time browser speech transcription, waveform telemetry, and AI voice replies.",
    tag: "Web Speech + TTS",
  },
  {
    icon: Cpu,
    title: "Technical Evaluation",
    desc: "Precision scoring across Accuracy (35%), Relevance (25%), Completeness (20%), Clarity & Logic.",
    tag: "5-Metric Rubric",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    desc: "Interactive radar graphs, skill-gap heatmaps, sample improved answers, and PDF reports.",
    tag: "Recharts + PDF",
  },
  {
    icon: Target,
    title: "Personalised Learning",
    desc: "Automated 7-day improvement roadmaps with daily checklists and company-specific prep.",
    tag: "AI Coach",
  },
];

const TRACK_TILES = [
  { icon: Users, title: "HR\nRound", tone: "tile-pink" },
  { icon: Code2, title: "Technical\nRound", tone: "tile-orange" },
  { icon: Mic, title: "Voice\nInterview", tone: "tile-cyan" },
  { icon: FileSearch, title: "Resume\nDeep-Dive", tone: "tile-purple" },
];

const WORKFLOW_STEPS = [
  {
    num: "01",
    title: "Upload Resume & Target Role",
    desc: "Upload your PDF/DOCX resume, choose from 10+ engineering tracks or add a custom JD & target company.",
  },
  {
    num: "02",
    title: "Enter Live AI Interview Room",
    desc: "Interact via voice or text with our 3D AI interviewer as difficulty adapts dynamically to every response.",
  },
  {
    num: "03",
    title: "Receive Precision Breakdown",
    desc: "Inspect missing concepts, factual corrections, ideal answers, and download your executive PDF report.",
  },
  {
    num: "04",
    title: "Execute Your 7-Day Plan",
    desc: "Close skill gaps with AI-curated daily drills, sandboxed coding practice, and company-pattern prep.",
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [entered, setEntered] = useState(() => sessionStorage.getItem("drone_intro_entered") === "1");

  const handleEntered = () => {
    sessionStorage.setItem("drone_intro_entered", "1");
    setEntered(true);
  };

  const replayIntro = () => {
    sessionStorage.removeItem("drone_intro_entered");
    setEntered(false);
  };

  return (
    <div className="min-h-screen text-white relative overflow-hidden">
      {!entered && <DroneCampusIntro onEntered={handleEntered} />}

      {/* Subtle architectural grid & ambient lime/violet aura animations */}
      <div className="fixed inset-0 cyber-grid opacity-60 pointer-events-none" />
      <motion.div
        animate={{ opacity: [0.45, 0.72, 0.45], scale: [1, 1.07, 1] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="fixed -top-48 -left-40 w-[560px] h-[560px] rounded-full bg-[#F6A33B]/[0.05] blur-[150px] pointer-events-none"
      />
      <motion.div
        animate={{ opacity: [0.4, 0.65, 0.4], scale: [1.05, 0.96, 1.05] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        className="fixed top-1/4 -right-40 w-[560px] h-[560px] rounded-full bg-[#9D8CFF]/[0.06] blur-[150px] pointer-events-none"
      />

      {/* Navigation Bar */}
      <motion.header
        initial={{ y: -24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.45, delay: 0.08 }}
        className="sticky top-0 z-40 bg-[#1C2026]/70 backdrop-blur-xl"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 flex items-center justify-between gap-4">
          <Link to="/">
            <BrandLogo />
          </Link>

          <nav className="hidden lg:flex items-center gap-10 text-[15px] text-white/75">
            <a href="#home" className="font-semibold text-white">
              Home
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </a>
            <a href="#for-colleges" className="hover:text-white transition-colors">
              For Colleges
            </a>
            <Link to="/pitch" className="hover:text-white transition-colors">
              Pitch
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={replayIntro}
              title="Replay Drone Intro"
              aria-label="Replay Drone Intro"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-full bg-white/[0.05] text-white/70 hover:text-[#F6A33B] hover:bg-white/[0.08] transition-all"
            >
              <Compass className="w-4 h-4" />
            </button>
            {user ? (
              <Link to="/dashboard" className="btn-primary px-7 py-3 text-[15px]">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="hidden sm:inline text-[15px] text-white/75 hover:text-white px-2">
                  Login
                </Link>
                <Link to="/register" className="btn-primary px-7 py-3 text-[15px]">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <section id="home" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pt-10 sm:pt-16 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6 space-y-8"
          >
            <h1 className="font-display text-[42px] sm:text-[64px] font-bold tracking-tight leading-[1.12] text-white">
              Practice Smarter, <br className="hidden sm:block" />
              Interview Better &amp; <br className="hidden sm:block" />
              <span className="text-[#9D8CFF]">Get Placed.</span>
            </h1>

            <p className="text-[15px] text-white/60 max-w-md leading-relaxed">
              Answer role-specific questions with a 3D AI interviewer, get instant 5-axis rubric
              feedback and body-language analytics, and master every placement round.
            </p>

            <div className="flex flex-wrap items-center gap-x-12 gap-y-6 pt-1">
              <Link
                to={user ? "/interview/setup" : "/register"}
                className="btn-primary px-12 py-4 text-base"
              >
                Start a session
              </Link>
              {[
                { val: "5", plus: "Axis", sub: "AI Rubric Scoring" },
                { val: "10", plus: "+", sub: "Engineering Roles" },
              ].map((stat) => (
                <div key={stat.sub}>
                  <p className="text-4xl font-bold text-white leading-none">
                    {stat.val}
                    <span className="text-xl font-semibold ml-0.5">{stat.plus}</span>
                  </p>
                  <p className="text-[13px] text-white/55 mt-2">{stat.sub}</p>
                </div>
              ))}
            </div>
            <a href="#live-simulation" className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-[#F6A33B] transition-colors">
              <Play className="w-3.5 h-3.5 fill-current" />
              See how it works
            </a>
          </motion.div>

          {/* Right-side showcase: rounded panel, orange disc and floating stat cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.15 }}
            className="lg:col-span-6 relative flex justify-center lg:justify-end"
          >
            <div className="relative w-full max-w-[540px] aspect-square">
              {/* Panel with concentric rings */}
              <div className="absolute inset-[6%_0_0_10%] rounded-[56px] bg-[#252A31] overflow-hidden shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)]">
                <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full" aria-hidden="true">
                  {[150, 185, 220, 255].map((r) => (
                    <circle key={r} cx="235" cy="215" r={r} fill="none" stroke="#14171B" strokeWidth="3" />
                  ))}
                </svg>
              </div>

              {/* Orange disc with the AI interviewer */}
              <div className="absolute left-[24%] top-[16%] w-[66%] aspect-square rounded-full bg-gradient-to-br from-[#FBC46E] via-[#F6A33B] to-[#E07A12] shadow-[0_30px_70px_-20px_rgba(246,163,59,0.55)] flex items-center justify-center overflow-hidden">
                <div className="scale-[0.95]">
                  <AIOrb3D state="speaking" amplitude={0.22} size={320} />
                </div>
              </div>

              {/* Decorative orange dots */}
              <span className="absolute right-[1%] top-[3%] w-3 h-3 rounded-full bg-[#F6A33B]" />
              <span className="absolute right-[6%] top-[8%] w-6 h-6 rounded-full bg-gradient-to-br from-[#FBC46E] to-[#E07A12] animate-float-slow" />
              <span className="absolute right-[13%] top-[14%] w-8 h-8 rounded-full bg-gradient-to-br from-[#FBC46E] to-[#E07A12]" />

              {/* Floating stat card */}
              <motion.div
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.45 }}
                className="absolute left-0 top-[18%] rounded-xl bg-[#2A2F37]/95 backdrop-blur px-5 py-3.5 flex items-center gap-3 shadow-[0_20px_40px_-18px_rgba(0,0,0,0.8)]"
              >
                <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center">
                  <GraduationCap className="w-4 h-4 text-[#F2557F]" />
                </span>
                <div>
                  <p className="text-lg font-semibold text-white leading-none">Live</p>
                  <p className="text-[11px] text-white/70 mt-1">Adaptive AI Interviews</p>
                </div>
              </motion.div>

              {/* Floating score chart card */}
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="absolute left-0 bottom-[4%] w-[44%] rounded-xl bg-[#2A2F37]/95 backdrop-blur p-4 shadow-[0_24px_48px_-18px_rgba(0,0,0,0.85)]"
              >
                <p className="text-sm font-semibold text-white text-center">Rubric Scores</p>
                <div className="relative mt-3 h-24 flex items-end justify-between gap-2 pl-6 border-t border-dashed border-white/15">
                  <div className="absolute left-0 inset-y-0 flex flex-col justify-around text-[8px] text-white/45">
                    <span>100</span>
                    <span>50</span>
                    <span>0</span>
                  </div>
                  {[
                    { h: 48, c: "bg-[#E5E7EB]" },
                    { h: 70, c: "bg-[#F2557F]" },
                    { h: 55, c: "bg-[#E5E7EB]" },
                    { h: 35, c: "bg-[#2BB8E3]" },
                    { h: 80, c: "bg-[#F6A33B]" },
                    { h: 98, c: "bg-[#8160F2]" },
                  ].map((bar, idx) => (
                    <motion.span
                      key={idx}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.8 + idx * 0.08, duration: 0.5 }}
                      style={{ height: `${bar.h}%`, transformOrigin: "bottom" }}
                      className={`w-2.5 rounded-full ${bar.c}`}
                    />
                  ))}
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interview tracks — coloured tiles */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 pb-24">
        <h2 className="font-display text-2xl sm:text-[32px] font-semibold text-white leading-snug mb-8">
          Practice Top Essential <br />
          Interview Rounds
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-5 sm:gap-7 items-center">
          {TRACK_TILES.map((tile, i) => {
            const Icon = tile.icon;
            return (
              <motion.div
                key={tile.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, delay: i * 0.07 }}
                whileHover={{ y: -6 }}
              >
                <Link
                  to={user ? "/interview/setup" : "/register"}
                  className={`${tile.tone} rounded-[28px] p-6 sm:p-7 aspect-[1.05] flex flex-col justify-between text-white`}
                >
                  <Icon className="w-10 h-10" strokeWidth={2.2} />
                  <div>
                    <p className="text-lg sm:text-[22px] font-semibold leading-tight whitespace-pre-line">
                      {tile.title}
                    </p>
                    <span className="block h-px bg-white/50 mt-3 w-4/5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
          <Link
            to={user ? "/job-roles" : "/register"}
            className="col-span-2 lg:col-span-1 flex flex-col items-center gap-4 group"
          >
            <span className="w-[72px] h-[72px] rounded-full bg-gradient-to-b from-[#FBBF5B] to-[#EC8A22] shadow-[0_16px_32px_-10px_rgba(246,163,59,0.7)] flex items-center justify-center transition-transform group-hover:scale-105">
              <ArrowRight className="w-7 h-7 text-white" strokeWidth={1.8} />
            </span>
            <span className="text-white font-medium">Browse All</span>
          </Link>
        </div>
      </section>

      {/* Feature Preview Grid */}
      <section id="features" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-20 border-t border-white/[0.08]">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.22em] text-[#F6A33B]">
            Platform Intelligence
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-2">
            Engineered Like an Enterprise AI Lab
          </h2>
          <p className="text-[#9CA3AF] mt-3 text-sm sm:text-base">
            Every workflow connects seamlessly—from PDF/DOCX resume extraction to live voice
            interviews, sandboxed coding, and personalized placement roadmaps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURE_CARDS.map((card, i) => {
            const Icon = card.icon;
            return (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="glass-card-hover rounded-2xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-[#F6A33B]/12 border border-[#F6A33B]/30 text-[#F6A33B]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/10 text-[#9D8CFF]">
                      {card.tag}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{card.title}</h3>
                  <p className="mt-2 text-sm text-[#9CA3AF] leading-relaxed">{card.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <LiveSimulationShowcase />

      <section id="how-it-works" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-20 border-t border-white/[0.08]">
        <div className="mb-12">
          <p className="text-xs font-mono font-bold uppercase tracking-[0.22em] text-[#F6A33B]">
            How It Works
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white mt-2">
            From Resume Upload to Placement Readiness
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((st, idx) => (
            <motion.div
              key={st.num}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: idx * 0.08 }}
              className="glass-card-hover rounded-2xl p-6 relative"
            >
              <span className="text-3xl font-extrabold text-gradient-accent font-mono">
                {st.num}
              </span>
              <h3 className="text-base font-bold text-white mt-3">{st.title}</h3>
              <p className="text-sm text-[#9CA3AF] mt-2 leading-relaxed">{st.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* For Colleges */}
      <section id="for-colleges" className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 py-20 border-t border-white/[0.08]">
        <div className="glass-card rounded-3xl p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border border-[#F6A33B]/25">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F6A33B]/15 border border-[#F6A33B]/35 text-xs font-mono font-semibold text-[#F6A33B]">
              <GraduationCap className="w-4 h-4" />
              FOR COLLEGES &amp; TRAINING CELLS
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              Empower Your Entire Campus Placement Cell
            </h2>
            <p className="text-[#9CA3AF] text-sm sm:text-base leading-relaxed">
              Dedicated Placement Officer and Administrator consoles monitor student participation,
              launch company-specific preparation campaigns, pinpoint department-wide skill gaps,
              and track cohort readiness with strict role-based privacy.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              {[
                "Department skill-gap heatmaps",
                "Targeted placement drive campaigns",
                "Privacy-preserving role access",
                "Audit logs & cohort score reports",
              ].map((pt) => (
                <div key={pt} className="flex items-center gap-2 text-white/90">
                  <CheckCircle2 className="w-4 h-4 text-[#F6A33B] shrink-0" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="rounded-2xl bg-[#1B1F25]/90 border border-white/10 p-5 space-y-3 text-white">
              <div className="flex items-center gap-2 text-xs text-[#9D8CFF] font-mono font-semibold">
                <ShieldCheck className="w-4 h-4 text-[#F6A33B]" />
                BUILT FOR REAL SECURITY &amp; PRIVACY
              </div>
              <p className="text-sm text-[#9CA3AF]">
                Argon2id password hashing, JWT RBAC, explicit opt-in interview microphone consent,
                sandboxed code execution, and transparent AI provider controls.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/register" className="btn-primary text-sm">
                  Create Campus Account
                </Link>
                <Link to="/login" className="btn-secondary text-sm">
                  Officer / Student Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/[0.08] py-8 px-4 sm:px-8 text-center text-xs text-[#9CA3AF]">
        PLACEMENT AI — Smart Campus &amp; Education AI Interview Ecosystem · Built for SRIT Hackathon
      </footer>
    </div>
  );
}
