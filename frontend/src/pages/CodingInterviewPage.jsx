import { useEffect, useState } from "react";
import { CheckCircle2, Code2, Loader2, Play, RotateCcw, Send, ShieldAlert, XCircle } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";

const LANGUAGES = [
  { id: "python", label: "Python 3" },
  { id: "java", label: "Java 15" },
  { id: "javascript", label: "JavaScript (Node)" },
  { id: "c", label: "C (GCC)" },
];

export default function CodingInterviewPage() {
  const [problems, setProblems] = useState([]);
  const [sandbox, setSandbox] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [selected, setSelected] = useState(null);
  const [language, setLanguage] = useState("python");
  const [code, setCode] = useState("");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/coding/problems").then((res) => {
      setSandbox(res.sandbox_status);
      setProblems(res.problems || []);
      setSubmissions(res.recent_submissions || []);
      if (res.problems?.length) {
        const first = res.problems[0];
        setSelected(first);
        setCode(first.starter_code?.python || "");
      }
    });
  }, []);

  const chooseProblem = (prob) => {
    setSelected(prob);
    setCode(prob.starter_code?.[language] || "");
    setResult(null);
    setError("");
  };

  const changeLanguage = (lang) => {
    setLanguage(lang);
    if (selected?.starter_code?.[lang]) {
      setCode(selected.starter_code[lang]);
    }
    setResult(null);
  };

  const executeCode = async (submit) => {
    if (!selected) return;
    setRunning(true);
    setError("");
    setResult(null);
    try {
      const res = await api.post("/coding/execute", {
        problem_id: selected.id,
        language,
        source_code: code,
        submit,
      });
      setResult(res);
      setSubmissions((prev) => [
        {
          id: res.submission_id,
          problem_id: selected.id,
          language,
          status: res.status,
          passed_count: res.passed_count,
          total_count: res.total_count,
          execution_time_ms: res.execution_time_ms,
          created_at: new Date().toISOString(),
        },
        ...prev,
      ]);
    } catch (err) {
      setError(err.message || "Execution failed.");
    } finally {
      setRunning(false);
    }
  };

  return (
    <DashboardLayout
      title="Coding Interview Sandbox"
      subtitle="Multi-language DSA assessment powered by isolated external execution sandboxes"
    >
      <PageReveal className="space-y-5">
        {/* Sandbox status strip */}
        <div className="glass-card rounded-2xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#9CA3AF]">
            <Code2 className="w-4 h-4 text-[#C8FF32]" />
            <span>
              Sandbox Provider:{" "}
              <strong className="text-white uppercase">{sandbox?.provider || "piston"}</strong> ·{" "}
              {sandbox?.configured
                ? "External isolated runner configured (never runs untrusted code on app server)"
                : "External sandbox disabled — configure Piston or Judge0 URL in .env"}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {problems.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => chooseProblem(p)}
                className={`px-3 py-1.5 rounded-xl font-medium border transition-all ${
                  selected?.id === p.id
                    ? "bg-[#C8FF32] text-[#090B0E] border-[#090B0E] font-bold"
                    : "bg-white/[0.04] text-[#9CA3AF] border-white/10 hover:text-white"
                }`}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        {selected && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Problem Description */}
            <div className="lg:col-span-5 glass-card rounded-2xl p-6 space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono uppercase px-2.5 py-1 rounded-full bg-[#C8FF32] text-[#090B0E] font-bold">
                    {selected.difficulty}
                  </span>
                  <span className="text-xs text-[#9CA3AF]">{selected.topic}</span>
                </div>
                <h2 className="text-xl font-bold text-white mt-3">{selected.title}</h2>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {(selected.company_tags || []).map((c) => (
                    <span key={c} className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-[#9CA3AF]">
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <p className="text-sm text-[#9CA3AF] leading-relaxed whitespace-pre-line">
                {selected.description}
              </p>

              <div className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-white">Examples</p>
                {(selected.examples || []).map((ex, i) => (
                  <div key={i} className="rounded-xl bg-[#0D1016] border border-[#C8FF32]/35 p-3.5 text-xs font-mono space-y-1">
                    <p className="text-white">
                      <span className="text-[#C8FF32]">Input:</span>
                      <br />
                      {ex.input}
                    </p>
                    <p className="text-emerald-300">
                      <span className="text-[#C8FF32]">Output:</span> {ex.output}
                    </p>
                    {ex.explanation && (
                      <p className="text-white font-sans text-[11px]">{ex.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-white mb-2">
                  Constraints
                </p>
                <ul className="list-disc list-inside text-xs text-[#9CA3AF] space-y-1">
                  {(selected.constraints || []).map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>

              {submissions.length > 0 && (
                <div className="pt-4 border-t border-white/10">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#9CA3AF] mb-2">
                    Recent Submissions
                  </p>
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {submissions.slice(0, 5).map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-xs bg-white/[0.04] px-3 py-2 rounded-lg">
                        <span className="uppercase font-mono text-white">{s.language}</span>
                        <span
                          className={
                            s.status === "passed"
                              ? "text-emerald-300"
                              : s.status === "failed"
                              ? "text-rose-300"
                              : "text-amber-300"
                          }
                        >
                          {s.status} ({s.passed_count}/{s.total_count})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Code Editor + Test Case Runner */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="glass-card rounded-2xl p-4 flex flex-col flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <select
                      value={language}
                      onChange={(e) => changeLanguage(e.target.value)}
                      className="input-field py-1.5 text-xs w-44"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setCode(selected.starter_code?.[language] || "")}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => executeCode(false)}
                      disabled={running}
                      className="btn-secondary text-xs px-4 py-2"
                    >
                      {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                      Run Sample Tests
                    </button>
                    <button
                      type="button"
                      onClick={() => executeCode(true)}
                      disabled={running}
                      className="btn-primary text-xs px-4 py-2"
                    >
                      <Send className="w-3.5 h-3.5" />
                      Submit Solution
                    </button>
                  </div>
                </div>

                <textarea
                  rows={16}
                  spellCheck={false}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Tab") {
                      e.preventDefault();
                      const start = e.target.selectionStart;
                      const end = e.target.selectionEnd;
                      const next = code.substring(0, start) + "    " + code.substring(end);
                      setCode(next);
                      requestAnimationFrame(() => {
                        e.target.selectionStart = e.target.selectionEnd = start + 4;
                      });
                    }
                  }}
                  className="mt-3 w-full flex-1 rounded-xl bg-[#090B0E] border border-[#C8FF32]/30 p-4 font-mono text-xs sm:text-sm text-white leading-relaxed outline-none focus:border-[#C8FF32]"
                />
              </div>

              {error && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-4 py-3 text-xs text-amber-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {result && (
                <div className="glass-card rounded-2xl p-5 space-y-3 border border-white/10">
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-sm font-bold ${
                        result.status === "passed" ? "text-emerald-300" : "text-rose-300"
                      }`}
                    >
                      {result.status === "passed" ? "All Test Cases Passed!" : "Some Test Cases Failed"} (
                      {result.passed_count}/{result.total_count})
                    </span>
                    <span className="text-xs font-mono text-[#9CA3AF]">
                      {result.execution_time_ms} ms
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(result.test_results || []).map((tc) => (
                      <div
                        key={tc.case}
                        className={`rounded-xl p-3 border text-xs ${
                          tc.passed
                            ? "bg-emerald-500/15 border-emerald-600/35"
                            : "bg-rose-500/15 border-rose-600/35"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold mb-1">
                          <span>
                            Case #{tc.case} {tc.hidden ? "(Hidden)" : ""}
                          </span>
                          {tc.passed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                          ) : (
                            <XCircle className="w-4 h-4 text-rose-300" />
                          )}
                        </div>
                        {!tc.hidden && (
                          <div className="font-mono text-[11px] space-y-0.5 text-[#9CA3AF]">
                            <p>Expected: {tc.expected}</p>
                            <p>Actual: {tc.actual || "(empty)"}</p>
                          </div>
                        )}
                        {tc.stderr && <p className="text-rose-300 font-mono mt-1">{tc.stderr}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </PageReveal>
    </DashboardLayout>
  );
}
