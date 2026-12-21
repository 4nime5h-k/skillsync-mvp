import { Flow } from "./types";

export interface AuthenticModule {
  id: string;
  step_order: number;
  level: string;
  title: string;
  description: string;
  duration: string;
}

export function getAuthenticFlowModules(
  flow: Flow,
  dbSteps: Array<{
    id: string;
    step_order: number;
    level: string;
    title: string;
    description: string;
  }>
): AuthenticModule[] {
  if (dbSteps && dbSteps.length >= 3) {
    return dbSteps.map((s, idx) => ({
      id: s.id,
      step_order: s.step_order || idx + 1,
      level: s.level || (idx < 2 ? "beginner" : idx < 4 ? "intermediate" : "advanced"),
      title: s.title,
      description:
        s.description ||
        `Hands-on practice and verification checkpoint for ${flow.title}.`,
      duration: idx < 2 ? "35 min" : idx < 4 ? "50 min" : "65 min",
    }));
  }

  const topic = flow.sub_skill || flow.title;
  const tags = flow.required_tags || [];
  const t1 = tags[0] || topic;
  const t2 = tags[1] || flow.track || "Core Patterns";
  const t3 = tags[2] || "Production Tooling";
  const isBuild = (flow.level_tier ?? 1) >= 2;

  return [
    {
      id: `${flow.id}-m1`,
      step_order: 1,
      level: "beginner",
      title: `${t1} Architecture & Core Mental Model`,
      description: `Understand how ${t1} fits into modern ${flow.track || "engineering"} workflows, key terminology, and common misconceptions.`,
      duration: "35 min",
    },
    {
      id: `${flow.id}-m2`,
      step_order: 2,
      level: "beginner",
      title: `Working with ${t2} Primitives & Setup`,
      description: `Configure a clean local environment, apply ${t2} conventions, and solve starter diagnostic exercises.`,
      duration: "45 min",
    },
    {
      id: `${flow.id}-m3`,
      step_order: 3,
      level: "intermediate",
      title: `Applied ${topic}: Real-World Patterns`,
      description: `Build modular components/services combining ${t1} and ${t2} with clean state, data flow, and error handling.`,
      duration: "55 min",
    },
    {
      id: `${flow.id}-m4`,
      step_order: 4,
      level: "intermediate",
      title: `Debugging, Edge Cases & ${t3}`,
      description: `Diagnose common failure modes, harden security/validation boundaries, and benchmark performance with ${t3}.`,
      duration: "50 min",
    },
    {
      id: `${flow.id}-m5`,
      step_order: 5,
      level: "advanced",
      title: isBuild
        ? `Capstone Build: ${flow.project_title || flow.title}`
        : `Practical Verification & Defense Prep`,
      description:
        flow.project_brief ||
        `Synthesize ${t1}, ${t2}, and ${t3} into a review-ready ${flow.submission_link_type.toUpperCase()} deliverable for Expert Validation.`,
      duration: "75 min",
    },
  ];
}
