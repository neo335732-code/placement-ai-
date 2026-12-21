import { useEffect, useState } from "react";
import { Calendar, ExternalLink, Search } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";
import { Link } from "../utils/router";

export default function InterviewHistoryPage() {
  const [sessions, setSessions] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    api.get("/interviews").then(setSessions).catch(() => setSessions([]));
  }, []);

  const filtered = sessions.filter((s) => {
    const matchesStatus = statusFilter === "all" || s.status === statusFilter;
    const matchesQuery =
      !query.trim() ||
      s.role_title.toLowerCase().includes(query.toLowerCase()) ||
      (s.company_name || "").toLowerCase().includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <DashboardLayout
      title="Interview History"
      subtitle="Review all completed and in-progress AI mock interviews"
    >
      <PageReveal className="space-y-5">
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by role or company..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input-field w-44"
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In Progress</option>
            <option value="configured">Configured</option>
          </select>
        </div>

        <div className="glass-card rounded-2xl overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-white font-semibold">No interview sessions match your filter</p>
              <Link to="/interview/setup" className="btn-primary text-xs">
                Start New Interview
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/[0.04] text-xs uppercase text-[#9CA3AF]">
                  <tr>
                    <th className="px-5 py-3.5">Role & Company</th>
                    <th className="px-5 py-3.5">Category / Mode</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Score</th>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filtered.map((s) => (
                    <tr key={s.id} className="hover:bg-white/[0.04] transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-white">{s.role_title}</p>
                        <p className="text-xs text-[#9CA3AF]">{s.company_name || "General"}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-[#9CA3AF] capitalize">
                        {s.interview_category} · {s.mode}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full capitalize ${
                            s.status === "completed"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-[#F6A33B] text-[#16191E] font-bold"
                          }`}
                        >
                          {s.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 font-bold text-white">
                        {s.overall_score !== null ? `${Math.round(s.overall_score)}%` : "—"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#9CA3AF]">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(s.created_at).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          to={
                            s.status === "completed"
                              ? `/reports/${s.id}`
                              : `/interview/live/${s.id}`
                          }
                          className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1"
                        >
                          {s.status === "completed" ? "Report" : "Continue"}
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
