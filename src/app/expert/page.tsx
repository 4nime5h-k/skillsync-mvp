import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ExpertValueSplash } from "@/components/expert-value-splash";

export default async function ExpertHomePage() {
  const { profile } = await requireRole(["expert"]);
  const supabase = await createClient();

  const [
    { count: finalistsCount },
    { count: publishedFlowsCount },
    { count: approvedCount },
    { data: ratedApps },
  ] = await Promise.all([
    supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "in_review"),
    supabase
      .from("flows")
      .select("id", { count: "exact", head: true })
      .eq("status", "published"),
    supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("status", "approved"),
    supabase
      .from("applications")
      .select("id, validator_trust_rating, updated_at, jobs(title, company), profiles:candidate_id(full_name, username)")
      .not("validator_trust_rating", "is", null)
      .order("updated_at", { ascending: false })
      .limit(8),
  ]);

  const ratings = ratedApps || [];
  let trustPct = 100;
  if (ratings.length > 0) {
    const scoreSum = ratings.reduce((acc, r) => {
      if (r.validator_trust_rating === "yes") return acc + 100;
      if (r.validator_trust_rating === "maybe") return acc + 50;
      return acc;
    }, 0);
    trustPct = Math.round(scoreSum / ratings.length);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Validator Workspace — {profile.full_name || profile.username}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Review pre-filtered finalists, issue Verified Badges, and ★ Refer standouts to Recruiters.
          </p>
        </div>

        <Link
          href="/expert/reviews"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          Open Review Queue <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ExpertValueSplash />

      {/* 4 Live KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/expert/reviews"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">
            Filtered Finalists Ready
          </p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{finalistsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Passed 80% MCQ + 50% tags</p>
        </Link>

        <Link
          href="/expert/flows"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Published Flows</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{publishedFlowsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Live learning paths</p>
        </Link>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Total Approved</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{approvedCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Verified Badges issued</p>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Trust Score</p>
          <p className="mt-2 font-mono text-[24px] font-semibold text-[#27A644]">{trustPct}%</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">
            {ratings.length} recruiter rating{ratings.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Recent Recruiter Feedback Feed */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[15px] font-medium">Recent Recruiter Feedback</h2>
        <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
          Ratings submitted by Recruiters when hiring verified candidates from flows.
        </p>

        {ratings.length === 0 ? (
          <p className="mt-4 text-[13px] text-[var(--text-faint)]">
            No recruiter trust ratings yet. Ratings appear here when a Recruiter moves a candidate to Hired.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {ratings.map((r: Record<string, unknown>) => {
              const job = r.jobs as { title?: string; company?: string } | null;
              const cand = r.profiles as { full_name?: string; username?: string } | null;
              const rating = String(r.validator_trust_rating);
              const badgeColor =
                rating === "yes"
                  ? "bg-[#27A644]/15 text-[#27A644]"
                  : rating === "maybe"
                  ? "bg-[#F0BF00]/15 text-[#F0BF00]"
                  : "bg-[#EB5757]/15 text-[#EB5757]";
              return (
                <div key={String(r.id)} className="flex items-center justify-between gap-3 py-3 text-[13px]">
                  <div>
                    <span className="font-medium">{job?.company || "Recruiter"}</span>
                    <span className="text-[var(--text-muted)]">
                      {" "}
                      hired {cand?.full_name || cand?.username} for {job?.title}
                    </span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase ${badgeColor}`}>
                    Hire again: {rating}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
