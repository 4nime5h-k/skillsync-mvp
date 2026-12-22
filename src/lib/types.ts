export type UserRole = "candidate" | "expert" | "recruiter";
export type SkillLevel = "beginner" | "intermediate" | "advanced";
export type SubmissionLinkType = "figma" | "github" | "url";

export interface CustomLinkItem {
  label: string;
  url: string;
}

export interface ExternalCertItem {
  title: string;
  issuer: string;
  date: string;
  url: string;
  image_url: string;
}

export interface CustomSectionItem {
  title: string;
  content: string;
}

export interface ProfileSettings {
  email_notifications: boolean;
  public_profile: boolean;
  show_on_leaderboard: boolean;
}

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
  credits?: number;
  streak_days?: number;
  last_active_date?: string | null;
  banner_url?: string;
  headline?: string;
  location?: string;
  linkedin_url?: string;
  website_url?: string;
  custom_links?: CustomLinkItem[];
  external_certs?: ExternalCertItem[];
  custom_sections?: CustomSectionItem[];
  settings_json?: ProfileSettings;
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
  next_flow_ids?: string[];
  level_tier?: number;
  is_expert_designed?: boolean;
  is_recruiter_designed?: boolean;
  is_paid?: boolean;
  price_usd?: number;
  description: string;
  project_title?: string;
  project_brief?: string;
  project_requirements?: string[];
  expected_deliverables?: string[];
  submission_link_type: SubmissionLinkType;
  required_tags: string[];
  pass_threshold: number;
  status: "draft" | "published";
  created_at: string;
}

