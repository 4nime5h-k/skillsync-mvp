"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ScreeningQuestion, SkillLevel } from "@/lib/types";

export default function CandidateScreeningPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<ScreeningQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ scorePct: number; level: SkillLevel } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("screening_questions")
      .select("*")
      .eq("scope", "onboarding")
      .then(({ data, error: err }) => {
        if (err) setError(err.message);
        setQuestions((data as ScreeningQuestion[]) || []);
        setLoading(false);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setSubmitting(false);
      return;
    }

    const mcqs = questions.filter((q) => q.question_type === "mcq");
    let correct = 0;
    for (const q of mcqs) {
      if (answers[q.id] === q.correct_answer) correct += 1;
    }
    const scorePct = mcqs.length > 0 ? Math.round((correct / mcqs.length) * 100) : 0;
    const assignedLevel: SkillLevel =
      scorePct <= 40 ? "beginner" : scorePct <= 75 ? "intermediate" : "advanced";

    const { error: insertErr } = await supabase.from("screening_attempts").insert({
      user_id: user.id,
      flow_id: null,
      score_pct: scorePct,
      assigned_level: assignedLevel,
      answers_json: answers,
    });

    if (insertErr) {
      setError(insertErr.message);
      setSubmitting(false);
      return;
    }

    setResult({ scorePct, level: assignedLevel });
    setSubmitting(false);
  };

  if (loading) {
    return <p className="text-sm text-[var(--text-muted)]">Loading screening questions...</p>;
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
        <h1 className="mt-4 text-xl font-semibold">Screening Complete</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          MCQ Score: <span className="font-mono font-semibold text-[var(--text)]">{result.scorePct}%</span> · Assigned Level:{" "}
          <span className="font-mono uppercase text-[var(--accent)]">{result.level}</span>
        </p>
        <p className="mt-2 text-xs text-[var(--text-muted)]">
          Your typed answers have been saved for Expert Validators to review alongside your projects.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/candidate/browse")}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
          >
            Browse Flows <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => router.push("/candidate")}
            className="inline-flex h-9 items-center rounded-md border border-[var(--border)] px-4 text-xs font-medium"
          >
            Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">
          Onboarding Screening ({questions.length} Questions)
        </p>
        <h1 className="mt-1 text-xl font-semibold">Diagnostic Placement</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          MCQs auto-score your starting level (0–40% Beginner, 41–75% Intermediate, 76–100% Advanced). Short typed answers help Expert Validators understand your background.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-sm font-medium">
              <span className="mr-2 font-mono text-xs text-[var(--text-muted)]">Q{idx + 1}.</span>
              {q.prompt}
            </p>

            {q.question_type === "mcq" ? (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(q.options_json || []).map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs transition ${
                      answers[q.id] === opt
                        ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      value={opt}
                      checked={answers[q.id] === opt}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      className="accent-[var(--accent)]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : (
              <textarea
                rows={3}
                value={answers[q.id] || ""}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Write a brief, honest answer..."
                className="mt-3 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-3 text-xs outline-none focus:border-[var(--accent)]"
              />
            )}
          </div>
        ))}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || questions.length === 0}
            className="inline-flex h-10 items-center gap-1.5 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-white disabled:opacity-50"
          >
            {submitting ? "Scoring..." : "Submit Screening"}
          </button>
        </div>
      </form>
    </div>
  );
}
