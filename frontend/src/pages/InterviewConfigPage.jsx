import { useEffect, useState } from "react";
import { Check, Loader2, Mic, Play, Sliders, Sparkles, UserCheck, Video } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useLocation, useNavigate } from "../utils/router";

const DEFAULT_PROFILES = [
  {
    id: "male-hr",
    name: "Vikram Menon",
    role: "Senior HR Director",
    gender: "male",
    specialty: "HR & Leadership (Default)",
    default_personality: "hr",
    attire: "Formal Navy-Blue Tailored Suit & Crisp White Shirt",
    tagline: "Professional Indian corporate HR leader focused on confident communication, values, and project clarity.",
  },
  {
    id: "female-hr",
    name: "Ananya Iyer",
    role: "Lead Campus Talent Partner",
    gender: "female",
    specialty: "HR & Behavioural",
    default_personality: "hr",
    tagline: "Warm, observant HR interviewer focused on communication and culture fit.",
  },
  {
    id: "male-tech",
    name: "Arjun Deshmukh",
    role: "Staff Systems Architect",
    gender: "male",
    specialty: "Technical & System Design",
    default_personality: "technical",
    tagline: "Practical engineering interviewer probing architecture, APIs, and tradeoffs.",
  },
  {
    id: "female-tech",
    name: "Dr. Priya Nair",
    role: "Principal AI & Engineering Lead",
    gender: "female",
    specialty: "Deep Tech & Problem-Solving",
    default_personality: "strict",
    tagline: "Sharp analytical interviewer testing fundamentals and edge cases.",
  },
];

const DEFAULT_PERSONALITIES = [
  { id: "hr", label: "HR Interviewer", description: "Friendly, conversational, explores background & STAR stories." },
  { id: "technical", label: "Technical Interviewer", description: "Serious yet approachable; probes practical technical depth." },
  { id: "strict", label: "Strict Interviewer", description: "Formal, challenging, tests deeper edge-case reasoning." },
  { id: "friendly", label: "Friendly Interviewer", description: "Encouraging, supportive, helps you perform comfortably." },
];

