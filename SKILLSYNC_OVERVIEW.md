# SkillSync — Platform Overview & End-to-End Flow

**SkillSync** is a three-portal skill verification and hiring platform connecting **Candidates**, **Expert Validators**, and **Recruiters**.  
Instead of unverified resumes, candidates prove skills through adaptive learning, critical-thinking exams, and real projects reviewed by human experts—unlocking badge-gated jobs.

---

## 1. End-to-End Connection Between All 3 Portals

```mermaid
flowchart LR
    C["Candidate Portal<br/>Learn, Test & Build"] -->|"1. Submits Project<br/>(80% Exam + 50% Tag Gate)"| V["Expert Validator Portal<br/>Review & Verify"]
    V -->|"2. Approves & Issues<br/>Verified Badge + Cert"| C
    V -->|"3. Optional: Refer<br/>Top Candidate"| R["Recruiter Portal<br/>Badge-Gated Hiring"]
    C -->|"4. Applies to<br/>Unlocked Jobs"| R
    R -->|"5. Marks Hired &<br/>Rates Validator Trust"| V
```

---

## 2. Phase-Wise System Working

### Phase 1 — Candidate Onboarding & Diagnostic Screening
1. **Domain Selection:** Candidate picks their target track (e.g., Frontend, Backend, Cybersecurity, UI/UX, AI/Data, DevOps).
2. **25-Question Screening:** Tests foundations, practical workflows, and advanced edge cases.
3. **Live Prerequisite Roadmap:** Generates a stepped flowchart showing **Passed**, **Start Here (Weak Spot)**, and **Next Up** flows.

```mermaid
flowchart TD
    A["Sign Up / Log In"] --> B["Select Target Domain"]
    B --> C["25-Question Diagnostic Screening"]
    C --> D["Live Prerequisite Roadmap"]
    D -->|"Weak Spot Highlighted"| E["Enroll in Flow (Max 6 Active)"]
```

---

### Phase 2 — Candidate Learning, Exams & Project Gate
Inside any Flow, the candidate chooses how to start:
- **Start Fresh:** Step-by-step modules with curated free resources + mixed Easy/Medium/Hard module checks (from a 50-question non-repeating pool with reasoning boxes and green/red post-submit explanations).
- **I Already Know Stuff:** Intermediate-to-Hard placement check to skip mastered basics.

Before a project reaches an Expert Validator, it must pass **two automated quality gates** (filtering out beginner spam):
1. **80% Timed Final Gate:** Shuffled critical-thinking exam (max 30 questions) unlocking the bullet-point Capstone Project brief.
2. **50%+ Canonical Tag & URL Filter:** Valid link (`GitHub` / `Figma` / `Live URL`), written explanation, and ≥50% tag match.

```mermaid
flowchart TD
    E["Open Flow Workspace"] --> F{"Choose Path"}
    F -->|"Beginner"| G["Start Fresh: Modules + Checks"]
    F -->|"Experienced"| H["I Already Know Stuff: Med/Hard Check"]
    G --> I["80% Timed Final Exam"]
    H --> I
    I -->|"Score >= 80%"| J["Detailed Bullet-Point Capstone Brief"]
    I -->|"Score < 80%"| K["Green/Red Review -> Retry Shuffled"]
    J --> L["Submit Project + Tags + Explanation"]
    L -->|"Passes 50% Tag Gate"| M["Enters Validator Queue"]
```

---

### Phase 3 — Expert Validator Portal (Quality & Trust Engine)
Validators never see unvetted beginners—only finalists who cleared both gates.
- **Review Queue:** Sorted by `match_score` descending. Opens a side drawer with submission link, candidate explanation, and tags.
- **3 Review Actions:**
  - **Approve:** Issues a **Verified Badge** + **printable Certificate**, awards Credits, updates the candidate's live roadmap, and unlocks badge-gated jobs.
  - **Request Changes / Reject:** Sends actionable feedback + bell notification so the candidate can revise and resubmit.
- **★ Refer to Recruiter:** Optional 1-click endorsement attaching a referral note to a specific open job, pinning the candidate to the top of the Recruiter's pipeline.
- **Flow & Open Project Builder:** Validators (and Recruiters) can publish custom Flows (with steps, MCQs, and free/paid tiers) and standalone Open Projects.

```mermaid
flowchart TD
    M["Filtered Submission (in_review)"] --> N["Validator Inspects Side Drawer"]
    N --> O{"Decision"}
    O -->|"Approve"| P["Issues Verified Badge + PDF Cert + Credits"]
    O -->|"Changes / Reject"| Q["Notifies Candidate with Feedback"]
    P --> R{"Top Talent?"}
    R -->|"Yes"| S["Refer to Recruiter (Pins to Top)"]
```

---

### Phase 4 — Recruiter Portal (Badge-Gated Hiring)
Recruiters hire strictly from verified proof—never cold-resume spam.
- **Badge-Gated Jobs:** Each job defines `required_badges` and `required_tags`. Only candidates holding those verified badges can apply.
- **Talent Search:** Filter verified candidates by badges, skill tags, or `★ Expert Referred Only`.
- **6-Stage Kanban Pipeline:** `Applied → Shortlisted → Interview → Offered → Hired / Rejected`. Expert-referred candidates are pinned at the top of each column.
- **Closed-Loop Validator Trust:** Moving a candidate to **Hired** prompts a 1-click **Validator Trust Rating** (`Yes / Maybe / No`), directly updating the Validator's Trust Score.
- **Recruiter Privacy:** Recruiter contact details stay strictly hidden from candidates and validators.

```mermaid
flowchart TD
    T["Create Badge-Gated Job"] --> U["Verified Candidates Apply"]
    S["Expert Referrals"] --> V["Kanban Pipeline (Referred Pinned Top)"]
    U --> V
    V --> W["Applied -> Shortlisted -> Interview -> Offered -> Hired"]
    W -->|"On Hired"| X["1-Click Validator Trust Rating"]
    X -->|"Updates Trust Score"| Y["Validator Reputation"]
```

---

## 3. Portal Feature Summary (Quick Reference)

| Portal | Core Purpose | Key Screens |
| :--- | :--- | :--- |
| **Candidate** | Diagnose gaps, learn step-by-step, pass exams, build projects, earn badges & credits | Home Roadmap, My Flow, Browse Flows, Flow Workspace & Final Test, Projects, Open Projects, Credits, Credentials (Certificates), Jobs, Profile |
| **Expert Validator** | Review pre-filtered finalists, issue Verified Badges, refer top talent, author Flows/Projects | Home KPIs & Trust Score, Review Queue, My Flows Builder, Open Projects, Profile |
| **Recruiter** | Post badge-gated jobs, search verified talent, manage Kanban pipeline, rate validator trust | Overview KPIs, Jobs Creator, Kanban Pipeline, Talent Search, Sponsored Flows, Open Challenges, Profile |
