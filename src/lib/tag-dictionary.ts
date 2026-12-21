import { TAG_CATEGORIES } from "./types";

const STOP_WORDS = new Set([
  "of",
  "in",
  "the",
  "a",
  "an",
  "for",
  "to",
  "and",
  "with",
  "basic",
  "basics",
  "fundamental",
  "fundamentals",
  "intro",
  "introduction",
  "core",
  "concepts",
  "101",
]);

const SYNONYM_MAP: Record<string, string> = {
  // ML & AI
  ml: "Machine Learning",
  "machine learning": "Machine Learning",
  "learning machine": "Machine Learning",
  "ai": "AI Agents",
  "artificial intelligence": "AI Agents",
  llm: "LLMs",
  "large language models": "LLMs",
  "large language model": "LLMs",
  "prompt eng": "Prompt Engineering",
  prompts: "Prompt Engineering",
  rag: "RAG",
  "retrieval augmented generation": "RAG",
  scikit: "Scikit-learn",
  sklearn: "Scikit-learn",
  "scikit learn": "Scikit-learn",
  pytorch: "PyTorch",
  "py torch": "PyTorch",
  pandas: "Pandas",
  numpy: "NumPy",

  // Frontend
  html: "HTML5",
  "html 5": "HTML5",
  "html/css": "HTML/CSS",
  "html css": "HTML/CSS",
  css: "CSS3",
  "css 3": "CSS3",
  tailwind: "Tailwind CSS",
  tailwindcss: "Tailwind CSS",
  js: "JavaScript",
  javascript: "JavaScript",
  ecmascript: "JavaScript",
  es6: "JavaScript",
  ts: "TypeScript",
  typescript: "TypeScript",
  react: "React",
  reactjs: "React",
  "react js": "React",
  next: "Next.js",
  nextjs: "Next.js",
  "next js": "Next.js",
  a11y: "Web Accessibility",
  accessibility: "Web Accessibility",
  wcag: "WCAG AA",
  responsive: "Responsive UI",
  "responsive design": "Responsive UI",

  // UI/UX
  figma: "Figma",
  autolayout: "Auto-Layout",
  "auto layout": "Auto-Layout",
  wireframe: "Wireframing",
  wireframes: "Wireframing",
  "design systems": "Design System",
  "design system": "Design System",
  uiux: "UI/UX",
  "ui ux": "UI/UX",
  "ux design": "UI/UX",

  // Backend & DB
  node: "Node.js",
  nodejs: "Node.js",
  "node js": "Node.js",
  rest: "REST API",
  "rest apis": "REST API",
  restful: "REST API",
  postgres: "PostgreSQL",
  postgresql: "PostgreSQL",
  psql: "PostgreSQL",
  sql: "SQL",
  supabase: "Supabase",
  redis: "Redis",
  jwt: "JWT",
  authentication: "Auth",
  authorization: "Auth",
  auth: "Auth",
  indexing: "Database Indexing",
  "db indexing": "Database Indexing",

  // Cloud & DevOps
  aws: "AWS S3",
  "aws s3": "AWS S3",
  s3: "AWS S3",
  azure: "Azure",
  docker: "Docker",
  containers: "Docker",
  k8s: "Kubernetes",
  kubernetes: "Kubernetes",
  cicd: "CI/CD",
  "ci cd": "CI/CD",
  "github actions": "GitHub Actions",
  terraform: "Terraform",
  linux: "Linux",
  bash: "Bash",
  shell: "Bash",
  git: "Git",
  github: "GitHub",

  // Security
  owasp: "OWASP Top 10",
  "owasp 10": "OWASP Top 10",
  appsec: "AppSec",
  "application security": "AppSec",
  cia: "CIA Triad",
  "cia triad": "CIA Triad",
  https: "TLS/HTTPS",
  tls: "TLS/HTTPS",
  ssl: "TLS/HTTPS",

  // Mobile, Testing & Systems
  kotlin: "Kotlin",
  android: "Android",
  compose: "Jetpack Compose",
  "jetpack compose": "Jetpack Compose",
  room: "Room DB",
  playwright: "Playwright",
  e2e: "E2E Testing",
  "unit test": "Unit Testing",
  "unit tests": "Unit Testing",
  testing: "Testing",
  "system design": "System Design",
  caching: "Caching",
  cache: "Caching",
  "load balancer": "Load Balancing",
  "load balancing": "Load Balancing",
  python: "Python",
  py: "Python",
};

