# SkillSync — Architecture, Build & Handoff Specification

> **Purpose:** Complete technical reference for SkillSync so a new design/engineering session has full context of the product, database, routes, components, business logic, and current design tokens.

---

## 1. Product Overview

SkillSync is a **3-role web application** (**Candidate**, **Expert Validator**, **Recruiter**) connecting diagnostic learning paths, human-verified project proofs, and badge-gated hiring.

- **Candidate:** Takes a 25-question track diagnostic across 38 `roadmap.sh`-aligned tracks, follows an ordered Prerequisite Roadmap, learns through Oracle-style 5-module flows (with curated free YouTube/Docs/GitHub resources + per-module quizzes), passes a dedicated 80% Final Test, submits tagged projects for human Expert review, builds standalone Basic/Advanced Open Projects, earns Credits & daily Streaks, networks in Reddit-style `c/` domain communities, and applies to badge-gated jobs.
- **Expert Validator:** Reviews Top-1% pre-filtered submissions (never raw beginner noise), issues Verified Badges (`Approve` awards `+100 Credits`), requests changes or rejects with feedback, `★ Refers` standout builders to Recruiters, builds Magenta-highlighted Flows & Open Projects, and spots talent in `c/` communities.
- **Recruiter:** Posts Gold-highlighted badge-gated Jobs, Sponsored Flows, and Open Hiring Challenges, searches ranked builders in Talent Search, manages a 6-stage Kanban Pipeline (`Applied → Hired / Rejected`) with `★ Expert Referred` pins, and rates Validator quality (`yes` / `maybe` / `no`) upon hiring.

---

## 2. Tech Stack & Hosting Footprint

| Layer | Technology / Version | Notes |
| :--- | :--- | :--- |
| Framework | **Next.js `16.5.3`** (App Router + Turbopack) | Static prerendering for public pages; Node.js serverless SSR for portals |
| UI Runtime | **React `19.3.1`**, **TypeScript `^5`** | Zero TypeScript / ESLint errors |
| Styling | **Tailwind CSS `4.3.3`** + CSS Variables | `Inter` (`--font-sans`) + `JetBrains Mono` (`--font-jetbrains-mono`) |
| Icons | **Lucide React `^1.94.0`** | Monochrome UI icons |
| Backend / Auth | **Supabase** (`@supabase/supabase-js` `^2.109.0`, `@supabase/ssr` `^0.12.7`) | PostgreSQL + GoTrue JWT cookies + Row-Level Security + PL/pgSQL RPC |
| Deployment | **Vercel** + **Supabase Cloud** | Auto-deploys from GitHub `main` |

**Measured Codebase Footprint:**
- `src/`: **888 KB** (40 App Router routes)
- `supabase/`: **788 KB** (`schema.sql` 524 lines + `seed.sql` 2,132 lines)
- `.next/` build output: **77 MB**

---

## 3. Complete Route Map (40 Routes)

### Public & Auth
- `/` — Public landing page ([src/app/page.tsx](src/app/page.tsx))
- `/resources` — Published learning flows directory
- `/docs` — Documentation & FAQ
- `/login` — Email/password sign-in (auto-routes by `profiles.role`)
- `/signup` — Role-aware registration (`candidate`, `expert`, `recruiter`)
- `/u/[username]` — Public LinkedIn-style candidate showcase (badges, external certs, approved proofs, custom projects, custom sections)

