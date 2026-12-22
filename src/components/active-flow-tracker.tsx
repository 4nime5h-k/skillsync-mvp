"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  FolderGit2,
  ShieldCheck,
} from "lucide-react";

export interface ActiveFlowItem {
  flowId: string;
  title: string;
  badgeName: string;
  doneCount: number;
  totalCount: number;
  mcqPassed: boolean;
  submissionStatus: string | null; // 'in_review' | 'changes_requested' | 'approved' | 'rejected' | null
  isVerified: boolean;
  nextStepTitle: string | null;
  steps: Array<{ id: string; step_order: number; title: string; done: boolean }>;
}

const MILESTONES = [
  { key: "modules", label: "Modules" },
  { key: "exam", label: "Final Exam" },
  { key: "project", label: "Project" },
  { key: "verified", label: "Verified" },
  { key: "badge", label: "Badge" },
] as const;

function getFlowStage(f: ActiveFlowItem) {
  const modulesDone = f.totalCount === 0 || f.doneCount >= f.totalCount;
  const examDone = f.mcqPassed;
  const projectSubmitted =
    f.submissionStatus === "in_review" ||
    f.submissionStatus === "approved" ||
    f.submissionStatus === "changes_requested";
  const verifiedDone = f.isVerified || f.submissionStatus === "approved";
  const badgeDone = f.isVerified;

  let completedStops = 0;
  if (modulesDone) completedStops = 1;
  if (modulesDone && examDone) completedStops = 2;
  if (modulesDone && examDone && projectSubmitted) completedStops = 3;
  if (verifiedDone) completedStops = 4;
  if (badgeDone) completedStops = 5;

  // Smooth health-bar percentage
  const modulePartial =
    !modulesDone && f.totalCount > 0 ? Math.round((f.doneCount / f.totalCount) * 20) : 0;
  const healthPct = badgeDone
    ? 100
    : verifiedDone
    ? 85
    : projectSubmitted
    ? 65
    : examDone
    ? 45
    : modulesDone
    ? 25
    : Math.max(5, modulePartial);

  return {
    modulesDone,
    examDone,
    projectSubmitted,
    verifiedDone,
    badgeDone,
    completedStops,
    healthPct,
  };
}

