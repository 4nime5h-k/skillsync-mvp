# SkillSync — Homepage Content & Data Reference

> **Purpose:** Complete, exact inventory of every piece of text, navigation link, card, CTA, and explanation currently on the public homepage (`/`), ordered strictly from top to bottom. No styling or CSS details—only the content and what each section communicates.

---

## 1. Top Navigation Bar (`src/components/public-navbar.tsx`)

### Brand
- **Logo + Wordmark:** `SkillSync` → links to `/`

### Center Navigation Links
1. `Why SkillSync` → `/#the-problem`
2. `The 3-Role Loop` → `/#three-roles`
3. `Flows` → `/resources`
4. `FAQ` → `/docs`

### Right Action Controls
- **Theme Toggle:** Switches between Dark and Light mode
- **Login:** `Login` → `/login`
- **Sign up:** `Sign up` → `/signup`

*Mobile drawer repeats the same 4 navigation links plus `Login` and `Sign up`.*

---

## 2. Section 1 — Hero & 3-Step Flow Strip (`src/app/page.tsx`)

### Eyebrow Pill
- `Candidate · Expert Validator · Recruiter`

### Main Headline (`<h1>`)
> **The bridge between being ready and being industry-ready**

### Subheadline
> SkillSync connects structured learning from free resources, human Expert project validation, and badge-gated hiring—so builders prove real capability and recruiters hire without resume noise.

### Primary CTAs
1. **Primary Button:** `Get Started →` (`/signup`)
2. **Secondary Button:** `Login to Portal` (`/login`)

### 3-Step Flow Strip (3 Cards)
| Step | Title | Body Copy | What It Explains |
| :--- | :--- | :--- | :--- |
| **STEP 01** | **Diagnose & Pass the 80% Gate** | Candidates learn from curated free resources and clear a practical MCQ gate before submitting real links. | Candidates cannot spam validators with incomplete work; they must first learn and pass an 80% practical gate. |
| **STEP 02** | **Top 1% Expert Validation** | Deterministic tag filtering removes beginner noise so Experts only review qualified builds and ★ Refer standouts. | Automated tag matching filters out off-topic/incomplete submissions so senior engineers only spend time on qualified builds. |
| **STEP 03** | **Badge-Gated Recruiter Pipeline** | Recruiters see ★ Referred candidates pinned first, sorted by keyword match ratio—never unverified resumes. | Recruiters never have to guess from unverified resumes; candidates apply with verified badges and ranked referrals. |

---

## 3. Section 2 — Why SkillSync Exists / The 3 Core Problems (`#the-problem`)

### Eyebrow
- `Why SkillSync Exists`

### Section Heading (`<h2>`)
> **Fixing all three sides of early-career tech hiring.**

### 3 Problem Cards
1. **1. Learning Judgment**
   - **Copy:** *"Beginners don't lack free tutorials—they lack judgment on what is missing (like Figma, Git, or Cloud) and how to prove they can actually build."*
   - **Meaning:** Explains the "unknown unknowns" problem—students watch tutorials in one area (e.g., HTML/CSS) without realizing adjacent skills (Figma, Git, Cloud) are expected in real roles.

2. **2. Expert Overload**
   - **Copy:** *"Senior engineers want to mentor, not grade 100 incomplete beginner submissions. SkillSync's 80% MCQ gate and tag filter surface only Top 1% finalists."*
   - **Meaning:** Explains why Expert Validators stay engaged—automated gates protect their time so they only review serious, qualified work.

3. **3. Hiring Noise**
   - **Copy:** *"Recruiters drown in identical resumes and shallow MCQ certificates. Badge-gated jobs ensure applicants already hold verified proof."*
   - **Meaning:** Explains how SkillSync replaces resume spam with human-verified project proof and badge-gated job applications.

---

## 4. Section 3 — Three Connected Portals / The 3-Role Loop (`#three-roles`)

### Eyebrow
- `Three Connected Portals`

### Section Heading (`<h2>`)
> **Choose your role and enter the loop.**

### 3 Role Cards
1. **Candidate**
   - **Bullet 1:** `25-question onboarding diagnostic`
   - **Bullet 2:** `Curated free flows + 80% practical MCQ gate`
   - **Bullet 3:** `Verified Badges + public /u/username showcase`
   - **CTA Button:** `Join as Candidate →` (`/signup?role=candidate`)

2. **Expert Validator**
   - **Bullet 1:** `Zero beginner noise via automated pre-filters`
   - **Bullet 2:** `Issue Verified Badges in 1 click`
   - **Bullet 3:** `★ Refer standout builders to Recruiters`
   - **CTA Button:** `Join as Validator →` (`/signup?role=expert`)

3. **Recruiter**
   - **Bullet 1:** `Post badge-gated jobs with required skill tags`
   - **Bullet 2:** `Kanban pipeline with ★ Referred pinned first`
   - **Bullet 3:** `Inspect live proofs & rate Validator quality`
   - **CTA Button:** `Join as Recruiter →` (`/signup?role=recruiter`)

---

## 5. Section 4 — Final Call-to-Action Band

### Heading (`<h2>`)
> **Ready to test the full 3-role workflow?**

### Subtext
> Sign up or log in and switch between Candidate, Validator, and Recruiter anytime from the sidebar.
> *(Note for redesign: role switching is now via separate role logins rather than a sidebar switcher, so this line can be updated during the homepage redesign.)*

### Action Buttons
1. **Secondary Button:** `Login` (`/login`)
2. **Primary Button:** `Sign up →` (`/signup`)

---

## 6. Footer (`src/components/public-footer.tsx`)

### Brand Column
- **Logo:** `SkillSync` (`/`)
- **Tagline:** *"Human-curated learning flows, gap detection, and project-backed verification for CS students and builders."*

### Product Column
- `Expert Flows` → `/#how-it-works`
- `Practice & Validation` → `/#outcomes`
- `Candidate Portal` → `/#hero-preview`
- `For Expert Validators` → `/#for-experts`

### Resources Column
- `Curated Roadmaps` → `/resources`
- `How Verification Works` → `/#how-it-works`
- `Documentation / FAQ` → `/docs`

### Company Column
- `Who It's For` → `/#who-its-for`
- `Apply as Expert` → `/signup?role=expert`
- `For Recruiters` → `/signup?role=recruiter`
- `Sign in` → `/login`

*(Note for redesign: Some footer anchor links `#how-it-works`, `#outcomes`, `#hero-preview`, `#for-experts`, `#who-its-for` point to section IDs from an earlier homepage layout that are not currently present on `src/app/page.tsx`—they should be aligned when designing the new homepage.)*

### Bottom Legal Bar
- Left: `© 2026 SkillSync. Built for real foundations.`
- Right: `v1.0 MVP`