export interface OpenProject {
  id: string;
  author_id?: string | null;
  is_expert_designed?: boolean;
  is_recruiter_designed?: boolean;
  is_hackathon?: boolean;
  hire_reward?: string;
  shortlist_limit?: number;
  title: string;
  slug: string;
  track: string;
  level: "basic" | "advanced" | SkillLevel;
  description: string;
  build_guide?: string[];
  submission_template?: string[];
  tags: string[];
  hidden_tags?: string[];
  credits_reward: number;
  resource_url: string;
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

// 38 roadmap.sh-aligned tracks (~40% of roadmap.sh's 93 role & skill roadmaps)
export const TRACK_OPTIONS: {
  id: string;
  title: string;
  kind: "Role-based" | "Skill-based";
  description: string;
  subSkills: string[];
}[] = [
  // Role-based (22)
  { id: "Frontend Development", title: "Frontend Development", kind: "Role-based", description: "Internet → HTML → CSS → JavaScript → Git → React/UI.", subSkills: ["HTML", "CSS", "JavaScript", "Git & Tooling", "React & UI"] },
  { id: "Backend Development", title: "Backend Development", kind: "Role-based", description: "HTTP → Runtimes → SQL/Postgres → REST APIs → Auth → Caching.", subSkills: ["Backend & APIs", "System Design", "Security & CIA", "Git & Tooling"] },
  { id: "Full Stack Development", title: "Full Stack Development", kind: "Role-based", description: "HTML/CSS/JS → React → Node/Backend → Postgres → Auth → Deploy.", subSkills: ["HTML", "CSS", "JavaScript", "React & UI", "Backend & APIs"] },
  { id: "DevOps & Cloud", title: "DevOps & Cloud", kind: "Role-based", description: "Linux → Networking/DNS → Git → Docker → CI/CD → AWS/Azure.", subSkills: ["Linux & Networking", "Git & Tooling", "Cloud & AWS"] },
  { id: "AI Engineer", title: "AI Engineer", kind: "Role-based", description: "Python → LLM APIs → Prompt/Context Engineering → RAG → Agents.", subSkills: ["Python & Core", "ML & Data", "Backend & APIs"] },
  { id: "AI & Data Scientist", title: "AI & Data Scientist", kind: "Role-based", description: "Python → Stats → Pandas → SQL → ML Core → Model Evaluation.", subSkills: ["Python & Core", "ML & Data", "Backend & APIs"] },
  { id: "Machine Learning", title: "Machine Learning", kind: "Role-based", description: "Math/Stats → Feature Engineering → Scikit-learn → Neural Nets.", subSkills: ["Python & Core", "ML & Data"] },
  { id: "Data Analyst", title: "Data Analyst", kind: "Role-based", description: "SQL → Spreadsheets/BI → Python Pandas → Data Visualization.", subSkills: ["Backend & APIs", "ML & Data", "Python & Core"] },
  { id: "Data Engineer", title: "Data Engineer", kind: "Role-based", description: "SQL → Python ETL → Warehouses → Streaming → Docker/Cloud.", subSkills: ["Backend & APIs", "Python & Core", "Cloud & AWS"] },
  { id: "Cybersecurity", title: "Cybersecurity", kind: "Role-based", description: "IT Fundamentals → Linux → TCP/IP & DNS → CIA Triad → Defense.", subSkills: ["Linux & Networking", "Security & CIA", "Backend & APIs"] },
  { id: "DevSecOps", title: "DevSecOps", kind: "Role-based", description: "Linux → CI/CD → Container Security → IAM → AppSec Scanning.", subSkills: ["Linux & Networking", "Security & CIA", "Cloud & AWS"] },
  { id: "Network Engineer", title: "Network Engineer", kind: "Role-based", description: "OSI Model → TCP/UDP → DNS/HTTP → Routing → Firewalls & VPNs.", subSkills: ["Linux & Networking", "Security & CIA"] },
  { id: "QA & Testing", title: "QA & Testing", kind: "Role-based", description: "Test Plans → Unit/Integration → E2E Playwright → CI Gates.", subSkills: ["Testing & Clean Code", "JavaScript", "Git & Tooling"] },
  { id: "Software Architect", title: "Software Architect", kind: "Role-based", description: "Clean Architecture → Caching → Sharding → Queues → Observability.", subSkills: ["System Design", "Testing & Clean Code", "Backend & APIs"] },
  { id: "Android Development", title: "Android Development", kind: "Role-based", description: "Kotlin → Activity/ViewModel → Compose UI → Room DB → Play Release.", subSkills: ["Android & Kotlin", "Backend & APIs", "Git & Tooling"] },
  { id: "iOS & Swift", title: "iOS & Swift", kind: "Role-based", description: "Swift Basics → SwiftUI → State/Combine → URLSession → App Store.", subSkills: ["Android & Kotlin", "UI/UX & Figma", "Git & Tooling"] },
  { id: "UX Design", title: "UX Design", kind: "Role-based", description: "Visual Hierarchy → Laws of UX → Wireframing → Figma → Accessibility.", subSkills: ["UI/UX & Figma", "CSS", "HTML"] },
  { id: "Product Design", title: "Product Design", kind: "Role-based", description: "User Flows → Design Systems → Auto-Layout → Prototyping → Handoff.", subSkills: ["UI/UX & Figma", "Responsive UI"] },
  { id: "PostgreSQL DBA", title: "PostgreSQL DBA", kind: "Role-based", description: "Schemas → B-Tree Indexes → EXPLAIN ANALYZE → Locks → Backups.", subSkills: ["Backend & APIs", "System Design"] },
  { id: "MLOps", title: "MLOps", kind: "Role-based", description: "Python → Docker → Model Serving → CI/CD → Drift Monitoring.", subSkills: ["ML & Data", "Cloud & AWS", "Linux & Networking"] },
  { id: "Blockchain", title: "Blockchain", kind: "Role-based", description: "Cryptography → Consensus → Smart Contracts → Testing → Security.", subSkills: ["Security & CIA", "JavaScript", "Testing & Clean Code"] },
  { id: "Game Developer", title: "Game Developer", kind: "Role-based", description: "Game Loop → Linear Algebra → Physics → State → Optimization.", subSkills: ["Python & Core", "Testing & Clean Code"] },

  // Skill-based (16)
  { id: "React & TypeScript", title: "React & TypeScript", kind: "Skill-based", description: "JSX → Hooks → State Lifting → TypeScript Props → Performance.", subSkills: ["React & UI", "JavaScript", "CSS"] },
  { id: "Next.js", title: "Next.js", kind: "Skill-based", description: "App Router → SSR/RSC → Proxy Auth → Caching → Vercel Deploy.", subSkills: ["React & UI", "Backend & APIs", "Cloud & AWS"] },
  { id: "Node.js", title: "Node.js", kind: "Skill-based", description: "Event Loop → Streams → REST APIs → Auth → Testing.", subSkills: ["JavaScript", "Backend & APIs", "Testing & Clean Code"] },
  { id: "Python", title: "Python", kind: "Skill-based", description: "Data Structures → venv → OOP → Asyncio → Testing.", subSkills: ["Python & Core", "Testing & Clean Code"] },
  { id: "Java & Spring Boot", title: "Java & Spring Boot", kind: "Skill-based", description: "OOP → Collections → Spring REST → JPA/SQL → Testing.", subSkills: ["Backend & APIs", "Testing & Clean Code"] },
  { id: "Go (Golang)", title: "Go (Golang)", kind: "Skill-based", description: "Structs & Interfaces → Goroutines → Channels → HTTP Servers.", subSkills: ["Backend & APIs", "System Design"] },
  { id: "Rust", title: "Rust", kind: "Skill-based", description: "Ownership & Borrowing → Lifetimes → Traits → Async Tokio.", subSkills: ["Testing & Clean Code", "System Design"] },
  { id: "SQL & Databases", title: "SQL & Databases", kind: "Skill-based", description: "SELECT/JOIN → Normalization → Indexes → Transactions → RLS.", subSkills: ["Backend & APIs", "System Design"] },
  { id: "Docker & Containers", title: "Docker & Containers", kind: "Skill-based", description: "Images vs Containers → Multi-stage Builds → Compose → Volumes.", subSkills: ["Cloud & AWS", "Linux & Networking"] },
  { id: "Kubernetes", title: "Kubernetes", kind: "Skill-based", description: "Pods → Deployments → Services → Ingress → ConfigMaps/Secrets.", subSkills: ["Cloud & AWS", "Linux & Networking"] },
  { id: "AWS & Cloud", title: "AWS & Cloud", kind: "Skill-based", description: "IAM → S3 → CloudFront → EC2 → Lambda → VPC.", subSkills: ["Cloud & AWS", "Security & CIA"] },
  { id: "Linux & Bash", title: "Linux & Bash", kind: "Skill-based", description: "Permissions → Processes → grep/awk → SSH → systemd.", subSkills: ["Linux & Networking", "Git & Tooling"] },
  { id: "System Design", title: "System Design", kind: "Skill-based", description: "Load Balancers → Caching → Sharding → Rate Limiting → Queues.", subSkills: ["System Design", "Backend & APIs", "Cloud & AWS"] },
  { id: "API Design & GraphQL", title: "API Design & GraphQL", kind: "Skill-based", description: "REST Contracts → GraphQL Schemas → Pagination → Versioning.", subSkills: ["Backend & APIs", "Security & CIA"] },
  { id: "Data Structures & Algorithms", title: "Data Structures & Algorithms", kind: "Skill-based", description: "Arrays/Maps → Trees/Graphs → DP → Big-O Complexity.", subSkills: ["Python & Core", "Testing & Clean Code"] },
  { id: "Design Systems", title: "Design Systems", kind: "Skill-based", description: "Semantic Tokens → Variants → WCAG → Component Docs → Handoff.", subSkills: ["UI/UX & Figma", "CSS", "React & UI"] },
];

// Full roadmap.sh tag taxonomy across 10 categories
export const TAG_CATEGORIES: { category: string; tags: string[] }[] = [
  {
    category: "Frontend",
    tags: [
      "HTML/CSS", "HTML5", "CSS3", "JavaScript", "TypeScript", "React",
      "Next.js", "Vue", "Angular", "Tailwind CSS", "Responsive UI", "Web Accessibility",
    ],
  },
  {
    category: "Backend & Runtimes",
    tags: [
      "Node.js", "Express", "REST API", "GraphQL", "Auth", "JWT", "OAuth2",
      "Python", "FastAPI", "Django", "Go", "Java", "Spring Boot", "Rust",
    ],
  },
  {
    category: "Databases & Caching",
    tags: [
      "PostgreSQL", "SQL", "Supabase", "MongoDB", "Redis", "Elasticsearch",
      "Database Indexing", "Row-Level Security", "Prisma",
    ],
  },
  {
    category: "UI/UX & Design",
    tags: [
      "Figma", "Auto-Layout", "Wireframing", "Design System", "Visual Hierarchy",
      "Prototyping", "Component Variants", "Laws of UX", "WCAG AA",
    ],
  },
  {
    category: "Cloud & DevOps",
    tags: [
      "AWS S3", "AWS Lambda", "EC2", "CloudFront", "Azure", "Migration",
      "Docker", "Kubernetes", "Terraform", "CI/CD", "GitHub Actions", "Linux", "Nginx",
    ],
  },
  {
    category: "Cybersecurity",
    tags: [
      "OWASP Top 10", "CIA Triad", "IAM", "TLS/HTTPS", "AppSec",
      "SQLi Prevention", "XSS Defense", "CSRF", "Penetration Testing",
    ],
  },
  {
    category: "AI, ML & Data",
    tags: [
      "Pandas", "NumPy", "Scikit-learn", "PyTorch", "LLMs", "Prompt Engineering",
      "RAG", "AI Agents", "Data Visualization", "Evaluation Metrics",
    ],
  },
  {
    category: "Mobile & Systems",
    tags: [
      "Kotlin", "Jetpack Compose", "Android", "Room DB", "Swift", "SwiftUI",
      "iOS", "Flutter", "React Native",
    ],
  },
  {
    category: "Testing & QA",
    tags: [
      "Testing", "Unit Testing", "Pytest", "Vitest", "Playwright", "E2E Testing",
      "TDD", "Code Review",
    ],
  },
  {
    category: "Architecture & Tools",
    tags: [
      "Git", "GitHub", "System Design", "Caching", "Load Balancing",
      "Message Queues", "Rate Limiting", "Postman", "Bash",
    ],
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
