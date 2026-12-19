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
  tour_completed: boolean;
  created_at: string;
}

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
