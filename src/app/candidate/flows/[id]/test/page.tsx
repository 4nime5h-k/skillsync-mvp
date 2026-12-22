"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderGit2,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { Flow } from "@/lib/types";
import {
  buildFlowQuestionBundle,
  DbMcqInput,
  RichQuestion,
} from "@/lib/flow-question-bank";
import { RichQuizCard } from "@/components/rich-quiz-card";
import { getDetailedProjectBrief } from "@/lib/project-briefs";

interface FlowMcqRow {
  id: string;
  step_id: string | null;
  question: string;
  options_json: string[];
  correct_answer: string;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function FlowFinalTestPage() {
  const { id: flowId } = useParams<{ id: string }>();
  const router = useRouter();

  const [flow, setFlow] = useState<Flow | null>(null);
  const [allFlows, setAllFlows] = useState<Flow[]>([]);
  const [rawMcqs, setRawMcqs] = useState<DbMcqInput[]>([]);
  const [gateMcqs, setGateMcqs] = useState<RichQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [reasonings, setReasonings] = useState<Record<string, string>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [mcqPassed, setMcqPassed] = useState(false);
  const [mcqScore, setMcqScore] = useState<number | null>(null);
  const [weakQuestions, setWeakQuestions] = useState<string[]>([]);
  const [timeTakenSec, setTimeTakenSec] = useState<number | null>(null);
  const [startDurationSec, setStartDurationSec] = useState(600);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  // Timer & Exit Guard
  const [secondsLeft, setSecondsLeft] = useState(600);
  const [timedOut, setTimedOut] = useState(false);
  const [attemptActive, setAttemptActive] = useState(true);
  const [exitModalOpen, setExitModalOpen] = useState(false);

  const initAttempt = (targetFlow: Flow, questions: DbMcqInput[]) => {
    const bundle = buildFlowQuestionBundle(targetFlow, questions, []);
    // Enforce max 30 unique mixed-difficulty questions, freshly shuffled on each attempt
    const capped = shuffleArray(bundle.finalExamQuestions)
      .slice(0, 30)
      .map((q) => ({
        ...q,
        options: shuffleArray(q.options || []),
      }));
    const dur = Math.max(300, capped.length * 60);
    setGateMcqs(capped);
    setAnswers({});
    setReasonings({});
    setExamSubmitted(false);
    setWeakQuestions([]);
    setTimeTakenSec(null);
    setTimedOut(false);
    setFeedback(null);
    setAttemptActive(true);
    setStartDurationSec(dur);
    setSecondsLeft(dur);
  };

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [{ data: f }, { data: q }, { data: enr }, { data: allPublished }] = await Promise.all([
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
        supabase.from("flows").select("*").eq("status", "published"),
      ]);

      const loadedFlow = f as Flow | null;
      const qs = (q as DbMcqInput[]) || [];
      setFlow(loadedFlow);
      setAllFlows((allPublished as Flow[]) || []);
      setRawMcqs(qs);
      if (loadedFlow) {
        initAttempt(loadedFlow, qs);
      }
      setMcqPassed(Boolean(enr?.mcq_passed));
      setMcqScore(enr?.mcq_score_pct ?? null);
      if (enr?.mcq_passed) {
        setAttemptActive(false);
      }
      setLoading(false);
    };