### Candidate Portal (`/candidate/*`)
- `/candidate` — Home dashboard (KPIs, live Prerequisite Roadmap Flowchart, Active Flows, Weak-Domain Alert, Activity Heatmap, Badge-Gated Jobs preview, What to Learn Next)
- `/candidate/screening` — 38-track selector + 25-question diagnostic (20 Core + 5 Limit-Check)
- `/candidate/browse` — Browse all 24 published flows (track filter, Magenta Expert & Gold Recruiter highlights)
- `/candidate/flows` — My enrolled flows (3 active slot cap, Archive/Reactivate/Remove)
- `/candidate/flows/[id]` — Entry choice (**Start Fresh** vs **I Already Know Stuff** Placement Check), Oracle-style 5-module syllabus, multi-source free resources (YouTube/Docs/GitHub), 5-MCQ module quiz (`+10 Credits`), `Take the Test` CTA, What to Learn Next
- `/candidate/flows/[id]/test` — Dedicated Mandatory 80% Practical Final Test (`+25 Credits` on pass)
- `/candidate/projects` — Tag-filtered project submission (`>= 50%` tag match gate), status tracking, Edit & Resubmit, Remove
- `/candidate/open-projects` — 24 Basic/Advanced Open Projects with top Interest Tag filter bar, Expected Build Flow guide inside drawer, and Credit claims
- `/candidate/credits` — Credits & Streaks overview, Rank Tier (`Builder`, `Silver`, `Gold`, `Platinum`), and `credit_transactions` ledger
- `/candidate/community` — Reddit-style `c/` domain communities + Live Rankings Leaderboard
- `/candidate/jobs` — Badge-gated job board + application stage tracking
- `/candidate/messages` — Unified 1-on-1 messages inbox
- `/candidate/credentials` — Earned Verified Badges + public `/u/[username]` link + What to Learn Next
- `/candidate/profile` — LinkedIn-style editable profile (banner, avatar, headline, location, GitHub/LinkedIn/Portfolio/custom links, external certs with images, projects, applied jobs, custom sections; `+30 Credits` on first full completion)
- `/candidate/settings` — Theme toggle, notification & privacy toggles (`settings_json`), Replay Tour, Sign out

### Expert Validator Portal (`/expert/*`)
- `/expert` — Validator workspace home (Value Splash, 4 live KPIs, Recruiter Trust Score feedback)
- `/expert/reviews` — Top-1% filtered review queue (`Approve` + badge + `+100 Credits` + `★ Refer to Recruiter`, `Request Changes`, `Reject`)
- `/expert/flows` — Flow Builder (steps, MCQs, Level Tier `1/2/3`, Free/Paid pricing, Magenta highlight, Publish/Draft, Remove)
- `/expert/open-projects` — Expert Open Projects Builder (Basic/Advanced, Expected Build Flow, Magenta highlight, Remove)
- `/expert/community` — `c/` domain communities + Leaderboard (Magenta author highlight, Endorse/Message builders)
- `/expert/messages` — Unified messages inbox
- `/expert/profile` — LinkedIn-style Validator profile (`RoleProfileEditor`)
- `/expert/settings` — Theme, privacy, Replay Tour, Sign out

### Recruiter Portal (`/recruiter/*`)
- `/recruiter` — Hiring overview (4 live KPIs + recent notifications)
- `/recruiter/jobs` — Badge-gated Job Creator (Gold highlight, Open/Closed toggle, Edit, Remove)
- `/recruiter/pipeline` — 6-column Kanban (`applied → shortlisted → interview → offered → hired / rejected`), `★ Referred` pinned top, match %, private notes, Validator Trust Rating on hire
- `/recruiter/talent` — Candidate directory ranked by Badges/Credits/Streak with tag/badge/`★ Referred` filters
- `/recruiter/flows` — Recruiter Sponsored Flows Builder (Gold highlight, modules, Final Test MCQs, Remove)
- `/recruiter/open-projects` — Recruiter Hiring Challenges Builder (Gold highlight, Basic/Advanced, Expected Build Flow, Remove)
- `/recruiter/community` — `c/` domain communities + Leaderboard (Gold author highlight, Scout/Message top builders)
- `/recruiter/messages` — Unified messages inbox
- `/recruiter/profile` — LinkedIn-style Company & Recruiter profile (`RoleProfileEditor`)
- `/recruiter/settings` — Theme, privacy, Replay Tour, Sign out

---

## 4. Database Schema (`supabase/schema.sql`)

All tables have Row-Level Security (RLS) enabled:

