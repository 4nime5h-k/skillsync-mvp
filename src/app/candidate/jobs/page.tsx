"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { evaluateTagMatch } from "@/lib/matching";
import { JobCard } from "@/components/job-card";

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
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
          Badge-Gated Jobs ({jobs.length})
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Jobs unlock automatically once you hold all required Verified Badges.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {jobs.map((job) => {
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
                app ? (
                  <span className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#27A644]/15 px-3 font-mono text-[11px] uppercase text-[#27A644]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Applied · {app.stage}
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => apply(job)}
                    className="inline-flex h-8 w-full items-center justify-center rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    Apply Now
                  </button>
                ) : (
                  <Link
                    href={firstMissingFlow ? `/candidate/flows/${firstMissingFlow.id}` : "/candidate/browse"}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    <Lock className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      Earn {firstMissingFlow?.title || missingBadges[0]}
                    </span>
                  </Link>
                )
              }
            />
          );
        })}
      </div>
    </div>
  );
}