    queueMicrotask(() => {
      void load();
    });
  }, [flowId]);

  // Live countdown timer
  useEffect(() => {
    if (loading || !attemptActive || timedOut || mcqPassed) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimedOut(true);
          setAttemptActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [loading, attemptActive, timedOut, mcqPassed]);

  // Browser tab close/refresh guard
  useEffect(() => {
    if (!attemptActive || timedOut || mcqPassed) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [attemptActive, timedOut, mcqPassed]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flow || timedOut) return;
    setSubmitting(true);
    setFeedback(null);

    let correct = 0;
    const missed: string[] = [];
    for (const q of gateMcqs) {
      if (answers[q.id] === q.correctAnswer) correct += 1;
      else missed.push(q.question);
    }
    const pct = gateMcqs.length > 0 ? Math.round((correct / gateMcqs.length) * 100) : 100;
    const passed = pct >= (flow.pass_threshold || 80);
    const elapsed = Math.max(1, startDurationSec - secondsLeft);
    setExamSubmitted(true);
    setWeakQuestions(missed);
    setTimeTakenSec(elapsed);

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
    setAttemptActive(!passed);
    setFeedback(
      passed
        ? `Passed with ${pct}%! +25 Credits awarded. Review your Project Assignment below.`
        : `Scored ${pct}%. You need ${flow.pass_threshold || 80}% or higher to unlock project submission.`
    );
    setSubmitting(false);
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading final test...</p>;
  }
  if (!flow) {
    return <p className="text-[13px]">Flow not found.</p>;
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const timerColor =
    secondsLeft <= 45
      ? "border-[#EB5757]/50 bg-[#EB5757]/15 text-[#EB5757]"
      : secondsLeft <= 120
      ? "border-[#F0BF00]/50 bg-[#F0BF00]/15 text-[#F0BF00]"
      : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (attemptActive && !mcqPassed && !timedOut) {
              setExitModalOpen(true);
            } else {
              router.push(`/candidate/flows/${flow.id}`);
            }
          }}
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to {flow.title}
        </button>

        <div className="flex items-center gap-2">
          {!mcqPassed && (
            <span
              title="Time remaining before exam resets with freshly shuffled questions"
              className={`inline-flex items-center gap-1.5 rounded-[6px] border px-2.5 py-1 font-mono text-[12px] font-semibold ${timerColor}`}
            >
              <Clock className="h-3.5 w-3.5" />
              {mins}:{secs}
            </span>
          )}
          {mcqScore !== null && (
            <span
              className={`rounded-full px-3 py-1 font-mono text-[12px] font-medium ${
                mcqPassed
                  ? "bg-[#27A644]/15 text-[#27A644]"
                  : "bg-[#EB5757]/15 text-[#EB5757]"
              }`}
            >
              Score: {mcqScore}% {mcqPassed ? "✓ Passed" : "— Retry"}
            </span>
          )}
        </div>
      </div>

      {/* Timeout Lock Banner */}
      {timedOut && !mcqPassed && (
        <div className="rounded-[12px] border border-[#EB5757]/40 bg-[#EB5757]/10 p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#EB5757]" />
            <div>
              <h2 className="text-[16px] font-semibold text-[#EB5757]">
                Time Expired — Exam Attempt Locked
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                The timer reached 00:00 before submission. Restart the exam to receive a freshly shuffled question and option order.
              </p>
              <button
                type="button"
                onClick={() => flow && initAttempt(flow, rawMcqs)}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Restart Exam (Fresh Shuffle)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Detailed Bullet-Point Project Assignment Card (Visible Immediately on Pass!) */}
      {mcqPassed && (() => {
        const brief = getDetailedProjectBrief(flow);
        return (
          <section className="rounded-[12px] border border-[#27A644]/40 bg-[#27A644]/10 p-6 space-y-4">
            <div className="flex items-start gap-3">
              <FolderGit2 className="mt-0.5 h-5 w-5 shrink-0 text-[#27A644]" />
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#27A644]">
                  Your Project Assignment (Unlocked)
                </p>
                <h2 className="mt-1 text-[18px] font-semibold">{brief.title}</h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {brief.summary}
                </p>
              </div>
            </div>

            <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                Step-by-Step Build Requirements
              </p>
              <ul className="mt-2 space-y-1.5 text-[12px] text-[var(--text-secondary)]">
                {brief.stepByStepBullets.map((req, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#27A644]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                  Validator Quality Checks
                </p>
                <ul className="mt-2 space-y-1 text-[12px] text-[var(--text-secondary)]">
                  {brief.qualityChecks.map((qc, i) => (
                    <li key={i}>• {qc}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
                <p className="font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                  What to Submit
                </p>
                <ul className="mt-2 space-y-1 text-[12px] text-[var(--text-secondary)]">
                  {brief.deliverables.map((del, i) => (
                    <li key={i}>• {del}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/candidate/projects?flow=${flow.id}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
              >
                Proceed to Submit Project <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMcqPassed(false);
                  initAttempt(flow, rawMcqs);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-[12px] font-medium"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake Exam
              </button>
            </div>

          {/* SINGLE LOCATION FOR "What to Learn Next" — Adaptive on Score + Weak Points + Time Taken */}
          {(() => {
            const nextCandidates = allFlows.filter(
              (f) =>
                f.id !== flow.id &&
                ((flow.next_flow_ids || []).includes(f.id) ||
                  (f.prerequisite_flow_ids || []).includes(flow.id) ||
                  (f.track === flow.track && (f.level_tier ?? 1) >= (flow.level_tier ?? 1)))
            );
            const recommended = nextCandidates[0] || allFlows.find((f) => f.id !== flow.id);
            if (!recommended) return null;
            const minsTaken = timeTakenSec ? `${Math.floor(timeTakenSec / 60)}m ${timeTakenSec % 60}s` : "Recorded";
            return (
              <div className="mt-4 rounded-[10px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                  What to Learn Next (Adaptive Recommendation)
                </p>
                <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                  Based on your <strong className="text-[var(--text)]">{mcqScore}%</strong> score,{" "}
                  <strong className="text-[var(--text)]">{weakQuestions.length}</strong> weak spot(s), and{" "}
                  <strong className="text-[var(--text)]">{minsTaken}</strong> completion time:
                </p>
                {weakQuestions.length > 0 && (
                  <p className="mt-1 text-[11px] text-[var(--text-faint)]">
                    Review area: {weakQuestions[0].slice(0, 90)}
                    {weakQuestions[0].length > 90 ? "…" : ""}
                  </p>
                )}
                <Link
                  href={`/candidate/flows/${recommended.id}`}
                  className="mt-3 flex items-center justify-between rounded-[8px] border border-[var(--border-strong)] bg-[var(--bg)] px-4 py-3 transition hover:border-[var(--accent)]"
                >
                  <div>
                    <p className="text-[13px] font-semibold">{recommended.title}</p>
                    <p className="font-mono text-[11px] text-[var(--text-muted)]">
                      {recommended.badge_name} · {(recommended.level_tier ?? 1) >= 2 ? "Build Path" : "Learn Path"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[var(--accent)]" />
                </Link>
              </div>
            );
          })()}
        </section>
        );
      })()}

      {/* Exam Questions */}
      {!timedOut && !mcqPassed && (
        <div className="rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface)] p-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
            <div>
              <h1 className="text-[20px] font-semibold tracking-[-0.015em]">
                {flow.title} — Mandatory {flow.pass_threshold}% Final Test
              </h1>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Practical workflow, debugging, and architecture scenarios ({gateMcqs.length} questions). Passing awards +25 Credits and unlocks your Project Assignment brief.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {gateMcqs.map((q, idx) => (
              <RichQuizCard
                key={q.id}
                index={idx}
                question={q}
                selectedOption={answers[q.id]}
                reasoning={reasonings[q.id] || ""}
                submitted={examSubmitted}
                onSelectOption={(opt) => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                onChangeReasoning={(txt) => setReasonings((p) => ({ ...p, [q.id]: txt }))}
              />
            ))}

            {feedback && (
              <div className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
                {feedback}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <div className="flex flex-wrap items-center gap-3">
                {!examSubmitted ? (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                  >
                    {submitting ? "Grading..." : "Final Submit"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => initAttempt(flow, rawMcqs)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retry Exam (Fresh Shuffle)
                  </button>
                )}
                {mcqScore !== null && (
                  <span
                    className={`rounded-full px-3 py-1 font-mono text-[12px] font-semibold ${
                      mcqPassed
                        ? "bg-[#27A644]/15 text-[#27A644]"
                        : "bg-[#EB5757]/15 text-[#EB5757]"
                    }`}
                  >
                    Score: {mcqScore}%
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => initAttempt(flow, rawMcqs)}
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border)] px-3.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Shuffle &amp; Restart
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {exitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
          <div className="w-full max-w-md rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-2xl">
            <h3 className="text-[16px] font-semibold">Exit Final Exam?</h3>
            <p className="mt-2 text-[13px] text-[var(--text-muted)]">
              Are you sure you want to exit? Your current exam attempt and timer progress will be lost.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setExitModalOpen(false)}
                className="h-8 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                Stay in Exam
              </button>
              <button
                type="button"
                onClick={() => {
                  setAttemptActive(false);
                  setExitModalOpen(false);
                  router.push(`/candidate/flows/${flow.id}`);
                }}
                className="h-8 rounded-[6px] border border-[#EB5757]/40 px-3.5 text-[12px] font-medium text-[#EB5757] hover:bg-[#EB5757]/10"
              >
                Exit Exam
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
