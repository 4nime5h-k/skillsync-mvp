-- SkillSync MVP — PostgreSQL Schema, Triggers & Row-Level Security
-- Run this first in your Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  username text not null unique,
  role text not null default 'candidate' check (role in ('candidate', 'expert', 'recruiter', 'admin')),
  approval_status text not null default 'approved' check (approval_status in ('pending', 'approved', 'rejected')),
  is_active boolean not null default true,
  bio text not null default '',
  company_name text not null default '',
  github_url text not null default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. DOMAINS & FLOWS
-- ============================================================================
create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.flows (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create table if not exists public.flow_steps (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references public.flows(id) on delete cascade,
  step_order integer not null,
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  title text not null,
  resource_url text not null,
  resource_type text not null default 'docs' check (resource_type in ('video', 'docs', 'guide')),
  task_type text not null default 'text' check (task_type in ('mcq', 'text', 'code')),
  task_prompt text not null,
  task_options_json jsonb not null default '[]'::jsonb,
  task_answer text not null default ''
);

create table if not exists public.flow_end_projects (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references public.flows(id) on delete cascade,
  title text not null,
  description text not null default ''
);

-- ============================================================================
-- 3. SCREENING
-- ============================================================================
create table if not exists public.screening_questions (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('onboarding', 'flow')),
  flow_id uuid references public.flows(id) on delete cascade,
  question_type text not null check (question_type in ('mcq', 'text')),
  prompt text not null,
  options_json jsonb not null default '[]'::jsonb,
  correct_answer text not null default ''
);

create table if not exists public.screening_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid references public.flows(id) on delete cascade,
  score_pct integer not null default 0,
  assigned_level text not null default 'beginner' check (assigned_level in ('beginner', 'intermediate', 'advanced')),
  answers_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. ENROLLMENTS & PROGRESS
-- ============================================================================
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  selected_end_project_id uuid references public.flow_end_projects(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'archived', 'completed')),
  placed_level text not null default 'beginner' check (placed_level in ('beginner', 'intermediate', 'advanced')),
  created_at timestamptz not null default now(),
  unique (user_id, flow_id)
);

create table if not exists public.step_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  step_id uuid not null references public.flow_steps(id) on delete cascade,
  status text not null default 'completed' check (status in ('completed', 'skipped')),
  submission_text text not null default '',
  completed_at timestamptz not null default now(),
  unique (user_id, step_id)
);

-- ============================================================================
-- 5. PROJECT SUBMISSIONS, COMMENTS & CREDENTIALS
-- ============================================================================
create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  end_project_id uuid references public.flow_end_projects(id) on delete set null,
  reviewer_id uuid references public.profiles(id) on delete set null,
  github_url text not null,
  demo_url text not null default '',
  explanation text not null,
  status text not null default 'pending' check (status in ('pending', 'changes_requested', 'approved', 'rejected')),
  updated_at timestamptz not null default now()
);

create table if not exists public.submission_comments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.project_submissions(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  domain_id uuid not null references public.domains(id) on delete cascade,
  submission_id uuid not null references public.project_submissions(id) on delete cascade,
  awarded_at timestamptz not null default now(),
  unique (user_id, flow_id)
);

-- ============================================================================
-- 6. RECRUITER JOBS & APPLICATIONS
-- ============================================================================
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  company text not null,
  location text not null default 'Remote',
  employment_type text not null default 'Internship',
  required_skills text[] not null default '{}',
  salary_range text not null default '',
  description text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  stage text not null default 'applied' check (stage in ('applied', 'shortlisted', 'interview', 'offered', 'hired', 'rejected')),
  private_note text not null default '',
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_id)
);

-- ============================================================================
-- 7. IN-APP NOTIFICATIONS
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  link text not null default '',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. TRIGGERS & HELPER FUNCTIONS
-- ============================================================================
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role text;
  initial_approval text;
  base_username text;
  final_username text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'candidate');
  -- Public signup may never self-assign admin
  if requested_role in ('candidate', 'expert', 'recruiter') then
    safe_role := requested_role;
  else
    safe_role := 'candidate';
  end if;

  if safe_role in ('expert', 'recruiter') then
    initial_approval := 'pending';
  else
    initial_approval := 'approved';
  end if;

  base_username := regexp_replace(
    lower(coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1))),
    '[^a-z0-9_-]',
    '',
    'g'
  );
  if base_username = '' then
    base_username := 'user';
  end if;
  final_username := base_username;
  if exists (select 1 from public.profiles where username = final_username) then
    final_username := base_username || '-' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles (id, email, full_name, username, role, approval_status, company_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    final_username,
    safe_role,
    initial_approval,
    coalesce(new.raw_user_meta_data->>'company_name', '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_project_submissions_updated on public.project_submissions;
create trigger trg_project_submissions_updated
  before update on public.project_submissions
  for each row execute procedure public.touch_updated_at();

drop trigger if exists trg_applications_updated on public.applications;
create trigger trg_applications_updated
  before update on public.applications
  for each row execute procedure public.touch_updated_at();

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.domains enable row level security;
alter table public.flows enable row level security;
alter table public.flow_steps enable row level security;
alter table public.flow_end_projects enable row level security;
alter table public.screening_questions enable row level security;
alter table public.screening_attempts enable row level security;
alter table public.enrollments enable row level security;
alter table public.step_progress enable row level security;
alter table public.project_submissions enable row level security;
alter table public.submission_comments enable row level security;
alter table public.credentials enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.notifications enable row level security;

-- PROFILES
create policy "Profiles are viewable by everyone" on public.profiles
  for select using (true);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id or public.current_user_role() = 'admin');
create policy "Admin can insert profiles" on public.profiles
  for insert with check (auth.uid() = id or public.current_user_role() = 'admin');

-- DOMAINS
create policy "Domains viewable by everyone" on public.domains
  for select using (true);
create policy "Admin manages domains" on public.domains
  for all using (public.current_user_role() = 'admin');

-- FLOWS
create policy "Published flows viewable by everyone, drafts by author/admin" on public.flows
  for select using (status = 'published' or author_id = auth.uid() or public.current_user_role() in ('admin', 'expert'));
create policy "Approved experts and admin can create flows" on public.flows
  for insert with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'expert'
      and exists (select 1 from public.profiles p where p.id = auth.uid() and p.approval_status = 'approved')
    )
  );
