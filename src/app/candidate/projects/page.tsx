"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Edit3, ExternalLink, FolderGit2, MessageSquare, Send } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Enrollment, FlowEndProject, ProjectSubmission, SubmissionComment } from "@/lib/types";

const STATUS_BADGE: Record<string, string> = {
  pending: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  changes_requested: "border-orange-500/30 bg-orange-500/10 text-orange-400",
  approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
  rejected: "border-rose-500/30 bg-rose-500/10 text-rose-400",
};

function CandidateProjectsInner() {
  const searchParams = useSearchParams();
  const initialFlowId = searchParams.get("flow") || "";

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [endProjects, setEndProjects] = useState<FlowEndProject[]>([]);
  const [submissions, setSubmissions] = useState<ProjectSubmission[]>([]);
  const [commentsBySub, setCommentsBySub] = useState<Record<string, SubmissionComment[]>>({});
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const [editingId, setEditingId] = useState<string | null>(null);
  const [flowId, setFlowId] = useState(initialFlowId);
  const [endProjectId, setEndProjectId] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [explanation, setExplanation] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: enr }, { data: subs }, { data: eps }] = await Promise.all([
      supabase.from("enrollments").select("*, flows(id, title)").eq("user_id", user.id),
      supabase
        .from("project_submissions")
        .select("*, flows(title), flow_end_projects(title)")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false }),
      supabase.from("flow_end_projects").select("*"),
    ]);

    const subList = (subs as ProjectSubmission[]) || [];
    setEnrollments((enr as Enrollment[]) || []);
    setSubmissions(subList);
    setEndProjects((eps as FlowEndProject[]) || []);

    if (!flowId && enr && enr.length > 0) {
      setFlowId(enr[0].flow_id);
    }

    if (subList.length > 0) {
      const { data: comms } = await supabase
        .from("submission_comments")
        .select("*, profiles(full_name, username, role)")
        .in(
          "submission_id",
          subList.map((s) => s.id)
        )
        .order("created_at", { ascending: true });

      const grouped: Record<string, SubmissionComment[]> = {};
      for (const c of (comms as SubmissionComment[]) || []) {
        grouped[c.submission_id] = grouped[c.submission_id] || [];
        grouped[c.submission_id].push(c);
      }
      setCommentsBySub(grouped);
    }

    setLoading(false);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredEndProjects = endProjects.filter((e) => e.flow_id === flowId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flowId) return;
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (editingId) {
      await supabase
        .from("project_submissions")
        .update({
          github_url: githubUrl.trim(),
          demo_url: demoUrl.trim(),
          explanation: explanation.trim(),
          status: "pending",
        })
        .eq("id", editingId);
    } else {
      await supabase.from("project_submissions").insert({
        user_id: user.id,
        flow_id: flowId,
        end_project_id: endProjectId || filteredEndProjects[0]?.id || null,
        github_url: githubUrl.trim(),
        demo_url: demoUrl.trim(),
        explanation: explanation.trim(),
        status: "pending",
      });
    }

    setEditingId(null);
    setGithubUrl("");
    setDemoUrl("");
    setExplanation("");
    setSaving(false);
    await load();
  };

  const startEdit = (sub: ProjectSubmission) => {
    setEditingId(sub.id);
    setFlowId(sub.flow_id);
    setEndProjectId(sub.end_project_id || "");
    setGithubUrl(sub.github_url);
    setDemoUrl(sub.demo_url || "");
    setExplanation(sub.explanation);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const sendComment = async (submissionId: string) => {
    const body = (replyText[submissionId] || "").trim();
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
    setReplyText((p) => ({ ...p, [submissionId]: "" }));
    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading projects...</p>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">End Projects &amp; Defense</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Submit your GitHub repo, optional live demo, and a short explanation of your technical decisions for Expert review.
        </p>
      </div>

      {/* Submission Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {editingId ? "Edit & Resubmit Project" : "Submit a Project"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setGithubUrl("");
                setDemoUrl("");
                setExplanation("");
              }}
              className="text-xs text-[var(--text-muted)] underline"
            >
              Cancel edit
            </button>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium">Flow</label>
            <select
              required
              disabled={Boolean(editingId)}
              value={flowId}
              onChange={(e) => setFlowId(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
            >
              <option value="">Select enrolled flow</option>
              {enrollments.map((enr) => (
                <option key={enr.flow_id} value={enr.flow_id}>
                  {(enr.flows as { title?: string } | undefined)?.title || enr.flow_id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium">End Project</label>
            <select
              disabled={Boolean(editingId)}
              value={endProjectId}
              onChange={(e) => setEndProjectId(e.target.value)}
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
            >
              {filteredEndProjects.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium">GitHub Repo URL</label>
            <input
              type="url"
              required
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username/project"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium">Live Demo URL (optional)</label>
            <input
              type="url"
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
              placeholder="https://my-project.vercel.app"
              className="h-9 w-full rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium">Short Written Explanation</label>
          <textarea
            required
            rows={4}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Explain what you built, key architecture choices, and any tradeoffs..."
            className="w-full rounded-md border border-[var(--border)] bg-[var(--bg)] p-3 text-xs outline-none focus:border-[var(--accent)]"
          />
        </div>

        <button
          type="submit"
          disabled={saving || enrollments.length === 0}
          className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white disabled:opacity-50"
        >
          {saving ? "Submitting..." : editingId ? "Resubmit for Review" : "Submit for Expert Review"}
        </button>
      </form>

      {/* Submissions List */}
      <div className="space-y-4">
        <h2 className="text-sm font-semibold">My Submissions ({submissions.length})</h2>
        {submissions.map((sub) => {
          const comments = commentsBySub[sub.id] || [];
          return (
            <div key={sub.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] uppercase ${STATUS_BADGE[sub.status]}`}>
                    {sub.status.replace("_", " ")}
                  </span>
                  <h3 className="mt-2 text-base font-semibold">
                    {sub.flow_end_projects?.title || sub.flows?.title || "End Project"}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">{sub.flows?.title}</p>
                </div>

                <div className="flex flex-wrap gap-2">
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
                      <ExternalLink className="h-3.5 w-3.5" /> Demo
                    </a>
                  )}
                  {sub.status === "changes_requested" && (
                    <button
                      type="button"
                      onClick={() => startEdit(sub)}
                      className="inline-flex h-8 items-center gap-1 rounded bg-[var(--accent)] px-3 text-xs font-medium text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit &amp; Resubmit
                    </button>
                  )}
                </div>
              </div>

              <p className="whitespace-pre-line text-xs leading-relaxed text-[var(--text-muted)]">
                {sub.explanation}
              </p>

              {/* Feedback Thread */}
              <div className="border-t border-[var(--border)] pt-3 space-y-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                  <MessageSquare className="h-3.5 w-3.5" /> Review Thread ({comments.length})
                </p>
                {comments.map((c) => (
                  <div key={c.id} className="rounded-md border border-[var(--border)] bg-[var(--bg-subtle)] p-2.5 text-xs">
                    <span className="font-semibold">
                      {c.profiles?.full_name || c.profiles?.username} ({c.profiles?.role})
                    </span>
                    <p className="mt-1 text-[var(--text-muted)]">{c.body}</p>
                  </div>
                ))}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={replyText[sub.id] || ""}
                    onChange={(e) => setReplyText((p) => ({ ...p, [sub.id]: e.target.value }))}
                    placeholder="Reply to reviewer..."
                    className="h-8 flex-1 rounded-md border border-[var(--border)] bg-[var(--bg)] px-3 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => sendComment(sub.id)}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border)] px-3 text-xs hover:bg-[var(--surface-muted)]"
                  >
                    <Send className="h-3 w-3" /> Send
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CandidateProjectsPage() {
  return (
    <Suspense fallback={<p className="text-sm text-[var(--text-muted)]">Loading...</p>}>
      <CandidateProjectsInner />
    </Suspense>
  );
}