- **Identity & Alerts:** `profiles` (includes `credits`, `streak_days`, `last_active_date`, `banner_url`, `headline`, `location`, `linkedin_url`, `website_url`, `custom_links`, `external_certs`, `custom_sections`, `settings_json`), `credit_transactions`, `notifications`, `messages`
- **Curriculum & Screening:** `flows` (`prerequisite_flow_ids`, `next_flow_ids`, `level_tier`, `is_expert_designed`, `is_recruiter_designed`, `is_paid`, `price_usd`), `flow_steps` (`extra_resources` jsonb), `flow_mcqs` (`step_id` nullable — non-null for module quizzes, null for 80% final gate), `screening_questions` (38 tracks × 25 Qs = 950), `screening_attempts`, `enrollments` (`learning_mode` `'fresh' | 'placed'`), `step_progress`
- **Projects & Verification:** `open_projects` (`level` `'basic' | 'advanced'`, `build_guide`, `is_expert_designed`, `is_recruiter_designed`), `open_project_submissions`, `submissions`, `verified_badges`, `custom_projects`
- **Hiring:** `jobs`, `applications` (`stage`, `is_referred`, `referral_note`, `private_note`, `validator_trust_rating`)
- **Community:** `communities` (10 `c/` channels), `community_posts`, `community_comments`, `community_upvotes`
- **Database RPC:** `public.award_user_credits(target_user_id uuid, pts integer, reason_text text, cat text)` (`SECURITY DEFINER`) atomically increments `profiles.credits`, updates `streak_days` and `last_active_date`, and inserts into `credit_transactions`.

---

## 5. Key Shared Components & Logic Modules

- `src/proxy.ts` — Session refresh & role-based route protection (`@supabase/ssr`).
- `src/lib/auth.ts` — `requireRole()` server helper.
- `src/lib/roadmap.ts` — Evaluates 25-question diagnostics into per-sub-skill accuracy, builds ordered Prerequisite Roadmap nodes, and overlays live `verified_badges` / `enrollments` / `submissions` status (`applyLiveRoadmapStatus`).
- `src/lib/matching.ts` — Deterministic tag overlap & URL validation (`validateSubmissionGate`) requiring `>= 50%` tag match before entering `/expert/reviews`.
- `src/lib/credits.ts` — `awardCreditsAndStreak()` calls `award_user_credits` RPC and dispatches `skillsync-profile-updated` so the top bar updates immediately.
- `src/components/portal-shell.tsx` — Fit-to-screen sidebar (`h-screen sticky top-0`), top bar with Candidate-only Streak (`Flame`), Credits (`Coins`), `Earn Credit` interactive dropdown, `Search (⌘K)` (`CommandSearchModal`), live Bell Notifications, and clickable Profile Avatar.
- `src/components/tag-picker.tsx` — Collapsed-by-default expandable picker across 10 categories (100+ `roadmap.sh` tags).
- `src/components/community-hub.tsx` — Shared Reddit-style domain community & live Leaderboard for all 3 roles.

---

## 6. Current Design System (`src/app/globals.css`)

- **Dark Mode (Default — Linear-inspired):** `--bg: #08090A`, `--surface: #101112`, `--surface-elevated: #16181A`, `--border: rgba(255,255,255,0.08)`, `--text: #F7F8F8`, `--text-muted: #8A8F98`, `--accent: #5E6AD2`.
- **Light Mode (Attio-inspired):** `--bg: #FFFFFF`, `--surface: #FAFAFB`, `--border: #E4E7EC`, `--text: #1C1D1F`, `--text-muted: #505967`, `--accent: #266DF0`.
- **Role & Status Semantic Colors:**
  - Expert Validator-created items: **Magenta `#D946EF`**
  - Recruiter-created items: **Gold `#F59E0B`**
  - Verified / Credits: **Emerald `#27A644` / `#10B981`**
  - Daily Streak: **Orange `#F97316`**

---

## 7. Environment Variables & Test Accounts

Required keys (`.env.local` / Vercel):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` *(only for `scripts/seed-users.mjs`)*

Pre-seeded test accounts (password `SkillSync123!`):
- **Candidate:** `candidate@skillsync.test` (fresh candidates: `candidate3@skillsync.test`, `candidate4@skillsync.test`)
- **Expert Validator:** `expert@skillsync.test`
- **Recruiter:** `recruiter@skillsync.test`