export function ActiveFlowTracker({ flows }: { flows: ActiveFlowItem[] }) {
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});
  const [showVerified, setShowVerified] = useState(false);

  // Auto-hide fully verified/completed flows from the active queue
  const activeQueue = flows.filter((f) => !f.isVerified && f.submissionStatus !== "approved");
  const completedQueue = flows.filter((f) => f.isVerified || f.submissionStatus === "approved");

  if (flows.length === 0) {
    return (
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[13px] text-[var(--text-muted)]">
        No active flows yet.{" "}
        <Link href="/candidate/browse" className="text-[var(--accent)] hover:underline">
          Enroll in your first flow →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activeQueue.length === 0 ? (
        <div className="rounded-[12px] border border-[#27A644]/35 bg-[#27A644]/10 p-5 text-[13px] text-[#27A644]">
          All enrolled flows are verified and completed!{" "}
          <Link href="/candidate/browse" className="font-semibold underline">
            Browse a new flow →
          </Link>
        </div>
      ) : (
        activeQueue.map((f) => {
          const st = getFlowStage(f);
          const isExpanded = Boolean(expandedModules[f.flowId]);

          return (
            <div
              key={f.flowId}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
            >
              {/* Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--text)]">{f.title}</h3>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">
                    Badge Target: {f.badgeName}
                  </p>
                </div>
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                  {st.healthPct}% Complete
                </span>
              </div>

              {/* Health-Bar Progress Line with 5 Stop Points */}
              <div className="space-y-2">
                <div className="relative h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent)] to-[#27A644] transition-all duration-300"
                    style={{ width: `${st.healthPct}%` }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-1 text-center">
                  {MILESTONES.map((m, idx) => {
                    const reached = idx < st.completedStops;
                    const isCurrent = idx === st.completedStops;
                    return (
                      <div key={m.key} className="flex flex-col items-center gap-1">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded-full border text-[9px] font-bold ${
                            reached
                              ? "border-[#27A644] bg-[#27A644] text-white"
                              : isCurrent
                              ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                              : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-faint)]"
                          }`}
                        >
                          {reached ? "✓" : idx + 1}
                        </span>
                        <span
                          className={`font-mono text-[10px] ${
                            reached
                              ? "font-semibold text-[#27A644]"
                              : isCurrent
                              ? "font-semibold text-[var(--text)]"
                              : "text-[var(--text-faint)]"
                          }`}
                        >
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Current Position Box (Auto-switches based on exact stage) */}
              {!st.modulesDone ? (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3.5">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                        Current Position · Module {Math.min(f.doneCount + 1, f.totalCount)} of {f.totalCount}
                      </p>
                      <p className="mt-0.5 text-[13px] font-medium">
                        {f.nextStepTitle || "Continue next module"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedModules((p) => ({ ...p, [f.flowId]: !p[f.flowId] }))
                        }
                        className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {isExpanded ? (
                          <>
                            Minimize Modules <ChevronUp className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Show Modules <ChevronDown className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                      <Link
                        href={`/candidate/flows/${f.flowId}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                      >
                        Continue <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>

                  {/* Minimized by default Module List */}
                  {isExpanded && f.steps.length > 0 && (
                    <div className="space-y-1 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                      {f.steps.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between py-1 text-[12px]"
                        >
                          <span className={s.done ? "text-[#27A644]" : "text-[var(--text-secondary)]"}>
                            {s.step_order}. {s.title}
                          </span>
                          <span className="font-mono text-[10px] text-[var(--text-faint)]">
                            {s.done ? "✓ Done" : "Pending"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : !st.examDone ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                        All Modules Completed · Next Step
                      </p>
                      <p className="text-[13px] font-semibold">
                        Give your mandatory 80% Final Exam
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/candidate/flows/${f.flowId}/test`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    Give Final Exam <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : !st.projectSubmitted ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#27A644]/40 bg-[#27A644]/10 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <FolderGit2 className="h-4 w-4 shrink-0 text-[#27A644]" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#27A644]">
                        Final Exam Passed · Next Step
                      </p>
                      <p className="text-[13px] font-semibold">
                        Build &amp; Submit Your Capstone Project
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/candidate/projects?flow=${f.flowId}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-3.5 text-[12px] font-medium text-white"
                  >
                    Submit Project <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : f.submissionStatus === "changes_requested" ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#F0BF00]/40 bg-[#F0BF00]/10 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <FileCheck2 className="h-4 w-4 shrink-0 text-[#F0BF00]" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#F0BF00]">
                        Validator Feedback Received
                      </p>
                      <p className="text-[13px] font-semibold">
                        Changes Requested — Update &amp; Resubmit Project
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/candidate/projects?flow=${f.flowId}`}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#F0BF00]/50 px-3.5 text-[12px] font-medium text-[#F0BF00]"
                  >
                    Update Submission <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#F0BF00]/35 bg-[#F0BF00]/10 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Clock className="h-4 w-4 shrink-0 text-[#F0BF00]" />
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-[#F0BF00]">
                        Project in Verification
                      </p>
                      <p className="text-[13px] font-semibold">
                        Submitted — Awaiting Expert Validator Approval
                      </p>
                    </div>
                  </div>
                  <Link
                    href={`/candidate/projects?flow=${f.flowId}`}
                    className="text-[12px] font-medium text-[var(--text-muted)] underline hover:text-[var(--text)]"
                  >
                    View Submission
                  </Link>
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Auto-hidden Completed & Verified Flows (Collapsed 1-line summary) */}
      {completedQueue.length > 0 && (
        <div className="rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setShowVerified((v) => !v)}
            className="flex w-full items-center justify-between text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#27A644]" />
              {completedQueue.length} Completed &amp; Verified Flow{completedQueue.length > 1 ? "s" : ""} (Auto-hidden)
            </span>
            {showVerified ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {showVerified && (
            <div className="mt-2.5 space-y-1.5 border-t border-[var(--border)] pt-2.5">
              {completedQueue.map((cf) => (
                <div key={cf.flowId} className="flex items-center justify-between text-[12px]">
                  <span className="font-medium text-[var(--text)]">{cf.title}</span>
                  <Link
                    href="/candidate/credentials"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#27A644] hover:underline"
                  >
                    <Award className="h-3 w-3" /> {cf.badgeName} ✓
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
