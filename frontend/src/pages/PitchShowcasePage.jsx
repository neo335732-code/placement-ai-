import { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Brain,
  CheckCircle2,
  Code2,
  FileText,
  GraduationCap,
  HelpCircle,
  Languages,
  Mic,
  Play,
  Sparkles,
  UserCheck,
} from "lucide-react";
import BrandLogo from "../components/ui/BrandLogo";
import { Link } from "../utils/router";

const CONTENT = {
  en: {
    badge: "SRIT HACKATHON · JUDGE EXPLAINER VIEW",
    heroTitle: "Why We Built PLACEMENT AI — Explained Simply",
    heroSub:
      "A clear walkthrough of the Problem Statement, our Real-AI Solution, and how every module works in plain everyday English.",
    toggleLabel: "Switch to Tanglish",
    probTitle: "1. The Real Problem Today",
    probPoints: [
      {
        head: "Same Generic Questions for Everyone",
        body: "Students memorize common PDFs and fixed MCQs. Nobody asks questions based on THEIR own resume, projects, or internships.",
      },
      {
        head: "No Honest Feedback on Speaking & Depth",
        body: "Even after practicing, students don't know whether their technical answer was accurate, incomplete, or poorly explained.",
      },
      {
        head: "Fear of Cross-Questions (Follow-Ups)",
        body: "Real HR & Tech interviewers ask follow-up questions based on what you just said. Normal quiz websites cannot do this.",
      },
      {
        head: "College Placement Cells Work Blind",
        body: "Placement officers have no live dashboard showing which students or departments are weak before companies visit campus.",
      },
    ],
    solTitle: "2. Our Solution: PLACEMENT AI",
    solPoints: [
      {
        head: "Cinematic 3D Campus Drone Opening",
        body: "Opens above atmospheric 3D clouds, glides smoothly through a modern glass campus and main atrium entrance, and greets students at the PLACEMENT AI welcome hall with Skip & Reduced-Motion accessibility.",
      },
      {
        head: "Reads Student Resume (PDF & Word)",
        body: "Extracts skills, languages, projects, and education automatically, then generates personalized technical & project questions.",
      },
      {
        head: "Realistic 3D Human Interview Studio",
        body: "Students talk to an animated corporate human interviewer (HR, Technical, Strict, Friendly) with voice listening, blinking, nodding & lip-sync.",
      },
      {
        head: "5-Metric Score + PDF Report + 7-Day Plan",
        body: "Evaluates Technical Accuracy (35%), Relevance (25%), Completeness (20%), Clarity (10%), and Problem-Solving (10%), then exports a PDF report and daily study plan.",
      },
    ],
    flowTitle: "3. How It Works (Step-by-Step)",
    steps: [
      { num: "01", title: "Drone Fly-Through Entry", desc: "Descend from 3D clouds into the campus atrium and press Continue to enter.", icon: Sparkles },
      { num: "02", title: "Upload Resume & Role", desc: "Upload PDF/DOCX resume + pick from 10+ job roles or paste a JD.", icon: FileText },
      { num: "03", title: "Talk to Human AI", desc: "Speak or type in the video-call studio; AI listens & asks follow-ups.", icon: UserCheck },
      { num: "04", title: "Get Score & 7-Day Plan", desc: "Download PDF report, practice coding sandbox & track daily tasks.", icon: Award },
    ],
    howTitle: "4. How We Built It (Simple Tech Summary)",
    techCards: [
      { title: "Frontend (Visuals & Voice)", items: ["React + Tailwind CSS dark glass UI", "Three.js Drone Campus Intro & Human Interviewer", "Web Audio VAD + Speech-to-Text / TTS"] },
      { title: "Backend & AI Brain", items: ["Python FastAPI + Argon2id JWT Security", "PyMuPDF + python-docx Resume Reader", "Gemini / OpenAI JSON Engine + Piston/Judge0 Sandbox"] },
      { title: "Database & Campus Portals", items: ["PostgreSQL + SQLAlchemy ORM (SQLite local fallback)", "18 Connected Pages (Student, Officer, Admin)", "Department Skill-Gap Charts & Campaigns"] },
    ],
    qaTitle: "5. Quick Answers for Judges",
    qas: [
      {
        q: "How is this different from ChatGPT?",
        a: "ChatGPT is just a plain chat box. PLACEMENT AI parses real PDF/DOCX resumes, conducts a 3D video-call voice interview with 4 personalities, scores strictly on 5 weighted metrics, exports PDF reports, runs sandboxed coding tests (Python/Java/JS/C), and gives College Placement Officers batch analytics.",
      },
      {
        q: "Is microphone / camera data safe?",
        a: "Yes. Voice activity runs locally in browser memory during interviews—no landing-page mic permission is ever required, audio is never saved without consent, camera preview stays strictly local, and text entry always works.",
      },
      {
        q: "What if no external avatar or LLM key is configured?",
        a: "We built a transparent provider abstraction (Tavus, D-ID, HeyGen + Gemini/OpenAI). When external keys are missing, the system clearly indicates fallback/demo preview mode and uses our articulated 3D human rig instead of faking AI results.",
      },
    ],
  },
  tanglish: {
    badge: "SRIT HACKATHON · TANGLISH JUDGE EXPLAINER",
    heroTitle: "Namma PLACEMENT AI Enna Pannum? — Simple Tanglish Explanation",
    heroSub:
      "Problem statement enna, namma solution eppadi work aagudhu, idha eppadi implement pannirukkom nu judges-ku romba clear-aa & simple-aa kaata indha page.",
    toggleLabel: "Switch to Simple English",
    probTitle: "1. Ippo Irukkura Periya Problem Enna?",
    probPoints: [
      {
        head: "Ellarum Ore Common PDF Dhaan Padikkiranga",
        body: "Students placement-ku prepare pannumbothu common website questions mattum padikkiranga. Avanga own resume-la irukkura projects, skills pathi yarume question kekka maatanga.",
      },
      {
        head: "Answer Correct-aa Illaiya nu Feedback Illai",
        body: "Oru student answer sonnaalum, adhula technical accuracy evlo %, enna points miss aachu, eppadi better-aa pesalam nu yaarum solli thara maatanga.",
      },
      {
        head: "Cross-Question (Follow-Up) Fear",
        body: "Real interview-la HR or Tech panel namma sonna answer-la irundhe next question keppanga. Normal MCQ quiz websites idha panna mudiyadhu.",
      },
      {
        head: "Placement Officer-ku Student Status Theriyadhu",
        body: "Company campus-ku varradhuku munnadi, endha department students endha skill-la weak-aa irukkanga nu Placement Cell-ku clear analytics irukkadhu.",
      },
    ],
    solTitle: "2. Namma Solution: PLACEMENT AI",
    solPoints: [
      {
        head: "Cinematic 3D Campus Drone Intro",
        body: "Website open pannumbothu mic permission edhuvum kekama, clouds melirundhu drone fly-through aagi modern glass campus & PLACEMENT AI atrium-kulla enter aagum (Continue & Skip Intro ready).",
      },
      {
        head: "Student Resume Read Panni Question Kekum",
        body: "PDF illa Word (.docx) resume upload panna, Python backend adhula irukkura skills, languages, projects ellam eduthu, adhu base panni personal questions ready pannum.",
      },
      {
        head: "Live 3D Human Interviewer (Video Call Feel)",
        body: "Male/Female HR & Technical interviewers (4 profiles) irukkanga. Eye blink, head nod, hand gesture, lip-sync oda namma pesuradha kettutu natural-aa cross-question keppanga!",
      },
      {
        head: "5 Criteria Mark + PDF Report + 7-Day Plan",
        body: "Technical (35%), Relevance (25%), Completeness (20%), Clarity (10%), Problem-Solving (10%) nu mark pottu, downloadable PDF report & 7-day study checklist tharum.",
      },
    ],
    flowTitle: "3. App Eppadi Work Aagudhu? (4 Simple Steps)",
    steps: [
      { num: "01", title: "3D Drone Welcome", desc: "Clouds-la irundhu campus entrance moolama fly aagi Continue click pannalam.", icon: Sparkles },
      { num: "02", title: "Resume & Role Select", desc: "Resume PDF/DOCX upload panni, 10+ IT roles & company track choose pannalam.", icon: FileText },
      { num: "03", title: "Human AI Kooda Pesunga", desc: "Mic-la voice-aa illa text-aa answer sollalam; AI interrupt detect panni follow-up kekkum.", icon: UserCheck },
      { num: "04", title: "Report & Coding Practice", desc: "PDF report download, Python/Java/JS/C coding test & 7-day daily tasks follow pannalam.", icon: Award },
    ],
    howTitle: "4. Idha Eppadi Implement Pannirukkom?",
    techCards: [
      { title: "Frontend (UI, 3D & Voice)", items: ["React + Tailwind CSS modern dark theme", "Three.js Drone Campus Intro + Human Avatar", "Browser Web Audio VAD & Speech STT/TTS"] },
      { title: "Backend & AI Engine", items: ["Python FastAPI + Argon2id JWT Login Security", "PyMuPDF + python-docx real Resume Parser", "Gemini / OpenAI JSON Brain + Piston/Judge0 Code Sandbox"] },
      { title: "Database & College Control", items: ["PostgreSQL + SQLAlchemy (local SQLite ready)", "18 Pages: Student, Placement Officer & Admin", "Campus skill-gap graphs & drive campaigns"] },
    ],
    qaTitle: "5. Judges Kekura Common Questions & Answers",
    qas: [
      {
        q: "Idhu normal ChatGPT maari illaiya? Enna extra irukku?",
        a: "ChatGPT verum text chat box mattum dhaan. PLACEMENT AI-la real PDF/DOCX resume parser, 3D human voice video-call studio, 5-axis exact weighted scoring, PDF report generator, 7-day study planner, isolated coding sandbox (Py/Java/JS/C), and Placement Officer campus dashboard ellame ore platform-la irukku.",
      },
      {
        q: "Mic & Camera use pannumbothu privacy safe-aa?",
        a: "100% safe Sir/Ma'am. Website open pannumbothu endha mic permission-um kekkadhu; interview room-la mattum opt-in mic/camera use aagum, browser memory-la dhaan run aagum—server-ku save aagadhu.",
      },
      {
        q: "Coding interview-la student code server-a hack panna mudiyuma?",
        a: "Mudiyaadhu! Student submit panra Python, Java, C, JS code-a namma FastAPI server-la direct-aa run panna maatom—isolated external sandbox (Piston / Judge0) moolama mattum dhaan test cases execute pannuvom.",
      },
    ],
  },
};

