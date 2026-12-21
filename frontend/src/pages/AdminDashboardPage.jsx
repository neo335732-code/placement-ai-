import { useEffect, useState } from "react";
import { Activity, Database, Plus, Shield, Users } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { GlassStatCard, PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function AdminDashboardPage() {
  const { systemStatus } = useAuth();
  const [data, setData] = useState(null);
  const [qForm, setQForm] = useState({
    title: "",
    question_text: "",
    category: "Technical",
    company_tag: "General",
    difficulty: "medium",
    sample_answer: "",
  });
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  const loadAdmin = () => {
    api
      .get("/admin/overview")
      .then(setData)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  const updateUser = async (id, patch) => {
    setError("");
    try {
      await api.patch(`/admin/users/${id}`, patch);
      loadAdmin();
    } catch (e) {
      setError(e.message);
    }
  };

  const addQuestion = async (e) => {
    e.preventDefault();
    setMsg("");
    setError("");
    try {
      await api.post("/questions", qForm);
      setMsg("Question added to global Question Bank.");
      setQForm({
        title: "",
        question_text: "",
        category: "Technical",
        company_tag: "General",
        difficulty: "medium",
        sample_answer: "",
      });
      loadAdmin();
    } catch (e2) {
      setError(e2.message);
    }
  };

  const metrics = data?.metrics || {};

  return (
    <DashboardLayout
      title="Administrator Console"
      subtitle="Role-based user management, system telemetry, question bank governance & audit logs"
    >
      <PageReveal className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}
        {msg && (
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-4 py-3 text-sm text-emerald-300">
            {msg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassStatCard label="Total Accounts" value={metrics.total_users || 0} icon={Users} accent="blue" />
          <GlassStatCard label="Interview Sessions" value={metrics.total_sessions || 0} icon={Activity} accent="cyan" />
          <GlassStatCard label="Stored Resumes" value={metrics.total_resumes || 0} icon={Database} accent="purple" />
          <GlassStatCard label="Question Bank" value={metrics.question_bank_count || 0} icon={Shield} accent="blue" />
        </div>

        {/* System Health Strip */}
        <div className="glass-card rounded-2xl p-5 flex flex-wrap gap-6 text-xs">
          <div>
            <span className="text-[#9CA3AF]">Database Dialect: </span>
            <strong className="text-white uppercase">{systemStatus?.database_dialect || "sqlite"}</strong>
          </div>
          <div>
            <span className="text-[#9CA3AF]">AI Provider: </span>
            <strong className="text-[#C8FF32]">
              {systemStatus?.ai_engine?.provider} ({systemStatus?.ai_engine?.model}) —{" "}
              {systemStatus?.ai_engine?.configured ? "Configured" : "Not Configured"}
            </strong>
          </div>
          <div>
            <span className="text-[#9CA3AF]">Code Sandbox: </span>
            <strong className="text-white uppercase">{systemStatus?.code_sandbox?.provider}</strong>
          </div>
        </div>

        {/* User RBAC Management */}
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-white/10">
            <h3 className="text-base font-bold text-white">User & Role Access Control</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase text-[#9CA3AF]">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {(data?.users || []).map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{u.full_name}</p>
                      <p className="text-xs text-[#9CA3AF]">{u.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#9CA3AF]">{u.department}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        onChange={(e) => updateUser(u.id, { role: e.target.value })}
                        className="bg-[#11141A] border border-white/10 rounded-lg text-xs px-2.5 py-1.5 text-white"
                      >
                        <option value="student">student</option>
                        <option value="officer">officer</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                        className={`text-xs px-3 py-1 rounded-full border ${
                          u.is_active
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-600/35"
                            : "bg-rose-500/15 text-rose-300 border-rose-600/35"
                        }`}
                      >
                        {u.is_active ? "Active" : "Suspended"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add Question + Audit Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={addQuestion} className="glass-card rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#C8FF32]" />
              Add Question Bank Item
            </h3>
            <input
              type="text"
              required
              placeholder="Title"
              value={qForm.title}
              onChange={(e) => setQForm({ ...qForm, title: e.target.value })}
              className="input-field"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={qForm.category}
                onChange={(e) => setQForm({ ...qForm, category: e.target.value })}
                className="input-field text-xs"
              >
                <option value="Technical">Technical</option>
                <option value="HR">HR</option>
                <option value="Behavioural">Behavioural</option>
                <option value="Aptitude">Aptitude</option>
              </select>
              <input
                type="text"
                placeholder="Company"
                value={qForm.company_tag}
                onChange={(e) => setQForm({ ...qForm, company_tag: e.target.value })}
                className="input-field text-xs"
              />
              <select
                value={qForm.difficulty}
                onChange={(e) => setQForm({ ...qForm, difficulty: e.target.value })}
                className="input-field text-xs"
              >
                <option value="easy">easy</option>
                <option value="medium">medium</option>
                <option value="hard">hard</option>
              </select>
            </div>
            <textarea
              rows={2}
              required
              placeholder="Question prompt..."
              value={qForm.question_text}
              onChange={(e) => setQForm({ ...qForm, question_text: e.target.value })}
              className="input-field"
            />
            <textarea
              rows={2}
              placeholder="Model sample answer..."
              value={qForm.sample_answer}
              onChange={(e) => setQForm({ ...qForm, sample_answer: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary text-xs">
              Publish Question
            </button>
          </form>

          <div className="glass-card rounded-2xl p-6 space-y-3">
            <h3 className="text-base font-bold text-white">Recent Security Audit Logs</h3>
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {(data?.audit_logs || []).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white/[0.04] border border-white/10 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-mono text-[#C8FF32]">{log.action}</p>
                    <p className="text-[#9CA3AF]">{log.resource}</p>
                  </div>
                  <span className="text-[11px] text-[#9CA3AF]">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
