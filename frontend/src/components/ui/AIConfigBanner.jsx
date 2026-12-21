import { useState } from "react";
import { KeyRound, AlertTriangle, CheckCircle2, Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getSessionLlmConfig, setSessionLlmConfig } from "../../services/api";

export default function AIConfigBanner() {
  const { systemStatus, refreshSystemStatus } = useAuth();
  const [open, setOpen] = useState(false);
  const initial = getSessionLlmConfig();
  const [provider, setProvider] = useState(initial.provider || "gemini");
  const [model, setModel] = useState(initial.model || "gemini-2.5-flash");
  const [apiKey, setApiKey] = useState(initial.apiKey || "");
  const [saved, setSaved] = useState(false);

  const isConfigured = systemStatus?.ai_engine?.configured;
  const isStaticNetlify = Boolean(systemStatus?.static_host_mode);

  const handleSave = async (e) => {
    e.preventDefault();
    setSessionLlmConfig({ provider, model, apiKey });
    await refreshSystemStatus();
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setOpen(false);
    }, 800);
  };

  if (isStaticNetlify) {
    return (
      <div className="mb-6 rounded-2xl border border-[#C8FF32]/40 bg-[#C8FF32] px-5 py-3.5 text-xs text-[#090B0E] shadow-glow">
        <strong className="font-extrabold">Static Netlify Hosting Mode:</strong> Drone Campus Intro, Interactive Human Interview Simulation (<code className="px-1.5 py-0.5 rounded bg-[#090B0E] text-[#C8FF32]">Vikram Menon</code> + Voice + Camera Body Language CV), Demo Reports, and Role/Company Previews run directly in your browser. Deploy the Python backend on Render and set <code className="px-1.5 py-0.5 rounded bg-[#090B0E] text-[#C8FF32]">VITE_API_BASE_URL</code> for server PostgreSQL storage, PDF/DOCX resume AI parsing &amp; sandboxed coding.
      </div>
    );
  }

  if (isConfigured && !open) return null;

  return (
    <div className="mb-6 rounded-2xl border border-[#C8FF32]/30 bg-[#12161E]/95 px-5 py-4 text-white shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#C8FF32] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-white">
              Live LLM API Credentials Required for AI Generation
            </p>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Set <code className="text-[#C8FF32]">GEMINI_API_KEY</code> or{" "}
              <code className="text-[#9D8CFF]">OPENAI_API_KEY</code> in{" "}
              <code className="text-white/90">.env</code>, or attach a session key for this browser tab (never fabricated).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-primary text-xs px-3.5 py-2"
        >
          <KeyRound className="w-3.5 h-3.5 text-[#090B0E]" />
          {open ? "Close Key Drawer" : "Configure Session AI Key"}
        </button>
      </div>

      {open && (
        <form onSubmit={handleSave} className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <select
            value={provider}
            onChange={(e) => {
              const p = e.target.value;
              setProvider(p);
              if (p === "gemini") setModel("gemini-2.5-flash");
              if (p === "openai") setModel("gpt-4o-mini");
            }}
            className="input-field text-xs"
          >
            <option value="gemini">Google Gemini</option>
            <option value="openai">OpenAI</option>
            <option value="openai_compatible">OpenAI-Compatible</option>
          </select>
          <input
            type="text"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="Model (e.g. gemini-2.5-flash)"
            className="input-field text-xs"
          />
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Paste API Key (session only)"
            className="input-field text-xs"
          />
          <button type="submit" className="btn-primary text-xs justify-center">
            {saved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                Active
              </>
            ) : (
              <>
                <Settings className="w-4 h-4" />
                Apply Session Key
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
