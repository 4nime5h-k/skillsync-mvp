# SkillSync — Project State Report

Generated directly from the current repository codebase (`main` branch).

---

## 1. Tech Stack & Repo Structure

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, `src/proxy.ts` middleware convention)
- **Language & Runtime:** React `19.3.1`, TypeScript `^5`
- **Styling & Icons:** Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `lucide-react` `^1.94.0`, `Inter` + `JetBrains Mono` (`next/font/google`)
- **Backend & Auth:** Supabase (`@supabase/supabase-js` `^2.109.0`, `@supabase/ssr` `^0.12.7`)
- **State Management:** React `useState` / `useEffect` + React Context (`ThemeProvider` persisted in `localStorage`) + Supabase SSR cookies (`@supabase/ssr`)

```text
├── .env.example
├── .env.local.example
├── next.config.ts
├── package.json
├── scripts/
│   ├── generate-seed.mjs
│   └── seed-users.mjs
├── supabase/
│   ├── schema.sql
│   └── seed.sql
└── src/
    ├── proxy.ts
    ├── app/
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── page.tsx
    │   ├── docs/page.tsx
    │   ├── resources/page.tsx
    │   ├── login/page.tsx
    │   ├── signup/page.tsx
    │   ├── u/[username]/page.tsx
    │   ├── candidate/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   ├── browse/page.tsx
    │   │   ├── credentials/page.tsx
    │   │   ├── flows/page.tsx
    │   │   ├── flows/[id]/page.tsx
    │   │   ├── jobs/page.tsx
    │   │   ├── messages/page.tsx
    │   │   ├── profile/page.tsx
    │   │   ├── projects/page.tsx
    │   │   └── screening/page.tsx
    │   ├── expert/
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   └── [...slug]/page.tsx
    │   └── recruiter/
    │       ├── layout.tsx
    │       ├── page.tsx
    │       └── [...slug]/page.tsx
    ├── components/
    │   ├── activity-heatmap.tsx
    │   ├── logo.tsx
    │   ├── messages-inbox.tsx
    │   ├── onboarding-tour.tsx
    │   ├── phase1-scaffold.tsx
    │   ├── portal-shell.tsx
    │   ├── public-footer.tsx
    │   ├── public-navbar.tsx
    │   ├── roadmap-flowchart.tsx
    │   ├── tag-picker.tsx
    │   ├── theme-provider.tsx
    │   └── theme-toggle.tsx
    └── lib/
        ├── auth.ts
        ├── matching.ts
        ├── roadmap.ts
        ├── types.ts
        └── supabase/
            ├── client.ts
            └── server.ts
```

---

## 2. Database Schema & Seed Data (Supabase)

### Schema (`supabase/schema.sql`)
15 tables with RLS enabled on all tables and `public`/`authenticated`/`anon`/`service_role` schema grants:

1. **`profiles`**: `id` (FK `auth.users`), `email` (unique), `full_name`, `username` (unique), `role` (`'candidate' | 'expert' | 'recruiter'`), `bio`, `avatar_id`, `company_name`, `proof_url`, `domain_tags` (`text[]`), `target_track` (`text`, nullable), `tour_completed` (`boolean`), `created_at`.
   - Synced on signup via `on_auth_user_created` (`handle_new_user()` trigger).
   - RLS: readable by everyone; insert/update own row (`auth.uid() = id`).
2. **`flows`**: `id`, `author_id` (FK `profiles`), `title`, `slug` (unique), `badge_name`, `track`, `sub_skill`, `prerequisite_flow_ids` (`uuid[]`), `description`, `submission_link_type` (`'figma' | 'github' | 'url'`), `required_tags` (`text[]`), `pass_threshold` (default `80`), `status` (`'draft' | 'published'`), `created_at`.
   - RLS: readable by everyone; writable by `auth.uid() is not null`.
3. **`flow_steps`**: `id`, `flow_id` (FK `flows`), `step_order`, `level` (`'beginner' | 'intermediate' | 'advanced'`), `title`, `resource_url`, `resource_label`, `description`.
   - RLS: readable by everyone; writable by `auth.uid() is not null`.
4. **`flow_mcqs`**: `id`, `flow_id` (FK `flows`), `question`, `options_json` (`jsonb`), `correct_answer`.
   - RLS: readable/writable by `auth.uid() is not null`.
5. **`screening_questions`**: `id`, `question`, `options_json` (`jsonb`), `correct_answer`, `category`, `track`, `sub_skill`, `tier` (`'core' | 'limit'`).
   - RLS: readable by `auth.uid() is not null`.
