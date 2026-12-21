import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FolderGit2,
  GitBranch,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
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
    { count: myFlowsCount },
    { count: myOpenProjectsCount },
    { data: urgentSubs },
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
      .from("flows")
      .select("id", { count: "exact", head: true })
      .eq("author_id", profile.id),
    supabase
      .from("open_projects")
      .select("id", { count: "exact", head: true })
      .eq("author_id", profile.id),
    supabase
      .from("submissions")
      .select(
        "id, match_score, created_at, submission_url, profiles:user_id(full_name, username), flows:flow_id(title, badge_name)"
      )
      .eq("status", "in_review")
      .order("match_score", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(4),
    supabase
      .from("applications")
      .select(
        "id, validator_trust_rating, updated_at, jobs(title, company), profiles:candidate_id(full_name, username)"
      )
      .not("validator_trust_rating", "is", null)
      .order("updated_at", { ascending: false })
      .limit(6),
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

  const urgentList = (urgentSubs || []) as Array<{
    id: string;
    match_score: number;
    created_at: string;
    submission_url: string;
    profiles: { full_name: string | null; username: string } | { full_name: string | null; username: string }[] | null;
    flows: { title: string; badge_name: string } | { title: string; badge_name: string }[] | null;
  }>;

  const avgMatch =
    urgentList.length > 0
      ? Math.round(urgentList.reduce((acc, s) => acc + (s.match_score || 0), 0) / urgentList.length)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
              Validator Command Center
            </h1>
            <span className="rounded-full border border-[#D946EF]/35 bg-[#D946EF]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#D946EF]">
              Expert Validator
            </span>
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Welcome back, {profile.full_name || profile.username}. Review pre-filtered finalists, issue Verified Badges, and ★ Refer standouts to Recruiters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/expert/flows/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#D946EF]/40 bg-[#D946EF]/10 px-3 text-[12px] font-medium text-[#D946EF] hover:bg-[#D946EF]/20"
          >
            <Plus className="h-3.5 w-3.5" /> Create Flow
          </Link>
          <Link
            href="/expert/open-projects/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
          >
            <Plus className="h-3.5 w-3.5" /> New Open Project
          </Link>
          <Link
            href="/expert/reviews"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            Open Review Queue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Queue Health Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#D946EF]/35 bg-[#D946EF]/15 text-[#D946EF]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[13px] font-semibold">
              {(finalistsCount || 0) > 0
                ? `${finalistsCount} pre-filtered finalist${finalistsCount === 1 ? "" : "s"} waiting for review`
                : "Review queue is all caught up"}
            </p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Every candidate in your queue passed the 80% Practical MCQ Gate and ≥50% canonical tag match.
              {avgMatch > 0 ? ` Top queue avg match: ${avgMatch}%.` : ""}
            </p>
          </div>
        </div>
        <Link
          href="/expert/reviews"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#D946EF] hover:underline"
        >
          Start Reviewing <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <ExpertValueSplash />

      {/* 4 Live KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href="/expert/reviews"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Filtered Finalists Ready
            </p>
            <Clock className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-2 font-mono text-[24px] font-semibold">{finalistsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Passed 80% MCQ + 50% tags</p>
        </Link>

        <Link
          href="/expert/flows"
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
        >
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[var(--text-muted)]">Published Flows</p>
            <GitBranch className="h-4 w-4 text-[#D946EF]" />
          </div>
          <p className="mt-2 font-mono text-[24px] font-semibold">{publishedFlowsCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">
            {myFlowsCount || 0} authored by you
          </p>
        </Link>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[var(--text-muted)]">Total Approved</p>
            <Award className="h-4 w-4 text-[#27A644]" />
          </div>
          <p className="mt-2 font-mono text-[24px] font-semibold">{approvedCount || 0}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Verified Badges issued</p>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Play Store Weighted Rating
            </p>
            <Star className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="mt-2 font-mono text-[24px] font-semibold text-[#27A644]">
            {((trustPct / 100) * 5).toFixed(1)} ★
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">
            {trustPct}% trust · {ratings.length + (approvedCount || 0)} total reviews
          </p>
        </div>
      </div>

      {/* Main 2-Column Command Grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Urgent Submissions Preview (2 cols) */}
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-semibold">Priority Review Queue</h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Highest tag-match finalists awaiting your badge decision.
              </p>
            </div>
            <Link
              href="/expert/reviews"
              className="text-[12px] font-medium text-[var(--accent)] hover:underline"
            >
              View all →
            </Link>
          </div>

          {urgentList.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[var(--border)] py-10 text-center">
              <CheckCircle2 className="h-6 w-6 text-[#27A644]" />
              <p className="mt-2 text-[13px] font-medium">Zero pending submissions</p>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                New finalists appear here automatically after clearing the 80% MCQ gate.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {urgentList.map((s) => {
                const cand = Array.isArray(s.profiles) ? s.profiles[0] : s.profiles;
                const flow = Array.isArray(s.flows) ? s.flows[0] : s.flows;
                return (
                  <Link
                    key={s.id}
                    href="/expert/reviews"
                    className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold">
                        {cand?.full_name || cand?.username || "Candidate"}
                      </p>
                      <p className="truncate text-[12px] text-[var(--text-muted)]">
                        {flow?.title || "Flow Submission"} · Badge:{" "}
                        <span className="font-mono text-[11px]">{flow?.badge_name || "Verified"}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="rounded bg-[#27A644]/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#27A644]">
                        {s.match_score}% match
                      </span>
                      <span className="text-[12px] font-medium text-[var(--text-muted)]">
                        Review →
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Authored Content & Quick Shortcuts (1 col) */}
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-[15px] font-semibold">Your Authored Catalog</h2>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              Flows and Open Projects you publish are highlighted in{" "}
              <span className="font-medium text-[#D946EF]">Expert Magenta</span>.
            </p>
            <div className="mt-4 space-y-2.5">
              <Link
                href="/expert/flows"
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[13px] hover:border-[#D946EF]/40"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Sparkles className="h-4 w-4 text-[#D946EF]" /> My Flows
                </span>
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  {myFlowsCount || 0}
                </span>
              </Link>
              <Link
                href="/expert/open-projects"
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[13px] hover:border-[#D946EF]/40"
              >
                <span className="flex items-center gap-2 font-medium">
                  <FolderGit2 className="h-4 w-4 text-[#D946EF]" /> Open Projects
                </span>
                <span className="font-mono text-[12px] text-[var(--text-muted)]">
                  {myOpenProjectsCount || 0}
                </span>
              </Link>
            </div>
          </div>

          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-[15px] font-semibold">Recruiter Trust Feed</h2>
            <div className="mt-3 space-y-2">
              {ratings.length === 0 ? (
                <p className="text-[12px] text-[var(--text-faint)]">
                  Ratings appear here when Recruiters hire candidates you verified or referred.
                </p>
              ) : (
                ratings.map((r) => {
                  const job = Array.isArray(r.jobs) ? r.jobs[0] : r.jobs;
                  return (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[12px]"
                    >
                      <span className="truncate font-medium">
                        {job?.title || "Role"} · {job?.company || "Company"}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          r.validator_trust_rating === "yes"
                            ? "bg-[#27A644]/15 text-[#27A644]"
                            : r.validator_trust_rating === "maybe"
                              ? "bg-[#F59E0B]/15 text-[#F59E0B]"
                              : "bg-[#EF4444]/15 text-[#EF4444]"
                        }`}
                      >
                        {r.validator_trust_rating}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
