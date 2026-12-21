import { useState } from "react";
import { Check, Download, KeyRound, Lock, Shield, Sliders, Volume2 } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { useAuth } from "../context/AuthContext";
import { api, getSessionLlmConfig, setSessionLlmConfig } from "../services/api";

export default function SettingsPage() {
  const { user, setUser, refreshSystemStatus } = useAuth();
  const prefs = user?.preferences || {};
  const [voiceEnabled, setVoiceEnabled] = useState(prefs.voice_enabled ?? true);
  const [voiceLocale, setVoiceLocale] = useState(prefs.voice_locale ?? "en-IN");
  const [ttsRate, setTtsRate] = useState(prefs.tts_rate ?? 1.0);
  const [reducedMotion, setReducedMotion] = useState(prefs.reduced_motion ?? false);
  const [shareWithCell, setShareWithCell] = useState(prefs.share_with_placement_cell ?? false);

  const initLlm = getSessionLlmConfig();
  const [provider, setProvider] = useState(initLlm.provider || "gemini");
  const [model, setModel] = useState(initLlm.model || "gemini-2.5-flash");
  const [apiKey, setApiKey] = useState(initLlm.apiKey || "");

  const [passwords, setPasswords] = useState({ current: "", next: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const savePreferences = async () => {
    setErr("");
    setMsg("");
    try {
      const updated = await api.put("/auth/me", {
        preferences: {
          voice_enabled: voiceEnabled,
          voice_locale: voiceLocale,
          tts_rate: Number(ttsRate),
          reduced_motion: reducedMotion,
          share_with_placement_cell: shareWithCell,
        },
      });
      setUser(updated);
      setMsg("Preferences saved.");
    } catch (e) {
      setErr(e.message);
    }
  };

  const saveSessionKey = async (e) => {
    e.preventDefault();
    setSessionLlmConfig({ provider, model, apiKey });
    await refreshSystemStatus();
    setMsg("Session AI provider settings updated.");
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      await api.post("/auth/change-password", {
        current_password: passwords.current,
        new_password: passwords.next,
      });
      setPasswords({ current: "", next: "" });
      setMsg("Password updated securely.");
    } catch (e2) {
      setErr(e2.message);
    }
  };

  const handleExportData = async () => {
    const data = await api.get("/auth/export");
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "placement-ai-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout title="Settings & Privacy" subtitle="Voice engine, accessibility, AI provider & account security">
      <PageReveal className="space-y-6 max-w-4xl">
        {msg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
            <Check className="w-4 h-4" />
            {msg}
          </div>
        )}
        {err && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300">
            {err}
          </div>
        )}

        {/* Voice & Accessibility Preferences */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#F6A33B]" />
            Voice Synthesis & Accessibility
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <label className="flex items-center justify-between p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span>AI Interviewer Voice Output (TTS)</span>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
                className="w-4 h-4 accent-[#F6A33B]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-white/[0.04] border border-white/10">
              <span>Reduced Motion Preference</span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="w-4 h-4 accent-[#F6A33B]"
              />
            </label>
            <div>
              <select
                value={voiceLocale}
                onChange={(e) => setVoiceLocale(e.target.value)}
                className="input-field h-full text-xs"
              >
                <option value="en-IN">Indian English (en-IN)</option>
                <option value="en-US">US English (en-US)</option>
                <option value="en-GB">UK English (en-GB)</option>
              </select>
            </div>
          </div>
          <label className="flex items-center justify-between p-3.5 rounded-xl bg-[#F6A33B]/10 border border-[#F6A33B]/25 text-xs sm:text-sm">
            <div>
              <p className="font-semibold text-white">Authorize Placement Officer Access</p>
              <p className="text-[11px] text-[#9CA3AF]">
                Allow your college Placement Officer to view your individual interview scores and PDF reports (disabled by default for privacy).
              </p>
            </div>
            <input
              type="checkbox"
              checked={shareWithCell}
              onChange={(e) => setShareWithCell(e.target.checked)}
              className="w-4 h-4 accent-[#F6A33B] shrink-0 ml-3"
            />
          </label>
          <div className="max-w-md text-xs text-[#9CA3AF]">
            <div>
              <label className="block mb-1">AI Speech Speed ({ttsRate}x)</label>
              <input
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                value={ttsRate}
                onChange={(e) => setTtsRate(e.target.value)}
                className="w-full accent-[#F6A33B]"
              />
            </div>
          </div>
          <button type="button" onClick={savePreferences} className="btn-primary text-xs">
            <Sliders className="w-4 h-4" /> Save Preferences
          </button>
        </div>

        {/* AI Provider Session Key */}
        <form onSubmit={saveSessionKey} className="glass-card rounded-2xl p-6 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-[#F6A33B]" />
            AI Provider Configuration (Session Override)
          </h3>
          <p className="text-xs text-[#9CA3AF]">
            Backend `.env` credentials take priority on the server. For local evaluation, you may supply a session key stored strictly in browser sessionStorage.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={provider} onChange={(e) => setProvider(e.target.value)} className="input-field">
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI</option>
              <option value="openai_compatible">OpenAI-Compatible</option>
            </select>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model ID"
              className="input-field"
            />
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Session API Key"
              className="input-field"
            />
          </div>
          <button type="submit" className="btn-secondary text-xs">
            Apply Session AI Settings
          </button>
        </form>

        {/* Security & Privacy */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form onSubmit={handlePasswordChange} className="glass-card rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#A16207]" />
              Change Password
            </h3>
            <input
              type="password"
              required
              placeholder="Current password"
              value={passwords.current}
              onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
              className="input-field"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="New password (min 8 chars)"
              value={passwords.next}
              onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-secondary text-xs">
              Update Password
            </button>
          </form>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#F6A33B]" />
              Privacy & Data Control
            </h3>
            <p className="text-xs text-[#9CA3AF]">
              Microphone and webcam access are strictly opt-in during live interview sessions and never required on entry. You can export your profile, resumes, and interview records anytime.
            </p>
            <button type="button" onClick={handleExportData} className="btn-secondary text-xs">
              <Download className="w-4 h-4" /> Export My Data (JSON)
            </button>
          </div>
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
