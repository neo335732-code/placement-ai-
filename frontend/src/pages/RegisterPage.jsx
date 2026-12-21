import { useState } from "react";
import { ArrowRight, GraduationCap, Lock, Mail, User } from "lucide-react";
import { Link, useNavigate } from "../utils/router";
import { useAuth } from "../context/AuthContext";
import BrandLogo from "../components/ui/BrandLogo";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "student",
    college_name: "SRIT Campus",
    department: "Computer Science & Engineering",
    graduation_year: 2027,
    cgpa: 8.5,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await register({
        ...form,
        graduation_year: Number(form.graduation_year),
        cgpa: Number(form.cgpa),
      });
      navigate(user.role === "officer" ? "/placement-officer" : "/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#16191E] flex items-center justify-center p-4 relative overflow-hidden">
      <div className="fixed inset-0 cyber-grid opacity-70 pointer-events-none" />
      <div className="fixed -bottom-40 right-1/4 w-96 h-96 bg-[#9D8CFF]/14 rounded-full blur-[130px]" />

      <div className="relative z-10 w-full max-w-lg glass-card rounded-3xl p-8 border border-white/10">
        <Link to="/" className="inline-block mb-6">
          <BrandLogo />
        </Link>

        <h1 className="text-2xl font-bold text-white">Create Your Account</h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Start personalized AI mock interviews, resume analysis, and placement coaching.
        </p>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-500/15 border border-rose-400/40 px-4 py-3 text-xs text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Rithik Kumar"
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Account Type</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="input-field"
              >
                <option value="student">Student</option>
                <option value="officer">Placement Officer</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Campus / Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="student@srit.edu"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Create a strong password"
                className="input-field pl-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">College</label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={form.college_name}
                  onChange={(e) => setForm({ ...form, college_name: e.target.value })}
                  className="input-field pl-10"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">
                Graduation Year
              </label>
              <input
                type="number"
                min={2020}
                max={2035}
                value={form.graduation_year}
                onChange={(e) => setForm({ ...form, graduation_year: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-[#9CA3AF] block mb-1.5">CGPA</label>
              <input
                type="number"
                step="0.01"
                min={0}
                max={10}
                value={form.cgpa}
                onChange={(e) => setForm({ ...form, cgpa: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? "Creating Account..." : "Launch My Placement AI"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#9CA3AF]">
          Already registered?{" "}
          <Link to="/login" className="text-[#F6A33B] font-semibold hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
