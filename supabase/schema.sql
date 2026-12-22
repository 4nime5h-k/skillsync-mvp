-- SkillSync v1 — 3-Role Schema (Candidate, Expert Validator, Recruiter)
-- No Admin panel in v1. Run this in Supabase SQL Editor.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  username text not null unique,
  role text not null default 'candidate' check (role in ('candidate', 'expert', 'recruiter')),
  bio text not null default '',
  avatar_id text not null default 'avatar-1',
  company_name text not null default '',
  proof_url text not null default '',
  domain_tags text[] not null default '{}',
  target_track text,
  credits integer not null default 0,
  streak_days integer not null default 0,
  last_active_date date,
  banner_url text not null default '',
  headline text not null default '',
  location text not null default '',
  linkedin_url text not null default '',
  website_url text not null default '',
  custom_links jsonb not null default '[]'::jsonb,
  external_certs jsonb not null default '[]'::jsonb,
  custom_sections jsonb not null default '[]'::jsonb,
  settings_json jsonb not null default '{"email_notifications":true,"public_profile":true,"show_on_leaderboard":true}'::jsonb,
  tour_completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. FLOWS, STEPS & PRACTICAL MCQS (80% GATE)
-- ============================================================================
create table if not exists public.flows (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  title text not null,
  slug text not null unique,
  badge_name text not null,
  track text not null default 'Frontend Development',
  sub_skill text not null default 'General',
  prerequisite_flow_ids uuid[] not null default '{}',
  next_flow_ids uuid[] not null default '{}',
  level_tier integer not null default 1,
  is_expert_designed boolean not null default false,
  is_recruiter_designed boolean not null default false,
  is_paid boolean not null default false,
  price_usd integer not null default 0,
  description text not null default '',
  project_title text not null default '',
  project_brief text not null default '',
  project_requirements text[] not null default '{}',
  expected_deliverables text[] not null default '{}',
  submission_link_type text not null default 'github' check (submission_link_type in ('figma', 'github', 'url')),
  required_tags text[] not null default '{}',
  pass_threshold integer not null default 80,
  status text not null default 'published' check (status in ('draft', 'published')),
  created_at timestamptz not null default now()
);

create table if not exists public.flow_steps (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references public.flows(id) on delete cascade,
  step_order integer not null,
  level text not null default 'beginner' check (level in ('beginner', 'intermediate', 'advanced')),
  title text not null,
  resource_url text not null,
  resource_label text not null default 'Resource',
  description text not null default '',
  extra_resources jsonb not null default '[]'::jsonb
);

create table if not exists public.flow_mcqs (
  id uuid primary key default gen_random_uuid(),
  flow_id uuid not null references public.flows(id) on delete cascade,
  step_id uuid references public.flow_steps(id) on delete cascade,
  question text not null,
  options_json jsonb not null default '[]'::jsonb,
  correct_answer text not null
);

-- ============================================================================
-- 3. ONBOARDING SCREENING (25-Q DIAGNOSTIC)
-- ============================================================================
create table if not exists public.screening_questions (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  options_json jsonb not null default '[]'::jsonb,
  correct_answer text not null,
  category text not null default 'General',
  track text not null default 'Web Development',
  sub_skill text not null default 'General',
  tier text not null default 'core' check (tier in ('core', 'limit'))
);

create table if not exists public.screening_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  track text not null default 'Web Development',
  score_pct integer not null default 0,
  limit_score_pct integer not null default 0,
  assigned_level text not null default 'beginner' check (assigned_level in ('beginner', 'intermediate', 'advanced')),
  sub_skill_scores jsonb not null default '{}'::jsonb,
  recommended_flow_ids uuid[] not null default '{}',
  roadmap_json jsonb not null default '[]'::jsonb,
  answers_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 4. ENROLLMENTS & STEP PROGRESS
-- ============================================================================
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'archived', 'completed')),
  placed_level text not null default 'beginner' check (placed_level in ('beginner', 'intermediate', 'advanced')),
  learning_mode text check (learning_mode in ('fresh', 'placed')),
  mcq_score_pct integer,
  mcq_passed boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, flow_id)
);

create table if not exists public.step_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  step_id uuid not null references public.flow_steps(id) on delete cascade,
  quiz_score_pct integer,
  quiz_passed boolean not null default false,
  completed_at timestamptz not null default now(),
  unique (user_id, step_id)
);

-- ============================================================================
-- 4B. OPEN PROJECTS (SELF-SELECT CREDIT PROJECTS)
-- ============================================================================
create table if not exists public.open_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  is_expert_designed boolean not null default false,
  is_recruiter_designed boolean not null default false,
  title text not null,
  slug text not null unique,
  track text not null,
  level text not null default 'basic' check (level in ('basic', 'advanced', 'beginner', 'intermediate')),
  description text not null,
  build_guide text[] not null default '{}',
  tags text[] not null default '{}',
  hidden_tags text[] not null default '{}',
  submission_template text[] not null default '{}',
  is_hackathon boolean not null default false,
  hire_reward text not null default '',
  shortlist_limit integer not null default 50,
  credits_reward integer not null default 50,
  resource_url text not null default ''
);

