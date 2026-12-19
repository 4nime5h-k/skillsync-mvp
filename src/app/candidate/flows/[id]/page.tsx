"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, ExternalLink, Lock, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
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
  step_id: string | null;
  question: string;
  options_json: string[];
  correct_answer: string;
}

export default function FlowWorkspacePage() {
  const { id: flowId } = useParams<{ id: string }>();
  const router = useRouter();

  const [flow, setFlow] = useState<Flow | null>(null);
  const [nextFlows, setNextFlows] = useState<Flow[]>([]);
  const [steps, setSteps] = useState<FlowStepRow[]>([]);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [mcqs, setMcqs] = useState<FlowMcqRow[]>([]);
  const [openStepQuizId, setOpenStepQuizId] = useState<string | null>(null);
  const [stepAnswers, setStepAnswers] = useState<Record<string, string>>({});
  const [stepQuizFeedback, setStepQuizFeedback] = useState<Record<string, string>>({});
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

    const loadedFlow = f as Flow | null;
    setFlow(loadedFlow);
    setSteps((s as FlowStepRow[]) || []);
    setMcqs((q as FlowMcqRow[]) || []);
    setCompletedIds(new Set((prog || []).map((p: { step_id: string }) => p.step_id)));
    setMcqPassed(Boolean(enr?.mcq_passed));
    setMcqScore(enr?.mcq_score_pct ?? null);

    if (loadedFlow?.next_flow_ids && loadedFlow.next_flow_ids.length > 0) {
      const { data: nf } = await supabase
        .from("flows")
        .select("*")
        .in("id", loadedFlow.next_flow_ids)
        .eq("status", "published");
      setNextFlows((nf as Flow[]) || []);
    } else {
      setNextFlows([]);
    }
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

  const submitStepQuiz = async (stepId: string, stepQuestions: FlowMcqRow[]) => {
    let correct = 0;
    for (const q of stepQuestions) {
      if (stepAnswers[q.id] === q.correct_answer) correct += 1;
    }
    const pct = stepQuestions.length > 0 ? Math.round((correct / stepQuestions.length) * 100) : 100;
    const passed = pct >= 60;

    if (!passed) {
      setStepQuizFeedback((p) => ({
        ...p,
        [stepId]: `Scored ${pct}% (${correct}/${stepQuestions.length}). Need at least 60% to pass this step.`,
      }));
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const alreadyDone = completedIds.has(stepId);
    await supabase.from("step_progress").upsert(
      {
        user_id: user.id,
        flow_id: flowId,
        step_id: stepId,
        quiz_score_pct: pct,
        quiz_passed: true,
      },
      { onConflict: "user_id,step_id" }
    );

    if (!alreadyDone) {
      await awardCreditsAndStreak(
        supabase,
        user.id,
        10,
        `Passed step quiz in ${flow?.title || "Flow"}`,
        "step_quiz"
      );
      router.refresh();
    }

    setStepQuizFeedback((p) => ({
      ...p,
      [stepId]: `Passed (${pct}%)! ${!alreadyDone ? "+10 Credits awarded." : "Step verified."}`,
    }));
    setOpenStepQuizId(null);
    await load();
  };

  const gateMcqs = mcqs.filter((m) => !m.step_id);

  const submitMcqGate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flow) return;
    setMcqFeedback(null);

    let correct = 0;
    for (const q of gateMcqs) {
      if (mcqAnswers[q.id] === q.correct_answer) correct += 1;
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#27A644]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]">
              {flow.badge_name}
            </span>
            {flow.is_expert_designed && (
              <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#D946EF]">
                Designed by Expert Validator
              </span>
            )}
            {(flow.level_tier ?? 1) > 1 && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                Level {flow.level_tier}
              </span>
            )}
            <span className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              {flow.is_paid ? `$${flow.price_usd ?? 19}` : "Free"}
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

      {/* Curated Free Steps + Per-Step 5-MCQ Checks */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-medium">1. Curated Learning Steps &amp; Per-Step Checks (+10 Credits each)</h2>
        <div className="space-y-2.5">
          {steps.map((s) => {
            const done = completedIds.has(s.id);
            const stepQuestions = mcqs.filter((m) => m.step_id === s.id);
            const isQuizOpen = openStepQuizId === s.id;
            return (
              <div
                key={s.id}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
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
                        {done && (
                          <span className="font-mono text-[10px] text-[#27A644]">Verified (+10 Credits)</span>
                        )}
                      </div>
                      <h3 className="text-[14px] font-medium">{s.title}</h3>
                      {s.description && (
                        <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">{s.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={s.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                    >
                      {s.resource_label} <ExternalLink className="h-3 w-3" />
                    </a>
                    {stepQuestions.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOpenStepQuizId(isQuizOpen ? null : s.id)}
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[6px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 text-[12px] font-medium text-[var(--text)]"
                      >
                        {stepQuestions.length}-MCQ Check
                        {isQuizOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                      </button>
                    )}
                  </div>
                </div>

                {stepQuizFeedback[s.id] && (
                  <p className="mt-2.5 text-[12px] text-[#27A644]">{stepQuizFeedback[s.id]}</p>
                )}

                {isQuizOpen && stepQuestions.length > 0 && (
                  <div className="mt-4 space-y-3 border-t border-[var(--border)] pt-4">
                    {stepQuestions.map((sq, qIdx) => (
                      <div key={sq.id} className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                        <p className="text-[12px] font-medium">
                          <span className="mr-1.5 font-mono text-[var(--text-faint)]">Q{qIdx + 1}.</span>
                          {sq.question}
                        </p>
                        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                          {(sq.options_json || []).map((opt) => (
                            <label
                              key={opt}
                              className={`flex cursor-pointer items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-[12px] ${
                                stepAnswers[sq.id] === opt
                                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text)]"
                                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                              }`}
                            >
                              <input
                                type="radio"
                                name={sq.id}
                                checked={stepAnswers[sq.id] === opt}
                                onChange={() => setStepAnswers((p) => ({ ...p, [sq.id]: opt }))}
                                className="accent-[var(--accent)]"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => submitStepQuiz(s.id, stepQuestions)}
                      className="inline-flex h-8 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                    >
                      Submit Step Check
                    </button>
                  </div>
                )}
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
          {gateMcqs.map((q, idx) => (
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

      {/* What to Learn Next Recommendations */}
      {nextFlows.length > 0 && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[15px] font-semibold">3. What to Learn Next</h2>
          </div>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Recommended Level 2 &amp; follow-up flows once you complete {flow.title}.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {nextFlows.map((nf) => (
              <Link
                key={nf.id}
                href={`/candidate/flows/${nf.id}`}
                className={`flex items-center justify-between rounded-[8px] border bg-[var(--bg)] p-4 transition hover:border-[var(--border-strong)] ${
                  nf.is_expert_designed ? "border-[#D946EF]/45" : "border-[var(--border)]"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-medium">{nf.title}</span>
                    {nf.is_expert_designed && (
                      <span className="rounded-full bg-[#D946EF]/15 px-2 py-0.5 text-[10px] font-medium text-[#D946EF]">
                        Expert Designed
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    Level {nf.level_tier ?? 1} · {nf.badge_name}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
