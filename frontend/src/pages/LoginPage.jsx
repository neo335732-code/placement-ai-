import { useState } from "react";
import { ArrowRight, Lock, Mail, Sparkles } from "lucide-react";
import { Link, useNavigate } from "../utils/router";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/ui/BrandLogo";

const DEMO_ACCOUNTS = [
  { label: "Student Demo", email: "student@srit.edu", pass: "Student@123" },
  { label: "Placement Officer", email: "officer@srit.edu", pass: "Officer@123" },
  { label: "Admin Console", email: "admin@srit.edu", pass: "Admin@123" },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      if (user.role === "admin") navigate("/admin");
      else if (user.role === "officer") navigate("/placement-officer");
      else navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Unable to sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#16191E] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid opacity-70 pointer-events-none" />
      <div className="fixed -top-40 left-1/4 w-96 h-96 bg-[#F6A33B]/10 rounded-full blur-[130px]" />
      <div className="fixed -bottom-40 right-1/4 w-96 h-96 bg-[#9D8CFF]/12 rounded-full blur-[130px]" />

      <div className="relative z-10 w-full max-w-md glass-card rounded-3xl p-8 border border-white/10">
        <div className="flex items-center justify-between mb-6">
          <Link to="/">
            <BrandLogo />
          </Link>
          <span className="text-xs text-[#F6A33B] font-mono font-semibold px-2.5 py-1 rounded-full bg-[#F6A33B]/12 border border-[#F6A33B]/30">
            JWT Secured
          </span>
        </div>

        <h1 className="text-2xl font-bold text-white">Welcome Back</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Sign in to continue your personalized AI interview preparation.
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@srit.edu"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? "Signing In..." : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              setError("");
              setSubmitting(true);
              try {
                await login("student@srit.edu", "Student@123");
                navigate("/dashboard");
              } catch (err) {
                setError(err.message);
              } finally {
                setSubmitting(false);
              }
            }}
            className="w-full py-2.5 px-4 rounded-xl bg-[#F6A33B]/15 border border-[#F6A33B]/40 text-xs font-bold text-[#F6A33B] hover:bg-[#F6A33B] hover:text-[#16191E] transition-all"
          >
            1-Click Judge Demo Login (Student Portal)
          </button>
          <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#F6A33B]" />
            Or quick-fill any evaluation role:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="text-[11px] px-2 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#F6A33B]/50 text-[#9CA3AF] hover:text-white transition-all"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#9CA3AF]">
          New to PLACEMENT AI?{" "}
          <Link to="/register" className="text-[#F6A33B] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
