import { useState } from "react";
import { Check, Save, UserCircle2 } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";

export default function StudentProfilePage() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    full_name: user?.full_name || "",
    college_name: user?.college_name || "",
    department: user?.department || "",
    graduation_year: user?.graduation_year || 2027,
    cgpa: user?.cgpa || 8.0,
    target_roles: (user?.target_roles || []).join(", "),
    bio: user?.bio || "",
    linkedin_url: user?.linkedin_url || "",
    github_url: user?.github_url || "",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const updated = await api.put("/auth/me", {
        ...form,
        graduation_year: Number(form.graduation_year),
        cgpa: Number(form.cgpa),
        target_roles: form.target_roles
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setUser(updated);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Student Profile" subtitle="Academic details, target career tracks, and portfolio links">
      <PageReveal>
        <form onSubmit={handleSave} className="glass-card rounded-3xl p-6 sm:p-8 max-w-3xl space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-white/10">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#C8FF32] to-[#9D8CFF] flex items-center justify-center shadow-glow">
              <UserCircle2 className="w-8 h-8 text-[#090B0E]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{user?.full_name}</h2>
              <p className="text-xs text-[#9CA3AF]">
                {user?.email} · Role: <span className="capitalize text-[#C8FF32]">{user?.role}</span>
              </p>
            </div>
          </div>

          {error && <div className="text-xs text-rose-300 bg-rose-500/15 p-3 rounded-xl">{error}</div>}
          {saved && (
            <div className="text-xs text-emerald-300 bg-emerald-500/15 p-3 rounded-xl flex items-center gap-2">
              <Check className="w-4 h-4" /> Profile updated successfully.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-[#9CA3AF] block mb-1">Full Name</label>
              <input
                type="text"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-xs text-[#9CA3AF] block mb-1">College / Institution</label>
              <input
                type="text"
                value={form.college_name}
                onChange={(e) => setForm({ ...form, college_name: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-xs text-[#9CA3AF] block mb-1">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1">Grad Year</label>
                <input
                  type="number"
                  value={form.graduation_year}
                  onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="text-xs text-[#9CA3AF] block mb-1">CGPA</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.cgpa}
                  onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs text-[#9CA3AF] block mb-1">Target Roles (comma-separated)</label>
            <input
              type="text"
              value={form.target_roles}
              onChange={(e) => setForm({ ...form, target_roles: e.target.value })}
              className="input-field"
            />
          </div>

          <div>
            <label className="text-xs text-[#9CA3AF] block mb-1">Bio / Career Summary</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-[#9CA3AF] block mb-1">GitHub URL</label>
              <input
                type="url"
                value={form.github_url}
                onChange={(e) => setForm({ ...form, github_url: e.target.value })}
                placeholder="https://github.com/username"
                className="input-field"
              />
            </div>
            <div>
              <label className="text-xs text-[#9CA3AF] block mb-1">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedin_url}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                placeholder="https://linkedin.com/in/username"
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </PageReveal>
    </DashboardLayout>
  );
}
