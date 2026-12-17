# SkillSync MVP

A clean, minimalist, human-curated learning path platform for undergraduate/postgraduate CS students and tech enthusiasts. Built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Lucide icons**, and **Supabase**.

---

## 1. Local Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Create `.env.local`**
   Copy `.env.local.example` to `.env.local` and paste your Supabase project keys:
   ```bash
   cp .env.local.example .env.local
   ```
   Required keys:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(optional — only needed for `node scripts/seed-users.mjs`)*

3. **Run the SQL files in Supabase**
   Open your Supabase Dashboard → **SQL Editor** and run in order:
   1. `supabase/schema.sql` (tables, triggers, RLS policies)
   2. `supabase/seed.sql` (4 starter domains, 4 starter flows with steps & end projects, 25 onboarding screening questions, and per-flow screening questions)

4. **Turn off Email Confirmation for MVP testing**
   In Supabase Dashboard → **Authentication → Providers → Email**:
   - Toggle **Confirm email** to **OFF** so newly signed-up accounts can log in immediately on `localhost`.

5. **Create the 4 Test Accounts**
   - **Option A (1-command script, recommended):**
     Ensure `SUPABASE_SERVICE_ROLE_KEY` is in `.env.local`, then run:
     ```bash
     node scripts/seed-users.mjs
     ```
     This creates all 4 test accounts, approves the Expert & Recruiter, sets Admin role, seeds 2 sample jobs, and adds starter progress for the Candidate.
   - **Option B (Manual via `/signup` + SQL):**
     Sign up on `/signup` for `candidate@skillsync.test`, `expert@skillsync.test`, `recruiter@skillsync.test`, and `admin@skillsync.test`, then run this in Supabase SQL Editor to promote Admin and approve Expert/Recruiter:
     ```sql
     update public.profiles set role = 'admin', approval_status = 'approved' where email = 'admin@skillsync.test';
     update public.profiles set approval_status = 'approved' where email in ('expert@skillsync.test', 'recruiter@skillsync.test');
     ```

6. **Start the dev server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## 2. Test Accounts

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| Candidate | `candidate@skillsync.test` | `SkillSync123!` | `/candidate` |
| Expert Validator | `expert@skillsync.test` | `SkillSync123!` | `/expert` |
| Recruiter | `recruiter@skillsync.test` | `SkillSync123!` | `/recruiter` |
| Admin | `admin@skillsync.test` | `SkillSync123!` | `/admin` |

---

## 3. Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel → **Project Settings → Environment Variables**.
4. Deploy. In Supabase → **Authentication → URL Configuration**, add your production Vercel URL to **Site URL** and **Redirect URLs**.
