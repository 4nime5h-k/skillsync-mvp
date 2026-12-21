import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { ActivityHeatmap } from "@/components/activity-heatmap";
import { RoadmapFlowchart } from "@/components/roadmap-flowchart";
import { applyLiveRoadmapStatus } from "@/lib/roadmap";
import { RoadmapNode } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CandidateHomePage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const [
    { data: attempts },
    { data: enrollments },
    { data: allSteps },
    { data: stepProgress },
    { data: submissions },
    { data: badges },
    { data: jobs },
    { data: publishedFlows },
  ] = await Promise.all([
    supabase
      .from("screening_attempts")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(1),
    supabase
      .from("enrollments")
      .select("*, flows(id, title, slug, badge_name)")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false }),
    supabase.from("flow_steps").select("id, flow_id, step_order, title"),
    supabase
      .from("step_progress")
      .select("flow_id, step_id, completed_at")
      .eq("user_id", profile.id),
    supabase
      .from("submissions")
      .select("id, flow_id, status, updated_at")
      .eq("user_id", profile.id),
    supabase
      .from("verified_badges")
      .select("flow_id, badge_name, flows(next_flow_ids)")
      .eq("user_id", profile.id),
    supabase.from("jobs").select("id, title, company, required_badges").eq("status", "open"),
    supabase.from("flows").select("id").eq("status", "published"),
  ]);

  const publishedFlowIds = new Set((publishedFlows || []).map((f) => String(f.id)));

  const earnedFlowIdsSet = new Set((badges || []).map((b) => String(b.flow_id)));
  const nextFlowIds = Array.from(
    new Set(
      (badges || []).flatMap((b: Record<string, unknown>) => {
        const flw = b.flows as { next_flow_ids?: string[] } | null;
        return flw?.next_flow_ids || [];
      })
    )
  ).filter((id) => !earnedFlowIdsSet.has(id));

  const { data: recommendedNextFlows } =
    nextFlowIds.length > 0
      ? await supabase
          .from("flows")
          .select("id, title, badge_name, level_tier, is_expert_designed")
          .in("id", nextFlowIds)
          .eq("status", "published")
      : { data: [] };

  const latestAttempt = attempts?.[0] || null;
  const allEnrollments = enrollments || [];
  const activeEnrollments = allEnrollments.filter((e) => e.status === "active");
  const completedStepIds = new Set((stepProgress || []).map((p) => p.step_id));
  const earnedBadgeSet = new Set((badges || []).map((b) => b.badge_name));

  const verifiedFlowIds = new Set((badges || []).map((b) => b.flow_id));
  const completedFlowIds = new Set(
    allEnrollments.filter((e) => e.status === "completed").map((e) => e.flow_id)
  );
  const inReviewFlowIds = new Set(
    (submissions || [])
      .filter((s) => s.status === "in_review")
      .map((s) => s.flow_id)
  );

  const liveRoadmapNodes =
    latestAttempt && Array.isArray(latestAttempt.roadmap_json)
      ? applyLiveRoadmapStatus(
          (latestAttempt.roadmap_json as RoadmapNode[]).filter((n) =>
            publishedFlowIds.has(n.flowId)
          ),
          {
            verifiedFlowIds,
            completedFlowIds,
            inReviewFlowIds,
          }
        )
      : [];

  const flowSummaries = activeEnrollments
    .map((enr) => {
      const stepsForFlow = (allSteps || [])
        .filter((s) => s.flow_id === enr.flow_id)
        .sort((a, b) => a.step_order - b.step_order);
      const doneCount = stepsForFlow.filter((s) => completedStepIds.has(s.id)).length;
      const pct =
        stepsForFlow.length > 0 ? Math.round((doneCount / stepsForFlow.length) * 100) : 0;
      const nextStep =
        stepsForFlow.find((s) => !completedStepIds.has(s.id)) || stepsForFlow[0];
      const flowObj = enr.flows as { title?: string; badge_name?: string } | null;
      const stepTimes = (stepProgress || [])
        .filter((p) => p.flow_id === enr.flow_id && p.completed_at)
        .map((p) => new Date(p.completed_at).getTime());
      const lastActivityMs = Math.max(
        new Date(enr.created_at || 0).getTime(),
        ...stepTimes
      );
      return {
        flowId: enr.flow_id,
        title: flowObj?.title || "Flow",
        badgeName: flowObj?.badge_name || "",
        learningMode: (enr.learning_mode as string) || "fresh",
        steps: stepsForFlow,
        pct,
        doneCount,
        totalCount: stepsForFlow.length,
        mcqPassed: enr.mcq_passed,
        nextStep,
        lastActivityMs,
      };
    })
    .sort((a, b) => b.lastActivityMs - a.lastActivityMs);

  const resumeFlow = flowSummaries.find((f) => f.pct < 100) || flowSummaries[0] || null;

  // Build n8n-style nodes for the candidate's currently selected active flow
  const activeFlowNodes: RoadmapNode[] = resumeFlow
    ? resumeFlow.steps.map((st, idx) => {
        const isDone = completedStepIds.has(st.id);
        const isCurrent = !isDone && resumeFlow.nextStep?.id === st.id;
        return {
          stepNumber: idx + 1,
          flowId: resumeFlow.flowId,
          title: st.title,
          badgeName: resumeFlow.badgeName,
          subSkill: resumeFlow.title,
          status: isDone ? "completed" : isCurrent ? "gap" : "next_up",
          statusLabel: isDone ? "Completed" : isCurrent ? "Current Module" : "Upcoming",
          scorePct: null,
          reason: isDone
            ? "Module completed and verified."
            : isCurrent
            ? "Continue here to progress toward the 80% final gate."
            : "Unlocks as you advance through this path.",
        };
      })
    : [];

  const needsPrerequisiteRevision =
    resumeFlow?.learningMode === "placed" &&
    liveRoadmapNodes.some((n) => n.status === "gap" || n.status === "revision");
  const unverifiedSummaries = flowSummaries.filter((f) => !verifiedFlowIds.has(f.flowId));
  const weakFlow =
    unverifiedSummaries.length >= 2
      ? [...unverifiedSummaries].sort((a, b) => a.pct - b.pct)[0]
      : null;

  const jobPreviews = (jobs || []).slice(0, 4).map((j) => {
    const req = (j.required_badges as string[]) || [];
    const unlocked = req.every((b) => earnedBadgeSet.has(b));
    return {
      id: j.id,
      title: j.title,
      company: j.company,
      requiredBadges: req,
      unlocked,
    };
  });

  const unlockedCount = jobPreviews.filter((j) => j.unlocked).length;

  const countsByDate: Record<string, number> = {};
  for (const p of stepProgress || []) {
    if (p.completed_at) {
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Welcome back, {profile.full_name || profile.username}
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            {latestAttempt ? (
              <>
                Diagnostic level:{" "}
                <span className="font-mono uppercase text-[var(--accent)]">
                  {latestAttempt.assigned_level}
                </span>{" "}
                ({latestAttempt.score_pct}%) ·{" "}
                <Link href="/candidate/screening" className="underline hover:text-[var(--text)]">
                  Retake screening
                </Link>
              </>
            ) : (
              "Complete your 25-question onboarding screening to get placed."
            )}
          </p>
        </div>

        <Link
          href="/candidate/browse"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          Browse Flows <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* 4 Quiet KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Active Flows</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{flowSummaries.length} / 3</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Focused slot cap</p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Screening Level</p>
          <p className="mt-2 font-mono text-[24px] font-semibold capitalize">
            {latestAttempt ? latestAttempt.assigned_level : "Pending"}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">
            {latestAttempt ? `${latestAttempt.score_pct}% MCQ score` : "25-Q diagnostic"}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Verified Badges</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">{earnedBadgeSet.size}</p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Human-validated</p>
        </div>
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[12px] font-medium text-[var(--text-muted)]">Unlocked Jobs</p>
          <p className="mt-2 font-mono text-[24px] font-semibold">
            {unlockedCount} / {jobPreviews.length}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-faint)]">Badge-gated roles</p>
        </div>
      </div>

      {/* Selected Active Path Flowchart OR Prerequisite Roadmap */}
      {resumeFlow && activeFlowNodes.length > 0 ? (
        <div className="space-y-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[15px] font-medium">
                  Your Selected Path — {resumeFlow.title}
                </h2>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {resumeFlow.learningMode === "placed"
                    ? "Placed in the middle — past prerequisite revisions are shown below if needed."
                    : "Starting from the beginning — follow each module in order."}
                </p>
              </div>
              <Link
                href={`/candidate/flows/${resumeFlow.flowId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[12px] text-[var(--accent)] hover:underline"
              >
                Open Flow Workspace →
              </Link>
            </div>
            <RoadmapFlowchart nodes={activeFlowNodes} />
          </div>

          {/* Show Prerequisite Roadmap ONLY when candidate started from the middle & needs revision */}
          {needsPrerequisiteRevision && (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[15px] font-medium">Recommended Prerequisite Revisions</h2>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    Because you placed past earlier steps, these foundational topics are recommended for review.
                  </p>
                </div>
                <Link href="/candidate/screening" className="text-[12px] text-[var(--accent)] hover:underline">
                  Retake diagnostic
                </Link>
              </div>
              <RoadmapFlowchart
                nodes={liveRoadmapNodes
                  .filter((n) => n.status === "gap" || n.status === "revision")
                  .slice(0, 6)}
              />
            </div>
          )}
        </div>
      ) : !latestAttempt ? (
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <div>
              <p className="text-[14px] font-semibold">Take your 25-Question Onboarding Screening</p>
              <p className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                Tests granular sub-skills + 5 limit-check questions to build your ordered roadmap.
              </p>
            </div>
          </div>
          <Link
            href="/candidate/screening"
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            {profile.target_track ? `Start ${profile.target_track} Screening` : "Choose Track & Start Screening"}{" "}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : liveRoadmapNodes.some((n) => n.status !== "completed") ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-[15px] font-medium">Recommended Starting Path</h2>
              <p className="text-[12px] text-[var(--text-muted)]">
                Based on your screening results. Pick a flow to begin!
              </p>
            </div>
            <Link href="/candidate/screening" className="text-[12px] text-[var(--accent)] hover:underline">
              Retake diagnostic
            </Link>
          </div>
          <RoadmapFlowchart
            nodes={liveRoadmapNodes.filter((n) => n.status !== "completed").slice(0, 8)}
          />
        </div>
      ) : (
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-[15px] font-semibold">No Active Learning Path Selected</h2>
            <p className="mt-1 text-[13px] text-[var(--text-muted)]">
              You have 0 active flows right now. Choose a new learning path from Browse Flows or retake your diagnostic for a new track.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/candidate/screening"
              className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:border-[var(--border-strong)]"
            >
              Change Track / Screening
            </Link>
            <Link
              href="/candidate/browse"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
            >
              Browse Flows <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {/* Resume Card */}
      {resumeFlow && (
        <div className="flex flex-col justify-between gap-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Resume Current Flow
            </p>
            <h2 className="mt-1 text-[16px] font-semibold">
              {resumeFlow.title}
              {resumeFlow.nextStep ? ` → ${resumeFlow.nextStep.title}` : ""}
            </h2>
            <p className="mt-1 text-[12px] text-[var(--text-muted)]">
              {resumeFlow.doneCount}/{resumeFlow.totalCount} steps ·{" "}
              {resumeFlow.mcqPassed ? "80% MCQ Gate Passed" : "80% MCQ Gate Pending"}
            </p>
          </div>
          <Link
            href={`/candidate/flows/${resumeFlow.flowId}`}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            Continue <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {/* Active Flows + Heatmap */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-medium">Active Flows ({flowSummaries.length}/3)</h2>
            <Link href="/candidate/flows" className="text-[12px] text-[var(--accent)] hover:underline">
              Manage flows
            </Link>
          </div>

          {flowSummaries.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-[13px] text-[var(--text-muted)]">
              No active flows yet.{" "}
              <Link href="/candidate/browse" className="text-[var(--accent)] hover:underline">
                Enroll in your first flow →
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {flowSummaries.map((f) => (
                <Link
                  key={f.flowId}
                  href={`/candidate/flows/${f.flowId}`}
                  className="block rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-medium">{f.title}</span>
                    <span className="font-mono text-[12px] text-[var(--text-muted)]">{f.pct}%</span>
                  </div>
                  <div className="mt-2.5 h-1.5 rounded-full bg-[var(--bg)]">
                    <div
                      className="h-1.5 rounded-full bg-[var(--accent)]"
                      style={{ width: `${f.pct}%` }}
                    />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {weakFlow && (
            <div className="flex items-start gap-2.5 rounded-[12px] border border-[#F0BF00]/30 bg-[#F0BF00]/10 p-4">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F0BF00]" />
              <div className="text-[12px]">
                <p className="font-medium text-[#F0BF00]">Weak-Domain Alert</p>
                <p className="mt-0.5 text-[var(--text-muted)]">
                  <strong className="text-[var(--text)]">{weakFlow.title}</strong> is your lowest-progress active flow ({weakFlow.pct}%).
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-[15px] font-medium">Activity Heatmap</h2>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Completed steps &amp; submissions
          </p>
          <div className="mt-4 overflow-x-auto">
            <ActivityHeatmap countsByDate={countsByDate} weeks={14} />
          </div>
        </div>
      </div>

      {/* Recommended Jobs Preview */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-medium">Badge-Gated Jobs Preview</h2>
          <Link href="/candidate/jobs" className="text-[12px] text-[var(--accent)] hover:underline">
            View all jobs →
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {jobPreviews.map((job) => (
            <div
              key={job.id}
              className="flex items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3.5"
            >
              <div>
                <p className="text-[13px] font-medium">{job.title}</p>
                <p className="text-[12px] text-[var(--text-muted)]">
                  {job.company} · Requires {job.requiredBadges.join(" + ")}
                </p>
              </div>
              {job.unlocked ? (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#27A644]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]">
                  <CheckCircle2 className="h-3 w-3" /> Unlocked
                </span>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                  <Lock className="h-3 w-3" /> Locked
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      {recommendedNextFlows && recommendedNextFlows.length > 0 && (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-[15px] font-medium">What to Learn Next</h2>
            </div>
            <Link href="/candidate/browse" className="text-[12px] text-[var(--accent)] hover:underline">
              Browse all flows →
            </Link>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {recommendedNextFlows.map((nf) => (
              <Link
                key={nf.id}
                href={`/candidate/flows/${nf.id}`}
                className={`flex items-center justify-between rounded-[8px] border bg-[var(--bg)] p-3.5 transition hover:border-[var(--border-strong)] ${
                  nf.is_expert_designed ? "border-[#D946EF]/45" : "border-[var(--border)]"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-medium">{nf.title}</span>
                    {nf.is_expert_designed && (
                      <span className="rounded-full bg-[#D946EF]/15 px-2 py-0.5 text-[10px] font-medium text-[#D946EF]">
                        Expert Designed
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    Level {nf.level_tier ?? 1} · {nf.badge_name}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
