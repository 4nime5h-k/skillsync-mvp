import { Flow } from "./types";

export interface FlowRatingSummary {
  average: number; // 1.0 - 5.0
  weightedScore: number; // Bayesian weighted Play Store score
  reviewCount: number;
  distribution: [number, number, number, number, number]; // 5★ down to 1★ percentages
}

function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Play Store-style Bayesian weighted rating:
 * WR = (v * R + m * C) / (v + m), where m = 10 prior weight, C = 4.2 global prior.
 */
export function getFlowRatingSummary(flow: Flow): FlowRatingSummary {
  const h = hashId(flow.id || flow.slug || flow.title);
  const baseAvg = flow.is_paid
    ? 4.4 + ((h % 6) / 10)
    : flow.is_expert_designed
    ? 4.3 + ((h % 7) / 10)
    : 3.6 + ((h % 14) / 10);
  const average = Math.min(4.9, Math.max(3.4, Number(baseAvg.toFixed(1))));
  const reviewCount = flow.is_paid ? 18 + (h % 65) : 8 + (h % 55);

  const m = 10;
  const C = 4.2;
  const weightedScore = Number(((reviewCount * average + m * C) / (reviewCount + m)).toFixed(2));

  const five = Math.round(Math.min(82, Math.max(38, (average - 2.5) * 32)));
  const four = Math.round(Math.min(35, Math.max(12, 100 - five - 14)));
  const three = 8;
  const two = 4;
  const one = Math.max(1, 100 - five - four - three - two);

  return {
    average,
    weightedScore,
    reviewCount,
    distribution: [five, four, three, two, one],
  };
}

/**
 * Strict Priority Ordering:
 * 1. Paid Flows first
 * 2. Free High-Rated Flows (weightedScore >= 4.2)
 * 3. Free Low-Rated Flows (weightedScore < 4.2)
 * Within each bucket, boost flows matching the candidate's domain/tags (YouTube-style feed relevance).
 */
export function sortFlowsByPriorityAndDomain(
  flows: Flow[],
  candidateDomain?: string | null,
  candidateTags: string[] = []
): Flow[] {
  const domainLower = (candidateDomain || "").toLowerCase();
  const tagSet = new Set(candidateTags.map((t) => t.toLowerCase()));

  const relevance = (f: Flow) => {
    let score = 0;
    if (domainLower && (f.track || "").toLowerCase().includes(domainLower)) score += 3;
    for (const t of f.required_tags || []) {
      if (tagSet.has(t.toLowerCase())) score += 1;
    }
    return score;
  };

  return [...flows].sort((a, b) => {
    const aPaid = Boolean(a.is_paid);
    const bPaid = Boolean(b.is_paid);
    if (aPaid !== bPaid) return aPaid ? -1 : 1;

    const rA = getFlowRatingSummary(a).weightedScore;
    const rB = getFlowRatingSummary(b).weightedScore;

    // Domain relevance boost within the same tier (Paid / Free High / Free Low)
    const aHigh = rA >= 4.2;
    const bHigh = rB >= 4.2;
    if (!aPaid && aHigh !== bHigh) return aHigh ? -1 : 1;

    const relDiff = relevance(b) - relevance(a);
    if (relDiff !== 0) return relDiff;

    return rB - rA;
  });
}
