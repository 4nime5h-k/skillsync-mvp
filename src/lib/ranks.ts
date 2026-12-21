export const RANK_FORMULA_TOOLTIP =
  "Rank Score = (Verified Badges × 100) + Credits + (Streak Days × 15)";

export interface RankTierInfo {
  label: string;
  color: string;
  nextLabel: string | null;
  nextThreshold: number;
  minThreshold: number;
}

/**
 * Hardened Global Rank Progression:
 * Reaching Platinum requires sustained project & flow completions (2,000+ pts & >= 3 verified badges).
 */
export function getGlobalRankTier(score: number, badgeCount = 0): RankTierInfo {
  if (score >= 2000 && badgeCount >= 3) {
    return {
      label: "Platinum Architect",
      color: "text-[#D946EF]",
      nextLabel: null,
      nextThreshold: 2000,
      minThreshold: 2000,
    };
  }
  if (score >= 900) {
    return {
      label: "Gold Specialist",
      color: "text-[#F0BF00]",
      nextLabel: "Platinum Architect (2,000 pts + 3 badges)",
      nextThreshold: 2000,
      minThreshold: 900,
    };
  }
  if (score >= 300) {
    return {
      label: "Silver Practitioner",
      color: "text-[var(--text)]",
      nextLabel: "Gold Specialist (900 pts)",
      nextThreshold: 900,
      minThreshold: 300,
    };
  }
  return {
    label: "Bronze Builder",
    color: "text-[#10B981]",
    nextLabel: "Silver Practitioner (300 pts)",
    nextThreshold: 300,
    minThreshold: 0,
  };
}

export interface DomainRankEntry {
  track: string;
  tier: "Platinum" | "Gold" | "Silver" | "Bronze";
  color: string;
  badges: number;
  submissions: number;
}

export function getDomainRankTier(badges: number, submissions: number): Omit<DomainRankEntry, "track" | "badges" | "submissions"> {
  if (badges >= 3) return { tier: "Platinum", color: "text-[#D946EF]" };
  if (badges >= 2) return { tier: "Gold", color: "text-[#F0BF00]" };
  if (badges >= 1) return { tier: "Silver", color: "text-[var(--text)]" };
  return { tier: "Bronze", color: "text-[#10B981]" };
}