export default function InterviewConfigPage() {
  const { systemStatus } = useAuth();
  const navigate = useNavigate();
  const { search } = useLocation();
  const [resumes, setResumes] = useState([]);
  const [roles, setRoles] = useState([]);
  const [profiles, setProfiles] = useState(DEFAULT_PROFILES);
  const [personalities, setPersonalities] = useState(DEFAULT_PERSONALITIES);
  const [avatarMeta, setAvatarMeta] = useState(null);
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(() => {
    const params = new URLSearchParams(search);
    let draft = {};
    try {
      draft = JSON.parse(sessionStorage.getItem("placement_ai_role_draft") || "{}");
    } catch {}
    return {
      resume_id: params.get("resumeId") || draft.resume_id || "",
      job_role_id: draft.job_role_id || "",
      role_title: params.get("role") || draft.role_title || "Full Stack Developer",
      company_name: params.get("company") || draft.company_name || "",
      job_description: draft.job_description || "",
      selected_skills: draft.selected_skills || ["React", "Python", "SQL", "System Design"],
      experience_level: draft.experience_level || "Fresher / Entry",
      interview_category: draft.interview_category || "mixed",
      difficulty: "adaptive",
      mode: "hybrid",
      interviewer_profile: "male-hr",
      interviewer_personality: "hr",
      target_duration_minutes: 15,
      total_questions: 6,
    };
  });

  useEffect(() => {
    Promise.all([
      api.get("/resumes").catch(() => []),
      api.get("/roles").catch(() => []),
      api.get("/avatars/profiles").catch(() => null),
    ]).then(([resList, roleList, avatarRes]) => {
      setResumes(resList);
      setRoles(roleList);
      if (avatarRes) {
        if (avatarRes.profiles?.length) setProfiles(avatarRes.profiles);
        if (avatarRes.personalities?.length) setPersonalities(avatarRes.personalities);
        setAvatarMeta(avatarRes);
      }
      if (!form.resume_id && resList.length > 0) {
        setForm((f) => ({ ...f, resume_id: resList[0].id }));
      }
    });
  }, []);

  const handleLaunch = async (e) => {
    e.preventDefault();
    if (systemStatus?.static_host_mode) {
      launchSimulationDemo();
      return;
    }
    setError("");
    setLaunching(true);
    try {
      const configured = await api.post("/interviews/configure", {
        ...form,
        resume_id: form.resume_id || null,
        job_role_id: form.job_role_id || null,
        target_duration_minutes: Number(form.target_duration_minutes),
        total_questions: Number(form.total_questions),
      });
      await api.post(`/interviews/${configured.id}/start`, {});
      navigate(`/interview/live/${configured.id}`);
    } catch (err) {
      setError(err.message || "Could not start live AI interview.");
    } finally {
      setLaunching(false);
    }
  };

  const launchSimulationDemo = () => {
    sessionStorage.setItem(
      "placement_ai_sim_config",
      JSON.stringify({
        role_title: form.role_title,
        company_name: form.company_name || "Campus Placement Panel",
        interview_category: form.interview_category,
        mode: form.mode,
        interviewer_profile: form.interviewer_profile,
        interviewer_personality: form.interviewer_personality,
        target_duration_minutes: Number(form.target_duration_minutes),
      })
    );
    navigate("/interview/live?sim=1");
  };

  return (
    <DashboardLayout
      title="Interview Configuration"
      subtitle="Select your human AI interviewer, personality style, resume grounding, and voice settings"
    >
      <PageReveal>
        <form onSubmit={handleLaunch} className="glass-card rounded-3xl p-6 sm:p-8 max-w-5xl mx-auto space-y-6 border border-[#F6A33B]/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-2xl bg-[#F6A33B]/15 border border-[#F6A33B]/30 text-[#F6A33B]">
                <Sliders className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Configure Virtual Human Interview</h2>
                <p className="text-xs text-[#9CA3AF]">
                  Choose your interviewer profile, personality, target role, and hands-free voice mode.
                </p>
              </div>
            </div>
            <div className="text-xs px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 text-[#9CA3AF] inline-flex items-center gap-2">
              <Video className="w-3.5 h-3.5 text-[#F6A33B]" />
              {avatarMeta?.photorealistic_configured
                ? `Photorealistic WebRTC (${avatarMeta.active_provider})`
                : "3D Articulated Human Fallback Active"}
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300 flex flex-wrap items-center justify-between gap-3">
              <span>{error}</span>
              <button
                type="button"
                onClick={launchSimulationDemo}
                className="btn-secondary text-xs px-3.5 py-2 border-[#F6A33B]/35 text-[#F6A33B]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Enter Interactive Human Simulation Preview
              </button>
            </div>
          )}

          {/* 4 Human Interviewer Profile Cards */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-[#F6A33B]" />
              Select Human AI Interviewer
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {profiles.map((prof) => {
                const active = form.interviewer_profile === prof.id;
                return (
                  <button
                    key={prof.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        interviewer_profile: prof.id,
                        interviewer_personality: prof.default_personality || form.interviewer_personality,
                      })
                    }
                    className={`text-left rounded-2xl p-4 border transition-all ${
                      active
                        ? "bg-gradient-to-br from-[#F6A33B]/18 to-[#9D8CFF]/15 border-[#F6A33B] shadow-glow"
                        : "bg-white/[0.04] border-white/10 hover:border-white/15"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.08] text-[#F6A33B]">
                        {prof.specialty}
                      </span>
                      {active && <Check className="w-4 h-4 text-[#F6A33B]" />}
                    </div>
                    <p className="text-sm font-bold text-white">{prof.name}</p>
                    <p className="text-[11px] text-[#F6A33B]">{prof.role}</p>
                    <p className="text-[11px] text-[#9CA3AF] mt-2 leading-relaxed">{prof.tagline}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Personality Modes */}
          <div className="space-y-2.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
              Interviewer Personality Style
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {personalities.map((pers) => {
                const active = form.interviewer_personality === pers.id;
                return (
                  <button
                    key={pers.id}
                    type="button"
                    onClick={() => setForm({ ...form, interviewer_personality: pers.id })}
                    className={`text-left rounded-xl p-3.5 border transition-all ${
                      active
                        ? "bg-[#F6A33B] border-[#F6A33B] text-[#16191E] font-bold"
                        : "bg-white/[0.04] border-white/10 text-[#9CA3AF] hover:text-white"
                    }`}
                  >
                    <p className="text-xs font-bold">{pers.label}</p>
                    <p className="text-[11px] text-[#9CA3AF] mt-1">{pers.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Target Role
              </label>
              <select
                value={form.role_title}
                onChange={(e) => {
                  const found = roles.find((r) => r.title === e.target.value);
                  setForm({
                    ...form,
                    role_title: e.target.value,
                    job_role_id: found?.id || "",
                    selected_skills: found?.required_skills || form.selected_skills,
                  });
                }}
                className="input-field"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.title}>
                    {r.title}
                  </option>
                ))}
                {!roles.some((r) => r.title === form.role_title) && (
                  <option value={form.role_title}>{form.role_title}</option>
                )}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Attach Resume Context
              </label>
              <select
                value={form.resume_id}
                onChange={(e) => setForm({ ...form, resume_id: e.target.value })}
                className="input-field"
              >
                <option value="">No resume (Role & JD only)</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.filename} ({(r.extracted_data?.skills || []).length} skills)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Company Focus (Optional)
              </label>
              <input
                type="text"
                value={form.company_name}
                onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                placeholder="e.g. ZOHO, TCS, Infosys, Product Startup"
                className="input-field"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Interview Category
              </label>
              <select
                value={form.interview_category}
                onChange={(e) => setForm({ ...form, interview_category: e.target.value })}
                className="input-field"
              >
                <option value="mixed">Mixed Interview (Tech + Project + HR)</option>
                <option value="technical">Technical Interview</option>
                <option value="project_based">Project-Based Deep Dive</option>
                <option value="hr">HR Interview</option>
                <option value="behavioural">Behavioural (STAR)</option>
                <option value="coding">Coding Interview</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Difficulty Level
              </label>
              <select
                value={form.difficulty}
                onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
                className="input-field"
              >
                <option value="adaptive">Adaptive (AI adjusts live)</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Interview Duration
              </label>
              <select
                value={form.target_duration_minutes}
                onChange={(e) => setForm({ ...form, target_duration_minutes: Number(e.target.value) })}
                className="input-field"
              >
                <option value={10}>10 Minutes (Quick Screening)</option>
                <option value={15}>15 Minutes (Standard Campus Round)</option>
                <option value={25}>25 Minutes (Deep Technical)</option>
                <option value={40}>40 Minutes (Full Panel Simulation)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Interaction Mode
              </label>
              <select
                value={form.mode}
                onChange={(e) => setForm({ ...form, mode: e.target.value })}
                className="input-field"
              >
                <option value="hybrid">Combined Mode (Voice + Text)</option>
                <option value="voice">Voice-Only Interview</option>
                <option value="text">Text-Only Interview</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Questions Count ({form.total_questions})
              </label>
              <input
                type="range"
                min={3}
                max={12}
                value={form.total_questions}
                onChange={(e) => setForm({ ...form, total_questions: Number(e.target.value) })}
                className="w-full accent-[#F6A33B] mt-2"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
              Focus Skills (comma-separated)
            </label>
            <input
              type="text"
              value={(form.selected_skills || []).join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  selected_skills: e.target.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
              Job Description Context (Optional)
            </label>
            <textarea
              rows={2}
              value={form.job_description}
              onChange={(e) => setForm({ ...form, job_description: e.target.value })}
              placeholder="Optional JD requirements..."
              className="input-field"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
              <Mic className="w-4 h-4 text-[#F6A33B]" />
              <span>Hands-free VAD, barge-in interruption, & synchronized avatar expressions included.</span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={launchSimulationDemo}
                className="btn-secondary px-5 py-3 border-[#F6A33B]/30 text-[#F6A33B]"
              >
                <Sparkles className="w-4 h-4" />
                Launch Interactive Simulation
              </button>
              <button type="submit" disabled={launching} className="btn-primary px-7 py-3">
                {launching ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting Interviewer...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Enter Live Human Interview
                    <Play className="w-4 h-4 fill-current" />
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </PageReveal>
    </DashboardLayout>
  );
}
