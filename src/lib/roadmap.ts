import { Flow, RoadmapNode, RoadmapNodeStatus } from "./types";

export interface ScreeningQuestionRow {
  id: string;
  question: string;
  options_json: string[];
  correct_answer: string;
  category: string;
  track: string;
  sub_skill: string;
  tier: "core" | "limit";
}

export interface ScreeningEvaluation {
  overallScorePct: number;
  limitScorePct: number;
  assignedLevel: "beginner" | "intermediate" | "advanced";
  subSkillScores: Record<string, number>;
  roadmap: RoadmapNode[];
}

function topoSortFlows(flows: Flow[]): Flow[] {
  const byId = new Map(flows.map((f) => [f.id, f]));
  const visited = new Set<string>();
  const result: Flow[] = [];

  function visit(flow: Flow) {
    if (visited.has(flow.id)) return;
    visited.add(flow.id);
    for (const prereqId of flow.prerequisite_flow_ids || []) {
      const prereq = byId.get(prereqId);
      if (prereq) visit(prereq);
    }
    result.push(flow);
  }

  for (const f of flows) {
    visit(f);
  }
  return result;
}

export function evaluateScreeningAndBuildRoadmap(params: {
  questions: ScreeningQuestionRow[];
  answers: Record<string, string>;
  flows: Flow[];
  track: string;
}): ScreeningEvaluation {
  const { questions, answers, flows, track } = params;

  let totalCorrect = 0;
  let limitTotal = 0;
  let limitCorrect = 0;
  const subSkillTotals: Record<string, { correct: number; total: number }> = {};

  for (const q of questions) {
    const isCorrect = answers[q.id] === q.correct_answer;
    if (isCorrect) totalCorrect += 1;

    if (q.tier === "limit") {
      limitTotal += 1;
      if (isCorrect) limitCorrect += 1;
    }

    const skill = q.sub_skill || q.category || "General";
    if (!subSkillTotals[skill]) {
      subSkillTotals[skill] = { correct: 0, total: 0 };
    }
    subSkillTotals[skill].total += 1;
    if (isCorrect) subSkillTotals[skill].correct += 1;
  }

  const overallScorePct =
    questions.length > 0 ? Math.round((totalCorrect / questions.length) * 100) : 0;
  const limitScorePct =
    limitTotal > 0 ? Math.round((limitCorrect / limitTotal) * 100) : 0;

  const assignedLevel: "beginner" | "intermediate" | "advanced" =
    overallScorePct <= 40
      ? "beginner"
      : overallScorePct <= 75
      ? "intermediate"
      : "advanced";

  const subSkillScores: Record<string, number> = {};
  for (const [skill, counts] of Object.entries(subSkillTotals)) {
    subSkillScores[skill] = Math.round((counts.correct / counts.total) * 100);
  }

  // Only consider real flows that exist in Supabase `flows`
  const publishedFlows = flows.filter((f) => f.status === "published");
  const sortedFlows = topoSortFlows(publishedFlows);

  // Determine relevant flows for the selected track + dependent next-up flows
  const trackFlows = sortedFlows.filter((f) => f.track === track);
  const trackFlowIds = new Set(trackFlows.map((f) => f.id));

  // Dependent / adjacent next-up flows (e.g., UI/UX & Figma, Backend & APIs, Cloud & Migration)
  const nextLevelFlows = sortedFlows.filter(
    (f) =>
      !trackFlowIds.has(f.id) &&
      (f.slug === "ui-ux-figma" ||
        f.slug === "backend-apis" ||
        f.slug === "cloud-migration" ||
        (f.prerequisite_flow_ids || []).some((pid) => trackFlowIds.has(pid)))
  );

  const candidateFlows = [...trackFlows, ...nextLevelFlows];
  const gapFlowIds = new Set<string>();

  for (const f of trackFlows) {
    const score = subSkillScores[f.sub_skill || ""];
    if (score !== undefined && score < 60) {
      gapFlowIds.add(f.id);
    }
  }

  const nodesWithPriority: { priority: number; node: Omit<RoadmapNode, "stepNumber"> }[] = [];

  for (const f of candidateFlows) {
    const skill = f.sub_skill || "General";
    const score = subSkillScores[skill];
    const hasUnmetPrereqGap = (f.prerequisite_flow_ids || []).some((pid) =>
      gapFlowIds.has(pid)
    );

    let status: RoadmapNodeStatus;
    let statusLabel: string;
    let reason: string;
    let priority: number;

    if (score !== undefined && score < 60) {
      status = "gap";
      statusLabel = "Gap Detected (Recommended First)";
      reason = `Scored ${score}% in ${skill}. Fill this foundation before moving up.`;
      priority = 1;
    } else if (score !== undefined && score < 80) {
      status = "revision";
      statusLabel = "Revision Optional";
      reason = `Scored ${score}% in ${skill}. Quick review recommended.`;
      priority = hasUnmetPrereqGap ? 2 : 3;
    } else if (score !== undefined && score >= 80) {
      if (hasUnmetPrereqGap) {
        status = "revision";
        statusLabel = "Revision Optional";
        reason = `Scored ${score}% in ${skill}, but a foundational prerequisite has a gap — revise if needed.`;
        priority = 2;
      } else {
        status = "passed";
        statusLabel = "Passed (Strong)";
        reason = `Strong foundation (${score}% in ${skill}).`;
        priority = 4;
      }
    } else {
      status = "next_up";
      statusLabel = "Next Up";
      reason = "Recommended next-level path once core prerequisites are solid.";
      priority = 3;
    }

    nodesWithPriority.push({
      priority,
      node: {
        flowId: f.id,
        title: f.title,
        badgeName: f.badge_name,
        subSkill: skill,
        status,
        statusLabel,
        reason,
        scorePct: score ?? null,
      },
    });
  }

  // Sort by priority (1: Gap -> 2: Revision after gap -> 3: Next Up / Revision -> 4: Passed)
  // keeping topological prerequisite order within each priority tier.
  nodesWithPriority.sort((a, b) => a.priority - b.priority);

  const roadmap: RoadmapNode[] = nodesWithPriority.map((item, idx) => ({
    stepNumber: idx + 1,
    ...item.node,
  }));

  return {
    overallScorePct,
    limitScorePct,
    assignedLevel,
    subSkillScores,
    roadmap,
  };
}
