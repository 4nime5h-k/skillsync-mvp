"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  ExternalLink,
  FolderGit2,
  Lock,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { Flow } from "@/lib/types";
import {
  buildFlowQuestionBundle,
  FlowQuestionBundle,
  RichQuestion,
} from "@/lib/flow-question-bank";
import { RichQuizCard } from "@/components/rich-quiz-card";
import { getDetailedProjectBrief } from "@/lib/project-briefs";

interface ExtraResource {
  label: string;
  url: string;
  kind: "YouTube" | "Docs" | "GitHub" | "Community" | string;
}

interface FlowStepRow {
  id: string;
  step_order: number;
  level: string;
  title: string;
  resource_url: string;
  resource_label: string;
  description: string;
  extra_resources?: ExtraResource[];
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
  const [mcqPassed, setMcqPassed] = useState(false);
  const [mcqScore, setMcqScore] = useState<number | null>(null);
  const [learningMode, setLearningMode] = useState<"fresh" | "placed" | "placement_quiz" | null>(null);
  const [activeModuleIdx, setActiveModuleIdx] = useState(0);

  // Per-module quiz state (RichQuestion + reasoning + post-submit review)
  const [stepAnswers, setStepAnswers] = useState<Record<string, string>>({});
  const [stepReasonings, setStepReasonings] = useState<Record<string, string>>({});
  const [stepSubmitted, setStepSubmitted] = useState<Record<string, boolean>>({});
  const [stepQuizFeedback, setStepQuizFeedback] = useState<
    Record<string, { ok: boolean; pct: number; msg: string }>
  >({});