export const ALL_CANONICAL_TAGS: string[] = Array.from(
  new Set([
    ...TAG_CATEGORIES.flatMap((c) => c.tags),
    ...Object.values(SYNONYM_MAP),
  ])
).sort((a, b) => a.localeCompare(b));

function stripAndTokenize(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9+.#/\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter((w) => w && !STOP_WORDS.has(w));
  if (words.length === 0) return cleaned;
  return words.join(" ");
}

function sortedSignature(raw: string): string {
  return stripAndTokenize(raw)
    .split(" ")
    .filter(Boolean)
    .sort()
    .join(" ");
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

// Build normalized lookup maps once
const SIGNATURE_TO_CANONICAL = new Map<string, string>();
for (const tag of ALL_CANONICAL_TAGS) {
  SIGNATURE_TO_CANONICAL.set(tag.toLowerCase(), tag);
  SIGNATURE_TO_CANONICAL.set(sortedSignature(tag), tag);
}
for (const [alias, canonical] of Object.entries(SYNONYM_MAP)) {
  SIGNATURE_TO_CANONICAL.set(alias.toLowerCase(), canonical);
  SIGNATURE_TO_CANONICAL.set(sortedSignature(alias), canonical);
}

/**
 * Normalizes any raw tag input (synonyms, word permutations, stop words, typos)
 * into its canonical SkillSync tag, or preserves clean title-cased custom tags.
 */
export function normalizeTag(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const lower = trimmed.toLowerCase();
  if (SIGNATURE_TO_CANONICAL.has(lower)) {
    return SIGNATURE_TO_CANONICAL.get(lower)!;
  }

  const stripped = stripAndTokenize(trimmed);
  if (SIGNATURE_TO_CANONICAL.has(stripped)) {
    return SIGNATURE_TO_CANONICAL.get(stripped)!;
  }

  const sig = sortedSignature(trimmed);
  if (SIGNATURE_TO_CANONICAL.has(sig)) {
    return SIGNATURE_TO_CANONICAL.get(sig)!;
  }

  // Fuzzy match for minor spelling mistakes (e.g. "machin lerning" -> "Machine Learning")
  let bestMatch: string | null = null;
  let bestDist = Infinity;
  const maxAllowed = stripped.length >= 10 ? 3 : stripped.length >= 5 ? 2 : 1;

  for (const [key, canonical] of SIGNATURE_TO_CANONICAL.entries()) {
    if (Math.abs(key.length - stripped.length) > maxAllowed) continue;
    const d = levenshtein(stripped, key);
    if (d <= maxAllowed && d < bestDist) {
      bestDist = d;
      bestMatch = canonical;
    }
  }

  if (bestMatch) return bestMatch;

  // Custom technology entered manually: return clean trimmed label
  return trimmed;
}

export interface TagSuggestion {
  tag: string;
  isFuzzyCorrection: boolean;
}

/**
 * Returns ranked VS Code-style autocomplete suggestions for a partial query.
 */
export function suggestTags(query: string, limit = 6): TagSuggestion[] {
  const q = query.trim();
  if (!q) return [];

  const qLower = q.toLowerCase();
  const qStripped = stripAndTokenize(q);
  const direct = normalizeTag(q);
  const suggestions: TagSuggestion[] = [];
  const seen = new Set<string>();

  // 1. Exact/fuzzy canonical correction ("Did you mean: ...")
  if (ALL_CANONICAL_TAGS.includes(direct) && direct.toLowerCase() !== qLower) {
    suggestions.push({ tag: direct, isFuzzyCorrection: true });
    seen.add(direct);
  }

  // 2. Prefix / substring matches
  for (const t of ALL_CANONICAL_TAGS) {
    if (seen.has(t)) continue;
    const tLow = t.toLowerCase();
    if (tLow.startsWith(qLower) || tLow.includes(qLower) || (qStripped && tLow.includes(qStripped))) {
      suggestions.push({ tag: t, isFuzzyCorrection: false });
      seen.add(t);
    }
    if (suggestions.length >= limit) break;
  }

  // 3. Fuzzy fallback if few matches
  if (suggestions.length < limit && qStripped.length >= 3) {
    for (const t of ALL_CANONICAL_TAGS) {
      if (seen.has(t)) continue;
      const d = levenshtein(qStripped, t.toLowerCase());
      if (d <= 3) {
        suggestions.push({ tag: t, isFuzzyCorrection: true });
        seen.add(t);
      }
      if (suggestions.length >= limit) break;
    }
  }

  return suggestions.slice(0, limit);
}
