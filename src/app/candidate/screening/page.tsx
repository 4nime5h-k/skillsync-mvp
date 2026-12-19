"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, SkillLevel } from "@/lib/types";

interface ScreeningQ {
  id: string;
  question: string;
  options_json: string[];
  correct_answer: string;
  category: string;
}

export default function CandidateScreeningPage() {
  const router = useRouter();
  const [questions, setQuestions] = useState<ScreeningQ[]>([]);
  const [flows, setFlows] = useState<Flow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    scorePct: number;
    level: SkillLevel;
    recommended: Flow[];
  } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("screening_questions").select("*"),
      supabase.from("flows").select("*").eq("status", "published"),
    ]).then(([{ data: qs }, { data: fls }]) => {
      setQuestions((qs as ScreeningQ[]) || []);
      setFlows((fls as Flow[]) || []);
      setLoading(false);
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correct_answer) correct += 1;
    }

    const scorePct =
      questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0;
    const level: SkillLevel =
      scorePct <= 40 ? "beginner" : scorePct <= 75 ? "intermediate" : "advanced";

    const recommended =
      level === "beginner"
        ? flows.filter((f) => f.slug === "web-basics" || f.slug === "ui-ux-figma")
        : level === "intermediate"
        ? flows.filter((f) => f.slug === "ui-ux-figma" || f.slug === "backend-apis")
        : flows.filter((f) => f.slug === "cloud-migration" || f.slug === "backend-apis");

    await supabase.from("screening_attempts").insert({
      user_id: user.id,
      score_pct: scorePct,
      assigned_level: level,
      recommended_flow_ids: recommended.map((f) => f.id),
      answers_json: answers,
    });

    setResult({ scorePct, level, recommended });
    setSubmitting(false);
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading 25-question diagnostic...</p>;
  }

  if (result) {
    return (
      <div className="mx-auto max-w-xl rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-[#27A644]" />
        <h1 className="mt-4 text-[20px] font-semibold">Diagnostic Complete</h1>
        <p className="mt-2 text-[14px] text-[var(--text-muted)]">
          Score:{" "}
          <span className="font-mono font-semibold text-[var(--text)]">
            {result.scorePct}%
          </span>{" "}
          · Level:{" "}
          <span className="font-mono uppercase text-[var(--accent)]">
            {result.level}
          </span>
        </p>

        {result.recommended.length > 0 && (
          <div className="mt-5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4 text-left">
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Recommended Flows for You:
            </p>
            <ul className="mt-2 space-y-1 text-[13px] font-medium">
              {result.recommended.map((f) => (
                <li key={f.id}>• {f.title}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 flex justify-center gap-2.5">
          <button
            type="button"
            onClick={() => router.push("/candidate/browse")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            Browse Flows <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => router.push("/candidate")}
            className="inline-flex h-9 items-center rounded-[6px] border border-[var(--border)] px-4 text-[13px] font-medium"
          >
            Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
          Onboarding Screening ({questions.length} MCQs)
        </p>
        <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
          Diagnostic Assessment
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Auto-scored into Beginner (0–40%), Intermediate (41–75%), or Advanced (76–100%).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {questions.map((q, idx) => (
          <div
            key={q.id}
            className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[13px] font-medium">
                <span className="mr-2 font-mono text-[12px] text-[var(--text-faint)]">
                  Q{idx + 1}.
                </span>
                {q.question}
              </p>
              <span className="shrink-0 rounded-[5px] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]">
                {q.category}
              </span>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {(q.options_json || []).map((opt) => (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${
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
                    onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                    className="accent-[var(--accent)]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting || questions.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
          >
            {submitting ? "Scoring..." : "Submit Diagnostic"}
          </button>
        </div>
      </form>
    </div>
  );
}
