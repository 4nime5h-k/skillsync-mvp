"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Edit3, ExternalLink, Lock, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { validateSubmissionGate } from "@/lib/matching";
import { TagPicker } from "@/components/tag-picker";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";
import { ExpandableText } from "@/components/expandable-text";
import { Flow } from "@/lib/types";
import { getDetailedProjectBrief } from "@/lib/project-briefs";

interface EnrollmentWithFlow {
  id: string;
  flow_id: string;
  mcq_passed: boolean;
  flows: Flow;
}

interface SubmissionRow {
  id: string;
  flow_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  match_score: number;
  status: string;
  feedback: string;
  is_referred: boolean;
  updated_at: string;
  flows: { title: string; badge_name: string; required_tags: string[] } | null;
}

const STATUS_STYLE: Record<string, string> = {
  in_review: "bg-[#F0BF00]/15 text-[#F0BF00]",
  changes_requested: "bg-[#F0BF00]/15 text-[#F0BF00]",
  needs_fixes: "bg-[#EB5757]/15 text-[#EB5757]",
  approved: "bg-[#27A644]/15 text-[#27A644]",
  rejected: "bg-[#EB5757]/15 text-[#EB5757]",
};

function ProjectsInner() {
  const searchParams = useSearchParams();
  const initialFlow = searchParams.get("flow") || "";

  const [enrollments, setEnrollments] = useState<EnrollmentWithFlow[]>([]);
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([]);
  const [flowId, setFlowId] = useState(initialFlow);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  const [explanation, setExplanation] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [gateErrors, setGateErrors] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: enrs }, { data: subs }] = await Promise.all([
      supabase.from("enrollments").select("id, flow_id, mcq_passed, flows(*)").eq("user_id", user.id),
      supabase
        .from("submissions")
        .select("*, flows(title, badge_name, required_tags)")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
    ]);

    const enrList = (enrs as unknown as EnrollmentWithFlow[]) || [];
    setEnrollments(enrList);
    setSubmissions((subs as unknown as SubmissionRow[]) || []);

    if (!flowId) {
      const unlocked = enrList.find((e) => e.mcq_passed);
      if (unlocked) setFlowId(unlocked.flow_id);
      else if (enrList[0]) setFlowId(enrList[0].flow_id);
    }
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedEnrollment = enrollments.find((e) => e.flow_id === flowId);
  const selectedFlow = selectedEnrollment?.flows;
  const unlockedForSubmit = Boolean(selectedEnrollment?.mcq_passed);
  const existingForSelectedFlow = submissions.find((s) => s.flow_id === flowId) || null;
  const showAlreadySubmittedCard =
    Boolean(existingForSelectedFlow) &&
    !editingId &&
    (existingForSelectedFlow?.status === "in_review" ||
      existingForSelectedFlow?.status === "approved");

  const linkPlaceholder =
    selectedFlow?.submission_link_type === "figma"
      ? "https://www.figma.com/file/..."
      : selectedFlow?.submission_link_type === "github"
      ? "https://github.com/username/project"
      : "https://your-live-deployment.com";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFlow || !unlockedForSubmit) return;

    setGateErrors([]);
    setSuccessMsg(null);

    const gate = validateSubmissionGate({
      url,
      explanation,
      submittedTags: tags,
      requiredTags: selectedFlow.required_tags || [],
      expectedLinkType: selectedFlow.submission_link_type,
      mcqPassed: unlockedForSubmit,
    });

    if (!gate.passed) {
      setGateErrors(gate.reasons);
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      await supabase
        .from("submissions")
        .update({
          submission_url: url.trim(),
          explanation: explanation.trim(),
          tags,
          match_score: gate.matchScore,
          status: "in_review",
        })
        .eq("id", editingId);
    } else {
      await supabase.from("submissions").insert({
        user_id: user.id,
        flow_id: selectedFlow.id,
        submission_url: url.trim(),
        explanation: explanation.trim(),
        tags,
        match_score: gate.matchScore,
        status: "in_review",
      });
    }

    setEditingId(null);
    setUrl("");
    setExplanation("");
    setTags([]);
    setSaving(false);
    setSuccessMsg(
      `Passed Keyword/Tag Filter (${gate.matchScore}% match)! Your submission is now in the Expert Validator Review Queue.`
    );
    await load();
  };

  const startEdit = (sub: SubmissionRow) => {
    setEditingId(sub.id);
    setFlowId(sub.flow_id);
    setUrl(sub.submission_url);
    setExplanation(sub.explanation);
    setTags(sub.tags || []);
    setGateErrors([]);
    setSuccessMsg(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeSubmission = async (id: string) => {
    const supabase = createClient();
    await supabase.from("submissions").delete().eq("id", id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading submissions...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Project Submissions</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Submissions pass our deterministic Keyword/Tag Filter (50%+ match, valid URL, written explanation) before reaching Expert Validators.
        </p>
      </div>

      {/* Submission Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">
            {editingId ? "Edit & Resubmit Project" : "Submit Flow Project"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setUrl("");
                setExplanation("");
                setTags([]);
              }}
              className="text-[12px] text-[var(--text-muted)] underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
            Enrolled Flow
          </label>
          <select
            disabled={Boolean(editingId)}
            value={flowId}
            onChange={(e) => setFlowId(e.target.value)}
            className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
          >
            {enrollments.length === 0 && <option value="">No enrolled flows yet</option>}
            {enrollments.map((e) => (
              <option key={e.flow_id} value={e.flow_id}>
                {e.flows.title} {e.mcq_passed ? "✓ Gate Passed" : "(Locked — 80% MCQ Required)"}
              </option>
            ))}
          </select>
        </div>

        {selectedFlow && showAlreadySubmittedCard && existingForSelectedFlow && (
          <div className="space-y-4 rounded-[10px] border border-[#F0BF00]/40 bg-[#F0BF00]/10 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#F0BF00]">
                  {existingForSelectedFlow.status === "approved"
                    ? "Verified & Approved ✓"
                    : "Project Submitted · Verification in Progress"}
                </p>
                <h3 className="mt-1 text-[16px] font-semibold text-[var(--text)]">
                  {existingForSelectedFlow.status === "approved"
                    ? `You earned the Verified Badge for ${selectedFlow.title}!`
                    : `You have already submitted ${selectedFlow.title} — awaiting Expert Validator review.`}
                </h3>
                <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
                  {existingForSelectedFlow.status === "approved"
                    ? "Your Verified Badge and Certificate are ready in Credentials, or you can start another flow."
                    : "You can wait for Expert Validator feedback or start another flow while this submission is in progress."}
                </p>
              </div>
              <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text)]">
                {existingForSelectedFlow.match_score}% tag match
              </span>
            </div>

            <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3.5 text-[12px] space-y-1.5">
              <p className="font-mono text-[10px] uppercase text-[var(--text-faint)]">
                Submitted Link
              </p>
              <a
                href={existingForSelectedFlow.submission_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 break-all font-mono text-[var(--accent)] hover:underline"
              >
                {existingForSelectedFlow.submission_url} <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
              <p className="pt-1 text-[var(--text-secondary)]">
                {existingForSelectedFlow.explanation}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/candidate/browse"
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                Start Another Flow →
              </Link>
              {existingForSelectedFlow.status === "approved" ? (
                <Link
                  href="/candidate/credentials"
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#27A644]/40 bg-[#27A644]/15 px-3.5 text-[12px] font-medium text-[#27A644]"
                >
                  View Certificate &amp; Badge
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => startEdit(existingForSelectedFlow)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit Submission
                </button>
              )}
            </div>
          </div>
        )}

        {selectedFlow && !unlockedForSubmit && !showAlreadySubmittedCard && (
          <div className="flex items-center justify-between gap-3 rounded-[8px] border border-[#F0BF00]/30 bg-[#F0BF00]/10 p-3 text-[12px] text-[#F0BF00]">
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" /> Pass the {selectedFlow.pass_threshold}% practical MCQ gate in this flow first.
            </span>
            <Link href={`/candidate/flows/${selectedFlow.id}/test`} className="underline">
              Take the Test →
            </Link>
          </div>
        )}

        {selectedFlow && unlockedForSubmit && !showAlreadySubmittedCard && (() => {
          const brief = getDetailedProjectBrief(selectedFlow);
          return (
            <div className="rounded-[10px] border border-[#27A644]/35 bg-[#27A644]/5 p-5 space-y-3">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#27A644]">
                Project Assignment Brief (Detailed Checklist)
              </p>
              <h3 className="text-[15px] font-semibold">{brief.title}</h3>
              <p className="text-[12px] leading-relaxed text-[var(--text-secondary)]">
                {brief.summary}
              </p>
              <div className="grid gap-4 pt-1 md:grid-cols-2">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Step-by-Step Build Requirements
                  </p>
                  <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--text-secondary)]">
                    {brief.stepByStepBullets.map((r, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#27A644]" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-3">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Validator Quality Checks
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--text-muted)]">
                      {brief.qualityChecks.map((qc, i) => (
                        <li key={i}>• {qc}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Deliverables Checklist
                    </p>
                    <ul className="mt-1.5 space-y-1 text-[12px] text-[var(--text-muted)]">
                      {brief.deliverables.map((d, i) => (
                        <li key={i}>• {d}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {!showAlreadySubmittedCard && (
          <>
            <div>
              <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
                Submission Link ({selectedFlow?.submission_link_type?.toUpperCase() || "URL"})
              </label>
          <input
            type="url"
            required
            disabled={!unlockedForSubmit}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={linkPlaceholder}
            className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none focus:border-[var(--accent)] disabled:opacity-50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
            Written Explanation (Architecture, Design Decisions &amp; Tradeoffs)
          </label>
          <textarea
            required
            rows={4}
            disabled={!unlockedForSubmit}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain what you built, why you chose this layout/architecture, and what tradeoffs you made..."
            className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[var(--accent)] disabled:opacity-50"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
            Project Tags (Required for {selectedFlow?.title || "flow"}:{" "}
            <span className="font-mono text-[var(--text-muted)]">
              {(selectedFlow?.required_tags || []).join(", ") || "—"}
            </span>
            )
          </label>
          <TagPicker selected={tags} onChange={setTags} />
        </div>

        {/* Live Automated Spam-Filter Gate Checklist */}
        {selectedFlow && (() => {
          const liveGate = validateSubmissionGate({
            url,
            explanation,
            submittedTags: tags,
            requiredTags: selectedFlow.required_tags || [],
            expectedLinkType: selectedFlow.submission_link_type,
            mcqPassed: unlockedForSubmit,
          });
          const expLen = explanation.trim().length;
          const reqType = (selectedFlow.submission_link_type || "url").toUpperCase();
          return (
            <div className="grid gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
              <div className={`flex items-center gap-1.5 font-mono ${liveGate.checks.mcqOk ? "text-[#27A644]" : "text-[#EB5757]"}`}>
                {liveGate.checks.mcqOk ? "✓" : "✕"} 80% Exam Passed
              </div>
              <div className={`flex items-center gap-1.5 font-mono ${liveGate.checks.urlOk ? "text-[#27A644]" : "text-[#F0BF00]"}`}>
                {liveGate.checks.urlOk ? "✓" : "•"} Valid {reqType} URL
              </div>
              <div className={`flex items-center gap-1.5 font-mono ${liveGate.checks.explanationOk ? "text-[#27A644]" : "text-[#F0BF00]"}`}>
                {liveGate.checks.explanationOk ? "✓" : "•"} Explanation &gt; 50 chars ({expLen}/51)
              </div>
              <div className={`flex items-center gap-1.5 font-mono ${liveGate.checks.tagOk ? "text-[#27A644]" : "text-[#F0BF00]"}`}>
                {liveGate.checks.tagOk ? "✓" : "•"} Tag Match ≥ 50% ({liveGate.matchScore}%)
              </div>
            </div>
          );
        })()}

        {gateErrors.length > 0 && (
          <div className="space-y-1 rounded-[8px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
            <p className="inline-flex items-center gap-1.5 font-semibold">
              <AlertCircle className="h-3.5 w-3.5" /> Fix these items before entering Expert Queue:
            </p>
            <ul className="list-disc pl-5">
              {gateErrors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          </div>
        )}

            <button
              type="submit"
              disabled={!unlockedForSubmit || saving}
              className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
            >
              {saving ? "Checking & Submitting..." : editingId ? "Resubmit for Validation" : "Submit for Validation"}
            </button>
          </>
        )}

        {successMsg && (
          <div className="flex items-center gap-2 rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 p-3 text-[12px] text-[#27A644]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}
      </form>

      {/* Submissions Card Grid */}
      <div className="space-y-3">
        <h2 className="text-[15px] font-medium">My Submissions ({submissions.length})</h2>
        <CollapsibleListSection
          items={submissions}
          limit={6}
          renderItems={(items) => (
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((sub) => {
                const accent =
                  sub.status === "approved"
                    ? "#27A644"
                    : sub.status === "rejected" || sub.status === "needs_fixes"
                    ? "#EB5757"
                    : "#F0BF00";
                return (
                  <div
                    key={sub.id}
                    className="flex flex-col justify-between overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)] transition hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <div
                        className="relative flex h-11 items-center justify-between overflow-hidden border-b border-[var(--border)] px-4"
                        style={{
                          background: `linear-gradient(135deg, ${accent}1F 0%, transparent 72%)`,
                        }}
                      >
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                            STATUS_STYLE[sub.status] || "bg-[var(--bg)] text-[var(--text-muted)]"
                          }`}
                        >
                          {sub.status.replace("_", " ")}
                        </span>
                        <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)]/85 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {sub.match_score}% Match
                        </span>
                      </div>

                      <div className="space-y-2.5 p-5 pt-4">
                        {sub.is_referred && (
                          <span className="inline-block rounded-full bg-[#5E6AD2]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#5E6AD2]">
                            ★ Expert Referred
                          </span>
                        )}
                        <h3 className="text-[15px] font-semibold leading-snug">
                          {sub.flows?.title}
                        </h3>
                        <ExpandableText text={sub.explanation} lines={2} />
                        <CollapsibleTagRow tags={sub.tags || []} initialCount={3} />
                        {sub.feedback && (
                          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[11px]">
                            <span className="font-medium text-[var(--text)]">Validator: </span>
                            <span className="text-[var(--text-muted)]">{sub.feedback}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] px-5 py-3">
                      <a
                        href={sub.submission_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[11px] hover:bg-[var(--surface-hover)]"
                      >
                        Open Link <ExternalLink className="h-3 w-3" />
                      </a>
                      <div className="flex gap-1.5">
                        {(sub.status === "changes_requested" ||
                          sub.status === "needs_fixes" ||
                          sub.status === "rejected") && (
                          <button
                            type="button"
                            onClick={() => startEdit(sub)}
                            className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-2.5 text-[11px] font-medium text-[var(--btn-primary-fg)]"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                        )}
                        {sub.status !== "approved" && (
                          <button
                            type="button"
                            onClick={() => removeSubmission(sub.id)}
                            title="Remove submission"
                            className="inline-flex h-7 items-center rounded-[6px] border border-[#EB5757]/30 px-2 text-[11px] text-[#EB5757] hover:bg-[#EB5757]/10"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        />
      </div>
    </div>
  );
}

export default function CandidateProjectsPage() {
  return (
    <Suspense fallback={<p className="text-[13px] text-[var(--text-muted)]">Loading...</p>}>
      <ProjectsInner />
    </Suspense>
  );
}
