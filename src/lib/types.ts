export type UserRole = "candidate" | "expert" | "recruiter";
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type SubmissionLinkType = "figma" | "github" | "url";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  username: string;
  role: UserRole;
  bio: string;
  avatar_id: string;
  company_name: string;
  proof_url: string;
  domain_tags: string[];
  target_track: string | null;
  tour_completed: boolean;
  created_at: string;
}

export const TRACK_OPTIONS: {
  id: string;
  title: string;
  description: string;
  subSkills: string[];
}[] = [
  {
    id: "Web Development",
    title: "Web Development",
    description: "HTML, CSS, JavaScript, Responsive UI, and Git workflows.",
    subSkills: ["HTML", "CSS", "JavaScript", "Git & Tooling", "Responsive UI"],
  },
  {
    id: "UI/UX & Design",
    title: "UI/UX & Design",
    description: "Visual hierarchy, Figma Auto-Layout, wireframing, and design systems.",
    subSkills: ["UI/UX & Figma", "Responsive UI"],
  },
  {
    id: "Cloud & DevOps",
    title: "Cloud & DevOps",
    description: "AWS S3, IAM, Azure migrations, Docker, and CI/CD.",
    subSkills: ["Cloud & AWS", "Git & Tooling"],
  },
  {
    id: "Backend & Databases",
    title: "Backend & Databases",
    description: "REST APIs, PostgreSQL schemas, auth, and Row-Level Security.",
    subSkills: ["Backend & APIs"],
  },
  {
    id: "Cybersecurity",
    title: "Cybersecurity",
    description: "OWASP Top 10, authentication vs authorization, and secure coding.",
    subSkills: ["Security Basics"],
  },
  {
    id: "AI & ML",
    title: "AI & Machine Learning",
    description: "Data prep, train/test leakage prevention, and model evaluation.",
    subSkills: ["ML & Python"],
  },
  {
    id: "Software Dev",
    title: "App & Software Development",
    description: "TypeScript architecture, modular design, and automated testing.",
    subSkills: ["Architecture & Testing", "Git & Tooling"],
  },
];

export interface Flow {
  id: string;
  author_id: string | null;
  title: string;
  slug: string;
  badge_name: string;
  track?: string;
  sub_skill?: string;
  prerequisite_flow_ids?: string[];
  description: string;
  submission_link_type: SubmissionLinkType;
  required_tags: string[];
  pass_threshold: number;
  status: "draft" | "published";
  created_at: string;
}

export type RoadmapNodeStatus =
  | "gap"
  | "revision"
  | "passed"
  | "next_up";

export interface RoadmapNode {
  stepNumber: number;
  flowId: string;
  title: string;
  badgeName: string;
  subSkill: string;
  status: RoadmapNodeStatus;
  statusLabel: string;
  reason: string;
  scorePct: number | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  target_url: string;
  is_read: boolean;
  created_at: string;
}

export const TAG_CATEGORIES: { category: string; tags: string[] }[] = [
  {
    category: "Frontend",
    tags: ["HTML/CSS", "JavaScript", "TypeScript", "React", "Responsive UI", "Tailwind CSS"],
  },
  {
    category: "Backend",
    tags: ["REST API", "PostgreSQL", "Auth", "Node.js", "Supabase"],
  },
  {
    category: "UI/UX",
    tags: ["Figma", "Auto-Layout", "Wireframing", "Design System", "Visual Hierarchy"],
  },
  {
    category: "Cloud",
    tags: ["AWS S3", "Azure", "Migration", "Docker", "CI/CD"],
  },
  {
    category: "Tools",
    tags: ["Git", "Postman", "Testing"],
  },
];

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case "expert":
      return "/expert";
    case "recruiter":
      return "/recruiter";
    default:
      return "/candidate";
  }
}

export function roleLabel(role: UserRole): string {
  switch (role) {
    case "expert":
      return "Validator";
    case "recruiter":
      return "Recruiter";
    default:
      return "Candidate";
  }
}
