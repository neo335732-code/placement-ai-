import { useEffect, useState } from "react";
import { Briefcase, Building2, Check, Plus, Sparkles, ArrowRight } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { useNavigate } from "../utils/router";

const COMPANIES = [
  "General",
  "TCS",
  "INFOSYS",
  "WIPRO",
  "ACCENTURE",
  "COGNIZANT",
  "CAPGEMINI",
  "ZOHO",
];

export default function JobRoleSelectionPage() {
  const navigate = useNavigate();
  const [roles, setRoles] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [company, setCompany] = useState("General");
  const [expLevel, setExpLevel] = useState("Fresher / Entry");
  const [category, setCategory] = useState("mixed");
  const [jdText, setJdText] = useState("");
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [jdAnalysis, setJdAnalysis] = useState(null);
  const [analyzingJd, setAnalyzingJd] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customForm, setCustomForm] = useState({
    title: "",
    category: "Custom Track",
    description: "",
    skills: "",
  });
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/roles").then((list) => {
      setRoles(list);
      if (list.length > 0) {
        setSelectedRole(list[0]);
        setSelectedSkills(list[0].required_skills || []);
      }
    });
  }, []);

  const chooseRole = (r) => {
    setSelectedRole(r);
    setSelectedSkills(r.required_skills || []);
    setJdAnalysis(null);
  };

  const toggleSkill = (sk) => {
    setSelectedSkills((prev) =>
      prev.includes(sk) ? prev.filter((x) => x !== sk) : [...prev, sk]
    );
  };

  const handleCreateCustom = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const created = await api.post("/roles", {
        title: customForm.title,
        category: customForm.category,
        description: customForm.description,
        required_skills: customForm.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setRoles((prev) => [...prev, created]);
      chooseRole(created);
      setShowCustom(false);
      setCustomForm({ title: "", category: "Custom Track", description: "", skills: "" });
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAnalyzeJd = async () => {
    if (!jdText.trim()) return;
    setAnalyzingJd(true);
    setError("");
    try {
      const res = await api.post("/roles/analyze-jd", {
        role_title: selectedRole?.title || "Software Engineer",
        company_name: company,
        job_description: jdText,
        skills: selectedSkills,
      });
      setJdAnalysis(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzingJd(false);
    }
  };

  const proceedToConfig = () => {
    sessionStorage.setItem(
      "placement_ai_role_draft",
      JSON.stringify({
        job_role_id: selectedRole?.id || null,
        role_title: selectedRole?.title || "Full Stack Developer",
        company_name: company === "General" ? "" : company,
        job_description: jdText,
        selected_skills: selectedSkills,
        experience_level: expLevel,
        interview_category: category,
      })
    );
    navigate("/interview/setup");
  };

  return (
    <DashboardLayout
      title="Job Role Intelligence"
      subtitle="Select a specialized career track, add custom roles, or paste a Job Description"
    >
      <PageReveal className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">Career Role Tracks ({roles.length})</h2>
          <button
            type="button"
            onClick={() => setShowCustom((v) => !v)}
            className="btn-secondary text-xs"
          >
            <Plus className="w-4 h-4 text-[#F6A33B]" />
            {showCustom ? "Close Custom Role" : "Create Custom Job Role"}
          </button>
        </div>

        {showCustom && (
          <form onSubmit={handleCreateCustom} className="glass-card rounded-2xl p-6 space-y-4 border border-[#F6A33B]/30">
            <h3 className="text-sm font-bold text-white">Add Custom Job Role</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <input
                type="text"
                required
                placeholder="Role Title (e.g. Site Reliability Engineer)"
                value={customForm.title}
                onChange={(e) => setCustomForm({ ...customForm, title: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Category"
                value={customForm.category}
                onChange={(e) => setCustomForm({ ...customForm, category: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="Skills (comma separated)"
                value={customForm.skills}
                onChange={(e) => setCustomForm({ ...customForm, skills: e.target.value })}
                className="input-field"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Role summary..."
              value={customForm.description}
              onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary text-xs">
              Save Custom Role
            </button>
          </form>
        )}

        {/* Role Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {roles.map((r) => {
            const active = selectedRole?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => chooseRole(r)}
                className={`text-left rounded-2xl p-4 transition-all border ${
                  active
                    ? "bg-gradient-to-br from-[#F6A33B]/15 to-[#9D8CFF]/15 border-[#F6A33B]/60 shadow-glow"
                    : "glass-card-hover border-white/10"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Briefcase className={`w-4 h-4 ${active ? "text-[#F6A33B]" : "text-[#A16207]"}`} />
                  {active && <Check className="w-4 h-4 text-[#F6A33B]" />}
                </div>
                <p className="text-sm font-bold text-white">{r.title}</p>
                <p className="text-[11px] text-[#9CA3AF] mt-0.5">{r.category}</p>
                <div className="flex flex-wrap gap-1 mt-3">
                  {(r.required_skills || []).slice(0, 3).map((sk) => (
                    <span
                      key={sk}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-[#9CA3AF]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        {/* Personalization Panel */}
        {selectedRole && (
          <div className="glass-card rounded-2xl p-6 space-y-5 border border-[#F6A33B]/25">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">{selectedRole.title}</h3>
                <p className="text-xs text-[#9CA3AF] mt-0.5">{selectedRole.description}</p>
              </div>
              <button type="button" onClick={proceedToConfig} className="btn-primary">
                Configure Interview
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1.5 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5" /> Company Focus
                </label>
                <select
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="input-field"
                >
                  {COMPANIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1.5">Experience Level</label>
                <select
                  value={expLevel}
                  onChange={(e) => setExpLevel(e.target.value)}
                  className="input-field"
                >
                  <option value="Fresher / Entry">Fresher / Entry</option>
                  <option value="Internship">Internship</option>
                  <option value="1-3 Years">1-3 Years</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1.5">Interview Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input-field"
                >
                  <option value="mixed">Mixed (Tech + Project + HR)</option>
                  <option value="technical">Technical Deep Dive</option>
                  <option value="behavioural">Behavioural (STAR)</option>
                  <option value="hr">HR & Fit</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-xs text-[#9CA3AF] block mb-2">
                Select Skills to Emphasize
              </label>
              <div className="flex flex-wrap gap-2">
                {(selectedRole.required_skills || []).map((sk) => {
                  const active = selectedSkills.includes(sk);
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => toggleSkill(sk)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                        active
                          ? "bg-[#F6A33B] text-[#16191E] border-[#16191E] font-bold"
                          : "bg-white/[0.04] text-[#9CA3AF] border-white/10"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {sk}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-[#9CA3AF]">
                  Optional Job Description (paste JD or upload `.txt`)
                </label>
                <div className="flex items-center gap-3">
                  <label className="text-xs text-[#F6A33B] cursor-pointer hover:underline">
                    Upload JD File
                    <input
                      type="file"
                      accept=".txt,.md"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) setJdText(await f.text());
                      }}
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleAnalyzeJd}
                    disabled={!jdText.trim() || analyzingJd}
                    className="inline-flex items-center gap-1 text-xs text-[#F6A33B] hover:underline disabled:opacity-40"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {analyzingJd ? "Analyzing JD..." : "Extract JD Competencies"}
                  </button>
                </div>
              </div>
              <textarea
                rows={4}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder="Paste target job description here so the AI aligns interview questions to exact JD requirements..."
                className="input-field"
              />
            </div>

            {jdAnalysis && (
              <div className="rounded-xl bg-[#1E2229] border border-[#F6A33B]/30 p-4 space-y-2 text-xs">
                <p className="font-bold text-[#F6A33B]">AI Job Description Strategy</p>
                <p className="text-white">{jdAnalysis.interview_strategy}</p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {(jdAnalysis.core_competencies || []).map((c) => (
                    <span key={c} className="px-2 py-0.5 rounded-full bg-white/[0.08] text-white">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </PageReveal>
    </DashboardLayout>
  );
}