6. **`screening_attempts`**: `id`, `user_id` (FK `profiles`), `track`, `score_pct`, `limit_score_pct`, `assigned_level` (`'beginner' | 'intermediate' | 'advanced'`), `sub_skill_scores` (`jsonb`), `recommended_flow_ids` (`uuid[]`), `roadmap_json` (`jsonb`), `answers_json` (`jsonb`), `created_at`.
   - RLS: readable by `auth.uid() is not null`; insert own (`auth.uid() = user_id`).
7. **`enrollments`**: `id`, `user_id` (FK `profiles`), `flow_id` (FK `flows`), `status` (`'active' | 'archived' | 'completed'`), `placed_level`, `mcq_score_pct`, `mcq_passed`, `created_at` (`unique(user_id, flow_id)`).
   - RLS: `auth.uid() = user_id`.
8. **`step_progress`**: `id`, `user_id` (FK `profiles`), `flow_id` (FK `flows`), `step_id` (FK `flow_steps`), `completed_at` (`unique(user_id, step_id)`).
   - RLS: `auth.uid() = user_id`.
9. **`submissions`**: `id`, `user_id` (FK `profiles`), `flow_id` (FK `flows`), `submission_url`, `explanation`, `tags` (`text[]`), `match_score`, `status` (`'needs_fixes' | 'in_review' | 'changes_requested' | 'approved' | 'rejected'`), `feedback`, `reviewer_id` (FK `profiles`), `is_referred`, `referral_note`, `referred_job_id`, `updated_at` (trigger `touch_updated_at`).
   - RLS: readable if `status = 'approved' or auth.uid() is not null`; insert/update `auth.uid() is not null`.
10. **`verified_badges`**: `id`, `user_id` (FK `profiles`), `flow_id` (FK `flows`), `badge_name`, `issuer_id` (FK `profiles`), `submission_id` (FK `submissions`), `awarded_at` (`unique(user_id, flow_id)`).
    - RLS: readable by everyone; insert `auth.uid() is not null`.
11. **`custom_projects`**: `id`, `user_id` (FK `profiles`), `title`, `project_url`, `description`, `tags` (`text[]`), `created_at`.
    - RLS: readable by everyone; manage own (`auth.uid() = user_id`).
12. **`jobs`**: `id`, `recruiter_id` (FK `profiles`), `title`, `company`, `location`, `employment_type`, `salary_range`, `description`, `required_badges` (`text[]`), `required_tags` (`text[]`), `status` (`'open' | 'closed'`), `created_at`.
    - RLS: readable by everyone; manage `auth.uid() is not null`.
13. **`applications`**: `id`, `job_id` (FK `jobs`), `candidate_id` (FK `profiles`), `stage` (`'applied' | 'shortlisted' | 'interview' | 'offered' | 'hired' | 'rejected'`), `is_referred`, `referral_note`, `match_score`, `private_note`, `validator_trust_rating` (`'yes' | 'maybe' | 'no'`), `updated_at` (`unique(job_id, candidate_id)`).
    - RLS: readable/writable by `auth.uid() is not null`.
14. **`notifications`**: `id`, `user_id` (FK `profiles`), `title`, `body`, `target_url`, `is_read`, `created_at`.
    - RLS: select/update own (`auth.uid() = user_id`); insert `auth.uid() is not null`.
15. **`messages`**: `id`, `sender_id` (FK `profiles`), `recipient_id` (FK `profiles`), `body`, `is_read`, `created_at`.
    - RLS: select own (`sender_id` or `recipient_id`), insert (`auth.uid() = sender_id`), update (`auth.uid() = recipient_id`).

### Seed Data (`supabase/seed.sql` & `scripts/seed-users.mjs`)
- **Test Accounts (`scripts/seed-users.mjs`, password `SkillSync123!`):**
  - `candidate@skillsync.test` (Candidate, `@ankit`)
  - `expert@skillsync.test` (Expert Validator, `@mayalin`)
  - `recruiter@skillsync.test` (Recruiter, `@jordanpatel`, `Northstar Labs`)
  - *(Note: `candidate2@skillsync.test` / `@priya` was also created directly in Supabase during testing, not in `seed-users.mjs`.)*
- **Tracks & Screening Questions (`supabase/seed.sql`):**
  - **10 tracks**, **25 questions per track = 250 questions total** (20 `core` + 5 `limit` per track):
    `Frontend Development`, `Backend Development`, `Full Stack Development`, `Cybersecurity`, `DevOps & Cloud`, `AI & Data Science`, `UI/UX Design`, `Android Development`, `System Design & Architecture`, `Python & Software Development`.
