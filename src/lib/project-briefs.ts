import { Flow } from "@/lib/types";

export interface DetailedProjectBrief {
  title: string;
  summary: string;
  stepByStepBullets: string[];
  qualityChecks: string[];
  deliverables: string[];
}

export function getDetailedProjectBrief(flow: Flow): DetailedProjectBrief {
  const hay = `${flow.title} ${flow.track} ${flow.sub_skill} ${(flow.required_tags || []).join(" ")}`.toLowerCase();
  const title = flow.project_title || `${flow.title} — Production Capstone Build`;
  const tagsLabel = (flow.required_tags || []).slice(0, 4).join(", ") || flow.sub_skill || flow.track;
  const linkLabel =
    flow.submission_link_type === "figma"
      ? "Public Figma File / Prototype Link"
      : flow.submission_link_type === "github"
      ? "Public GitHub Repository Link (+ live demo if applicable)"
      : "Live Deployed URL (+ GitHub repository link in README)";

  const dbReqs = (flow.project_requirements || []).filter(Boolean);
  const dbDelivs = (flow.expected_deliverables || []).filter(Boolean);

  if (hay.includes("ui") || hay.includes("ux") || hay.includes("figma") || hay.includes("wcag")) {
    return {
      title,
      summary:
        flow.project_brief ||
        `Design a complete, developer-ready product flow in Figma for "${flow.title}" using Auto Layout, semantic tokens, and interactive states—not static screenshots.`,
      stepByStepBullets:
        dbReqs.length >= 4
          ? dbReqs
          : [
              "Define the user persona and 3-step primary task flow (e.g., Onboarding → Core Action → Confirmation/Empty State) on a dedicated Flow page.",
              "Build reusable Components with Variants for Buttons (Primary, Secondary, Disabled), Inputs (Default, Focus, Error), and Cards using Auto Layout (Fill/Hug).",
              "Apply a consistent 4px/8px spacing scale and WCAG AA contrast (≥ 4.5:1 for body text) across both Desktop (1440px) and Mobile (375px) frames.",
              "Design explicit Empty, Loading (Skeleton), and Error states—never submit only the ideal 'happy path' screen.",
              "Wire a clickable Figma Prototype linking the primary user journey with smooth transitions.",
              ...dbReqs,
            ],
      qualityChecks: [
        "All text styles and colors use named Figma Styles/Variables (no unstyled random hex values).",
        "Interactive elements on mobile frames meet the 44×44px minimum touch target guideline.",
        "Every form error state pairs color with an icon and clear recovery copy.",
      ],
      deliverables:
        dbDelivs.length >= 2
          ? dbDelivs
          : [
              linkLabel,
              "Short written walkthrough explaining your layout hierarchy, token choices, and accessibility checks.",
              `Include matching SkillSync tags: ${tagsLabel}.`,
            ],
    };
  }

  if (hay.includes("sec") || hay.includes("owasp") || hay.includes("cyber") || hay.includes("zero-trust")) {
    return {
      title,
      summary:
        flow.project_brief ||
        `Build and document a hardened "${flow.title}" reference implementation demonstrating real threat mitigation, secure defaults, and verifiable proof of defense.`,
      stepByStepBullets:
        dbReqs.length >= 4
          ? dbReqs
          : [
              "Set up a working API/app boundary with strict input validation (schema validation + parameterized queries—zero raw string SQL).",
              "Implement explicit Authentication + Authorization checks (fail-closed by default, least-privilege roles, and rate limiting on sensitive endpoints).",
              "Configure security headers (CSP, X-Content-Type-Options, HttpOnly/SameSite cookies) and ensure no secrets are committed (`.env.example` only).",
              "Include a `THREAT_MODEL.md` or README section listing at least 3 OWASP risks (e.g., Broken Access Control, Injection, SSRF/XSS) and how your code blocks each.",
              "Provide reproducible curl/test commands proving unauthorized requests return 401/403 while valid requests succeed.",
              ...dbReqs,
            ],
      qualityChecks: [
        "Zero hardcoded API keys, JWT secrets, or service-role tokens anywhere in commit history.",
        "Error responses return clean messages to clients without leaking stack traces or internal DB schema names.",
        "Automated or reproducible negative tests verify attackers cannot bypass UI checks via direct API calls.",
      ],
      deliverables:
        dbDelivs.length >= 2
          ? dbDelivs
          : [
              linkLabel,
              "Written explanation summarizing your threat model, defense layers, and verification test results.",
              `Include matching SkillSync tags: ${tagsLabel}.`,
            ],
    };
  }

  if (hay.includes("cloud") || hay.includes("devops") || hay.includes("docker") || hay.includes("kubernetes") || hay.includes("gitops")) {
    return {
      title,
      summary:
        flow.project_brief ||
        `Deliver a reproducible, containerized "${flow.title}" deployment setup with CI checks, health probes, and clear observability/rollback documentation.`,
      stepByStepBullets:
        dbReqs.length >= 4
          ? dbReqs
          : [
              "Create a multi-stage `Dockerfile` (non-root user, minimal runtime image, `.dockerignore`) plus a `docker-compose.yml` or Kubernetes manifests for local/cluster reproduction.",
              "Define explicit Liveness (`/healthz`) and Readiness (`/readyz`) checks plus resource requests/limits.",
              "Add a CI workflow (`.github/workflows/ci.yml`) that runs lint, tests, and container build verification on every push/PR.",
              "Externalize all runtime configuration via environment variables with a documented `.env.example`.",
              "Document your rollback plan and how logs/metrics/traces are collected during a failed deploy.",
              ...dbReqs,
            ],
      qualityChecks: [
        "Container runs as a non-root user with zero baked-in `.env` secrets.",
        "Image builds cleanly from a fresh clone using one documented command.",
        "Readiness probe fails cleanly if a required dependency is unreachable.",
      ],
      deliverables:
        dbDelivs.length >= 2
          ? dbDelivs
          : [
              linkLabel,
              "Architecture & runbook explanation covering build steps, CI checks, and rollback strategy.",
              `Include matching SkillSync tags: ${tagsLabel}.`,
            ],
    };
  }

  if (hay.includes("ai") || hay.includes("ml") || hay.includes("rag") || hay.includes("llm")) {
    return {
      title,
      summary:
        flow.project_brief ||
        `Build an end-to-end, evaluated "${flow.title}" pipeline with reproducible data/chunking, retrieval or model scoring, and a golden evaluation benchmark.`,
      stepByStepBullets:
        dbReqs.length >= 4
          ? dbReqs
          : [
              "Prepare a clean, reproducible ingestion/preprocessing pipeline (deterministic chunking/cleaning with explicit metadata).",
              "Implement the core inference or hybrid retrieval logic with grounded citations or confidence thresholds.",
              "Build a golden evaluation script (at least 10–15 test cases) measuring accuracy, latency, and failure modes before/after tuning.",
              "Handle edge cases cleanly: empty/off-topic inputs, rate limits, and fallback responses when confidence is low.",
              "Document dataset sources, model/embedding choices, and trade-offs in your README.",
              ...dbReqs,
            ],
      qualityChecks: [
        "Evaluation metrics are reproducible from a single script or notebook without manual tweaking.",
        "Prompt/API keys stay in environment variables, never committed to Git.",
        "Responses include clear handling for low-confidence or out-of-domain queries.",
      ],
      deliverables:
        dbDelivs.length >= 2
          ? dbDelivs
          : [
              linkLabel,
              "Written summary of your pipeline architecture, evaluation scores, and failure-mode mitigations.",
              `Include matching SkillSync tags: ${tagsLabel}.`,
            ],
    };
  }

  // Default Engineering / Fullstack / Backend / Frontend / Mobile
  return {
    title,
    summary:
      flow.project_brief ||
      `Build a complete, production-minded "${flow.title}" project that solves a real problem using ${tagsLabel}, clean state/error handling, and responsive UI or API verification.`,
    stepByStepBullets:
      dbReqs.length >= 4
        ? dbReqs
        : [
            `Core Feature Scope: Build a working end-to-end application for "${flow.title}" (avoid static mock-only pages—include real interactivity, state updates, or persistent data).`,
            `Architecture & Clean Code: Organize components/modules cleanly, avoid duplicated logic, and use semantic naming for ${tagsLabel}.`,
            "Edge Cases & Validation: Handle loading states, empty states, invalid user inputs, and network/API errors gracefully with clear user feedback.",
            "Responsive & Accessible UX: Verify layout works cleanly on both Desktop and Mobile viewports with keyboard-accessible controls.",
            "Documentation: Add a clear README with setup instructions, tech stack, architectural trade-offs, and screenshots or demo link.",
            ...dbReqs,
          ],
    qualityChecks: [
      "Zero console errors or uncaught runtime exceptions on the main user flow.",
      "Clean production build (`npm run build` / equivalent) passes without TypeScript or lint errors.",
      "Written explanation clearly describes what you built, why you structured it that way, and how to test it.",
    ],
    deliverables:
      dbDelivs.length >= 2
        ? dbDelivs
        : [
            linkLabel,
            "Detailed project explanation (3+ sentences covering architecture, edge cases handled, and verification steps).",
            `Include matching SkillSync tags: ${tagsLabel}.`,
          ],
  };
}
