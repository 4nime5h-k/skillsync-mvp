# SkillSync — Complete Architecture, Flowcharts & Features

**SkillSync** is a three-portal skill verification and hiring platform uniting **Candidates**, **Expert Validators**, and **Recruiters** in a closed-loop merit system.

---

## 1. Master 3-Portal Architecture (End-to-End Loop)

```mermaid
flowchart LR
    C["Candidate Portal: Screen, Learn, Test and Build"] -->|"1. Passes 80% Exam + 4-Check Filter"| V["Expert Validator Portal: Full-Page Review"]
    V -->|"2. Approves -> Issues Badge + Certificate"| C
    V -->|"3. Authors Flows and Open Projects"| C
    R["Recruiter Portal: Badge-Gated Jobs and Kanban"] -->|"4. Posts Open Jobs and Challenges"| C
    C -->|"5. Eligible Candidate Applies with Proof"| R
    R -->|"6. Marks Hired and Rates Validator Trust"| V
```

---

## 2. Detailed Phase-by-Phase Flowcharts & Processes

### Phase A — Account Routing, Domain Selection & Mixed 25-Q Screening (Steps 1–4)

```mermaid
flowchart TD
    S1["Step 1: Supabase Auth Login -> Role Guard (Candidate / Expert / Recruiter)"] --> S2["Step 2: Candidate Selects Primary Domain (target_track)"]
    S2 --> S3["Step 3: 25-Q Mixed Diagnostic (Easy + Medium + Hard Shuffled)"]
    S3 --> S4["Answer + Write Why Option Is Correct + Submit Answer"]
    S4 --> S5["Final Submit -> Score % + Green/Red Explanations"]
    S5 --> S6["Builds Live Prerequisite Roadmap (Passed / Start Here / Next Up)"]
    S6 --> S7["Enroll in Flow (Max 6 Active Slots)"]
    S7 --> S8{"Choose Entry Path"}
    S8 -->|"Beginner"| S9["Start Fresh: Module 1 Sequential"]
    S8 -->|"Experienced"| S10["I Already Know Stuff: Med/Hard Check (>=50% Skips 2, >=80% Skips 3)"]
```

**Process Summary:**
- New candidates have `target_track = null` until they pick a domain.
- All 25 screening questions and their 4 options are randomly mixed so candidates cannot predict `A` or easy-to-hard ordering.
- After **Final Submit**, the system saves sub-skill scores and builds a live prerequisite roadmap.

---

### Phase B — Module Progression, 80% Timed Exam & 4-Check Gate (Steps 5–7)

```mermaid
flowchart TD
    M1["50-Q Non-Repeating Pool (20 Easy, 20 Medium, 10 Hard)"] --> M2["Module Check: Reason Box + Submit Answer + Final Submit"]
    M2 -->|"Score < 60%"| M3["Green/Red Review -> Retry Module"]
    M2 -->|"Score >= 60%"| M4["Writes step_progress + Awards +1 Credit -> Next Module"]
    M4 --> M5["All Modules Done -> Auto-Hides List, Shows Give Final Exam"]
    M5 --> M6["80% Timed Final Exam (Max 30 Shuffled Qs)"]
    M6 -->|"Timeout 00:00 or < 80%"| M7["Locked / Green-Red Review -> Fresh Re-Shuffle"]
    M6 -->|"Score >= 80%"| M8["Awards +25 Credits + Unlocks Bullet-Point Project Brief"]
    M8 --> M9["Submit Project: 4-Check Automated Spam Filter"]
    M9 -->|"Check 1: 80% Exam Passed"| G1["Pass"]
    M9 -->|"Check 2: Strict URL (GitHub/Figma/Live)"| G2["Pass"]
    M9 -->|"Check 3: Explanation > 50 Chars"| G3["Pass"]
    M9 -->|"Check 4: Canonical Tag Match >= 50%"| G4["Pass"]
    G1 & G2 & G3 & G4 --> M10["Saved as in_review (0 Badge Credits Yet) -> Verification in Progress"]
```

**Process Summary:**
- **Homepage 5-Stop Health Bar:** Tracks `Modules -> Final Exam -> Project -> Verified -> Badge`, displaying only the current action (e.g., `Give Final Exam`, `Submit Project`, or `Project in Verification`) while minimizing/auto-hiding finished modules.
- **Zero-Spam Gate:** Wrong link types (e.g., Figma link for a GitHub flow), short explanations (`<= 50` chars), or `< 50%` tag matches are blocked before reaching Validators.
- **Post-Submit Lock:** Once submitted, the empty form hides and shows **Project Submitted · Verification in Progress** with a **Start Another Flow** shortcut.

