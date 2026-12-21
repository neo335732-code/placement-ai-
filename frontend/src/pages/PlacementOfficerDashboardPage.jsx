import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Award, GraduationCap, Plus, Users } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { GlassStatCard, PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";

export default function PlacementOfficerDashboardPage() {
  const [data, setData] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [campaignForm, setCampaignForm] = useState({
    title: "",
    description: "",
    target_department: "All Departments",
    target_role: "Full Stack Developer",
    company_focus: "TCS",
  });
  const [error, setError] = useState("");

  const loadOverview = () => {
    api
      .get("/officer/overview")
      .then(setData)
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/officer/campaigns", campaignForm);
      setShowCreate(false);
      setCampaignForm({
        title: "",
        description: "",
        target_department: "All Departments",
        target_role: "Full Stack Developer",
        company_focus: "TCS",
      });
      loadOverview();
    } catch (err) {
      setError(err.message);
    }
  };

  const kpis = data?.kpis || {};

  return (
    <DashboardLayout
      title="Placement Officer Command"
      subtitle="Campus readiness telemetry, department analytics, and preparation campaign assignments"
    >
      <PageReveal className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GlassStatCard label="Registered Students" value={kpis.total_students || 0} icon={Users} accent="blue" />
          <GlassStatCard label="Participation Rate" value={kpis.participation_rate || 0} suffix="%" icon={GraduationCap} accent="cyan" />
          <GlassStatCard label="Campus Avg Score" value={kpis.campus_average_score || 0} suffix="%" icon={Award} accent="purple" />
          <GlassStatCard label="Active Campaigns" value={kpis.active_campaigns || 0} accent="blue" />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-white mb-3">Department Average Scores</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.department_performance || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis dataKey="department" stroke="#9CA3AF" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#9CA3AF" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#1E2229", borderRadius: "12px", color: "#FFFFFF", border: "1px solid rgba(246, 163, 59,0.45)" }} />
                  <Bar dataKey="average_score" fill="#F6A33B" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-6">
            <h3 className="text-base font-bold text-white mb-3">Campus-Wide Skill Gaps</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.campus_skill_gaps || []} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                  <XAxis type="number" stroke="#9CA3AF" fontSize={11} allowDecimals={false} />
                  <YAxis dataKey="skill" type="category" width={130} stroke="#9CA3AF" fontSize={11} />
                  <Tooltip contentStyle={{ background: "#1E2229", borderRadius: "12px", color: "#FFFFFF", border: "1px solid rgba(246, 163, 59,0.45)" }} />
                  <Bar dataKey="count" fill="#9D8CFF" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Campaigns */}
        <div className="glass-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Preparation Campaigns</h3>
            <button type="button" onClick={() => setShowCreate((v) => !v)} className="btn-primary text-xs">
              <Plus className="w-4 h-4" /> Launch Campaign
            </button>
          </div>

          {showCreate && (
            <form onSubmit={handleCreateCampaign} className="rounded-xl bg-white/[0.04] border border-white/10 p-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Campaign Title"
                  value={campaignForm.title}
                  onChange={(e) => setCampaignForm({ ...campaignForm, title: e.target.value })}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Target Department (or All Departments)"
                  value={campaignForm.target_department}
                  onChange={(e) =>
                    setCampaignForm({ ...campaignForm, target_department: e.target.value })
                  }
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Target Role"
                  value={campaignForm.target_role}
                  onChange={(e) => setCampaignForm({ ...campaignForm, target_role: e.target.value })}
                  className="input-field"
                />
                <input
                  type="text"
                  placeholder="Company Focus"
                  value={campaignForm.company_focus}
                  onChange={(e) => setCampaignForm({ ...campaignForm, company_focus: e.target.value })}
                  className="input-field"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Instructions for students..."
                value={campaignForm.description}
                onChange={(e) => setCampaignForm({ ...campaignForm, description: e.target.value })}
                className="input-field"
              />
              <button type="submit" className="btn-primary text-xs">
                Assign to Cohort
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(data?.campaigns || []).map((c) => (
              <div key={c.id} className="p-4 rounded-xl bg-white/[0.04] border border-white/10">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-white text-sm">{c.title}</p>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                    {c.status}
                  </span>
                </div>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  {c.target_role} · {c.company_focus} · {c.target_department} ({c.assignments_count} assigned)
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Student Roster */}
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">Student Performance Roster</h3>
              <p className="text-xs text-[#9CA3AF]">
                Individual scores and identities are shared only when students grant authorization in Settings.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-white/[0.04] text-xs uppercase text-[#9CA3AF]">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">CGPA</th>
                  <th className="px-5 py-3">Interviews</th>
                  <th className="px-5 py-3">Avg Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {(data?.students || []).map((st) => (
                  <tr key={st.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-white">{st.full_name}</p>
                      <p className="text-xs text-[#9CA3AF]">{st.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#9CA3AF]">{st.department}</td>
                    <td className="px-5 py-3.5 text-white">{st.cgpa !== null ? st.cgpa : "Private"}</td>
                    <td className="px-5 py-3.5 text-white">{st.interviews_completed}</td>
                    <td className="px-5 py-3.5 font-bold text-[#F6A33B]">
                      {st.average_score !== null ? `${st.average_score}%` : "Private"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
