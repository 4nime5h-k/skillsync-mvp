"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ExternalLink, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";

interface FlowStepRow {
  id: string;
  step_order: number;
  level: string;
  title: string;
  resource_url: string;
  resource_label: string;
  description: string;
}

interface FlowMcqRow {
  id: string;
  question: string;
  options_json: string[];
  correct_answer: string;
}

export default function FlowWorkspacePage() {
  const { id: flowId } = useParams<{ id: string }>();

  const [flow, setFlow] = useState<Flow | null>(null);
  const [steps, setSteps] = useState<FlowStepRow[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [mcqs, setMcqs] = useState<FlowMcqRow[]>([]);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, string>>({});
  const [mcqPassed, setMcqPassed] = useState(false);
  const [mcqScore, setMcqScore] = useState<number | null>(null);
  const [mcqFeedback, setMcqFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: f }, { data: s }, { data: q }, { data: prog }, { data: enr }] =
      await Promise.all([
        supabase.from("flows").select("*").eq("id", flowId).single(),
        supabase
          .from("flow_steps")
          .select("*")
          .eq("flow_id", flowId)
          .order("step_order", { ascending: true }),
        supabase.from("flow_mcqs").select("*").eq("flow_id", flowId),
        user
          ? supabase
              .from("step_progress")
              .select("step_id")
              .eq("user_id", user.id)
              .eq("flow_id", flowId)
          : Promise.resolve({ data: [] }),
        user
          ? supabase
              .from("enrollments")
              .select("mcq_passed, mcq_score_pct")
              .eq("user_id", user.id)
              .eq("flow_id", flowId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

    setFlow(f as Flow);
    setSteps((s as FlowStepRow[]) || []);
    setMcqs((q as FlowMcqRow[]) || []);
    setCompletedIds(new Set((prog || []).map((p: { step_id: string }) => p.step_id)));
    setMcqPassed(Boolean(enr?.mcq_passed));
    setMcqScore(enr?.mcq_score_pct ?? null);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowId]);

  const toggleStep = async (stepId: string) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (completedIds.has(stepId)) {
      await supabase
        .from("step_progress")
        .delete()
        .eq("user_id", user.id)
        .eq("step_id", stepId);
    } else {
      await supabase.from("step_progress").upsert(
        {
          user_id: user.id,
          flow_id: flowId,
          step_id: stepId,
        },
        { onConflict: "user_id,step_id" }
      );
    }
    await load();
  };

  const submitMcqGate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flow) return;
    setMcqFeedback(null);

    let correct = 0;
    for (const q of mcqs) {
      if (mcqAnswers[q.id] === q.correct_answer) correct += 1;
    }
    const pct = mcqs.length > 0 ? Math.round((correct / mcqs.length) * 100) : 100;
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

    setMcqScore(pct);
    setMcqPassed(passed);
    setMcqFeedback(
      passed
        ? `Passed with ${pct}%! Project submission is now unlocked.`
        : `Scored ${pct}%. You need ${flow.pass_threshold || 80}% or higher to unlock project submission—review the resources and retry.`
    );
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flow workspace...</p>;
  if (!flow) return <p className="text-[13px]">Flow not found.</p>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#27A644]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]">
              {flow.badge_name}
            </span>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {completedIds.size}/{steps.length} steps done
            </span>
          </div>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.015em]">{flow.title}</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">{flow.description}</p>
        </div>

        {mcqPassed ? (
          <Link
            href={`/candidate/projects?flow=${flow.id}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            Submit Project <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <span className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-[12px] font-medium text-[var(--text-muted)]">
            <Lock className="h-3.5 w-3.5" /> Pass {flow.pass_threshold}% Gate to Submit
          </span>
        )}
      </div>

      {/* Curated Free Steps */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-medium">1. Curated Free Learning Steps</h2>
        <div className="space-y-2.5">
          {steps.map((s) => {
            const done = completedIds.has(s.id);
            return (
              <div
                key={s.id}
                className="flex flex-col justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleStep(s.id)}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border transition ${
                      done
                        ? "border-[#27A644] bg-[#27A644]/15 text-[#27A644]"
                        : "border-[var(--border-strong)] bg-[var(--bg)] text-transparent hover:border-[var(--accent)]"
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-[var(--text-faint)]">
                        Step {s.step_order} · {s.level}
                      </span>
                    </div>
                    <h3 className="text-[14px] font-medium">{s.title}</h3>
                    {s.description && (
                      <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{s.description}</p>
                    )}
                  </div>
                </div>

                <a
                  href={s.resource_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                >
                  {s.resource_label} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mandatory 80% Practical MCQ Gate */}
      <section className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[16px] font-semibold">
              2. Mandatory {flow.pass_threshold}% Practical MCQ Gate
            </h2>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              Tests real-world workflows, shortcuts, and practical judgment before unlocking submission.
            </p>
          </div>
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

        <form onSubmit={submitMcqGate} className="mt-5 space-y-4">
          {mcqs.map((q, idx) => (
            <div key={q.id} className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-[13px] font-medium">
                <span className="mr-2 font-mono text-[12px] text-[var(--text-faint)]">Q{idx + 1}.</span>
                {q.question}
              </p>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {(q.options_json || []).map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-3 py-2 text-[12px] ${
                      mcqAnswers[q.id] === opt
                        ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={mcqAnswers[q.id] === opt}
                      onChange={() => setMcqAnswers((p) => ({ ...p, [q.id]: opt }))}
                      className="accent-[var(--accent)]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {mcqFeedback && (
            <div
              className={`rounded-[6px] border p-3 text-[12px] ${
                mcqPassed
                  ? "border-[#27A644]/30 bg-[#27A644]/10 text-[#27A644]"
                  : "border-[#EB5757]/30 bg-[#EB5757]/10 text-[#EB5757]"
              }`}
            >
              {mcqFeedback}
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
            >
              Verify {flow.pass_threshold}% Gate
            </button>
            {mcqPassed && (
              <Link
                href={`/candidate/projects?flow=${flow.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] px-4 text-[13px] font-medium hover:bg-[var(--surface-hover)]"
              >
                Go to Project Submission <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
