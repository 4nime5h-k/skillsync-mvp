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

export type SubmissionLinkType = "github" | "figma" | "url";

export function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateSubmissionUrlByType(
  value: string,
  expectedType: SubmissionLinkType = "url"
): { valid: boolean; reason?: string } {
  const trimmed = value.trim();
  if (!trimmed) {
    return { valid: false, reason: `Provide a valid ${expectedType.toUpperCase()} link.` };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: "Provide a valid https:// URL." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { valid: false, reason: "URL must start with https:// or http://." };
  }

  const host = parsed.hostname.toLowerCase();
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (expectedType === "github") {
    const isGitHubHost = host === "github.com" || host === "www.github.com";
    if (!isGitHubHost || segments.length < 2) {
      return {
        valid: false,
        reason:
          "This flow requires a GitHub repository URL (e.g., https://github.com/username/repository).",
      };
    }
    return { valid: true };
  }

  if (expectedType === "figma") {
    const isFigmaHost = host === "figma.com" || host === "www.figma.com";
    const validFigmaPath =
      segments.length >= 2 &&
      ["file", "design", "proto", "board", "community"].includes(segments[0].toLowerCase());
    if (!isFigmaHost || !validFigmaPath) {
      return {
        valid: false,
        reason:
          "This flow requires a Figma link (e.g., https://www.figma.com/file/... or /design/...).",
      };
    }
    return { valid: true };
  }

  // Live deployment URL ('url'): must have a real domain with a dot
  if (!host.includes(".")) {
    return {
      valid: false,
      reason: "Provide a valid live deployment URL (e.g., https://your-project.vercel.app).",
    };
  }
  return { valid: true };
}

export interface SubmissionGateResult {
  passed: boolean;
  matchScore: number;
  missingTags: string[];
  reasons: string[];
  checks: {
    mcqOk: boolean;
    urlOk: boolean;
    explanationOk: boolean;
    tagOk: boolean;
  };
}

export function validateSubmissionGate(params: {
  url: string;
  explanation: string;
  submittedTags: string[];
  requiredTags: string[];
  expectedLinkType?: SubmissionLinkType;
  mcqPassed?: boolean;
}): SubmissionGateResult {
  const reasons: string[] = [];
  const { score, missingTags } = evaluateTagMatch(
    params.submittedTags,
    params.requiredTags
  );

  const mcqOk = params.mcqPassed !== false;
  if (!mcqOk) {
    reasons.push("Pass the mandatory 80% Final Exam before submitting.");
  }

  const urlCheck = validateSubmissionUrlByType(
    params.url,
    params.expectedLinkType || "url"
  );
  const urlOk = urlCheck.valid;
  if (!urlOk && urlCheck.reason) {
    reasons.push(urlCheck.reason);
  }

  const trimmedLen = params.explanation.trim().length;
  const explanationOk = trimmedLen > 50;
  if (!explanationOk) {
    reasons.push(
      `Write a detailed explanation (more than 50 characters required; currently ${trimmedLen}).`
    );
  }

  const tagOk = score >= 50;
  if (!tagOk) {
    reasons.push(
      `Tag match is ${score}% (minimum 50% required). Missing tags: ${missingTags.join(", ")}.`
    );
  }

  return {
    passed: reasons.length === 0,
    matchScore: score,
    missingTags,
    reasons,
    checks: { mcqOk, urlOk, explanationOk, tagOk },
  };
}
