import { useState } from "react";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  Code2,
  FileText,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  Settings,
  Shield,
  Sparkles,
  Target,
  UserCircle2,
  X,
} from "lucide-react";
import { Link, useLocation, useNavigate } from "../utils/router";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/ui/BrandLogo";
import AIConfigBanner from "../components/ui/AIConfigBanner";

const STUDENT_NAV = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Start Interview", path: "/interview/setup", icon: Mic },
  { label: "Live Interview Studio", path: "/interview/live", icon: Sparkles },
  { label: "Resume Analyser", path: "/resume", icon: FileText },
  { label: "Job Roles", path: "/job-roles", icon: Briefcase },
  { label: "Practice Questions", path: "/questions", icon: BookOpen },
  { label: "Coding Practice", path: "/coding", icon: Code2 },
  { label: "My Performance", path: "/performance", icon: BarChart3 },
  { label: "Interview History", path: "/history", icon: History },
  { label: "Improvement Plan", path: "/improvement-plan", icon: Target },
  { label: "Company Preparation", path: "/companies", icon: Building2 },
  { label: "Student Profile", path: "/profile", icon: UserCircle2 },
  { label: "Settings", path: "/settings", icon: Settings },
];

export default function DashboardLayout({ children, title, subtitle }) {
  const { user, logout, systemStatus } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [...STUDENT_NAV];
  if (user?.role === "officer" || user?.role === "admin") {
    navItems.push({ label: "Placement Officer", path: "/placement-officer", icon: GraduationCap });
  }
  if (user?.role === "admin") {
    navItems.push({ label: "Admin Console", path: "/admin", icon: Shield });
  }

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-5 border-b border-white/10 flex items-center justify-between">
        <Link to="/">
          <BrandLogo />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-[#9CA3AF] hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.path ||
            (item.path === "/performance" && pathname.startsWith("/reports/"));
          return (
            <Link
              key={item.path}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                active
                  ? "bg-[#C8FF32] text-[#090B0E] border border-[#C8FF32] shadow-glow font-bold"
                  : "text-[#9CA3AF] hover:text-white hover:bg-white/[0.05] font-medium"
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#090B0E]" : "text-[#C8FF32]/85"}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="glass-card rounded-xl p-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9CA3AF] font-medium">AI Engine</span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                systemStatus?.ai_engine?.configured ? "text-[#C8FF32]" : "text-[#9D8CFF]"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  systemStatus?.ai_engine?.configured ? "bg-[#C8FF32] animate-pulse" : "bg-[#9D8CFF]"
                }`}
              />
              {systemStatus?.ai_engine?.configured ? systemStatus.ai_engine.provider : "Needs Key"}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
            <p className="text-xs text-[#9CA3AF] capitalize truncate">
              {user?.role} · {user?.department}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign Out"
            className="p-2 rounded-lg text-[#9CA3AF] hover:text-[#090B0E] hover:bg-[#C8FF32] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090B0E] text-white flex relative">
      <div className="fixed inset-0 cyber-grid opacity-70 pointer-events-none" />
      <div className="fixed -top-40 right-1/4 w-[480px] h-[480px] rounded-full bg-[#C8FF32]/5 blur-[140px] pointer-events-none" />
      <div className="fixed bottom-0 left-1/3 w-[440px] h-[440px] rounded-full bg-[#9D8CFF]/8 blur-[140px] pointer-events-none" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 w-[268px] shrink-0 flex-col bg-[#0D1016]/95 border-r border-white/[0.08] sticky top-0 h-screen z-20">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-[#0D1016] border-r border-white/10 h-full">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        <header className="sticky top-0 z-30 bg-[#090B0E]/85 backdrop-blur-xl border-b border-white/[0.08] px-4 sm:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/[0.05] border border-white/12 text-[#C8FF32]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-[#9CA3AF] truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link to="/interview/setup" className="btn-primary text-xs sm:text-sm px-4 py-2">
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Start AI Interview</span>
              <span className="sm:hidden">Interview</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          <AIConfigBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
