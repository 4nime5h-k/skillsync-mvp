import { normalizeTag } from "./tag-dictionary";

export interface TagMatchResult {
  score: number;
  matchedTags: string[];
  missingTags: string[];
}

export function evaluateTagMatch(
  submittedTags: string[],
  requiredTags: string[]
): TagMatchResult {
  const normRequired = requiredTags.map((t) => normalizeTag(t)).filter(Boolean);
  if (normRequired.length === 0) {
    return { score: 100, matchedTags: [], missingTags: [] };
  }

  const submittedCanonical = new Set(
    submittedTags.map((t) => normalizeTag(t).toLowerCase()).filter(Boolean)
  );
  const matchedTags: string[] = [];
  const missingTags: string[] = [];

  for (const req of normRequired) {
    if (submittedCanonical.has(req.toLowerCase())) {
      matchedTags.push(req);
    } else {
      missingTags.push(req);
    }
  }

  const score = Math.round((matchedTags.length / normRequired.length) * 100);
  return { score, matchedTags, missingTags };
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export interface SubmissionGateResult {
  passed: boolean;
  matchScore: number;
  missingTags: string[];
  reasons: string[];
}

export function validateSubmissionGate(params: {
  url: string;
  explanation: string;
  submittedTags: string[];
  requiredTags: string[];
}): SubmissionGateResult {
  const reasons: string[] = [];
  const { score, missingTags } = evaluateTagMatch(
    params.submittedTags,
    params.requiredTags
  );

  if (!isValidHttpUrl(params.url)) {
    reasons.push("Provide a valid http:// or https:// submission link.");
  }
  if (params.explanation.trim().length < 20) {
    reasons.push("Write a meaningful explanation (at least 20 characters).");
  }
  if (score < 50) {
    reasons.push(
      `Tag match is ${score}% (minimum 50% required). Missing tags: ${missingTags.join(", ")}.`
    );
  }

  return {
    passed: reasons.length === 0,
    matchScore: score,
    missingTags,
    reasons,
  };
}