- **Seeded Flows (16 total):**
  1. `UI/UX & Figma` (`UI/UX Verified`, `figma`)
  2. `Web Basics` (`Web Basics Verified`, `github`)
  3. `Cloud & Migration` (`Cloud Ready`, `url`)
  4. `Backend & APIs` (`API Builder`, `github`)
  5. `HTML Foundations` (`HTML Verified`, `github`)
  6. `CSS & Responsive Layouts` (`CSS & Layout Verified`, `github`)
  7. `JavaScript Core & DOM` (`JavaScript Verified`, `github`)
  8. `Git & Developer Workflow` (`Git Workflow Verified`, `github`)
  9. `Cybersecurity Essentials` (`Security Ready`, `url`)
  10. `AI & ML Foundations` (`ML Builder`, `github`)
  11. `Software Engineering & Testing` (`Software Dev Ready`, `github`)
  12. `React & Component Architecture` (`React Verified`, `github`)
  13. `Linux & Networking Fundamentals` (`Linux & Net Verified`, `url`)
  14. `Python & Data Structures` (`Python Core Verified`, `github`)
  15. `Android & Kotlin Foundations` (`Android Ready`, `github`)
  16. `System Design & Scaling` (`Systems Ready`, `url`)
- **Seeded Jobs (4 total, all `Northstar Labs`):**
  1. `Junior Product Designer / UI Engineer` (Requires: `Web Basics Verified`, `UI/UX Verified`)
  2. `Frontend Intern` (Requires: `Web Basics Verified`)
  3. `Junior Cloud Operations Intern` (Requires: `Web Basics Verified`, `Cloud Ready`)
  4. `Junior Backend Developer` (Requires: `Web Basics Verified`, `API Builder`)

---

## 3. All Routes & Pages

### Public & Auth Routes
- `/` (`src/app/page.tsx`): `[DONE]` — Landing page (`"The bridge between being ready and being industry-ready"`, no "Request a Demo" button).
- `/resources` (`src/app/resources/page.tsx`): `[DONE]` — Reads published flows from Supabase (falls back to 4 hardcoded flows if env vars are missing).
- `/docs` (`src/app/docs/page.tsx`): `[DONE]` — Static FAQ & documentation page.
- `/login` (`src/app/login/page.tsx`): `[DONE]` — Supabase email/password sign-in + role-based redirect.
- `/signup` (`src/app/signup/page.tsx`): `[DONE]` — Role-picker signup (`candidate`, `expert`, `recruiter`).
- `/u/[username]` (`src/app/u/[username]/page.tsx`): `[DONE]` — Public showcase querying `profiles`, `verified_badges`, `submissions` (`approved`), and `custom_projects`.

### Candidate Portal (`/candidate`)
- `/candidate` (`src/app/candidate/page.tsx`): `[DONE]` — 4 KPI cards, Resume card, Active Flows (max 3), Weak-Domain Alert, Activity Heatmap, Saved Prerequisite Roadmap, Locked/Unlocked Jobs preview.
- `/candidate/screening` (`src/app/candidate/screening/page.tsx`): `[DONE]` — 10-track selection guard (`target_track`), 25-Q diagnostic (Foundations 1–10, Practical 11–20, Limit-Check 21–25), sub-skill breakdown, Prerequisite Roadmap Flowchart.
- `/candidate/browse` (`src/app/candidate/browse/page.tsx`): `[DONE]` — Lists published flows, enforces max 3 active enrollments.
- `/candidate/flows` (`src/app/candidate/flows/page.tsx`): `[DONE]` — Active/archived enrollments with archive/reactivate toggle.
- `/candidate/flows/[id]` (`src/app/candidate/flows/[id]/page.tsx`): `[DONE]` — Curated free resource steps + step completion + mandatory 80% practical MCQ gate.
- `/candidate/projects` (`src/app/candidate/projects/page.tsx`): `[DONE]` — Gated by `mcq_passed`, TagPicker + 50% keyword/tag filter, instant fix-it errors, edit & resubmit.
- `/candidate/jobs` (`src/app/candidate/jobs/page.tsx`): `[DONE]` — Badge-gated jobs (Locked/Unlocked), Apply Now + application stage tracker + Recruiter notification.
- `/candidate/credentials` (`src/app/candidate/credentials/page.tsx`): `[DONE]` — Earned `verified_badges` + `/u/[username]` link.
- `/candidate/messages` (`src/app/candidate/messages/page.tsx`): `[DONE]` — Live 1-on-1 `MessagesInbox`.
- `/candidate/profile` (`src/app/candidate/profile/page.tsx`): `[DONE]` — Bio, username, preset avatars, CRUD for `custom_projects` with `TagPicker`.

