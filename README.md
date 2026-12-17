# SkillSync

> **A human-curated learning path and verification platform for CS students and builders.**  
> Beginners don't lack free resources—they lack direction and miss what they don't know exists.

SkillSync assesses what a learner already knows, surfaces unknown skill gaps (e.g., knowing HTML/CSS/JS without knowing Figma, UI/UX, or AWS), guides them through expert-curated flows built from free external resources, and validates their end projects through human Expert Validators—creating proof recruiters can actually evaluate.

---

## Core Architecture

SkillSync is built as a unified Next.js App Router application backed by Supabase (PostgreSQL, Auth, and Row-Level Security):

| Surface | Route | Purpose |
| :--- | :--- | :--- |
| **Public Site** | `/`, `/resources`, `/docs` | Product overview, curated roadmaps, documentation/FAQ |
| **Public Showcase** | `/u/[username]` | Shareable candidate portfolio with verified badges, GitHub repos, and written project defenses |
| **Auth** | `/login`, `/signup` | Role-based sign-in and sign-up (`candidate`, `expert`, `recruiter`) with automatic portal routing |
| **Candidate Portal** | `/candidate/*` | 25-question onboarding screening, per-flow placement, up to 3 active flows, mini-tasks, activity heatmap, project defense, jobs, credentials |
| **Expert Validator Portal** | `/expert/*` | Project review queue (with candidate screening answers & comment thread), badge issuance, flow builder |
| **Recruiter Portal** | `/recruiter/*` | Company profile, job posting with domain skill tags, Kanban/stage application pipeline with skill-match ratios |
| **Admin Console** | `/admin/*` | 4-tab operations dashboard: overview metrics, Expert/Recruiter approval queue, flow/domain management, user management |

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4, Geist & Geist Mono typography, dark-mode first with light/dark theme toggle
- **Icons:** Lucide React
- **Backend & Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL with triggers and Row-Level Security (RLS)

---

## Project Structure

```text
├── scripts/
│   └── seed-users.mjs         # Optional script to create the 4 test accounts & sample jobs
├── supabase/
│   ├── schema.sql             # 15 normalized tables, auth/timestamp triggers, RLS policies & grants
│   └── seed.sql               # 4 starter domains, 4 flows, steps, end projects, 45 screening questions
├── src/
│   ├── app/
│   │   ├── page.tsx           # Public homepage (11 sections)
│   │   ├── resources/         # Curated roadmaps
│   │   ├── docs/              # Documentation & FAQ
│   │   ├── u/[username]/      # Public shareable candidate showcase
│   │   ├── login/ & signup/   # Supabase Auth pages
│   │   ├── candidate/         # Candidate portal routes
│   │   ├── expert/            # Expert Validator portal routes
│   │   ├── recruiter/         # Recruiter portal routes
│   │   └── admin/             # Admin console routes
│   ├── components/            # Navbar, Footer, PortalShell, ActivityHeatmap, ThemeToggle
│   ├── lib/                   # Supabase client/server helpers, auth guard, TypeScript types
│   └── proxy.ts               # Next.js 16 session refresh & portal route protection
├── .env.local.example         # Environment variable template
└── package.json
```

---

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.local.example` to `.env.local` and fill in your Supabase project credentials:
```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-publishable-or-anon-key
# Optional: only required if running `node scripts/seed-users.mjs`
SUPABASE_SERVICE_ROLE_KEY=your-secret-or-service-role-key
```

### 3. Initialize Supabase Database
In your Supabase Dashboard → **SQL Editor**, run the following files in order:
1. [`supabase/schema.sql`](supabase/schema.sql) — creates all tables, triggers, RLS policies, and schema grants.
2. [`supabase/seed.sql`](supabase/seed.sql) — seeds starter domains, flows, steps, end projects, and screening questions.

### 4. Disable Email Confirmation (for Local Testing)
In Supabase Dashboard → **Authentication → Providers → Email**, toggle **Confirm email** to **OFF** so newly created accounts can sign in immediately on `localhost`.

### 5. Seed the 4 Test Accounts
- **Option A — Automated script (recommended):**  
  Ensure `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`, then run:
  ```bash
  node scripts/seed-users.mjs
  ```
- **Option B — Manual via `/signup` + SQL:**  
  Sign up at `/signup` for the 4 emails below, then run in Supabase **SQL Editor**:
  ```sql
  update public.profiles set role = 'admin', approval_status = 'approved' where email = 'admin@skillsync.test';
  update public.profiles set approval_status = 'approved' where email in ('expert@skillsync.test', 'recruiter@skillsync.test');
  ```

### 6. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Test Accounts

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Candidate** | `candidate@skillsync.test` | `SkillSync123!` | `/candidate` |
| **Expert Validator** | `expert@skillsync.test` | `SkillSync123!` | `/expert` |
| **Recruiter** | `recruiter@skillsync.test` | `SkillSync123!` | `/recruiter` |
| **Admin** | `admin@skillsync.test` | `SkillSync123!` | `/admin` |

> **Security Note:** Public `/signup` restricts roles to `candidate`, `expert`, and `recruiter`. Newly registered Experts and Recruiters start with `approval_status = 'pending'` until approved by an Admin.

---

## Deployment (Vercel)

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` under **Project Settings → Environment Variables**.
4. Deploy.
5. In Supabase Dashboard → **Authentication → URL Configuration**, set **Site URL** to your Vercel production URL and add `https://<your-vercel-domain>/**` to **Redirect URLs**.

---

## Build & Verification

```bash
npx tsc --noEmit
npm run build
```
