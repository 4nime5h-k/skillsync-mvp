"use client";

import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ExternalLink,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";

interface FlowSubmissionDetail {
  id: string;
  user_id: string;
  flow_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  match_score: number;
  status: string;
  feedback: string;
  updated_at: string;
  profiles: { id: string; full_name: string; username: string; email: string } | null;
  flows: {
    id: string;
    title: string;
    badge_name: string;
    required_tags: string[];
    submission_link_type: string;
  } | null;
}

interface OpenSubmissionDetail {
  id: string;
  user_id: string;
  project_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  status: string;
  credits_awarded: number;
  profiles: { id: string; full_name: string; username: string; email: string } | null;
  open_projects: {
    id: string;
    title: string;
    credits_reward: number;
    level: string;
    description: string;
  } | null;
}

export default function ExpertReviewDetailPage() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const isOpenProject = searchParams.get("type") === "open";

  const [flowSub, setFlowSub] = useState<FlowSubmissionDetail | null>(null);
  const [openSub, setOpenSub] = useState<OpenSubmissionDetail | null>(null);
  const [feedback, setFeedback] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    if (isOpenProject) {
      const { data } = await supabase
        .from("open_project_submissions")
        .select(
          "*, profiles:user_id(id, full_name, username, email), open_projects(id, title, credits_reward, level, description)"
        )
        .eq("id", id)
        .maybeSingle();
      const row = data as unknown as OpenSubmissionDetail | null;
      setOpenSub(row);
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from("submissions")
      .select(
        "*, profiles:user_id(id, full_name, username, email), flows(id, title, badge_name, required_tags, submission_link_type)"
      )
      .eq("id", id)
      .maybeSingle();
    const row = data as unknown as FlowSubmissionDetail | null;
    setFlowSub(row);
    setFeedback(row?.feedback || "");
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isOpenProject]);

  const handleFlowDecision = async (decision: "approved" | "changes_requested" | "rejected") => {
    if (!flowSub) return;
    if (decision === "changes_requested" && !feedback.trim()) {
      setActionMsg("Please write feedback before requesting changes.");
      return;
    }

    setSaving(true);
    setActionMsg(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("submissions")
      .update({
        status: decision,
        reviewer_id: user.id,
        feedback: feedback.trim(),
      })
      .eq("id", flowSub.id);

    if (decision === "approved" && flowSub.flows) {
      await supabase.from("verified_badges").upsert(
        {
          user_id: flowSub.user_id,
          flow_id: flowSub.flow_id,
          badge_name: flowSub.flows.badge_name,
          issuer_id: user.id,
          submission_id: flowSub.id,
        },
        { onConflict: "user_id,flow_id" }
      );

      await supabase
        .from("enrollments")
        .update({ status: "completed" })
        .eq("user_id", flowSub.user_id)
        .eq("flow_id", flowSub.flow_id);

      await supabase.from("notifications").insert({
        user_id: flowSub.user_id,
        title: `Badge Earned: ${flowSub.flows.badge_name}`,
        body: feedback.trim() || `Your ${flowSub.flows.title} submission was approved!`,
        target_url: "/candidate/credentials",
      });

      setFlowSub({ ...flowSub, status: "approved", feedback: feedback.trim() });
      setActionMsg("Approved! Verified Badge & Certificate issued to candidate.");
      setSaving(false);
      return;
    }

    await supabase.from("notifications").insert({
      user_id: flowSub.user_id,
      title:
        decision === "changes_requested"
          ? `Changes Requested: ${flowSub.flows?.title}`
          : `Submission Rejected: ${flowSub.flows?.title}`,
      body: feedback.trim() || "An Expert Validator reviewed your submission.",
      target_url: "/candidate/projects",
    });

    setFlowSub({ ...flowSub, status: decision, feedback: feedback.trim() });
    setActionMsg(
      decision === "changes_requested"
        ? "Changes requested and candidate notified."
        : "Submission rejected and candidate notified."
    );
    setSaving(false);
  };

  const handleOpenDecision = async (decision: "approved" | "rejected") => {
    if (!openSub) return;
    setSaving(true);
    setActionMsg(null);
    const supabase = createClient();
    const reward = openSub.open_projects?.credits_reward || 60;

    await supabase
      .from("open_project_submissions")
      .update({
        status: decision,
        credits_awarded: decision === "approved" ? reward : 0,
      })
      .eq("id", openSub.id);

    if (decision === "approved") {
      await awardCreditsAndStreak(
        supabase,
        openSub.user_id,
        reward,
        `Verified Open Project: ${openSub.open_projects?.title || "Challenge"}`,
        "open_project"
      );
    }

    await supabase.from("notifications").insert({
      user_id: openSub.user_id,
      title:
        decision === "approved"
          ? `Open Project Verified: +${reward} Credits`
          : `Open Project Needs Revision: ${openSub.open_projects?.title || ""}`,
      body:
        feedback.trim() ||
        (decision === "approved"
          ? "Your open project submission was verified by an Expert Validator!"
          : "Please review feedback and resubmit your open project."),
      target_url: "/candidate/open-projects",
    });

    setOpenSub({ ...openSub, status: decision });
    setActionMsg(
      decision === "approved"
        ? `Approved! +${reward} Credits awarded to candidate.`
        : "Marked as needing revision and candidate notified."
    );
    setSaving(false);
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading submission review...</p>;
  }

  if (isOpenProject && !openSub) {
    return <p className="text-[13px]">Open project submission not found.</p>;
  }
  if (!isOpenProject && !flowSub) {
    return <p className="text-[13px]">Submission not found.</p>;
  }

  if (isOpenProject && openSub) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/expert/reviews"
            className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Review Queue
          </Link>
          <span className="rounded-full bg-[#D946EF]/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase text-[#D946EF]">
            +{openSub.open_projects?.credits_reward || 60} Credits · {openSub.status.replace("_", " ")}
          </span>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#D946EF]">
                Open Project Review · {openSub.open_projects?.level || "Standard"}
              </p>
              <h1 className="mt-1 text-[22px] font-semibold">{openSub.open_projects?.title}</h1>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Submitted by{" "}
                <strong className="text-[var(--text)]">
                  {openSub.profiles?.full_name || openSub.profiles?.username}
                </strong>{" "}
                (@{openSub.profiles?.username})
              </p>
            </div>
            {openSub.profiles?.username && (
              <Link
                href={`/u/${openSub.profiles.username}`}
                target="_blank"
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] px-3 text-[12px] hover:bg-[var(--surface-hover)]"
              >
                Public Profile <ExternalLink className="h-3 w-3" />
              </Link>
            )}
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase text-[var(--text-faint)]">
              Submission Link
            </p>
            <a
              href={openSub.submission_url}
              target="_blank"
              rel="noreferrer"
              className="mt-1.5 inline-flex items-center gap-1.5 break-all rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3.5 py-2 font-mono text-[12px] text-[var(--accent)] hover:underline"
            >
              {openSub.submission_url} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase text-[var(--text-faint)]">
              Candidate Explanation
            </p>
            <p className="mt-1.5 whitespace-pre-wrap rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {openSub.explanation}
            </p>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-faint)]">
              Validator Feedback
            </label>
            <textarea
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Write clear review feedback for the candidate..."
              className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {actionMsg && (
            <div className="rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 p-3 text-[12px] font-medium text-[#27A644]">
              {actionMsg}
            </div>
          )}

          <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleOpenDecision("approved")}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-4 text-[13px] font-medium text-white disabled:opacity-50"
            >
              <Check className="h-4 w-4" /> Approve &amp; Award +{openSub.open_projects?.credits_reward || 60} Credits
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleOpenDecision("rejected")}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#EB5757]/40 px-4 text-[13px] font-medium text-[#EB5757] hover:bg-[#EB5757]/10 disabled:opacity-50"
            >
              <X className="h-4 w-4" /> Request Revision
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Flow Submission Detail
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/expert/reviews"
          className="inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Review Queue
        </Link>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[var(--accent)]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[var(--accent)]">
            {flowSub!.match_score}% tag match
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] uppercase text-[var(--text-muted)]">
            {flowSub!.status.replace("_", " ")}
          </span>
        </div>
      </div>

      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#27A644]">
              <ShieldCheck className="h-3.5 w-3.5" /> Badge Target: {flowSub!.flows?.badge_name}
            </p>
            <h1 className="mt-1 text-[22px] font-semibold">{flowSub!.flows?.title}</h1>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              Submitted by{" "}
              <strong className="text-[var(--text)]">
                {flowSub!.profiles?.full_name || flowSub!.profiles?.username}
              </strong>{" "}
              (@{flowSub!.profiles?.username})
            </p>
          </div>
          {flowSub!.profiles?.username && (
            <Link
              href={`/u/${flowSub!.profiles.username}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] px-3 text-[12px] hover:bg-[var(--surface-hover)]"
            >
              Public Profile <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase text-[var(--text-faint)]">
            Submitted Project Link ({flowSub!.flows?.submission_link_type?.toUpperCase() || "URL"})
          </p>
          <a
            href={flowSub!.submission_url}
            target="_blank"
            rel="noreferrer"
            className="mt-1.5 inline-flex items-center gap-1.5 break-all rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3.5 py-2 font-mono text-[12px] text-[var(--accent)] hover:underline"
          >
            {flowSub!.submission_url} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          </a>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase text-[var(--text-faint)]">
            Candidate Architecture &amp; Trade-off Explanation
          </p>
          <p className="mt-1.5 whitespace-pre-wrap rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {flowSub!.explanation}
          </p>
        </div>

        <div>
          <p className="font-mono text-[11px] uppercase text-[var(--text-faint)]">Submitted Tags</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(flowSub!.tags || []).map((t) => (
              <span
                key={t}
                className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px]"
              >
                {t}
              </span>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block font-mono text-[11px] uppercase text-[var(--text-faint)]">
            Validator Feedback (Required for Changes Requested)
          </label>
          <textarea
            rows={4}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="Write constructive feedback on code quality, edge cases, or design..."
            className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        {actionMsg && (
          <div className="rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 p-3 text-[12px] font-medium text-[#27A644]">
            {actionMsg}
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFlowDecision("approved")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-4 text-[13px] font-medium text-white disabled:opacity-50"
          >
            <Check className="h-4 w-4" /> Approve &amp; Issue Badge
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFlowDecision("changes_requested")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#F0BF00]/50 px-4 text-[13px] font-medium text-[#F0BF00] hover:bg-[#F0BF00]/10 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" /> Request Changes
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleFlowDecision("rejected")}
            className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#EB5757]/40 px-4 text-[13px] font-medium text-[#EB5757] hover:bg-[#EB5757]/10 disabled:opacity-50"
          >
            <X className="h-4 w-4" /> Reject
          </button>
        </div>
      </div>
    </div>
  );
}