### Expert Validator Portal (`/expert`)
- `/expert` (`src/app/expert/page.tsx`): `[PARTIAL]` — Uses `Phase1Dashboard` (`src/components/phase1-scaffold.tsx`) with static placeholder KPI numbers (`"0"`, `"4"`, `"100%"`).
- `/expert/reviews` (`src/app/expert/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 3" stub.
- `/expert/flows` (`src/app/expert/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 3" stub.
- `/expert/messages` (`src/app/expert/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 3" stub (reusable `MessagesInbox` component already exists).
- `/expert/profile` (`src/app/expert/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 3" stub.

### Recruiter Portal (`/recruiter`)
- `/recruiter` (`src/app/recruiter/page.tsx`): `[PARTIAL]` — Uses `Phase1Dashboard` with static placeholder KPI numbers (`"4"`, `"0"`).
- `/recruiter/jobs` (`src/app/recruiter/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 4" stub.
- `/recruiter/pipeline` (`src/app/recruiter/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 4" stub.
- `/recruiter/talent` (`src/app/recruiter/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 4" stub.
- `/recruiter/messages` (`src/app/recruiter/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 4" stub (reusable `MessagesInbox` component already exists).
- `/recruiter/profile` (`src/app/recruiter/[...slug]/page.tsx`): `[PLACEHOLDER]` — "Coming in Phase 4" stub.

---

## 4. Shared Components & Cross-Portal Mechanics

- **Role Switcher (`src/components/portal-shell.tsx`):** `[DONE]` — Bottom-left sidebar switcher (`Candidate` / `Validator` / `Recruiter`) updates `profiles.role` in Supabase and routes to `/candidate`, `/expert`, or `/recruiter`.
- **Theme Toggle (`src/components/theme-toggle.tsx`, `src/components/theme-provider.tsx`):** `[DONE]` — Dark-mode default (`#08090A`) + Light-mode toggle (`#FFFFFF`), persisted in `localStorage`.
- **Sidebar Navigation (`src/components/portal-shell.tsx`):** `[DONE]` — `240px` collapsible to `64px` with role-specific links for all 3 portals.
- **Unified Expandable Tag Picker (`src/components/tag-picker.tsx`):** `[DONE]` — Collapsed by default, searchable categorized popover (`Frontend`, `Backend`, `UI/UX`, `Cloud`, `Tools`). Wired in `/candidate/projects` and `/candidate/profile`; not yet wired in Expert/Recruiter forms (Phases 3–4).
- **Live Bell Notifications (`src/components/portal-shell.tsx`):** `[DONE]` — Reads `notifications`, marks read on click, and routes to `target_url`. Triggered by Candidate job applications and `MessagesInbox`; Expert/Recruiter triggers pending Phases 3–4.
- **First-Time Onboarding Tour (`src/components/onboarding-tour.tsx`):** `[DONE]` — Auto-shows when `profiles.tour_completed === false`, saves `true` on dismiss, includes **Replay Tour** button in sidebar.
- **Unified Messages Inbox (`src/components/messages-inbox.tsx`):** `[DONE]` — Wired to `messages` + `notifications`. Mounted on `/candidate/messages`; pending mounting on `/expert/messages` and `/recruiter/messages`.
- **Public Profile (`/u/[username]`):** `[DONE]` — Live Supabase query for `profiles`, `verified_badges`, approved `submissions`, and `custom_projects`.

---

## 5. Screening & Matching Logic

- **Track Selection (`src/app/candidate/screening/page.tsx`):** Checks `profiles.target_track`. If `null` (or when **Change Track** is clicked), renders all 10 tracks from `TRACK_OPTIONS` in `src/lib/types.ts`, saves `target_track` to `profiles` on confirmation, and queries `screening_questions` by `.eq("track", track).order("id")`.
- **25-Question Bank (`supabase/seed.sql`):** Verified exact count of **250 rows** (`10` tracks × `25` questions each). Rendered in 3 parts: Part 1 (`0..10` Foundations), Part 2 (`10..20` Practical Core), Part 3 (`20..25` Limit-Check).
- **Sub-Skill Scoring & Prerequisite Roadmap (`src/lib/roadmap.ts`):**
  - Calculates `overallScorePct`, `limitScorePct`, `assignedLevel` (`0–40%` beginner, `41–75%` intermediate, `76–100%` advanced), and per-`sub_skill` accuracy (`subSkillScores`).
  - Topologically sorts published `flows` by `prerequisite_flow_ids`, filters to track/sub-skill flows + dependent flows (guaranteeing zero dead flow IDs), and orders nodes by priority: `gap` (`<60%`, **Gap Detected — Start Here**) → `revision` (`60–79%` or strong skill with unmet prereq gap) → `next_up` → `passed` (`>=80%`).
- **80% Practical MCQ Gate (`src/app/candidate/flows/[id]/page.tsx`):** Scores `flow_mcqs` for the flow; `pct >= pass_threshold` (default `80`) sets `enrollments.mcq_passed = true` and unlocks `/candidate/projects`.
- **Keyword/Tag Matching Engine (`src/lib/matching.ts`):**
  - `evaluateTagMatch`: case-insensitive match against `required_tags`, returns `0–100` `score`, `matchedTags`, `missingTags`.
  - `validateSubmissionGate`: requires `isValidHttpUrl(url)`, `explanation.trim().length >= 20`, and `matchScore >= 50` before inserting `submissions` with `status = 'in_review'`.

---

## 6. Known Bugs, Gaps & Technical Debt

1. **Expert & Recruiter Portals Not Built Yet:** `/expert` and `/recruiter` home pages render `Phase1Dashboard` with static KPI strings, and all their sub-routes render `[...slug]/page.tsx` placeholders.
2. **Permissive MVP RLS Policies (`supabase/schema.sql`):** Policies on `flows`, `flow_steps`, `flow_mcqs`, `submissions`, `verified_badges`, `jobs`, and `applications` check `auth.uid() is not null` rather than strict role checks (`profiles.role`), which enables seamless Role Switcher testing but should be tightened before production launch.
3. **Hardcoded Fallback Array (`src/app/resources/page.tsx`):** Contains a 4-item `FALLBACK_FLOWS` array used only if Supabase env vars are not configured.
4. **`Cmd+K` Hint (`src/components/portal-shell.tsx`):** Top-bar `Cmd+K` badge is decorative only (no command palette modal implemented).
5. **Question Part Slicing (`src/app/candidate/screening/page.tsx`):** Splits `questions` by array index (`slice(0, 10)`, `slice(10, 20)`, `slice(20)`) assuming `.order("id")` returns `0001..0025` in order.
6. **`candidate2@skillsync.test` Not in `scripts/seed-users.mjs`:** Only the 3 primary test accounts are in `seed-users.mjs`.
7. **Legacy `scripts/generate-seed.mjs`:** Left in `scripts/` as a generator utility; `supabase/seed.sql` is the checked-in output.

---

## 7. Exact Next Steps Needed for Phases 3 & 4

### Phase 3 — Expert Validator Portal
- Replace `src/app/expert/page.tsx` static KPIs with live Supabase counts (`in_review` queue count, published flows, approved count) and value splash.
- Replace `src/app/expert/[...slug]/page.tsx` with real routes:
  - `/expert/reviews`: Top 1% queue (only `in_review` / `changes_requested` submissions, sorted by `match_score`), Approve (issues `verified_badges` + notifies Candidate + unlocks **★ Refer to Recruiter**), Request Changes / Reject (with feedback + notification).
  - `/expert/flows`: Create/edit flows, steps, 80% MCQs, `submission_link_type`, and `required_tags` via `TagPicker`.
  - `/expert/messages`: Mount `<MessagesInbox />`.
  - `/expert/profile`: Edit Expert bio, company, proof URL, domain tags (`TagPicker`), and avatar.

### Phase 4 — Recruiter Portal
- Replace `src/app/recruiter/page.tsx` static KPIs with live Supabase counts (`open` jobs, matched applicants, `★` referrals, shortlisted).
- Replace `src/app/recruiter/[...slug]/page.tsx` with real routes:
  - `/recruiter/jobs`: Create/manage badge-gated jobs with `required_badges` and `TagPicker` for `required_tags`.
  - `/recruiter/pipeline`: Kanban board (`Applied → Shortlisted → Interview → Offered → Hired / Rejected`) pinned by `is_referred` then `match_score`, right-side slide-over drawer (`/u/[username]` link, private notes, stage move + Candidate notification, and 1-click Validator Trust Rating on `Hired`).
  - `/recruiter/talent`: Filter verified candidates by badges, `TagPicker`, and `★ Referred` status.
  - `/recruiter/messages`: Mount `<MessagesInbox />`.
  - `/recruiter/profile`: Edit company details + Replay Tour trigger.
