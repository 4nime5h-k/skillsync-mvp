"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, FolderGit2, MessageSquare, RotateCcw, Send, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ProjectSubmission, ScreeningAttempt, ScreeningQuestion, SubmissionComment } from "@/lib/types";

export default function ExpertReviewsPage() {
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [commentsBySub, setCommentsBySub] = useState<Record<string, SubmissionComment[]>>({});
  const [attemptsByUser, setAttemptsByUser] = useState<Record<string, ScreeningAttempt>>({});
  const [questionsMap, setQuestionsMap] = useState<Record<string, ScreeningQuestion>>({});
  const [noteBySub, setNoteBySub] = useState<Record<string, string>>({});
  const [commentInput, setCommentInput] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const [{ data: subs }, { data: qs }] = await Promise.all([
      supabase
        .from("project_submissions")
        .select("*, flows(title, domain_id, domains(name)), flow_end_projects(title), profiles:user_id(id, full_name, username, email)")
        .order("updated_at", { ascending: false }),
      supabase.from("screening_questions").select("*"),
    ]);

    const subList = (subs as ProjectSubmission[]) || [];
    setSubmissions(subList);

    const qMap: Record<string, ScreeningQuestion> = {};
    for (const q of (qs as ScreeningQuestion[]) || []) {
      qMap[q.id] = q;
    }
    setQuestionsMap(qMap);

    if (subList.length > 0) {
      const userIds = Array.from(new Set(subList.map((s) => s.user_id)));
      const subIds = subList.map((s) => s.id);

      const [{ data: attempts }, { data: comms }] = await Promise.all([
        supabase
          .from("screening_attempts")
          .select("*")
          .in("user_id", userIds)
          .is("flow_id", null)
          .order("created_at", { ascending: false }),
        supabase
          .from("submission_comments")
          .select("*, profiles(full_name, username, role)")
          .in("submission_id", subIds)
          .order("created_at", { ascending: true }),
      ]);

      const attMap: Record<string, ScreeningAttempt> = {};
      for (const a of (attempts as ScreeningAttempt[]) || []) {
        if (!attMap[a.user_id]) attMap[a.user_id] = a;
      }
      setAttemptsByUser(attMap);

      const cMap: Record<string, SubmissionComment[]> = {};
      for (const c of (comms as SubmissionComment[]) || []) {
        cMap[c.submission_id] = cMap[c.submission_id] || [];
        cMap[c.submission_id].push(c);
      }
      setCommentsBySub(cMap);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleDecision = async (
    sub: ProjectSubmission,
    decision: "approved" | "changes_requested" | "rejected"
  ) => {
    setError(null);
    const note = (noteBySub[sub.id] || "").trim();
    if (decision === "changes_requested" && !note) {
      setError("Please add a feedback note when requesting changes.");
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("project_submissions")
      .update({ status: decision, reviewer_id: user.id })
      .eq("id", sub.id);

    if (note) {
      await supabase.from("submission_comments").insert({
        submission_id: sub.id,
        author_id: user.id,
        body: note,
      });
    }

    if (decision === "approved" && sub.flows?.domain_id) {
      await supabase.from("credentials").upsert(
        {
          user_id: sub.user_id,
          flow_id: sub.flow_id,
          domain_id: sub.flows.domain_id,
          submission_id: sub.id,
        },
        { onConflict: "user_id,flow_id" }
      );
      await supabase
        .from("enrollments")
        .update({ status: "completed" })
        .eq("user_id", sub.user_id)
        .eq("flow_id", sub.flow_id);
    }

    await supabase.from("notifications").insert({
      user_id: sub.user_id,
      title:
        decision === "approved"
          ? `Project Approved: ${sub.flows?.title}`
          : decision === "changes_requested"
          ? `Changes Requested: ${sub.flows?.title}`
          : `Submission Rejected: ${sub.flows?.title}`,
      body: note || "An Expert Validator reviewed your submission.",
      link: "/candidate/projects",
    });

    setNoteBySub((p) => ({ ...p, [sub.id]: "" }));
    await load();
  };

  const postComment = async (submissionId: string) => {
    const body = (commentInput[submissionId] || "").trim();
    if (!body) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("submission_comments").insert({
      submission_id: submissionId,
      author_id: user.id,
      body,
    });
    setCommentInput((p) => ({ ...p, [submissionId]: "" }));
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading review queue...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Review Queue</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Inspect candidate screening answers, GitHub code, and written explanations before approving credentials.
        </p>
      </div>

      {error && (
        <div className="rounded-md border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          {error}
        </div>
      )}

      {submissions.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No project submissions in the queue yet.
        </div>
      ) : (
        <div className="space-y-5">
          {submissions.map((sub) => {
            const attempt = attemptsByUser[sub.user_id];
            const typedAnswers = attempt
              ? Object.entries(attempt.answers_json || {}).filter(
                  ([qid]) => questionsMap[qid]?.question_type === "text"
                )
              : [];
            const comments = commentsBySub[sub.id] || [];

            return (
              <div key={sub.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] uppercase">
                        {sub.status.replace("_", " ")}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {sub.profiles?.full_name || sub.profiles?.username} (@{sub.profiles?.username})
                      </span>
                      {attempt && (
                        <span className="rounded border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--accent)]">
                          Screening: {attempt.assigned_level} ({attempt.score_pct}%)
                        </span>
                      )}
                    </div>
                    <h2 className="mt-2 text-base font-semibold">
                      {sub.flow_end_projects?.title || sub.flows?.title}
                    </h2>
                    <p className="text-xs text-[var(--text-muted)]">{sub.flows?.title}</p>
                  </div>

                  <div className="flex gap-2">
                    <a
                      href={sub.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded border border-[var(--border)] px-2.5 text-xs hover:bg-[var(--surface-muted)]"
                    >
                      <FolderGit2 className="h-3.5 w-3.5" /> GitHub
                    </a>
                    {sub.demo_url && (
                      <a
                        href={sub.demo_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-8 items-center gap-1 rounded border border-[var(--border)] px-2.5 text-xs hover:bg-[var(--surface-muted)]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                      </a>
                    )}
                  </div>
                </div>

                {/* Written Explanation */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <p className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                    Candidate Written Explanation
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed">
                    {sub.explanation}
                  </p>
                </div>

                {/* Saved Typed Screening Answers */}
                {typedAnswers.length > 0 && (
                  <details className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-3 text-xs">
                    <summary className="cursor-pointer font-medium text-[var(--text-muted)]">
                      View Candidate&apos;s Saved Screening Answers ({typedAnswers.length})
                    </summary>
                    <div className="mt-3 space-y-2">
                      {typedAnswers.map(([qid, ans]) => (
                        <div key={qid} className="border-t border-[var(--border)] pt-2">
                          <p className="font-medium">{questionsMap[qid]?.prompt}</p>
                          <p className="mt-1 text-[var(--text-muted)]">{ans || "—"}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Comment Thread */}
                <div className="space-y-2 border-t border-[var(--border)] pt-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                    <MessageSquare className="h-3.5 w-3.5" /> Comments ({comments.length})
                  </p>
                  {comments.map((c) => (
                    <div key={c.id} className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-2.5 text-xs">
                      <span className="font-semibold">
                        {c.profiles?.full_name || c.profiles?.username} ({c.profiles?.role})
                      </span>
                      <p className="mt-1 text-[var(--text-muted)]">{c.body}</p>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentInput[sub.id] || ""}
                      onChange={(e) => setCommentInput((p) => ({ ...p, [sub.id]: e.target.value }))}
                      placeholder="Add a comment..."
                      className="h-8 flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => postComment(sub.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border)] px-3 text-xs hover:bg-[var(--surface-muted)]"
                    >
                      <Send className="h-3 w-3" /> Comment
                    </button>
                  </div>
                </div>

                {/* Review Actions */}
                <div className="space-y-3 border-t border-[var(--border)] pt-4">
                  <textarea
                    rows={2}
                    value={noteBySub[sub.id] || ""}
                    onChange={(e) => setNoteBySub((p) => ({ ...p, [sub.id]: e.target.value }))}
                    placeholder="Decision note (required for Request Changes)..."
                    className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-2.5 text-xs outline-none"
                  />
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleDecision(sub, "approved")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve &amp; Award Badge
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(sub, "changes_requested")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 text-xs font-medium text-amber-400"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Request Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(sub, "rejected")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 text-xs font-medium text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