create table if not exists public.open_project_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.open_projects(id) on delete cascade,
  submission_url text not null,
  explanation text not null,
  tags text[] not null default '{}',
  match_score integer not null default 0,
  matched_tokens text[] not null default '{}',
  template_answers jsonb not null default '{}'::jsonb,
  recruiter_stage text not null default 'filtered' check (recruiter_stage in ('filtered', 'shortlisted', 'interview', 'hired', 'rejected')),
  credits_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, project_id)
);

-- ============================================================================
-- 5. SUBMISSIONS, BADGES & CUSTOM PERSONAL PROJECTS
-- ============================================================================
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  submission_url text not null,
  explanation text not null,
  tags text[] not null default '{}',
  match_score integer not null default 0,
  status text not null default 'in_review' check (status in ('needs_fixes', 'in_review', 'changes_requested', 'approved', 'rejected')),
  feedback text not null default '',
  reviewer_id uuid references public.profiles(id) on delete set null,
  is_referred boolean not null default false,
  referral_note text not null default '',
  referred_job_id uuid,
  updated_at timestamptz not null default now()
);

create table if not exists public.verified_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  flow_id uuid not null references public.flows(id) on delete cascade,
  badge_name text not null,
  issuer_id uuid references public.profiles(id) on delete set null,
  submission_id uuid references public.submissions(id) on delete set null,
  awarded_at timestamptz not null default now(),
  unique (user_id, flow_id)
);

create table if not exists public.custom_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  project_url text not null,
  description text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 6. BADGE-GATED JOBS & PIPELINE APPLICATIONS
-- ============================================================================
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid references public.profiles(id) on delete set null,
  title text not null,
  company text not null,
  location text not null default 'Remote',
  employment_type text not null default 'Internship',
  salary_range text not null default '',
  description text not null,
  required_badges text[] not null default '{}',
  required_tags text[] not null default '{}',
  hidden_tags text[] not null default '{}',
  shortlist_limit integer not null default 50,
  apply_url text not null default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  stage text not null default 'applied' check (stage in ('applied', 'shortlisted', 'interview', 'offered', 'hired', 'rejected')),
  is_referred boolean not null default false,
  referral_note text not null default '',
  match_score integer not null default 0,
  private_note text not null default '',
  validator_trust_rating text check (validator_trust_rating in ('yes', 'maybe', 'no')),
  updated_at timestamptz not null default now(),
  unique (job_id, candidate_id)
);

-- ============================================================================
-- 7. LIVE NOTIFICATIONS & UNIFIED MESSAGES INBOX
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  target_url text not null default '/',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 8. TRIGGERS
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  req_role text;
  safe_role text;
  base_username text;
  final_username text;
