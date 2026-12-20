# SkillSync — Structured Learning Paths, Verified Proof & Hiring

A full-stack **Next.js 16 + Supabase** platform connecting **Candidates**, **Expert Validators**, and **Recruiters** through diagnostic placement, `roadmap.sh`-aligned learning flows, human-verified project proofs, and badge-gated hiring.

---

## Live 3-Role Ecosystem

Sign in at `/login` using any of the pre-seeded test accounts (**Password for all:** `SkillSync123!`):

| Role | Email | Portal | Highlights |
| :--- | :--- | :--- | :--- |
| **Candidate** | `candidate@skillsync.test` | `/candidate` | 38-track diagnostic screening (25 Qs/track), live Prerequisite Roadmap, Oracle-style 5-module Flows, dedicated 80% Final Test, 24 Basic/Advanced Open Projects, Credits & Streaks, LinkedIn-style Profile, `c/` Community & Leaderboard, Badge-Gated Jobs |
| **Expert Validator** | `expert@skillsync.test` | `/expert` | Top-1% filtered Review Queue (`Approve` / `Request Changes` / `Reject` + `+100 Credits`), `★ Refer to Recruiter`, Flow Builder & Open Projects Builder (highlighted in **Magenta**), Trust Score, `c/` Community |
| **Recruiter** | `recruiter@skillsync.test` | `/recruiter` | Badge-gated Jobs, Sponsored Flows & Open Hiring Challenges (highlighted in **Gold**), Talent Search sorted by Rank/Badges/Credits, 6-stage Kanban Pipeline with `★ Expert Referred` pins & Validator Trust Rating, `c/` Community |

*(Fresh Candidate accounts: `candidate3@skillsync.test` / `@rohan` and `candidate4@skillsync.test` / `@aarav`)*

---

## Core Architecture & Features

- **38 `roadmap.sh`-Aligned Tracks & Prerequisite Roadmap:**
  - Every track serves **25 diagnostic questions** (20 Core sub-skill questions + 5 Limit-Check questions) and generates an ordered **Prerequisite Roadmap Flowchart** synced live with earned `verified_badges`, `enrollments`, and `submissions`.
- **Oracle-Style Flows + Dedicated 80% Final Gate:**
  - Opening any flow offers **Start Fresh (From True Basics)** or **I Already Know Stuff (Placement Check)**.
  - Each of the **24 starter flows** has **5 sequential modules** with curated **YouTube, Official Docs, and GitHub** resources plus a 5-MCQ module quiz (`+10 Credits`).
  - Clicking **`Take the Test`** routes to `/candidate/flows/[id]/test` for the mandatory **80% Practical Final Gate** (`+25 Credits`), unlocking Project Submission.
- **24 Open Projects (Basic & Advanced):**
  - Filterable by level (`Basic` / `Advanced`) and interest tags (`Next.js`, `Supabase`, `Vercel`, `Figma`, `Docker`, `Python`, etc.), each with an **Expected Build Flow** inside the drawer.
- **Credits, Streaks & `Earn Credit` Hub:**
  - Atomic PostgreSQL RPC (`public.award_user_credits`) updates `profiles.credits`, calculates daily `streak_days`, and logs to `credit_transactions`.
- **LinkedIn-Style Profiles (`/candidate/profile`, `/u/[username]`):**
  - Banner, avatar, headline, location, GitHub/LinkedIn/Portfolio/custom links, verified badges, external certificates with images, projects, applied jobs, and custom sections.
- **Reddit-Style Domain Community (`c/uiux`, `c/frontend`, `c/cybersecurity`, etc.):**
  - Searchable channels, upvotes, comment threads, role-colored highlights (**Magenta** for Expert Validators, **Gold** for Recruiters), and a live **Rankings Leaderboard** (`Badges × 100 + Credits + Streak × 15`).
- **Global Search (`Cmd+K`):**
  - Instant command palette in the top bar searching pages, flows, open projects, jobs, `c/` communities, and `/u/[username]` profiles.

---

## Tech Stack

- **Frontend & SSR:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Auth:** Supabase (PostgreSQL, GoTrue Auth via `@supabase/ssr`, Row-Level Security, PL/pgSQL RPC)
- **Deployment:** Vercel

---

## Database Schema (`supabase/schema.sql`)

- **Identity & Credits:** `profiles`, `credit_transactions`, `notifications`, `messages`
- **Curriculum & Screening:** `flows`, `flow_steps`, `flow_mcqs`, `screening_questions`, `screening_attempts`, `enrollments`, `step_progress`
- **Projects & Verification:** `open_projects`, `open_project_submissions`, `submissions`, `verified_badges`, `custom_projects`
- **Hiring:** `jobs`, `applications`
- **Community:** `communities`, `community_posts`, `community_comments`, `community_upvotes`

---

## Setup & Deployment (Supabase + Vercel)

1. **Configure Environment Variables (`.env.local` or Vercel Project Settings):**
   ```env
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
   SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key # only needed for scripts/seed-users.mjs
   ```

2. **Initialize Supabase Database:**
   In Supabase Dashboard → **SQL Editor**, run:
   1. [`supabase/schema.sql`](supabase/schema.sql)
   2. [`supabase/seed.sql`](supabase/seed.sql)

3. **Seed Test Accounts (Optional):**
   ```bash
   node scripts/seed-users.mjs
   ```
   *(Turn OFF **Confirm email** under Supabase Authentication → Providers → Email for instant test logins.)*

4. **Verify & Run Locally:**
   ```bash
   npm install
   npx next typegen && npx tsc --noEmit && npm run lint && npm run build
   npm run dev
   ```
