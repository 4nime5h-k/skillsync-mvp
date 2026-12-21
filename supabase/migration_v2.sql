-- SkillSync v2 One-Time Migration
-- Adds project brief columns to public.flows + Recruiter-only candidate_contact_info table with strict RLS.

-- 1. Project Assignment Brief columns on public.flows
alter table public.flows add column if not exists project_title text not null default '';
alter table public.flows add column if not exists project_brief text not null default '';
alter table public.flows add column if not exists project_requirements text[] not null default '{}';
alter table public.flows add column if not exists expected_deliverables text[] not null default '{}';

-- Backfill any existing flows that don't yet have a project brief
update public.flows
   set project_title = case when project_title = '' then title || ' — Capstone Implementation' else project_title end,
       project_brief = case when project_brief = '' then 'Build and ship a practical ' || title || ' project demonstrating real-world workflows, clean structure, and edge-case handling.' else project_brief end,
       project_requirements = case when coalesce(array_length(project_requirements, 1), 0) = 0 then array['Apply core patterns covered in Modules 1–5', 'Include clean documentation/README explaining setup and architecture', 'Verify edge cases, error handling, and production readiness'] else project_requirements end,
       expected_deliverables = case when coalesce(array_length(expected_deliverables, 1), 0) = 0 then array['Valid ' || upper(submission_link_type) || ' submission URL', 'Written defense explaining architecture, tradeoffs, and verification'] else expected_deliverables end;

-- 2. Strict Recruiter-Only Private Contact Info
create table if not exists public.candidate_contact_info (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  contact_email text not null default '',
  contact_phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.candidate_contact_info enable row level security;

do $$ begin
  create policy "Candidates read own contact info" on public.candidate_contact_info for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Candidates insert own contact info" on public.candidate_contact_info for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Candidates update own contact info" on public.candidate_contact_info for update using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Recruiters only read candidate contact info" on public.candidate_contact_info for select using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'recruiter'
    )
  );
exception when duplicate_object then null; end $$;

revoke select on public.candidate_contact_info from anon;
grant select, insert, update on public.candidate_contact_info to authenticated;