begin
  req_role := coalesce(new.raw_user_meta_data->>'role', 'candidate');
  if req_role in ('candidate', 'expert', 'recruiter') then
    safe_role := req_role;
  else
    safe_role := 'candidate';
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

  insert into public.profiles (id, email, full_name, username, role, company_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    final_username,
    safe_role,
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

drop trigger if exists trg_submissions_updated on public.submissions;
create trigger trg_submissions_updated
  before update on public.submissions
  for each row execute procedure public.touch_updated_at();

drop trigger if exists trg_applications_updated on public.applications;
create trigger trg_applications_updated
  before update on public.applications
  for each row execute procedure public.touch_updated_at();

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.flows enable row level security;
alter table public.flow_steps enable row level security;
alter table public.flow_mcqs enable row level security;
alter table public.screening_questions enable row level security;
alter table public.screening_attempts enable row level security;
alter table public.enrollments enable row level security;
alter table public.step_progress enable row level security;
alter table public.submissions enable row level security;
alter table public.verified_badges enable row level security;
alter table public.custom_projects enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.notifications enable row level security;
alter table public.messages enable row level security;
alter table public.open_projects enable row level security;
alter table public.open_project_submissions enable row level security;

-- Clean, non-blocking policies for the 3-role ecosystem
create policy "Profiles readable by everyone" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Flows readable by everyone" on public.flows for select using (true);
create policy "Authenticated users manage flows" on public.flows for all using (auth.uid() is not null);

create policy "Flow steps readable by everyone" on public.flow_steps for select using (true);
create policy "Authenticated users manage flow steps" on public.flow_steps for all using (auth.uid() is not null);

create policy "Flow MCQs readable by authenticated" on public.flow_mcqs for select using (auth.uid() is not null);
create policy "Authenticated users manage flow MCQs" on public.flow_mcqs for all using (auth.uid() is not null);

create policy "Screening questions readable by authenticated" on public.screening_questions for select using (auth.uid() is not null);
create policy "Screening attempts readable by owner or experts" on public.screening_attempts for select using (auth.uid() is not null);
create policy "Users insert own screening attempts" on public.screening_attempts for insert with check (auth.uid() = user_id);

create policy "Users manage own enrollments" on public.enrollments for all using (auth.uid() = user_id);
create policy "Users manage own step progress" on public.step_progress for all using (auth.uid() = user_id);

create policy "Submissions readable by authenticated or public if approved" on public.submissions for select using (status = 'approved' or auth.uid() is not null);
create policy "Authenticated users insert/update submissions" on public.submissions for all using (auth.uid() is not null);

create policy "Verified badges readable by everyone" on public.verified_badges for select using (true);
create policy "Authenticated users insert badges" on public.verified_badges for insert with check (auth.uid() is not null);

create policy "Custom projects readable by everyone" on public.custom_projects for select using (true);
create policy "Users manage own custom projects" on public.custom_projects for all using (auth.uid() = user_id);

create policy "Jobs readable by everyone" on public.jobs for select using (true);
create policy "Authenticated users manage jobs" on public.jobs for all using (auth.uid() is not null);

create policy "Applications readable by authenticated" on public.applications for select using (auth.uid() is not null);
create policy "Authenticated users manage applications" on public.applications for all using (auth.uid() is not null);

create policy "Users read/update own notifications" on public.notifications for select using (auth.uid() = user_id);
create policy "Users update own notifications" on public.notifications for update using (auth.uid() = user_id);
create policy "Authenticated users create notifications" on public.notifications for insert with check (auth.uid() is not null);

create policy "Users read own messages" on public.messages for select using (auth.uid() = sender_id or auth.uid() = recipient_id);
create policy "Users send messages" on public.messages for insert with check (auth.uid() = sender_id);
create policy "Recipients mark messages read" on public.messages for update using (auth.uid() = recipient_id);

create policy "Open projects readable by everyone" on public.open_projects for select using (true);
create policy "Authenticated users manage open projects" on public.open_projects for all using (auth.uid() is not null);
create policy "Users manage own open project submissions" on public.open_project_submissions for all using (auth.uid() = user_id);

-- ============================================================================
-- 12. RECRUITER-ONLY PRIVATE CANDIDATE CONTACT INFO (STRICT RLS)
-- ============================================================================
create table if not exists public.candidate_contact_info (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  contact_email text not null default '',
  contact_phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.candidate_contact_info enable row level security;

create policy "Candidates read own contact info"
  on public.candidate_contact_info for select
  using (auth.uid() = user_id);

create policy "Candidates insert own contact info"
  on public.candidate_contact_info for insert
  with check (auth.uid() = user_id);

create policy "Candidates update own contact info"
  on public.candidate_contact_info for update
  using (auth.uid() = user_id);

create policy "Recruiters only read candidate contact info"
  on public.candidate_contact_info for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'recruiter'
    )
  );

-- ============================================================================
-- 11. CREDIT TRANSACTIONS & STREAKS + REDDIT-STYLE COMMUNITIES
-- ============================================================================
create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  category text not null default 'activity',
  created_at timestamptz not null default now()
);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  track text not null default 'General',
  created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  post_type text not null default 'discussion' check (post_type in ('showcase', 'discussion', 'question', 'hiring_spotlight')),
  link_url text not null default '',
  tags text[] not null default '{}',
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.community_upvotes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id, user_id)
);

alter table public.credit_transactions enable row level security;
alter table public.communities enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_upvotes enable row level security;

create policy "Users read own credit transactions" on public.credit_transactions for select using (auth.uid() = user_id);
create policy "Authenticated users insert credit transactions" on public.credit_transactions for insert with check (auth.uid() is not null);
create policy "Communities readable by everyone" on public.communities for select using (true);
create policy "Community posts readable by everyone" on public.community_posts for select using (true);
create policy "Authenticated users manage community posts" on public.community_posts for all using (auth.uid() is not null);
create policy "Community comments readable by everyone" on public.community_comments for select using (true);
create policy "Authenticated users manage community comments" on public.community_comments for all using (auth.uid() is not null);
create policy "Community upvotes readable by everyone" on public.community_upvotes for select using (true);
create policy "Users manage own upvotes" on public.community_upvotes for all using (auth.uid() = user_id);

create or replace function public.award_user_credits(
  target_user_id uuid,
  pts integer,
  reason_text text,
  cat text default 'activity'
) returns void as $$
declare
  today_d date := current_date;
  prev_d date;
  cur_streak integer;
  next_streak integer;
begin
  select last_active_date, coalesce(streak_days, 0)
    into prev_d, cur_streak
    from public.profiles
   where id = target_user_id;

  if prev_d is null then
    next_streak := 1;
  elsif prev_d = today_d then
    next_streak := greatest(cur_streak, 1);
  elsif prev_d = (today_d - interval '1 day')::date then
    next_streak := cur_streak + 1;
  else
    next_streak := 1;
  end if;

  update public.profiles
     set credits = coalesce(credits, 0) + pts,
         streak_days = next_streak,
         last_active_date = today_d
   where id = target_user_id;

  insert into public.credit_transactions (user_id, amount, reason, category)
  values (target_user_id, pts, reason_text, cat);
end;
$$ language plpgsql security definer;

grant execute on function public.award_user_credits(uuid, integer, text, text) to authenticated;

-- ============================================================================
-- 10. GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on all tables in schema public to anon;
revoke select on public.candidate_contact_info from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
