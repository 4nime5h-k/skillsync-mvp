"use client";

import { useEffect, useState } from "react";
import { Briefcase, CheckCircle2, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Application, Job } from "@/lib/types";

export default function CandidateJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [appsByJob, setAppsByJob] = useState<Record<string, Application>>({});
  const [verifiedDomains, setVerifiedDomains] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: jobsData }, { data: appsData }, { data: credsData }] = await Promise.all([
      supabase.from("jobs").select("*").eq("status", "open").order("created_at", { ascending: false }),
      supabase.from("applications").select("*").eq("candidate_id", user.id),
      supabase.from("credentials").select("domains(name)").eq("user_id", user.id),
    ]);

    const appMap: Record<string, Application> = {};
    for (const a of (appsData as Application[]) || []) {
      appMap[a.job_id] = a;
    }

    const domSet = new Set<string>();
    for (const c of (credsData as { domains?: { name?: string } | null }[]) || []) {
      if (c.domains?.name) domSet.add(c.domains.name);
    }

    setJobs((jobsData as Job[]) || []);
    setAppsByJob(appMap);
    setVerifiedDomains(domSet);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const applyToJob = async (job: Job) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("applications").insert({
      job_id: job.id,
      candidate_id: user.id,
      stage: "applied",
    });

    await supabase.from("notifications").insert({
      user_id: job.recruiter_id,
      title: `New application: ${job.title}`,
      body: "A candidate applied via SkillSync.",
      link: "/recruiter/pipeline",
    });

    await load();
  };

  if (loading) return <p className="text-sm text-[var(--text-muted)]">Loading jobs...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Open Roles</h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Apply directly to published roles. Your verified SkillSync badges are shown alongside required skills.
        </p>
      </div>

      {jobs.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No open jobs posted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const app = appsByJob[job.id];
            const matchedCount = (job.required_skills || []).filter((s) =>
              verifiedDomains.has(s)
            ).length;

            return (
              <div key={job.id} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-semibold text-[var(--text)]">{job.company}</span>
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
                    <h2 className="mt-1.5 text-base font-semibold">{job.title}</h2>
                  </div>

                  {app ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs uppercase text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {app.stage}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => applyToJob(job)}
                      className="inline-flex h-9 items-center rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
                    >
                      Apply Now
                    </button>
                  )}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">{job.description}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    Skill match: {matchedCount}/{(job.required_skills || []).length}
                  </span>
                  {(job.required_skills || []).map((skill) => {
                    const has = verifiedDomains.has(skill);
                    return (
                      <span
                        key={skill}
                        className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                          has
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                            : "border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-muted)]"
                        }`}
                      >
                        {skill} {has ? "✓" : ""}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
