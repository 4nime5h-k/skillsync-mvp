"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, RotateCcw, Star, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";

interface SubmissionItem {
  id: string;
  user_id: string;
  flow_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  match_score: number;
  status: string;
  feedback: string;
  is_referred: boolean;
  referral_note: string;
  referred_job_id: string | null;
  updated_at: string;
  profiles: { id: string; full_name: string; username: string; email: string } | null;
  flows: { id: string; title: string; badge_name: string } | null;
}

interface OpenSubItem {
  id: string;
  user_id: string;
  project_id: string;
  submission_url: string;
  explanation: string;
  tags: string[];
  status: string;
  credits_awarded: number;
  created_at?: string;
  profiles: { id: string; full_name: string; username: string; email: string } | null;
  open_projects: { id: string; title: string; credits_reward: number; level: string } | null;
}

interface OpenJob {
  id: string;
  recruiter_id: string | null;
  title: string;
  company: string;
}

export default function ExpertReviewsPage() {
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [openSubs, setOpenSubs] = useState<OpenSubItem[]>([]);
  const [filterTab, setFilterTab] = useState<"pending" | "open_projects" | "approved">("pending");
  const [openJobs, setOpenJobs] = useState<OpenJob[]>([]);
  const [selected, setSelected] = useState<SubmissionItem | null>(null);
  const [selectedOpen, setSelectedOpen] = useState<OpenSubItem | null>(null);
  const [feedback, setFeedback] = useState("");
  const [referralJobId, setReferralJobId] = useState("");
  const [referralNote, setReferralNote] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const [{ data: subs }, { data: jobsData }, { data: opSubs }] = await Promise.all([
      supabase
        .from("submissions")
        .select("*, profiles:user_id(id, full_name, username, email), flows(id, title, badge_name)")
        .in("status", ["in_review", "changes_requested", "approved"])
        .order("match_score", { ascending: false }),
      supabase
        .from("jobs")
        .select("id, recruiter_id, title, company")
        .eq("status", "open")
        .order("created_at"),
      supabase
        .from("open_project_submissions")
        .select("*, profiles:user_id(id, full_name, username, email), open_projects(id, title, credits_reward, level)")
        .in("status", ["in_review", "submitted"])
        .order("id", { ascending: false }),
    ]);

    const subList = (subs as unknown as SubmissionItem[]) || [];
    const jobList = (jobsData as OpenJob[]) || [];
    setSubmissions(subList);
    setOpenSubs((opSubs as unknown as OpenSubItem[]) || []);
    setOpenJobs(jobList);
    if (!referralJobId && jobList[0]) {
      setReferralJobId(jobList[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDrawer = (item: SubmissionItem) => {
    setSelected(item);
    setFeedback(item.feedback || "");
    setReferralNote(item.referral_note || "");
    setReferralJobId(item.referred_job_id || openJobs[0]?.id || "");
    setActionMsg(null);
  };

  const handleDecision = async (decision: "approved" | "changes_requested" | "rejected") => {
    if (!selected) return;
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
      .eq("id", selected.id);

    if (decision === "approved" && selected.flows) {
      await supabase.from("verified_badges").upsert(
        {
          user_id: selected.user_id,
          flow_id: selected.flow_id,
          badge_name: selected.flows.badge_name,
          issuer_id: user.id,
          submission_id: selected.id,
        },
        { onConflict: "user_id,flow_id" }
      );

      await supabase
        .from("enrollments")
        .update({ status: "completed" })
        .eq("user_id", selected.user_id)
        .eq("flow_id", selected.flow_id);

      await awardCreditsAndStreak(
        supabase,
        selected.user_id,
        100,
        `Verified Badge Earned: ${selected.flows.badge_name}`,
        "verification"
      );

      await supabase.from("notifications").insert({
        user_id: selected.user_id,
        title: `Badge Earned: ${selected.flows.badge_name}`,
        body: feedback.trim() || `Your ${selected.flows.title} submission was approved!`,
        target_url: "/candidate/credentials",
      });

      setSelected({ ...selected, status: "approved", feedback: feedback.trim() });
      setActionMsg("Approved and Verified Badge issued! You can now ★ Refer this builder below.");
      setSaving(false);
      await load();
      return;
    }

    await supabase.from("notifications").insert({
      user_id: selected.user_id,
      title:
        decision === "changes_requested"
          ? `Changes Requested: ${selected.flows?.title}`
          : `Submission Rejected: ${selected.flows?.title}`,
      body: feedback.trim() || "An Expert Validator reviewed your submission.",
      target_url: "/candidate/projects",
    });

    setSaving(false);
    setSelected(null);
    await load();
  };

  const handleRefer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !referralJobId) return;
    setSaving(true);
    setActionMsg(null);

    const supabase = createClient();
    const job = openJobs.find((j) => j.id === referralJobId);

    await supabase
      .from("submissions")
      .update({
        is_referred: true,
        referral_note: referralNote.trim(),
        referred_job_id: referralJobId,
      })
      .eq("id", selected.id);

    // Upsert application so referred candidate is pinned at top of Recruiter's pipeline
    const { data: existingApp } = await supabase
      .from("applications")
      .select("id, stage")
      .eq("job_id", referralJobId)
      .eq("candidate_id", selected.user_id)
      .maybeSingle();

    if (existingApp) {
      await supabase
        .from("applications")
        .update({
          is_referred: true,
          referral_note: referralNote.trim(),
        })
        .eq("id", existingApp.id);
    } else {
      await supabase.from("applications").insert({
        job_id: referralJobId,
        candidate_id: selected.user_id,
        stage: "applied",
        is_referred: true,
        referral_note: referralNote.trim(),
        match_score: selected.match_score || 100,
      });
    }

    let targetRecruiterId = job?.recruiter_id || null;
    if (!targetRecruiterId) {
      const { data: recProf } = await supabase
        .from("profiles")
        .select("id")
        .eq("role", "recruiter")
        .limit(1)
        .maybeSingle();
      targetRecruiterId = recProf?.id || null;
    }

    if (targetRecruiterId) {
      await supabase.from("notifications").insert({
        user_id: targetRecruiterId,
        title: `★ Expert Referral: ${selected.profiles?.full_name || selected.profiles?.username}`,
        body: referralNote.trim() || `Recommended for ${job?.title || "Open Role"}`,
        target_url: "/recruiter/pipeline",
      });
    }

    setSelected({
      ...selected,
      is_referred: true,
      referral_note: referralNote.trim(),
      referred_job_id: referralJobId,
    });
    setActionMsg(`★ Referred to ${job?.title || "Recruiter"}!`);
    setSaving(false);
    await load();
  };

  const handleOpenProjectDecision = async (decision: "approved" | "rejected") => {
    if (!selectedOpen) return;
    setSaving(true);
    setActionMsg(null);
    const supabase = createClient();
    const reward = selectedOpen.open_projects?.credits_reward || 60;

    await supabase
      .from("open_project_submissions")
      .update({
        status: decision,
        credits_awarded: decision === "approved" ? reward : 0,
      })
      .eq("id", selectedOpen.id);

    if (decision === "approved") {
      await awardCreditsAndStreak(
        supabase,
        selectedOpen.user_id,
        reward,
        `Verified Open Project: ${selectedOpen.open_projects?.title || "Challenge"}`,
        "open_project"
      );
    }

    await supabase.from("notifications").insert({
      user_id: selectedOpen.user_id,
      title:
        decision === "approved"
          ? `Open Project Verified: +${reward} Credits`
          : `Open Project Needs Revision: ${selectedOpen.open_projects?.title || ""}`,
      body:
        feedback.trim() ||
        (decision === "approved"
          ? "Your open project submission was verified by an Expert Validator!"
          : "Please review feedback and resubmit your open project."),
      target_url: "/candidate/open-projects",
    });

    setSaving(false);
    setSelectedOpen(null);
    setFeedback("");
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading review queue...</p>;

  const visibleSubmissions =
    filterTab === "pending"
      ? submissions.filter((s) => s.status === "in_review" || s.status === "changes_requested")
      : submissions.filter((s) => s.status === "approved");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Top 1% Filtered Review Queue
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Showing only submissions that passed the 80% MCQ gate and 50%+ tag filter, ranked by tag-match score.
          </p>
        </div>

        <div className="flex rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-0.5">
          <button
            type="button"
            onClick={() => setFilterTab("pending")}
            className={`rounded-[4px] px-3 py-1 text-[12px] font-medium ${
              filterTab === "pending"
                ? "bg-[var(--surface-hover)] text-[var(--text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Pending Review ({submissions.filter((s) => s.status === "in_review" || s.status === "changes_requested").length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("open_projects")}
            className={`rounded-[4px] px-3 py-1 text-[12px] font-medium ${
              filterTab === "open_projects"
                ? "bg-[var(--surface-hover)] text-[var(--text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Open Projects ({openSubs.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("approved")}
            className={`rounded-[4px] px-3 py-1 text-[12px] font-medium ${
              filterTab === "approved"
                ? "bg-[var(--surface-hover)] text-[var(--text)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            Approved &amp; Referred
          </button>
        </div>
      </div>

      {filterTab === "open_projects" ? (
        openSubs.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
            No open project submissions waiting for verification right now.
          </div>
        ) : (
          <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
            <table className="w-full border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-[var(--border)] text-[12px] font-medium text-[var(--text-muted)]">
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3">Open Project</th>
                  <th className="px-4 py-3">Reward</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {openSubs.map((op) => (
                  <tr
                    key={op.id}
                    onClick={() => {
                      setSelectedOpen(op);
                      setFeedback("");
                      setActionMsg(null);
                    }}
                    className="cursor-pointer transition hover:bg-[var(--surface-hover)]"
                  >
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--text)]">
                        {op.profiles?.full_name || op.profiles?.username}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--text-faint)]">
                        @{op.profiles?.username}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {op.open_projects?.title}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#27A644]">
                      +{op.open_projects?.credits_reward || 60} cr
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-[12px] text-[var(--accent)]">
                      Verify →
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : visibleSubmissions.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No submissions in this view right now.
        </div>
      ) : (
        <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          <table className="w-full border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[var(--border)] text-[12px] font-medium text-[var(--text-muted)]">
                <th className="px-4 py-3">Candidate</th>
                <th className="px-4 py-3">Flow</th>
                <th className="px-4 py-3">Match</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {visibleSubmissions.map((sub) => (
                <tr
                  key={sub.id}
                  onClick={() => openDrawer(sub)}
                  className="cursor-pointer transition hover:bg-[var(--surface-hover)]"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--text)]">
                      {sub.profiles?.full_name || sub.profiles?.username}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--text-faint)]">
                      @{sub.profiles?.username}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-secondary)]">
                    {sub.flows?.title}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px]">
                      {sub.match_score}%
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-[#F0BF00]/15 px-2.5 py-0.5 font-mono text-[11px] uppercase text-[#F0BF00]">
                      {sub.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-[12px] text-[var(--accent)]">
                    Review →
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Right-Side Slide-Over Drawer (480px-560px) */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-[540px] flex-col justify-between overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px]">
                      {selected.match_score}% Match
                    </span>
                    <span className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
                      {selected.flows?.title}
                    </span>
                  </div>
                  <h2 className="mt-2 text-[18px] font-semibold">
                    {selected.profiles?.full_name || selected.profiles?.username}
                  </h2>
                  {selected.profiles?.username && (
                    <Link
                      href={`/u/${selected.profiles.username}`}
                      target="_blank"
                      className="mt-0.5 inline-flex items-center gap-1 font-mono text-[12px] text-[var(--accent)] hover:underline"
                    >
                      /u/{selected.profiles.username} <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">Submission Link</p>
                <a
                  href={selected.submission_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 break-all font-mono text-[12px] text-[var(--accent)] hover:underline"
                >
                  {selected.submission_url} <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>

              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">
                  Candidate Written Explanation
                </p>
                <div className="mt-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {selected.explanation}
                </div>
              </div>

              <div>
                <p className="text-[12px] font-medium text-[var(--text-muted)]">Submitted Tags</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {(selected.tags || []).map((t) => (
                    <span
                      key={t}
                      className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              {/* Feedback & Decision */}
              {selected.status !== "approved" && (
                <div className="space-y-3 border-t border-[var(--border)] pt-4">
                  <label className="block text-[12px] font-medium text-[var(--text-secondary)]">
                    Validator Feedback (Required for Request Changes)
                  </label>
                  <textarea
                    rows={3}
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Concise feedback on architecture, layout, or edge cases..."
                    className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[var(--accent)]"
                  />

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDecision("approved")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-3 text-[12px] font-medium text-white disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve &amp; Issue Badge
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDecision("changes_requested")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#F0BF00]/40 bg-[#F0BF00]/10 px-3 text-[12px] font-medium text-[#F0BF00] disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Request Changes
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleDecision("rejected")}
                      className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#EB5757]/40 bg-[#EB5757]/10 px-3 text-[12px] font-medium text-[#EB5757] disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              )}

              {/* ★ Refer to Recruiter Panel (unlocked once Approved) */}
              {selected.status === "approved" && (
                <form
                  onSubmit={handleRefer}
                  className="space-y-3 rounded-[12px] border border-[#5E6AD2]/40 bg-[#5E6AD2]/10 p-4"
                >
                  <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#5E6AD2]">
                    <Star className="h-4 w-4" /> ★ Refer to Recruiter
                  </div>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Pin this verified builder to the top of a Recruiter&apos;s pipeline with a 2-line endorsement.
                  </p>
                  <select
                    value={referralJobId}
                    onChange={(e) => setReferralJobId(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  >
                    {openJobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title} — {j.company}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    required
                    value={referralNote}
                    onChange={(e) => setReferralNote(e.target.value)}
                    placeholder="2-line endorsement (e.g., Clean Figma auto-layout and strong component hierarchy)."
                    className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[12px] outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving || selected.is_referred}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#5E6AD2] px-3.5 text-[12px] font-medium text-white disabled:opacity-50"
                  >
                    <Star className="h-3.5 w-3.5" />
                    {selected.is_referred ? "Referred ★" : "Send Referral"}
                  </button>
                </form>
              )}

              {actionMsg && (
                <p className="rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[12px] text-[var(--text-secondary)]">
                  {actionMsg}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Open Project Verification Drawer */}
      {selectedOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-[540px] flex-col justify-between overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-2xl">
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
                <div>
                  <span className="rounded-[5px] bg-[#27A644]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#27A644]">
                    +{selectedOpen.open_projects?.credits_reward || 60} Credits on Approval
                  </span>
                  <h2 className="mt-2 text-[18px] font-semibold">
                    {selectedOpen.profiles?.full_name || selectedOpen.profiles?.username}
                  </h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Open Project: <strong>{selectedOpen.open_projects?.title}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOpen(null)}
                  className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-faint)]">
                  Submission URL
                </p>
                <a
                  href={selectedOpen.submission_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--accent)] hover:underline"
                >
                  {selectedOpen.submission_url} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div>
                <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-faint)]">
                  Architecture &amp; Build Notes
                </p>
                <p className="mt-1 whitespace-pre-wrap rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px]">
                  {selectedOpen.explanation || "No written explanation provided."}
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-muted)]">
                  Validator Feedback (sent in notification)
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Share constructive feedback..."
                  className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleOpenProjectDecision("approved")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[#27A644] px-4 text-[13px] font-medium text-white disabled:opacity-50"
                >
                  <Check className="h-4 w-4" /> Approve &amp; Award Credits
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleOpenProjectDecision("rejected")}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#EB5757]/40 px-4 text-[13px] font-medium text-[#EB5757] hover:bg-[#EB5757]/10 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" /> Request Revision
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
