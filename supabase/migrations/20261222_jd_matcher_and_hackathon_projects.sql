-- SkillSync Migration: JD Matcher, Hidden Tags (Max 15), Hackathon Open Projects & Blind Filtration
-- Safe & idempotent: can be re-run in Supabase SQL Editor without dropping existing tables.

alter table public.jobs
  add column if not exists hidden_tags text[] not null default '{}',
  add column if not exists shortlist_limit integer not null default 50,
  add column if not exists apply_url text not null default '';

alter table public.open_projects
  add column if not exists hidden_tags text[] not null default '{}',
  add column if not exists submission_template text[] not null default '{}',
  add column if not exists is_hackathon boolean not null default false,
  add column if not exists hire_reward text not null default '',
  add column if not exists shortlist_limit integer not null default 50;

alter table public.open_project_submissions
  add column if not exists match_score integer not null default 0,
  add column if not exists matched_tokens text[] not null default '{}',
  add column if not exists template_answers jsonb not null default '{}'::jsonb,
  add column if not exists recruiter_stage text not null default 'filtered';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'open_project_submissions_recruiter_stage_check'
  ) then
    alter table public.open_project_submissions
      add constraint open_project_submissions_recruiter_stage_check
      check (recruiter_stage in ('filtered', 'shortlisted', 'interview', 'hired', 'rejected'));
  end if;
end $$;

alter table public.applications
  add column if not exists candidate_tags text[] not null default '{}',
  add column if not exists cover_note text not null default '';