create policy "Authors and admin can update flows" on public.flows
  for update using (author_id = auth.uid() or public.current_user_role() = 'admin');
create policy "Authors and admin can delete flows" on public.flows
  for delete using (author_id = auth.uid() or public.current_user_role() = 'admin');

-- FLOW STEPS & END PROJECTS
create policy "Flow steps viewable by everyone" on public.flow_steps
  for select using (true);
create policy "Flow authors and admin manage steps" on public.flow_steps
  for all using (
    public.current_user_role() = 'admin'
    or exists (select 1 from public.flows f where f.id = flow_id and f.author_id = auth.uid())
  );

create policy "Flow end projects viewable by everyone" on public.flow_end_projects
  for select using (true);
create policy "Flow authors and admin manage end projects" on public.flow_end_projects
  for all using (
    public.current_user_role() = 'admin'
    or exists (select 1 from public.flows f where f.id = flow_id and f.author_id = auth.uid())
  );

-- SCREENING QUESTIONS & ATTEMPTS
create policy "Screening questions viewable by authenticated users" on public.screening_questions
  for select using (auth.uid() is not null);
create policy "Experts and admin manage screening questions" on public.screening_questions
  for all using (public.current_user_role() in ('expert', 'admin'));

create policy "Screening attempts readable by owner, experts, admin" on public.screening_attempts
  for select using (user_id = auth.uid() or public.current_user_role() in ('expert', 'admin'));
create policy "Candidates create own screening attempts" on public.screening_attempts
  for insert with check (user_id = auth.uid());

-- ENROLLMENTS & STEP PROGRESS
create policy "Enrollments readable by owner, experts, admin" on public.enrollments
  for select using (user_id = auth.uid() or public.current_user_role() in ('expert', 'admin'));
create policy "Candidates manage own enrollments" on public.enrollments
  for all using (user_id = auth.uid());

create policy "Step progress readable by owner, experts, admin" on public.step_progress
  for select using (user_id = auth.uid() or public.current_user_role() in ('expert', 'admin'));
create policy "Candidates manage own step progress" on public.step_progress
  for all using (user_id = auth.uid());

-- PROJECT SUBMISSIONS & COMMENTS
create policy "Submissions readable by owner, experts, recruiters, admin, or public if approved" on public.project_submissions
  for select using (
    status = 'approved'
    or user_id = auth.uid()
    or public.current_user_role() in ('expert', 'recruiter', 'admin')
  );
create policy "Candidates insert own submissions" on public.project_submissions
  for insert with check (user_id = auth.uid());
create policy "Owners and experts/admin update submissions" on public.project_submissions
  for update using (user_id = auth.uid() or public.current_user_role() in ('expert', 'admin'));

create policy "Comments readable by submission owner, experts, admin" on public.submission_comments
  for select using (
    public.current_user_role() in ('expert', 'admin')
    or exists (select 1 from public.project_submissions s where s.id = submission_id and s.user_id = auth.uid())
  );
create policy "Authenticated participants can comment on submissions" on public.submission_comments
  for insert with check (
    author_id = auth.uid()
    and (
      public.current_user_role() in ('expert', 'admin')
      or exists (select 1 from public.project_submissions s where s.id = submission_id and s.user_id = auth.uid())
    )
  );

-- CREDENTIALS
create policy "Credentials are publicly viewable" on public.credentials
  for select using (true);
create policy "Experts and admin award credentials" on public.credentials
  for insert with check (public.current_user_role() in ('expert', 'admin'));

-- JOBS & APPLICATIONS
create policy "Jobs viewable by everyone" on public.jobs
  for select using (true);
create policy "Approved recruiters and admin create jobs" on public.jobs
  for insert with check (
    public.current_user_role() = 'admin'
    or (
      public.current_user_role() = 'recruiter'
      and exists (select 1 from public.profiles p where p.id = auth.uid() and p.approval_status = 'approved')
    )
  );
create policy "Recruiters and admin update own jobs" on public.jobs
  for update using (recruiter_id = auth.uid() or public.current_user_role() = 'admin');
create policy "Recruiters and admin delete own jobs" on public.jobs
  for delete using (recruiter_id = auth.uid() or public.current_user_role() = 'admin');

create policy "Applications readable by candidate, job recruiter, admin" on public.applications
  for select using (
    candidate_id = auth.uid()
    or public.current_user_role() = 'admin'
    or exists (select 1 from public.jobs j where j.id = job_id and j.recruiter_id = auth.uid())
  );
create policy "Candidates apply to jobs" on public.applications
  for insert with check (candidate_id = auth.uid());
create policy "Recruiters and admin update applications" on public.applications
  for update using (
    public.current_user_role() = 'admin'
    or exists (select 1 from public.jobs j where j.id = job_id and j.recruiter_id = auth.uid())
  );

-- NOTIFICATIONS
create policy "Users read and update own notifications" on public.notifications
  for select using (user_id = auth.uid());
create policy "Users update own notifications" on public.notifications
  for update using (user_id = auth.uid());
create policy "Authenticated users can send notifications" on public.notifications
  for insert with check (auth.uid() is not null);

-- ============================================================================
-- 10. SCHEMA & TABLE GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