export default function PitchShowcasePage() {
  const [lang, setLang] = useState("tanglish");
  const c = CONTENT[lang];

  return (
    <div className="min-h-screen bg-[#16191E] text-white relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid opacity-75 pointer-events-none" />
      <div className="fixed -top-44 left-1/4 w-[520px] h-[520px] bg-[#F6A33B]/8 rounded-full blur-[150px] pointer-events-none" />
      <div className="fixed bottom-0 right-1/4 w-[500px] h-[500px] bg-[#9D8CFF]/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#16191E]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Link to="/">
            <BrandLogo />
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setLang((l) => (l === "tanglish" ? "en" : "tanglish"))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F6A33B]/15 border border-[#F6A33B]/40 text-xs sm:text-sm font-bold text-[#F6A33B] hover:bg-[#F6A33B] hover:text-[#16191E] transition-all"
            >
              <Languages className="w-4 h-4" />
              {c.toggleLabel}
            </button>

            <Link to="/interview/live" className="btn-secondary text-xs sm:text-sm px-4 py-2">
              <Mic className="w-4 h-4 text-[#F6A33B]" />
              Live Human Studio
            </Link>

            <Link to="/" className="btn-primary text-xs sm:text-sm px-4 py-2">
              <Play className="w-4 h-4 fill-current" />
              Open Full Platform
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 py-12 space-y-14">
        {/* Hero Banner */}
        <motion.section
          key={lang}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center space-y-4 max-w-3xl mx-auto"
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2A2219] border border-[#F6A33B]/30 text-xs font-mono font-bold text-[#F6A33B]">
            <Sparkles className="w-3.5 h-3.5" />
            {c.badge}
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            {c.heroTitle}
          </h1>
          <p className="text-sm sm:text-lg text-[#9CA3AF] leading-relaxed">{c.heroSub}</p>
        </motion.section>

        {/* Problem vs Solution Side-by-Side */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-rose-500/30 space-y-5">
            <h2 className="text-xl font-bold text-rose-300 flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5" />
              {c.probTitle}
            </h2>
            <div className="space-y-4">
              {c.probPoints.map((pt, i) => (
                <div key={i} className="rounded-2xl bg-[#1B1F25] border border-white/10 p-4">
                  <p className="text-sm font-bold text-white">{pt.head}</p>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1 leading-relaxed">{pt.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-3xl p-6 sm:p-8 border border-[#F6A33B]/35 space-y-5 shadow-glow">
            <h2 className="text-xl font-bold text-[#F6A33B] flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-[#F6A33B]" />
              {c.solTitle}
            </h2>
            <div className="space-y-4">
              {c.solPoints.map((pt, i) => (
                <div key={i} className="rounded-2xl bg-[#F6A33B]/8 border border-[#F6A33B]/25 p-4">
                  <p className="text-sm font-bold text-white">{pt.head}</p>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] mt-1 leading-relaxed">{pt.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4-Step Flow */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white text-center">{c.flowTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {c.steps.map((st) => {
              const Icon = st.icon;
              return (
                <div key={st.num} className="glass-card-hover rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-extrabold font-mono text-gradient-accent">{st.num}</span>
                    <Icon className="w-5 h-5 text-[#F6A33B]" />
                  </div>
                  <h3 className="text-base font-bold text-white">{st.title}</h3>
                  <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Simple Architecture Cards */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white text-center">{c.howTitle}</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {c.techCards.map((tc, i) => {
              const icons = [Brain, Code2, GraduationCap];
              const Icon = icons[i] || Brain;
              return (
                <div key={tc.title} className="glass-card-hover rounded-2xl p-6 space-y-3 border border-white/10">
                  <div className="flex items-center gap-2.5 text-[#F6A33B] font-bold text-base">
                    <Icon className="w-5 h-5" />
                    <span className="text-white">{tc.title}</span>
                  </div>
                  <ul className="space-y-2 text-xs sm:text-sm text-[#9CA3AF]">
                    {tc.items.map((it) => (
                      <li key={it} className="flex items-start gap-2">
                        <span className="text-[#F6A33B] font-bold">•</span>
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* Judge Q&A */}
        <section className="glass-card rounded-3xl p-6 sm:p-8 border border-[#9D8CFF]/35 space-y-5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#F6A33B]" />
            {c.qaTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {c.qas.map((qa, idx) => (
              <div key={idx} className="rounded-2xl bg-[#1B1F25] border border-white/10 p-5 space-y-2">
                <p className="text-sm font-bold text-[#F6A33B]">{qa.q}</p>
                <p className="text-xs sm:text-sm text-[#9CA3AF] leading-relaxed">{qa.a}</p>
              </div>
            ))}
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-center gap-4">
            <Link to="/" className="btn-primary px-6 py-3">
              Demo 1: Cinematic Drone Intro
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/interview/live" className="btn-secondary px-6 py-3">
              Demo 2: Live 3D Human Interviewer
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
