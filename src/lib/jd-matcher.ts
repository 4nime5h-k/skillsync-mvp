import { ALL_CANONICAL_TAGS, normalizeTag } from "./tag-dictionary";

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "are", "you", "your",
  "will", "have", "has", "our", "into", "about", "using", "build", "work",
  "role", "team", "years", "experience", "strong", "ability", "including",
  "such", "must", "should", "can", "all", "more", "than", "their", "they",
  "who", "what", "when", "where", "how", "why", "which", "into", "onto",
  "over", "under", "across", "within", "between", "through", "during",
  "looking", "join", "seeking", "ideal", "candidate", "skills", "required",
  "preferred", "bonus", "responsibilities", "requirements", "qualifications",
  "good", "great", "best", "high", "level", "real", "world", "end", "etc",
  "also", "well", "both", "each", "make", "need", "needs", "project", "job",
]);

export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\-/\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  const words = cleaned.split(" ").filter((w) => w.length >= 2 && !STOPWORDS.has(w));
  const tokens = new Set<string>(words);

  // Add 2-word technical bigrams (e.g., "next js", "design systems", "auto layout")
  for (let i = 0; i < words.length - 1; i++) {
    tokens.add(`${words[i]} ${words[i + 1]}`);
  }
  return Array.from(tokens);
}

export function extractSkillsFromJD(
  jdText: string,
  manualSkills: string[] = []
): { detectedSkills: string[]; keywordTokens: string[] } {
  const lower = jdText.toLowerCase();
  const detected = new Set<string>();

  for (const tag of ALL_CANONICAL_TAGS) {
    const tLower = tag.toLowerCase();
    // Safe substring/boundary check for short tags like "C", "Go", "UI"
    if (tLower.length <= 3) {
      const re = new RegExp(`(^|[^a-z0-9+#])${tLower.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9+#]|$)`, "i");
      if (re.test(lower)) detected.add(tag);
    } else if (lower.includes(tLower)) {
      detected.add(tag);
    }
  }

  for (const m of manualSkills) {
    const norm = normalizeTag(m);
    if (norm) detected.add(norm);
  }

  const keywordTokens = tokenizeText(jdText).slice(0, 40);
  return {
    detectedSkills: Array.from(detected).slice(0, 20),
    keywordTokens,
  };
}

export interface CandidateMatchInput {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  target_track: string | null;
  domain_tags: string[];
  credits: number;
  streak_days: number;
  badges: string[];
  submissionTags: string[];
  submissionTexts: string[];
}

export interface CandidateJDMatchResult {
  candidateId: string;
  matchPct: number;
  matchedSkills: string[];
  missingSkills: string[];
  verifiedMatches: string[];
}

export function scoreCandidateAgainstJD(
  candidate: CandidateMatchInput,
  jdText: string,
  targetSkills: string[]
): CandidateJDMatchResult {
  const normalizedTargets = Array.from(
    new Set(targetSkills.map((s) => normalizeTag(s)).filter(Boolean))
  );

  const badgeSet = new Set(candidate.badges.map((b) => b.toLowerCase()));
  const candTagSet = new Set(
    [
      ...(candidate.domain_tags || []),
      ...(candidate.submissionTags || []),
      ...(candidate.badges || []),
    ].map((t) => normalizeTag(t).toLowerCase())
  );

  const candCorpus = [
    candidate.bio || "",
    candidate.target_track || "",
    candidate.badges.join(" "),
    candidate.domain_tags.join(" "),
    candidate.submissionTags.join(" "),
    candidate.submissionTexts.join(" "),
  ]
    .join(" ")
    .toLowerCase();

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const verifiedMatches: string[] = [];

  for (const skill of normalizedTargets) {
    const sLow = skill.toLowerCase();
    const inTags = candTagSet.has(sLow);
    const inCorpus = candCorpus.includes(sLow);
    const inBadge = Array.from(badgeSet).some((b) => b.includes(sLow) || sLow.includes(b));

    if (inTags || inCorpus || inBadge) {
      matchedSkills.push(skill);
      if (inBadge) verifiedMatches.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  // Secondary JD text overlap bonus (up to 15%)
  const jdKeywords = tokenizeText(jdText).slice(0, 25);
  const candTokens = new Set(tokenizeText(candCorpus));
  const kwHits = jdKeywords.filter((k) => candTokens.has(k)).length;
  const kwPct = jdKeywords.length > 0 ? Math.round((kwHits / jdKeywords.length) * 100) : 0;

  const skillPct =
    normalizedTargets.length > 0
      ? Math.round((matchedSkills.length / normalizedTargets.length) * 100)
      : kwPct;

  const verifiedBonus = Math.min(10, verifiedMatches.length * 4);
  const matchPct = Math.min(
    100,
    Math.round(skillPct * 0.8 + kwPct * 0.2 + verifiedBonus)
  );

  return {
    candidateId: candidate.id,
    matchPct,
    matchedSkills,
    missingSkills,
    verifiedMatches,
  };
}

export function scoreBlindSubmission(params: {
  candidateTags: string[];
  explanation: string;
  templateAnswers?: Record<string, string>;
  hiddenTags: string[];
  referenceText: string;
}): { matchScore: number; matchedTokens: string[] } {
  const cappedCandidateTags = params.candidateTags.slice(0, 10).map((t) => normalizeTag(t));
  const cappedHiddenTags = params.hiddenTags
    .slice(0, 15)
    .map((t) => normalizeTag(t))
    .filter(Boolean);

  const templateText = Object.values(params.templateAnswers || {}).join(" ");
  const fullSubmissionText = `${params.explanation} ${templateText} ${cappedCandidateTags.join(" ")}`.toLowerCase();
  const submissionTokenSet = new Set([
    ...tokenizeText(fullSubmissionText),
    ...cappedCandidateTags.map((t) => t.toLowerCase()),
  ]);

  const matchedTokens: string[] = [];
  for (const ht of cappedHiddenTags) {
    const low = ht.toLowerCase();
    if (submissionTokenSet.has(low) || fullSubmissionText.includes(low)) {
      matchedTokens.push(ht);
    }
  }

  const hiddenScore =
    cappedHiddenTags.length > 0
      ? Math.round((matchedTokens.length / cappedHiddenTags.length) * 100)
      : 0;

  const refTokens = tokenizeText(params.referenceText).slice(0, 30);
  const refHits = refTokens.filter((t) => submissionTokenSet.has(t)).length;
  const refScore = refTokens.length > 0 ? Math.round((refHits / refTokens.length) * 100) : 100;

  const matchScore =
    cappedHiddenTags.length > 0
      ? Math.min(100, Math.round(hiddenScore * 0.7 + refScore * 0.3))
      : Math.min(100, refScore);

  return { matchScore, matchedTokens };
}
