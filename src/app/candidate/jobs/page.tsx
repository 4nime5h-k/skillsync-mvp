"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, CheckCircle2, Lock, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { evaluateTagMatch } from "@/lib/matching";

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
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: jobsData }, { data: badgesData }, { data: appsData }, { data: subsData }, { data: flowsData }] =
      await Promise.all([
        supabase.from("jobs").select("*").eq("status", "open").order("created_at"),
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

  const apply = async (job: JobRow) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { score } = evaluateTagMatch(candidateTags, job.required_tags || []);
    const { data: refSub } = await supabase
      .from("submissions")
      .select("is_referred, referral_note, referred_job_id")
      .eq("user_id", user.id)
      .eq("is_referred", true)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const matchesReferral = Boolean(
      refSub?.is_referred && (!refSub.referred_job_id || refSub.referred_job_id === job.id)
    );

    await supabase.from("applications").insert({
      job_id: job.id,
      candidate_id: user.id,
      stage: "applied",
      match_score: score,
      is_referred: matchesReferral,
      referral_note: matchesReferral ? refSub?.referral_note || "" : "",
    });

    if (job.recruiter_id) {
      await supabase.from("notifications").insert({
        user_id: job.recruiter_id,
        title: `New Application: ${job.title}`,
        body: "A badge-verified candidate applied.",
        target_url: "/recruiter/pipeline",
      });
    }

    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading badge-gated jobs...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Badge-Gated Jobs</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Jobs unlock automatically once you hold all required Verified Badges.
        </p>
      </div>

      <div className="space-y-4">
        {jobs.map((job) => {
          const reqBadges = job.required_badges || [];
          const missingBadges = reqBadges.filter((b) => !earnedBadges.has(b));
          const unlocked = missingBadges.length === 0;
          const app = appsByJob[job.id];
          const firstMissingFlow = missingBadges[0] ? badgeToFlowId[missingBadges[0]] : null;

          return (
            <div
              key={job.id}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--text)]">{job.company}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {job.location}
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Briefcase className="h-3 w-3" /> {job.employment_type}
                    </span>
                    {job.salary_range && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{job.salary_range}</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-[16px] font-semibold">{job.title}</h2>
                </div>

                {app ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#27A644]/15 px-3 py-1 font-mono text-[11px] uppercase text-[#27A644]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {app.stage}
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => apply(job)}
                    className="inline-flex h-8 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    Apply Now
                  </button>
                ) : (
                  <Link
                    href={firstMissingFlow ? `/candidate/flows/${firstMissingFlow.id}` : "/candidate/browse"}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Locked — Complete {firstMissingFlow?.title || missingBadges[0]} to unlock
                  </Link>
                )}
              </div>

              <p className="text-[13px] text-[var(--text-muted)]">{job.description}</p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {reqBadges.map((b) => {
                  const has = earnedBadges.has(b);
                  return (
                    <span
                      key={b}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        has
                          ? "bg-[#27A644]/15 text-[#27A644]"
                          : "border border-[var(--border)] text-[var(--text-muted)]"
                      }`}
                    >
                      {b} {has ? "✓" : "Required"}
                    </span>
                  );
                })}
                {(job.required_tags || []).map((t) => (
                  <span
                    key={t}
                    className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
