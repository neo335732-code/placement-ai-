import { useEffect, useState } from "react";
import { Bookmark, Eye, EyeOff, Search, Sparkles } from "lucide-react";
import DashboardLayout from "../layouts/DashboardLayout";
import { PageReveal } from "../animations/MotionPrimitives";
import { api } from "../services/api";

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [revealed, setRevealed] = useState({});

  const loadQuestions = async () => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (difficulty) params.set("difficulty", difficulty);
    if (search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    const list = await api.get(`/questions${qs ? `?${qs}` : ""}`);
    setQuestions(list);
  };

  useEffect(() => {
    loadQuestions();
  }, [category, difficulty]);

  const toggleBookmark = async (id) => {
    const res = await api.post(`/questions/${id}/bookmark`, {});
    setQuestions((prev) =>
      prev.map((q) => (q.id === id ? { ...q, bookmarked: res.bookmarked } : q))
    );
  };

  const visible = onlyBookmarked ? questions.filter((q) => q.bookmarked) : questions;

  return (
    <DashboardLayout
      title="Practice Question Bank"
      subtitle="Curated & AI-generated technical, HR, behavioural, and aptitude practice questions"
    >
      <PageReveal className="space-y-5">
        <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadQuestions()}
              placeholder="Search topic or question..."
              className="input-field pl-10"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field w-40"
          >
            <option value="">All Categories</option>
            <option value="Technical">Technical</option>
            <option value="HR">HR</option>
            <option value="Behavioural">Behavioural</option>
            <option value="Aptitude">Aptitude</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="input-field w-36"
          >
            <option value="">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
          <button
            type="button"
            onClick={() => setOnlyBookmarked((v) => !v)}
            className={`btn-secondary text-xs px-3.5 py-2.5 ${
              onlyBookmarked ? "border-[#F6A33B] text-[#F6A33B]" : ""
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            Bookmarked
          </button>
          <button type="button" onClick={loadQuestions} className="btn-primary text-xs px-4 py-2.5">
            Search
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((q) => {
            const isOpen = !!revealed[q.id];
            return (
              <div key={q.id} className="glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#F6A33B] text-[#16191E] font-bold">
                        {q.category}
                      </span>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/[0.04] text-[#9CA3AF]">
                        {q.difficulty}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#9D8CFF]/18 text-[#C4B5FD] font-semibold">
                        {q.company_tag}
                      </span>
                      {q.is_ai_generated && (
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-[#9CA3AF]">
                          <Sparkles className="w-2.5 h-2.5 text-[#F6A33B]" /> AI Practice
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleBookmark(q.id)}
                      className={`p-1.5 rounded-lg transition-colors ${
                        q.bookmarked ? "text-[#F6A33B]" : "text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${q.bookmarked ? "fill-current" : ""}`} />
                    </button>
                  </div>

                  <h3 className="text-base font-bold text-white">{q.title}</h3>
                  <p className="text-sm text-[#9CA3AF] leading-relaxed">{q.question_text}</p>

                  <div className="flex flex-wrap gap-1.5">
                    {(q.key_concepts || []).map((c) => (
                      <span key={c} className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.04] text-white">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setRevealed((p) => ({ ...p, [q.id]: !p[q.id] }))}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F6A33B] hover:underline"
                  >
                    {isOpen ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {isOpen ? "Hide Sample Answer" : "Reveal Model Answer"}
                  </button>

                  {isOpen && (
                    <div className="mt-3 rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs text-white leading-relaxed">
                      {q.sample_answer}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </PageReveal>
    </DashboardLayout>
  );
}