  // Placement check state ("I Already Know Stuff" — Intermediate to Hard)
  const [placementAnswers, setPlacementAnswers] = useState<Record<string, string>>({});
  const [placementReasonings, setPlacementReasonings] = useState<Record<string, string>>({});
  const [placementSubmitted, setPlacementSubmitted] = useState(false);
  const [placementSummary, setPlacementSummary] = useState<{
    pct: number;
    correct: number;
    total: number;
    placedLevel: string;
    skipCount: number;
  } | null>(null);
  const [placementResult, setPlacementResult] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);

  const load = async (preserveMode = false) => {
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
              .select("mcq_passed, mcq_score_pct, learning_mode")
              .eq("user_id", user.id)
              .eq("flow_id", flowId)
              .maybeSingle()
          : Promise.resolve({ data: null }),
      ]);

    const loadedFlow = f as Flow | null;
    const loadedSteps = (s as FlowStepRow[]) || [];
    const doneSet = new Set((prog || []).map((p: { step_id: string }) => p.step_id));

    setFlow(loadedFlow);
    setSteps(loadedSteps);
    setMcqs((q as FlowMcqRow[]) || []);
    setCompletedIds(doneSet);
    setMcqPassed(Boolean(enr?.mcq_passed));
    setMcqScore(enr?.mcq_score_pct ?? null);

    if (!preserveMode) {
      if (enr?.learning_mode === "fresh" || enr?.learning_mode === "placed") {
        setLearningMode(enr.learning_mode);
      } else if (doneSet.size > 0 || enr?.mcq_passed) {
        setLearningMode("fresh");
      } else {
        setLearningMode(null);
      }
    }

    // Set active module to first incomplete module
    const firstIncomplete = loadedSteps.findIndex((st) => !doneSet.has(st.id));
    setActiveModuleIdx(firstIncomplete >= 0 ? firstIncomplete : Math.max(0, loadedSteps.length - 1));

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

  const chooseStartFresh = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("enrollments").upsert(
        {
          user_id: user.id,
          flow_id: flowId,
          status: "active",
          learning_mode: "fresh",
          created_at: new Date().toISOString(),
        },
        { onConflict: "user_id,flow_id" }
      );
    }
    setLearningMode("fresh");
    setActiveModuleIdx(0);
  };

  const questionBundle: FlowQuestionBundle | null = flow
    ? buildFlowQuestionBundle(flow, mcqs, steps)
    : null;

  const placementQuestions: RichQuestion[] = questionBundle?.placementQuestions || [];

  const submitPlacementCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    const qs = placementQuestions;
    let correct = 0;
    for (const q of qs) {
      if (placementAnswers[q.id] === q.correctAnswer) correct += 1;
    }
    const pct = qs.length > 0 ? Math.round((correct / qs.length) * 100) : 0;

    // Place past modules based on placement score
    const skipCount =
      pct >= 80
        ? Math.max(0, Math.min(3, steps.length - 1))
        : pct >= 50
        ? Math.max(0, Math.min(2, steps.length - 1))
        : 0;
    const placedLevel = pct >= 80 ? "advanced" : pct >= 50 ? "intermediate" : "beginner";

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("enrollments").upsert(
        {
          user_id: user.id,
          flow_id: flowId,
          status: "active",
          placed_level: placedLevel,
          learning_mode: "placed",
          created_at: new Date().toISOString(),
        },
        { onConflict: "user_id,flow_id" }
      );

      if (skipCount > 0) {
        await supabase.from("step_progress").upsert(
          steps.slice(0, skipCount).map((st) => ({
            user_id: user.id,
            flow_id: flowId,
            step_id: st.id,
            quiz_score_pct: pct,
            quiz_passed: true,
          })),
          { onConflict: "user_id,step_id" }
        );
      }
    }

    setPlacementSubmitted(true);
    setPlacementSummary({
      pct,
      correct,
      total: qs.length,
      placedLevel,
      skipCount,
    });
    setPlacementResult(
      `Scored ${pct}% (${correct}/${qs.length} · ${placedLevel}). ${
        skipCount > 0
          ? `Placed you past the first ${skipCount} foundational modules.`
          : "Starting from Module 1 so you build solid fundamentals."
      }`
    );
  };

  const submitModuleQuiz = async (stepId: string, stepQuestions: RichQuestion[]) => {
    let correct = 0;
    for (const q of stepQuestions) {
      if (stepAnswers[q.id] === q.correctAnswer) correct += 1;
    }
    const pct = stepQuestions.length > 0 ? Math.round((correct / stepQuestions.length) * 100) : 100;
    const passed = pct >= 60;

    setStepSubmitted((p) => ({ ...p, [stepId]: true }));

    if (!passed) {
      setStepQuizFeedback((p) => ({
        ...p,
        [stepId]: {
          ok: false,
          pct,
          msg: `Score: ${pct}% (${correct}/${stepQuestions.length}). Review the green/red explanations above, then retry (minimum 60% required).`,
        },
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
        1,
        `Completed module quiz in ${flow?.title || "Flow"}`,
        "step_quiz"
      );
      router.refresh();
    }

    setCompletedIds((prev) => new Set(prev).add(stepId));
    setStepQuizFeedback((p) => ({
      ...p,
      [stepId]: {
        ok: true,
        pct,
        msg: `Score: ${pct}% (${correct}/${stepQuestions.length}) — Module Passed! ${
          !alreadyDone ? "+1 Credit awarded. " : ""
        }Review your answers above or continue to the next module.`,
      },
    }));
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading flow workspace...</p>;
  }
  if (!flow) {
    return <p className="text-[13px]">Flow not found.</p>;
  }

  const activeStep = steps[activeModuleIdx] || steps[0];
  const activeStepQuestions: RichQuestion[] = activeStep
    ? questionBundle?.byStepId[activeStep.id] || []
    : [];
  const projectBrief = getDetailedProjectBrief(flow);

  const resourceIcon = (kind: string) => {
    if (kind === "YouTube") return <PlayCircle className="h-3.5 w-3.5 text-[#EB5757]" />;
    if (kind === "GitHub") return <FolderGit2 className="h-3.5 w-3.5 text-[var(--text)]" />;
    return <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />;
  };

  return (
    <div className="space-y-7">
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
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {completedIds.size}/{steps.length} modules done
            </span>
          </div>
          <h1 className="mt-2 text-[24px] font-semibold tracking-[-0.015em]">{flow.title}</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">{flow.description}</p>
        </div>

        <div className="flex items-center gap-2">
          {learningMode !== null && (
            <button
              type="button"
              onClick={() => setLearningMode(null)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Switch Mode
            </button>
          )}
          <Link
            href={`/candidate/flows/${flow.id}/test`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            {mcqPassed ? "Retake Final Test" : "Take the Test"} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* ENTRY CHOICE SCREEN: Start Fresh vs I Already Know Stuff */}
      {learningMode === null && (
        <section className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
            Choose Your Path
          </p>
          <h2 className="mt-1 text-[18px] font-semibold">
            How would you like to approach {flow.title}?
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Pick whether you want to learn step-by-step from true basics (like an Oracle free course) or take a quick placement check to skip basics you already know.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={chooseStartFresh}
              className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-5 text-left transition hover:border-[var(--accent)]"
            >
              <div>
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#27A644]/15 text-[#27A644]">
                  <Compass className="h-4 w-4" />
                </div>
                <h3 className="mt-3 text-[15px] font-semibold">Start Fresh (From True Basics)</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                  Follow the full {steps.length}-module roadmap.sh syllabus from Module 1 upward—each module pairs curated YouTube, official docs, and GitHub guides with a module MCQ check.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-[#27A644]">
                Start Module 1 <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setLearningMode("placement_quiz")}
              className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-5 text-left transition hover:border-[var(--accent)]"
            >
              <div>
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--accent)]/15 text-[var(--accent)]">
                  <Zap className="h-4 w-4" />
                </div>
                <h3 className="mt-3 text-[15px] font-semibold">I Already Know Stuff</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                  Take a {placementQuestions.length || 10}-question Intermediate-to-Hard placement check with reasoning boxes and instant green/red review to skip basics you already mastered.
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)]">
                Start Placement Check <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          </div>
        </section>
      )}

      {/* PLACEMENT CHECK ("I Already Know Stuff" — Intermediate to High-Level) */}
      {learningMode === "placement_quiz" && (
        <section className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[var(--accent)]">
                Intermediate → Hard Diagnostic
              </span>
              <h2 className="mt-1.5 text-[17px] font-semibold">
                {flow.title} — Placement Check ({placementQuestions.length} Questions)
              </h2>
              <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                Select the best answer and write why it is correct below each question. After Final Submit, your percentage and green/red explanations appear.
              </p>
            </div>
            {placementSubmitted && placementSummary && (
              <span
                className={`rounded-full px-3 py-1 font-mono text-[12px] font-semibold ${
                  placementSummary.pct >= 50
                    ? "bg-[#27A644]/15 text-[#27A644]"
                    : "bg-[#F0BF00]/15 text-[#F0BF00]"
                }`}
              >
                Score: {placementSummary.pct}% ({placementSummary.correct}/{placementSummary.total})
              </span>
            )}
          </div>

          <form onSubmit={submitPlacementCheck} className="mt-5 space-y-4">
            {placementQuestions.map((q, idx) => (
              <RichQuizCard
                key={q.id}
                index={idx}
                question={q}
                selectedOption={placementAnswers[q.id]}
                reasoning={placementReasonings[q.id] || ""}
                submitted={placementSubmitted}
                onSelectOption={(opt) =>
                  setPlacementAnswers((p) => ({ ...p, [q.id]: opt }))
                }
                onChangeReasoning={(txt) =>
                  setPlacementReasonings((p) => ({ ...p, [q.id]: txt }))
                }
                reasoningLabel="Write your query / reasoning for this choice:"
                reasoningPlaceholder="Explain your architecture/debugging reasoning or query approach..."
              />
            ))}

            {placementSubmitted && placementSummary && (
              <div className="rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg)] p-4">
                <p className="text-[13px] font-semibold">
                  Placement Result: {placementSummary.pct}% ({placementSummary.correct}/{placementSummary.total} correct · Placed at{" "}
                  <span className="uppercase text-[var(--accent)]">{placementSummary.placedLevel}</span>)
                </p>
                <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                  Review the green (correct) and red (wrong) explanations above, then continue to your placed module.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    setLearningMode("placed");
                    await load(true);
                  }}
                  className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
                >
                  Continue to Placed Modules <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {!placementSubmitted && (
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
              >
                Final Submit
              </button>
            )}
          </form>
        </section>
      )}

      {/* ORACLE-STYLE MODULE-BY-MODULE ROADMAP WORKSPACE */}
      {(learningMode === "fresh" || learningMode === "placed") && (
        <>
          {placementResult && (
            <div className="rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 p-3 text-[12px] text-[#27A644]">
              {placementResult}
            </div>
          )}

          {/* Progress Bar */}
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-medium">Course Progress (roadmap.sh Module Syllabus)</span>
              <span className="font-mono text-[var(--text-muted)]">
                {completedIds.size} of {steps.length} Modules Completed
              </span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-[var(--bg)]">
              <div
                className="h-2 rounded-full bg-[#27A644] transition-all"
                style={{
                  width: `${steps.length > 0 ? Math.round((completedIds.size / steps.length) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          {/* 2-Column Module Navigator + Active Module Content */}
          <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
            {/* Left: Sequential Module Syllabus */}
            <aside className="space-y-2 self-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3">
              <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                Modules ({steps.length})
              </p>
              {steps.map((s, idx) => {
                const done = completedIds.has(s.id);
                const prevDone = idx === 0 || completedIds.has(steps[idx - 1].id);
                const unlocked = done || prevDone;
                const isSelected = idx === activeModuleIdx;

                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => setActiveModuleIdx(idx)}
                    className={`flex w-full items-start gap-2.5 rounded-[8px] border p-3 text-left transition ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent)]/10"
                        : unlocked
                        ? "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
                        : "cursor-not-allowed border-transparent bg-[var(--bg)]/50 opacity-55"
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 text-[#27A644]" />
                      ) : unlocked ? (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[var(--accent)] font-mono text-[10px] text-[var(--accent)]">
                          {idx + 1}
                        </span>
                      ) : (
                        <Lock className="h-4 w-4 text-[var(--text-faint)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase text-[var(--text-faint)]">
                        {s.level}
                      </p>
                      <p className="text-[12px] font-medium leading-snug">{s.title}</p>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Right: Active Module Resources + Module MCQ Quiz */}
            {activeStep && (
              <div className="space-y-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Module {activeStep.step_order} · {activeStep.level}
                    </span>
                    {completedIds.has(activeStep.id) && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#27A644]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Module Completed (+10 Credits)
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2.5 text-[18px] font-semibold">{activeStep.title}</h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
                    {activeStep.description}
                  </p>
                </div>

                {/* Curated Free Learning Sources (YouTube, Docs, GitHub, Community) */}
                <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
                    Where to Learn Free (YouTube · Docs · GitHub · Community)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <a
                      href={activeStep.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-2.5 text-[12px] font-medium hover:border-[var(--accent)]"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span className="truncate">Primary: {activeStep.resource_label}</span>
                      </span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>

                    {(activeStep.extra_resources || []).map((res, rIdx) => (
                      <a
                        key={rIdx}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[12px] hover:border-[var(--border-strong)]"
                      >
                        <span className="flex items-center gap-2 truncate">
                          {resourceIcon(res.kind)}
                          <span className="truncate">{res.label}</span>
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-faint)]" />
                      </a>
                    ))}
                  </div>
                </div>

                {/* Module MCQ Test (50-question non-repeating mixed-difficulty pool + reasoning + green/red review) */}
                {activeStepQuestions.length > 0 ? (
                  <div className="space-y-4 border-t border-[var(--border)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-semibold">
                          Module {activeStep.step_order} Critical-Thinking Check ({activeStepQuestions.length} Questions · +1 Credit)
                        </h3>
                        <p className="text-[12px] text-[var(--text-muted)]">
                          Mixed Easy, Medium, and Hard questions (no repeats). Explain why your option is correct, then click Final Submit. Need ≥ 60% to unlock the next module.
                        </p>
                      </div>
                      {stepQuizFeedback[activeStep.id] && (
                        <span
                          className={`rounded-full px-3 py-1 font-mono text-[12px] font-semibold ${
                            stepQuizFeedback[activeStep.id].ok
                              ? "bg-[#27A644]/15 text-[#27A644]"
                              : "bg-[#EB5757]/15 text-[#EB5757]"
                          }`}
                        >
                          Score: {stepQuizFeedback[activeStep.id].pct}%
                        </span>
                      )}
                    </div>

                    {activeStepQuestions.map((sq, qIdx) => (
                      <RichQuizCard
                        key={sq.id}
                        index={qIdx}
                        question={sq}
                        selectedOption={stepAnswers[sq.id]}
                        reasoning={stepReasonings[sq.id] || ""}
                        submitted={Boolean(stepSubmitted[activeStep.id])}
                        onSelectOption={(opt) =>
                          setStepAnswers((p) => ({ ...p, [sq.id]: opt }))
                        }
                        onChangeReasoning={(txt) =>
                          setStepReasonings((p) => ({ ...p, [sq.id]: txt }))
                        }
                      />
                    ))}

                    {stepQuizFeedback[activeStep.id] && (
                      <div
                        className={`rounded-[8px] border p-3 text-[12px] font-medium ${
                          stepQuizFeedback[activeStep.id].ok
                            ? "border-[#27A644]/40 bg-[#27A644]/10 text-[#27A644]"
                            : "border-[#EB5757]/40 bg-[#EB5757]/10 text-[#EB5757]"
                        }`}
                      >
                        {stepQuizFeedback[activeStep.id].msg}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {!stepSubmitted[activeStep.id] ? (
                        <button
                          type="button"
                          onClick={() => submitModuleQuiz(activeStep.id, activeStepQuestions)}
                          className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                        >
                          Final Submit Module {activeStep.step_order}
                        </button>
                      ) : (
                        <>
                          {stepQuizFeedback[activeStep.id]?.ok && activeModuleIdx < steps.length - 1 && (
                            <button
                              type="button"
                              onClick={() => setActiveModuleIdx((i) => Math.min(steps.length - 1, i + 1))}
                              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-4 text-[12px] font-medium text-white"
                            >
                              Continue to Module {activeModuleIdx + 2} <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setStepSubmitted((p) => ({ ...p, [activeStep.id]: false }));
                              setStepQuizFeedback((p) => {
                                const copy = { ...p };
                                delete copy[activeStep.id];
                                return copy;
                              });
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-[12px] font-medium"
                          >
                            <RotateCcw className="h-3.5 w-3.5" /> Retry Module Check
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-[var(--border)] pt-4">
                    <button
                      type="button"
                      onClick={() => submitModuleQuiz(activeStep.id, [])}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                    >
                      Complete Module {activeStep.step_order} &amp; Continue <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mandatory 80% Final Gate + Detailed Bullet-Point Project Brief */}
          <section
            className={`space-y-5 rounded-[12px] border p-6 ${
              steps.length > 0 && completedIds.size >= steps.length
                ? "border-[#27A644]/50 bg-[#27A644]/5"
                : "border-[var(--border-strong)] bg-[var(--surface)]"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  {steps.length > 0 && completedIds.size >= steps.length && (
                    <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-[#27A644]">
                      All Modules Completed — Ready for Final Test
                    </p>
                  )}
                  <h2 className="text-[16px] font-semibold">
                    Final Gate: Mandatory {flow.pass_threshold}% Practical Test
                  </h2>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                    Pass the {flow.pass_threshold}% final exam on a dedicated screen (+25 Credits) to unlock submission for the capstone project below.
                  </p>
                  {mcqScore !== null && (
                    <p className="mt-1.5 font-mono text-[11px] text-[#27A644]">
                      Last Attempt: {mcqScore}% {mcqPassed ? "✓ Passed" : "— Retry"}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  {flow.is_paid ? "Paid Cert: 2-Yr Validity" : "Module Validity: 180 Days"}
                </span>
                <Link
                  href={`/candidate/flows/${flow.id}/test`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
                >
                  Take the Test <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                {mcqPassed && (
                  <Link
                    href={`/candidate/projects?flow=${flow.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#27A644]/40 bg-[#27A644]/15 px-4 text-[13px] font-medium text-[#27A644]"
                  >
                    Submit Project <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>

            {/* Detailed Bullet-Point Capstone Brief */}
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                  Capstone Project Assignment · {projectBrief.title}
                </p>
                <span className="font-mono text-[10px] text-[var(--text-faint)]">
                  {mcqPassed ? "Unlocked for Submission" : "Unlocks after 80% Final Test"}
                </span>
              </div>
              <p className="text-[13px] leading-relaxed text-[var(--text-secondary)]">
                {projectBrief.summary}
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Step-by-Step Build Requirements
                  </p>
                  <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--text-secondary)]">
                    {projectBrief.stepByStepBullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Validator Quality Checks
                    </p>
                    <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--text-secondary)]">
                      {projectBrief.qualityChecks.map((q, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#27A644]" />
                          <span>{q}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      What to Submit
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--text-muted)]">
                      {projectBrief.deliverables.map((d, i) => (
                        <li key={i}>• {d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* What to Learn Next — Shown ONLY after completing all modules + passing final exam */}
      {(steps.length === 0 || completedIds.size >= steps.length) && mcqPassed && nextFlows.length > 0 && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[15px] font-semibold">What to Learn Next</h2>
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
