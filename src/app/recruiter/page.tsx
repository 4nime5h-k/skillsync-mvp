import Link from "next/link";
import { Plus } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function RecruiterOverviewPage() {
  const { profile } = await requireRole(["recruiter"]);
  const supabase = await createClient();

  const [
    { count: openJobsCount },
    { count: appsCount },
    { count: referredAppsCount },
    { count: referredSubsCount },
    { count: shortlistedCount },
    { data: recentNotifs },
  ] = await Promise.all([
    supabase.from("jobs").select("id", { count: "exact", head: true }).eq("status", "open"),
    supabase.from("applications").select("id", { count: "exact", head: true }),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("is_referred", true),
    supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("is_referred", true),
    supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("stage", "shortlisted"),
    supabase
      .from("notifications")
      .select("id, title, body, target_url, created_at")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const totalReferrals = Math.max(referredAppsCount || 0, referredSubsCount || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            {profile.company_name || "Recruiter"} Hiring Overview
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Badge-gated roles, ★ Expert Referred pins, and verified proof-first hiring.
          </p>
        </div>

        <Link
          href="/recruiter/jobs"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          <Plus className="h-3.5 w-3.5" /> Post Job
        </Link>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/recruiter/jobs"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Open Jobs</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{openJobsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Badge-gated roles</p>
        </Link>

        <Link
          href="/recruiter/pipeline"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">
            Badge-Matched Applicants
          </p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{appsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Verified before applying</p>
        </Link>

        <Link
          href="/recruiter/pipeline"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">★ Expert Referrals</p>
          <p className="mt-2 font-mono text-[24px] font-semibold text-[#5E6AD2]">
            {totalReferrals}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Pinned to pipeline top</p>
        </Link>

        <Link
          href="/recruiter/pipeline"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Shortlisted</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{shortlistedCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Active pipeline</p>
        </Link>
      </div>

      {/* Recent Activity */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-medium">Recent Activity</h2>
          <Link href="/recruiter/pipeline" className="text-[12px] text-[var(--accent)] hover:underline">
            Open Kanban Pipeline →
          </Link>
        </div>

        {!recentNotifs || recentNotifs.length === 0 ? (
          <p className="mt-4 text-[13px] text-[var(--text-faint)]">
            No recent applications or Expert referrals yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {recentNotifs.map((n) => (
              <Link
                key={n.id}
                href={n.target_url || "/recruiter/pipeline"}
                className="flex items-center justify-between gap-3 py-3 text-[13px] transition hover:opacity-80"
              >
                <div>
                  <p className="font-medium">{n.title}</p>
                  {n.body && <p className="text-[12px] text-[var(--text-muted)]">{n.body}</p>}
                </div>
                <span className="shrink-0 font-mono text-[11px] text-[var(--text-faint)]">
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
