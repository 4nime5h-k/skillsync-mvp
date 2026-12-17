export type UserRole = "candidate" | "expert" | "recruiter" | "admin";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type SkillLevel = "beginner" | "intermediate" | "advanced";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  username: string;
  role: UserRole;
  approval_status: ApprovalStatus;
  is_active: boolean;
  bio: string;
  company_name: string;
  github_url: string;
  created_at: string;
}

export interface Domain {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
}

export interface Flow {
  id: string;
  domain_id: string;
  author_id: string | null;
  title: string;
  description: string;
  status: "draft" | "published";
  created_at: string;
  domains?: Domain;
  profiles?: Pick<Profile, "full_name" | "username"> | null;
}

export interface FlowStep {
  id: string;
  flow_id: string;
  step_order: number;
  level: SkillLevel;
  title: string;
  resource_url: string;
  resource_type: "video" | "docs" | "guide";
  task_type: "mcq" | "text" | "code";
  task_prompt: string;
  task_options_json: string[];
  task_answer: string;
}

export interface FlowEndProject {
  id: string;
  flow_id: string;
  title: string;
  description: string;
}

export interface ScreeningQuestion {
  id: string;
  scope: "onboarding" | "flow";
  flow_id: string | null;
  question_type: "mcq" | "text";
  prompt: string;
  options_json: string[];
  correct_answer: string;
}

export interface ScreeningAttempt {
  id: string;
  user_id: string;
  flow_id: string | null;
  score_pct: number;
  assigned_level: SkillLevel;
  answers_json: Record<string, string>;
  created_at: string;
}

export interface Enrollment {
  id: string;
  user_id: string;
  flow_id: string;
  selected_end_project_id: string | null;
  status: "active" | "archived" | "completed";
  placed_level: SkillLevel;
  created_at: string;
  flows?: Flow;
}

export interface StepProgress {
  id: string;
  user_id: string;
  flow_id: string;
  step_id: string;
  status: "completed" | "skipped";
  submission_text: string;
  completed_at: string;
}

export interface ProjectSubmission {
  id: string;
  user_id: string;
  flow_id: string;
  end_project_id: string | null;
  reviewer_id: string | null;
  github_url: string;
  demo_url: string;
  explanation: string;
  status: "pending" | "changes_requested" | "approved" | "rejected";
  updated_at: string;
  flows?: { title: string; domain_id: string; domains?: { name: string } };
  flow_end_projects?: { title: string } | null;
  profiles?: Pick<Profile, "id" | "full_name" | "username" | "email"> | null;
}

export interface SubmissionComment {
  id: string;
  submission_id: string;
  author_id: string;
  body: string;
  created_at: string;
  profiles?: Pick<Profile, "full_name" | "username" | "role"> | null;
}

export interface Credential {
  id: string;
  user_id: string;
  flow_id: string;
  domain_id: string;
  submission_id: string;
  awarded_at: string;
  flows?: { title: string } | null;
  domains?: { name: string; slug: string } | null;
}

export interface Job {
  id: string;
  recruiter_id: string;
  title: string;
  company: string;
  location: string;
  employment_type: string;
  required_skills: string[];
  salary_range: string;
  description: string;
  status: "open" | "closed";
  created_at: string;
}

export type ApplicationStage =
  | "applied"
  | "shortlisted"
  | "interview"
  | "offered"
  | "hired"
  | "rejected";

export interface Application {
  id: string;
  job_id: string;
  candidate_id: string;
  stage: ApplicationStage;
  private_note: string;
  updated_at: string;
  jobs?: Job;
  profiles?: Pick<Profile, "id" | "full_name" | "username" | "email" | "github_url"> | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export function roleHomePath(role: UserRole): string {
  switch (role) {
    case "expert":
      return "/expert";
    case "recruiter":
      return "/recruiter";
    case "admin":
      return "/admin";
    default:
      return "/candidate";
  }
}
