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
    id: "Frontend Development",
    title: "Frontend Development",
    description: "Internet basics → HTML → CSS → JavaScript → Git → React/UI.",
    subSkills: ["HTML", "CSS", "JavaScript", "Git & Tooling", "React & UI"],
  },
  {
    id: "Backend Development",
    title: "Backend Development",
    description: "Internet/HTTP → Languages & Runtimes → SQL → REST APIs → Auth → Scaling.",
    subSkills: ["Backend & APIs", "System Design", "Security & CIA", "Git & Tooling"],
  },
  {
    id: "Full Stack Development",
    title: "Full Stack Development",
    description: "HTML/CSS/JS → React → Node/Backend → Databases → Auth → Deployment.",
    subSkills: ["HTML", "CSS", "JavaScript", "React & UI", "Backend & APIs"],
  },
  {
    id: "Cybersecurity",
    title: "Cybersecurity",
    description: "IT Fundamentals → Linux → TCP/IP & DNS → CIA Triad → Auth → Defense.",
    subSkills: ["Linux & Networking", "Security & CIA", "Backend & APIs"],
  },
  {
    id: "DevOps & Cloud",
    title: "DevOps & Cloud",
    description: "Linux & Terminal → Networking & DNS → Git → Docker → CI/CD → AWS/Azure.",
    subSkills: ["Linux & Networking", "Git & Tooling", "Cloud & AWS"],
  },
  {
    id: "AI & Data Science",
    title: "AI & Data Science",
    description: "Python Basics → Stats → Pandas → SQL/Data → ML Core → Evaluation.",
    subSkills: ["Python & Core", "ML & Data", "Backend & APIs"],
  },
  {
    id: "UI/UX Design",
    title: "UI/UX Design",
    description: "Visual Hierarchy → Laws of UX → Wireframing → Figma → Design Systems → Accessibility.",
    subSkills: ["UI/UX & Figma", "CSS", "HTML"],
  },
  {
    id: "Android Development",
    title: "Android Development",
    description: "Kotlin Basics → App Lifecycle → Compose UI → Local Storage & APIs → Publishing.",
    subSkills: ["Android & Kotlin", "Backend & APIs", "Git & Tooling"],
  },
  {
    id: "System Design & Architecture",
    title: "System Design & Architecture",
    description: "Client-Server & HTTP → Indexing → Caching → Load Balancing → Rate Limiting → Queues.",
    subSkills: ["System Design", "Backend & APIs", "Cloud & AWS"],
  },
  {
    id: "Python & Software Development",
    title: "Python & Software Development",
    description: "Programming Basics → Data Structures → OOP → Git & Testing → APIs → Performance.",
    subSkills: ["Python & Core", "Testing & Clean Code", "Git & Tooling"],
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
  | "completed"
  | "in_review"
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
