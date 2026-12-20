"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { Flow } from "@/lib/types";

interface FlowMcqRow {
  id: string;
  step_id: string | null;
  question: string;
  options_json: string[];
  correct_answer: string;
}

export default function FlowFinalTestPage() {
  const { id: flowId } = useParams<{ id: string }>();
  const router = useRouter();

  const [flow, setFlow] = useState<Flow | null>(null);
  const [gateMcqs, setGateMcqs] = useState<FlowMcqRow[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [mcqPassed, setMcqPassed] = useState(false);
  const [mcqScore, setMcqScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [{ data: f }, { data: q }, { data: enr }] = await Promise.all([
        supabase.from("flows").select("*").eq("id", flowId).single(),
        supabase.from("flow_mcqs").select("*").eq("flow_id", flowId).is("step_id", null),
        user
          ? supabase
              .from("enrollments")
              .select("mcq_passed, mcq_score_pct")
              .eq("user_id", user.id)
              .eq("flow_id", flowId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

      setFlow(f as Flow | null);
      setGateMcqs((q as FlowMcqRow[]) || []);
      setMcqPassed(Boolean(enr?.mcq_passed));
      setMcqScore(enr?.mcq_score_pct ?? null);
      setLoading(false);
    };

    queueMicrotask(() => {
      void load();
    });
  }, [flowId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flow) return;
    setSubmitting(true);
    setFeedback(null);

    let correct = 0;
    for (const q of gateMcqs) {
      if (answers[q.id] === q.correct_answer) correct += 1;
    }
    const pct = gateMcqs.length > 0 ? Math.round((correct / gateMcqs.length) * 100) : 100;
    const passed = pct >= (flow.pass_threshold || 80);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("enrollments").upsert(
      {
        user_id: user.id,
        flow_id: flowId,
        status: "active",
        mcq_score_pct: pct,
        mcq_passed: passed,
      },
      { onConflict: "user_id,flow_id" }
    );

    if (passed && !mcqPassed) {
      await awardCreditsAndStreak(
        supabase,
        user.id,
        25,
        `Passed ${flow.pass_threshold}% Final Gate: ${flow.title}`,
        "flow_gate"
      );
      router.refresh();
    }

    setMcqScore(pct);
    setMcqPassed(passed);
    setFeedback(
      passed
        ? `Passed with ${pct}%! +25 Credits awarded. Project submission is now unlocked.`
        : `Scored ${pct}%. You need ${flow.pass_threshold || 80}% or higher to unlock project submission—review the modules and try again.`
    );
    setSubmitting(false);
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading final test...</p>;
  }

  if (!flow) {
    return <p className="text-[13px]">Flow not found.</p>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/candidate/flows/${flow.id}`}
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {flow.title}
        </Link>
        {mcqScore !== null && (
          <span
            className={`rounded-full px-3 py-1 font-mono text-[12px] font-medium ${
              mcqPassed
                ? "bg-[#27A644]/15 text-[#27A644]"
                : "bg-[#EB5757]/15 text-[#EB5757]"
            }`}
          >
            Last Score: {mcqScore}% {mcqPassed ? "✓ Passed" : "— Retry"}
          </span>
        )}
      </div>

      <div className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
          <div>
            <h1 className="text-[20px] font-semibold tracking-[-0.015em]">
              {flow.title} — Mandatory {flow.pass_threshold}% Final Test
            </h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Practical workflow, debugging, and architecture scenarios ({gateMcqs.length} questions). Passing unlocks Project Submission and awards +25 Credits.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {gateMcqs.map((q, idx) => (
            <div key={q.id} className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-[13px] font-medium">
                <span className="mr-2 font-mono text-[12px] text-[var(--text-faint)]">
                  Q{idx + 1}.
                </span>
                {q.question}
              </p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {(q.options_json || []).map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] transition ${
                      answers[q.id] === opt
                        ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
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

          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-[6px] border p-3 text-[12px] ${
                mcqPassed
                  ? "border-[#27A644]/30 bg-[#27A644]/10 text-[#27A644]"
                  : "border-[#EB5757]/30 bg-[#EB5757]/10 text-[#EB5757]"
              }`}
            >
              {mcqPassed && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              <span>{feedback}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
            >
              {submitting ? "Grading..." : "Submit Final Test"}
            </button>

            {mcqPassed && (
              <Link
                href={`/candidate/projects?flow=${flow.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#27A644]/40 bg-[#27A644]/15 px-4 text-[13px] font-medium text-[#27A644]"
              >
                Proceed to Project Submission <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
