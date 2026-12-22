"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, FileText, Lock, Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { evaluateTagMatch } from "@/lib/matching";
import { JobCard } from "@/components/job-card";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";
import { TagPicker } from "@/components/tag-picker";

interface JobRow {
  id: string;
  recruiter_id: string | null;
  title: string;
  company: string;
  location: string;
  employment_type: string;
  salary_range: string;
  description: string;
  required_badges: string[];
  required_tags: string[];
}

interface ApplicationRow {
  id: string;
  job_id: string;
  stage: string;
}

export default function CandidateJobsPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [earnedBadges, setEarnedBadges] = useState<Set<string>>(new Set());
  const [candidateTags, setCandidateTags] = useState<string[]>([]);
  const [appsByJob, setAppsByJob] = useState<Record<string, ApplicationRow>>({});
  const [badgeToFlowId, setBadgeToFlowId] = useState<Record<string, { id: string; title: string }>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [eligFilter, setEligFilter] = useState<"all" | "unlocked" | "locked">("all");
  const [jdJob, setJdJob] = useState<JobRow | null>(null);
  const [applyJob, setApplyJob] = useState<JobRow | null>(null);
  const [applyTags, setApplyTags] = useState<string[]>([]);
  const [applyNote, setApplyNote] = useState("");
  const [applying, setApplying] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: jobsData }, { data: badgesData }, { data: appsData }, { data: subsData }, { data: flowsData }] =
      await Promise.all([
        supabase
          .from("jobs")
          .select(
            "id, recruiter_id, title, company, location, employment_type, salary_range, description, required_badges, required_tags, status, created_at"
          )
          .eq("status", "open")
          .order("created_at"),
        supabase.from("verified_badges").select("badge_name").eq("user_id", user.id),
        supabase.from("applications").select("id, job_id, stage").eq("candidate_id", user.id),
        supabase.from("submissions").select("tags").eq("user_id", user.id).eq("status", "approved"),
        supabase.from("flows").select("id, title, badge_name"),
      ]);

    setJobs((jobsData as JobRow[]) || []);
    setEarnedBadges(new Set((badgesData || []).map((b: { badge_name: string }) => b.badge_name)));

    const appMap: Record<string, ApplicationRow> = {};
    for (const a of (appsData as ApplicationRow[]) || []) {
      appMap[a.job_id] = a;
    }
    setAppsByJob(appMap);

    const tagSet = new Set<string>();
    for (const s of (subsData as { tags: string[] }[]) || []) {
      for (const t of s.tags || []) tagSet.add(t);
    }
    setCandidateTags(Array.from(tagSet));

    const flowMap: Record<string, { id: string; title: string }> = {};
    for (const f of (flowsData as { id: string; title: string; badge_name: string }[]) || []) {
      flowMap[f.badge_name] = { id: f.id, title: f.title };
    }
    setBadgeToFlowId(flowMap);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openApplyModal = (job: JobRow) => {
    setApplyJob(job);
    setApplyTags(candidateTags.slice(0, 10));
    setApplyNote("");
  };

  const submitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyJob) return;
    setApplying(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { score: fallbackScore } = evaluateTagMatch(
      applyTags.slice(0, 10),
      applyJob.required_tags || []
    );

    let blindScore = fallbackScore;
    try {
      const res = await fetch("/api/score-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "job",
          targetId: applyJob.id,
          candidateTags: applyTags.slice(0, 10),
          explanation: applyNote.trim(),
        }),
      });
      if (res.ok) {
        const parsed = (await res.json()) as { matchScore?: number };
        if (typeof parsed.matchScore === "number") {
          blindScore = parsed.matchScore;
        }
      }
    } catch {
      // fallbackScore already computed
    }

    const { data: refSub } = await supabase
      .from("submissions")
      .select("is_referred, referral_note, referred_job_id")
      .eq("user_id", user.id)
      .eq("is_referred", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const matchesReferral = Boolean(
      refSub?.is_referred && (!refSub.referred_job_id || refSub.referred_job_id === applyJob.id)
    );

    await supabase.from("applications").insert({
      job_id: applyJob.id,
      candidate_id: user.id,
      stage: "applied",
      match_score: blindScore,
      candidate_tags: applyTags.slice(0, 10),
      cover_note: applyNote.trim(),
      is_referred: matchesReferral,
      referral_note: matchesReferral ? refSub?.referral_note || "" : "",
    });

    if (applyJob.recruiter_id) {
      await supabase.from("notifications").insert({
        user_id: applyJob.recruiter_id,
        title: `New Application: ${applyJob.title}`,
        body: `A badge-verified candidate applied (${blindScore}% blind match).`,
        target_url: "/recruiter/pipeline",
      });
    }

    setApplying(false);
    setApplyJob(null);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading badge-gated jobs...</p>;

  const allTags = ["All", ...Array.from(new Set(jobs.flatMap((j) => j.required_tags || [])))];
  const q = searchQuery.trim().toLowerCase();
  const visibleJobs = jobs.filter((job) => {
    const missing = (job.required_badges || []).filter((b) => !earnedBadges.has(b));
    const unlocked = missing.length === 0;
    if (eligFilter === "unlocked" && !unlocked) return false;
    if (eligFilter === "locked" && unlocked) return false;
    if (typeFilter !== "All" && job.employment_type.toLowerCase() !== typeFilter.toLowerCase()) {
      return false;
    }
    if (selectedTag !== "All" && !(job.required_tags || []).includes(selectedTag)) {
      return false;
    }
    if (
      q &&
      !job.title.toLowerCase().includes(q) &&
      !job.company.toLowerCase().includes(q) &&
      !job.description.toLowerCase().includes(q) &&
      !(job.required_tags || []).some((t) => t.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Badge-Gated Jobs ({visibleJobs.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Jobs unlock automatically once you hold all required Verified Badges.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search roles, company, tags..."
              className="h-8 w-52 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[12px] outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
          >
            <option value="All">All Types</option>
            <option value="Full-time">Full-Time</option>
            <option value="Internship">Internship</option>
            <option value="Contract">Contract</option>
          </select>

          <div className="flex items-center gap-1">
            {(
              [
                ["all", "All"],
                ["unlocked", "Unlocked"],
                ["locked", "Locked"],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setEligFilter(id)}
                className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                  eligFilter === id
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Tag Sorting Row */}
      <CollapsibleTagRow
        tags={allTags}
        initialCount={7}
        selectedTag={selectedTag}
        onSelect={setSelectedTag}
      />

      <CollapsibleListSection
        items={visibleJobs}
        limit={6}
        renderItems={(items) => (
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((job) => {
              const reqBadges = job.required_badges || [];
              const missingBadges = reqBadges.filter((b) => !earnedBadges.has(b));
              const unlocked = missingBadges.length === 0;
              const app = appsByJob[job.id];
              const firstMissingFlow = missingBadges[0] ? badgeToFlowId[missingBadges[0]] : null;

              return (
                <JobCard
                  key={job.id}
                  job={job}
                  earnedBadges={earnedBadges}
                  footer={
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setJdJob(job)}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                      >
                        <FileText className="h-3 w-3" /> View JD
                      </button>
                      {app ? (
                        <span className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[#27A644]/15 px-3 font-mono text-[11px] uppercase text-[#27A644]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Applied · {app.stage}
                        </span>
                      ) : unlocked ? (
                        <button
                          type="button"
                          onClick={() => openApplyModal(job)}
                          className="inline-flex h-8 flex-1 items-center justify-center rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                        >
                          Apply Now
                        </button>
                      ) : (
                        <Link
                          href={
                            firstMissingFlow
                              ? `/candidate/flows/${firstMissingFlow.id}`
                              : "/candidate/browse"
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                        >
                          <Lock className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            Earn {firstMissingFlow?.title || missingBadges[0]}
                          </span>
                        </Link>
                      )}
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      />

      {/* Apply Modal (Max 10 Tags + Fit Pitch, Blind Scored) */}
      {applyJob && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
          onClick={() => setApplyJob(null)}
        >
          <div
            className="w-full max-w-lg rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[var(--border)] pb-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#27A644]">
                  Badge-Verified Application
                </p>
                <h2 className="mt-0.5 text-[17px] font-semibold">
                  {applyJob.title} · {applyJob.company}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setApplyJob(null)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitApplication} className="mt-4 space-y-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-[12px] font-medium">
                    Your Relevant Skill Tags (Max 10)
                  </label>
                  <span className="font-mono text-[10px] text-[var(--text-faint)]">
                    {applyTags.length}/10
                  </span>
                </div>
                <TagPicker
                  selected={applyTags}
                  onChange={(next) => setApplyTags(next.slice(0, 10))}
                  placeholder="Add up to 10 relevant skills..."
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">
                  Why does your verified work fit this role?
                </label>
                <textarea
                  rows={4}
                  required
                  value={applyNote}
                  onChange={(e) => setApplyNote(e.target.value)}
                  placeholder="Summarize the projects, tools, and architecture decisions that match this job..."
                  className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[var(--accent)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setApplyJob(null)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[12px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={applying}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {applying ? "Submitting..." : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Job Description (JD) + Connected SkillSync Flows Modal */}
      {jdJob && (
        <div
          className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
          onClick={() => setJdJob(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]">
                  Job Description (JD)
                </p>
                <h2 className="mt-0.5 text-[18px] font-semibold">{jdJob.title}</h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {jdJob.company} · {jdJob.location} · {jdJob.employment_type}
                  {jdJob.salary_range ? ` · ${jdJob.salary_range}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setJdJob(null)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                  Role Overview &amp; Responsibilities
                </p>
                <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  {jdJob.description}
                </p>
              </div>

              {(jdJob.required_tags || []).length > 0 && (
                <div>
                  <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                    Required Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {jdJob.required_tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(jdJob.required_badges || []).length > 0 && (
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                    Connected SkillSync Flows
                  </p>
                  <div className="space-y-2">
                    {jdJob.required_badges.map((b) => {
                      const linked = badgeToFlowId[b];
                      const has = earnedBadges.has(b);
                      return (
                        <div
                          key={b}
                          className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5"
                        >
                          <div>
                            <p className="text-[13px] font-medium">
                              {linked ? linked.title : b}
                            </p>
                            <p className="font-mono text-[11px] text-[var(--text-muted)]">
                              Badge: {b} · {has ? "✓ Earned" : "Required to unlock"}
                            </p>
                          </div>
                          {linked && (
                            <Link
                              href={`/candidate/flows/${linked.id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[11px] font-medium hover:border-[var(--accent)]"
                            >
                              Open Flow <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