---

### Phase C — Expert Validator Review & Credential Issuance (Steps 8–9)

```mermaid
flowchart TD
    V1["Validator Queue (/expert/reviews) Sorted by match_score DESC"] --> V2["Click Card -> Opens Full-Page Review in New Tab (/expert/reviews/id)"]
    V2 --> V3["Inspects Live URL, Explanation, Tags & Public Profile (No Referral Clutter)"]
    V3 --> V4{"Validator Decision"}
    V4 -->|"Approve"| V5["Updates submissions = approved + enrollments = completed"]
    V5 --> V6["Issues Verified Badge + Printable Verified Certificate + QR"]
    V6 --> V7["Roadmap Marks Completed, Health Bar Hits 100%, Unlocks Jobs"]
    V4 -->|"Request Changes"| V8["Saves Feedback + Notifies Candidate -> Edit & Resubmit"]
    V4 -->|"Reject"| V9["Saves Feedback + Notifies Candidate -> No Badge Issued"]
```

---

### Phase D — Recruiter Badge-Gated Hiring & Trust Loop (Steps 10–11)

```mermaid
flowchart TD
    R1["Recruiter Creates Badge-Gated Job (required_badges + required_tags + JD)"] --> R2["Eligible Candidates See Apply Unlocked on /candidate/jobs"]
    R2 --> R3["Candidate Applies -> Creates applications Row + Notifies Recruiter"]
    R3 --> R4["6-Stage Kanban Pipeline Sorted by is_referred DESC, match_score DESC"]
    R4 --> R5["Applied -> Shortlisted -> Interview -> Offered -> Hired / Rejected"]
    R5 -->|"Every Stage Move"| R6["Live Bell Notification Sent to Candidate"]
    R5 -->|"Moved to Hired"| R7["1-Click Validator Trust Rating (Yes / Maybe / No)"]
    R7 --> R8["Updates Trust Score KPI & Feedback Feed on /expert"]
```

---

## 3. Core Features & Benefits by Portal

### Candidate Portal (`/candidate`)
- **Key Features:**
  - Mixed 25-question domain diagnostic + live prerequisite roadmap.
  - 50-question non-repeating critical-thinking pool with `"Why is this option correct?"` reasoning boxes.
  - Timed 80% Final Exam + detailed bullet-point Capstone Project briefs.
  - 5-stop Homepage Health Bar (`Modules -> Final Exam -> Project -> Verified -> Badge`) with auto-hiding completed flows.
  - Printable **Verified Certificates** (with Cert ID, QR code, and 2-year renewal tracking for paid flows).
  - Rank Score (`(Verified Badges x 100) + Credits + (Streak Days x 15)`), Open Projects, and Public Portfolio (`/u/[username]`).
- **Benefits:**
  - Eliminates tutorial hell by diagnosing exact weak spots first.
  - Proves real-world execution with human-verified proof rather than unverified resume claims.

### Expert Validator Portal (`/expert`)
- **Key Features:**
  - Pre-filtered review queue (only candidates who cleared the 80% exam + 4-check spam filter).
  - Distraction-free full-page review workspace opening in a new tab.
  - Custom Flow & Open Project builder (highlighted in Magenta for Candidates).
  - Live **Trust Score KPI** driven by real Recruiter hire outcomes.
- **Benefits:**
  - Zero beginner spam—Validators spend time only on serious, qualified builders.
  - Builds verifiable industry reputation tied directly to hiring success.

### Recruiter Portal (`/recruiter`)
- **Key Features:**
  - Badge-gated job creator (`required_badges` + canonical `required_tags` + JD).
  - Verified Talent Search + 6-stage Kanban pipeline sorted by referrals and `match_score`.
  - Recruiter-sponsored Flows & Open Challenges (highlighted in Gold).
  - 1-click Validator Trust Rating on hire + strict Recruiter contact privacy.
- **Benefits:**
  - Replaces cold-resume screening with pre-verified, project-backed candidates.
  - Protects Recruiter inbox/privacy while surfacing the highest-signal talent automatically.
