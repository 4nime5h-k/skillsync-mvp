# SkillSync — Curated Learning Paths & Project-Verified Hiring Platform

A full-stack Next.js + Supabase platform that bridges the gap between **self-taught CS learning** and **recruiter-trusted proof of skill**.

Instead of passive video playlists or auto-graded MCQ certificates, SkillSync diagnoses what a learner is missing (e.g., knowing HTML/CSS/JS without knowing Figma, UI/UX, or AWS), places them at their real level, guides them through expert-curated flows built from free resources, and verifies their projects through human Expert Validators—feeding directly into a recruiter hiring pipeline.

---

## Try the Demo (4 Connected Portals)

Sign in at `/login` using any of the pre-seeded role accounts (**Password for all:** `SkillSync123!`):

| Role | Email | Portal | What You Can Test |
| :--- | :--- | :--- | :--- |
| **Candidate** | `candidate@skillsync.test` | `/candidate` | 25-question diagnostic screening, flow enrollment (3-slot limit + auto-skip), mini-tasks, GitHub activity heatmap, project defense submission, job applications, public `/u/ankit` showcase |
| **Expert Validator** | `expert@skillsync.test` | `/expert` | Review queue with candidate screening answers & comment threads, one-click badge issuance (`Approve` / `Request Changes` / `Reject`), structured flow builder |
| **Recruiter** | `recruiter@skillsync.test` | `/recruiter` | Post roles with domain skill tags, Kanban/stage hiring pipeline (`Applied → Hired`) with verified skill-match ratios, private notes, and candidate proof links |
| **Admin** | `admin@skillsync.test` | `/admin` | 4-tab operations console: platform metrics, Expert/Recruiter approval queue, flow & domain moderation, user role/status management |

---

## Engineering & Product Highlights

- **4-Role RBAC with PostgreSQL Row-Level Security (RLS):**
  - Every table enforces database-level access policies in [`supabase/schema.sql`](supabase/schema.sql) using a `SECURITY DEFINER` helper (`public.current_user_role()`) to prevent recursive policy checks.
  - Public `/signup` restricts self-registration to `candidate`, `expert`, and `recruiter` (`admin` cannot be self-assigned). Newly registered Experts and Recruiters start in `pending` state until approved by an Admin.
- **Diagnostic Placement & Adaptive Flow Skipping:**
  - Candidates complete a 25-question onboarding screening (20 auto-scored MCQs + 5 written responses saved for Expert review) plus per-flow placement checks that automatically mark earlier steps below their placed level as `skipped` while keeping them accessible for review.
- **Human-Verified Credentials & Public Proof (`/u/[username]`):**
  - Candidates submit a GitHub repo, optional live demo, and written architecture explanation. Expert Validators review submissions with inline comment threads; approval issues a verified credential and updates the candidate's shareable public profile.
- **Full Recruiter Pipeline with Skill-Match Ratios:**
  - Recruiters see each applicant's verified badge ratio against required job skills (e.g., `2/3 verified skills`), inspect approved project defenses, and trigger in-app notifications when advancing candidates across hiring stages.
- **SSR Auth & Minimalist Design System:**
  - Built with Next.js 16 App Router, TypeScript, Tailwind CSS v4, and `@supabase/ssr` with session refresh in [`src/proxy.ts`](src/proxy.ts) and a dark-mode-first UI with light/dark theme persistence.

---

## Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend & Database:** Supabase (PostgreSQL, Auth, Row-Level Security, Database Triggers)
- **Deployment:** Vercel

---

## Database Schema Overview

Defined in [`supabase/schema.sql`](supabase/schema.sql) (15 normalized tables):
- **Identity & Access:** `profiles` (synced via `on_auth_user_created` trigger)
- **Curriculum:** `domains`, `flows`, `flow_steps`, `flow_end_projects`
- **Screening & Progress:** `screening_questions`, `screening_attempts`, `enrollments`, `step_progress`
- **Verification:** `project_submissions`, `submission_comments`, `credentials`
- **Hiring & Alerts:** `jobs`, `applications`, `notifications`

---

## Local Setup

1. **Clone & install dependencies**
   ```bash
   git clone https://github.com/4nime5h-k/skillsync-mvp.git
   cd skillsync-mvp
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.local.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (plus `SUPABASE_SERVICE_ROLE_KEY` if running the seed script).

3. **Run SQL migrations & starter seed**
   In Supabase Dashboard → **SQL Editor**, run in order:
   1. [`supabase/schema.sql`](supabase/schema.sql)
   2. [`supabase/seed.sql`](supabase/seed.sql)

4. **Disable email confirmation for local testing**
   In Supabase Dashboard → **Authentication → Providers → Email**, turn **Confirm email** OFF.

5. **Seed the 4 test accounts & sample data**
   ```bash
   node scripts/seed-users.mjs
   ```

6. **Run & verify**
   ```bash
   npm run dev          # http://localhost:3000
   npx tsc --noEmit     # TypeScript check
   npm run build        # Production build check
   ```
