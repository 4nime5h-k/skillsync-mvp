import Link from "next/link";
import { ArrowRight, Briefcase, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function RecruiterHomePage() {
  const { profile } = await requireRole(["recruiter"]);
  const supabase = await createClient();

  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, status")
    .eq("recruiter_id", profile.id);

  const jobIds = (jobs || []).map((j) => j.id);
  const { data: apps } =
    jobIds.length > 0
      ? await supabase.from("applications").select("id, stage").in("job_id", jobIds)
      : { data: [] };

  const openJobs = (jobs || []).filter((j) => j.status === "open").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          {profile.company_name || "Recruiter"} Hiring Workspace
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          Post roles matched to SkillSync verified domains and manage candidates through your hiring pipeline.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/recruiter/jobs" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]/50">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Open Jobs</span>
            <Briefcase className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{openJobs}</p>
        </Link>

        <Link href="/recruiter/pipeline" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 hover:border-[var(--accent)]/50">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Total Applicants</span>
            <Users className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold">{apps?.length || 0}</p>
        </Link>
      </div>

      <div className="flex gap-3">
        <Link
          href="/recruiter/jobs"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
        >
          Manage &amp; Post Jobs <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link
          href="/recruiter/pipeline"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-medium"
        >
          Open Pipeline
        </Link>
      </div>
    </div>
  );
}
