import Link from "next/link";
import { AlertCircle, ArrowRight, Compass, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActivityHeatmap } from "@/components/activity-heatmap";

export default async function CandidateHomePage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const [
    { data: screeningAttempts },
    { data: enrollments },
    { data: allSteps },
    { data: progress },
    { data: submissions },
  ] = await Promise.all([
    supabase
      .from("screening_attempts")
      .select("*")
      .eq("user_id", profile.id)
      .is("flow_id", null)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("enrollments")
      .select("*, flows(id, title, domains(name))")
      .eq("user_id", profile.id)
      .eq("status", "active")
      .order("created_at", { ascending: true }),
    supabase.from("flow_steps").select("id, flow_id, step_order, title"),
    supabase
      .from("step_progress")
      .select("flow_id, step_id, status, completed_at")
      .eq("user_id", profile.id),
    supabase
      .from("project_submissions")
      .select("id, updated_at")
      .eq("user_id", profile.id),
  ]);

  const latestScreening = screeningAttempts?.[0] || null;
  const activeEnrollments = enrollments || [];
  const completedStepIds = new Set((progress || []).map((p) => p.step_id));

  // Build flow progress summaries
  const flowSummaries = activeEnrollments.map((enr) => {
    const stepsForFlow = (allSteps || [])
      .filter((s) => s.flow_id === enr.flow_id)
      .sort((a, b) => a.step_order - b.step_order);
    const doneCount = stepsForFlow.filter((s) => completedStepIds.has(s.id)).length;
    const pct = stepsForFlow.length > 0 ? Math.round((doneCount / stepsForFlow.length) * 100) : 0;
    const nextStep = stepsForFlow.find((s) => !completedStepIds.has(s.id)) || stepsForFlow[0];
    const flowObj = enr.flows as { title?: string; domains?: { name?: string } } | null;
    return {
      enrollmentId: enr.id,
      flowId: enr.flow_id,
      title: flowObj?.title || "Learning Flow",
      domain: flowObj?.domains?.name || "",
      placedLevel: enr.placed_level,
      pct,
      doneCount,
      totalCount: stepsForFlow.length,
      nextStep,
    };
  });

  // Resume target: first active flow with an uncompleted step
  const resumeFlow =
    flowSummaries.find((f) => f.pct < 100) || flowSummaries[0] || null;

  // Weak-domain alert: lowest completion % when enrolled in 2+ active flows
  const weakFlow =
    flowSummaries.length >= 2
      ? [...flowSummaries].sort((a, b) => a.pct - b.pct)[0]
      : null;

  // Activity heatmap counts
  const countsByDate: Record<string, number> = {};
  for (const p of progress || []) {
    if (p.status === "completed" && p.completed_at) {
      const day = String(p.completed_at).slice(0, 10);
      countsByDate[day] = (countsByDate[day] || 0) + 1;
    }
  }
  for (const s of submissions || []) {
    if (s.updated_at) {
      const day = String(s.updated_at).slice(0, 10);
      countsByDate[day] = (countsByDate[day] || 0) + 1;
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Welcome back, {profile.full_name || profile.username}
          </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            {latestScreening ? (
              <>
                Onboarding placement:{" "}
                <span className="font-mono uppercase text-[var(--accent)]">
                  {latestScreening.assigned_level}
                </span>{" "}
                ({latestScreening.score_pct}%) ·{" "}
                <Link href="/candidate/screening" className="underline hover:text-[var(--text)]">
                  Retake screening
                </Link>
              </>
            ) : (
              "Complete your 25-question onboarding screening to get placed at the right level."
            )}
          </p>
        </div>

        <Link
          href="/candidate/browse"
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
        >
          <Compass className="h-3.5 w-3.5" /> Browse Flows
        </Link>
      </div>

      {/* Onboarding Screening Prompt if not taken */}
      {!latestScreening && (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
            <div>
              <h2 className="text-sm font-semibold">Start with your 25-question screening</h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                SkillSync checks what you already know, spots missing fundamentals, and places you at the right level.
              </p>
            </div>
          </div>
          <Link
            href="/candidate/screening"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
          >
            Take Screening <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Resume Card */}
      {resumeFlow ? (
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Resume Current Step
            </p>
            <h2 className="mt-1 text-base font-semibold">
              {resumeFlow.title}
              {resumeFlow.nextStep ? ` → ${resumeFlow.nextStep.title}` : ""}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {resumeFlow.doneCount} of {resumeFlow.totalCount} steps completed ({resumeFlow.pct}%)
            </p>
          </div>
          <Link
            href={`/candidate/flows/${resumeFlow.flowId}`}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
          >
            Continue Flow <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <p className="text-sm font-medium">No active flows yet</p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Browse expert-curated flows and enroll in up to 3 at a time.
          </p>
          <Link
            href="/candidate/browse"
            className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-xs font-medium text-white"
          >
            Browse Flows <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Active Flows + Weak-Domain Alert */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Active Flows ({flowSummaries.length}/3)</h2>
            <Link href="/candidate/flows" className="text-xs text-[var(--accent)] hover:underline">
              Manage flows
            </Link>
          </div>

          <div className="space-y-3">
            {flowSummaries.map((f) => (
              <Link
                key={f.flowId}
                href={`/candidate/flows/${f.flowId}`}
                className="block rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/50"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">{f.domain}</span>
                    <h3 className="text-sm font-semibold">{f.title}</h3>
                  </div>
                  <span className="font-mono text-xs text-[var(--text-muted)]">{f.pct}%</span>
                </div>
                <div className="mt-3 h-1.5 rounded-full bg-[var(--surface-muted)]">
                  <div
                    className="h-1.5 rounded-full bg-[var(--accent)] transition-all"
                    style={{ width: `${f.pct}%` }}
                  />
                </div>
              </Link>
            ))}
          </div>

          {weakFlow && (
            <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div className="text-xs">
                <p className="font-semibold text-amber-300">Weak-Domain Alert</p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--text)]">{weakFlow.title}</span> has your lowest completion ({weakFlow.pct}%). Focusing here next keeps your foundation balanced.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Activity Heatmap */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-sm font-semibold">Activity Heatmap</h2>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Mini-tasks and project submissions
          </p>
          <div className="mt-4 overflow-x-auto">
            <ActivityHeatmap countsByDate={countsByDate} weeks={14} />
          </div>
        </div>
      </div>
    </div>
  );
}
