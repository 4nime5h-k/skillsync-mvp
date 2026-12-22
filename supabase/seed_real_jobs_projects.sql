-- ============================================================================
-- SkillSync: Real Industry Jobs & Hackathon Take-Home Open Projects Seed
-- Keeps ALL existing flows, flow_steps, flow_mcqs, and screening_questions intact!
-- Empties out old dummy jobs & open_projects and replaces them with real-world roles & challenges.
-- ============================================================================

-- 1. Ensure new columns exist (safe if already applied)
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

alter table public.applications
  add column if not exists candidate_tags text[] not null default '{}',
  add column if not exists cover_note text not null default '';

-- 2. Empty out old dummy jobs & open projects
delete from public.applications;
delete from public.jobs;
delete from public.open_project_submissions;
delete from public.open_projects;

-- 3. Seed 8 REAL Industry Jobs (aligned to SkillSync Verified Badges + Hidden Evaluation Tags)
insert into public.jobs (id, recruiter_id, title, company, location, employment_type, salary_range, description, required_badges, required_tags, hidden_tags, shortlist_limit, apply_url, status)
values
(
  '60000000-0000-0000-0000-000000000101',
  null,
  'Product Designer (UI/UX & Design Systems)',
  'Linearity Studio',
  'Remote (Global)',
  'Full-Time',
  '$95k – $130k',
  E'About the Role:\nOwn end-to-end product design across our developer workflow suite—translating complex multi-step data views into crisp, accessible Figma prototypes.\n\nResponsibilities:\n• Architect reusable Figma component libraries using Auto-Layout, Variables, and light/dark semantic tokens.\n• Partner with Frontend Engineers to audit WCAG AA contrast, focus rings, and responsive 375px–1440px breakpoints.\n• Run rapid usability critiques and ship interactive prototypes for customer validation.\n\nRequirements:\n• Proven portfolio with Auto-Layout systems, component variants, and state coverage (empty, loading, error).',
  array['UI/UX Verified'],
  array['Figma', 'Auto-Layout', 'Design System', 'UI/UX', 'Wireframing'],
  array['Figma', 'FigJam', 'Design System', 'Auto-Layout', 'WCAG', 'Tokens', 'Prototyping', 'Dribbble', 'UI8', 'Accessibility'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000102',
  null,
  'Frontend Product Engineer (React & Next.js)',
  'Northstar Labs',
  'Remote (US / EU / India)',
  'Full-Time',
  '$110k – $145k',
  E'About the Role:\nBuild high-craft, keyboard-first web interfaces in Next.js App Router, React, and TypeScript.\n\nResponsibilities:\n• Translate Figma specs into responsive, accessible React components with zero layout shift (CLS).\n• Optimize Core Web Vitals, SSR/RSC data fetching, and client-side state synchronization.\n• Implement debounced search, AbortController request cancellation, and clean error boundaries.\n\nRequirements:\n• Strong TypeScript, React, Next.js App Router, Tailwind CSS, and Git workflow.',
  array['JavaScript Verified', 'CSS & Layout Verified'],
  array['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'JavaScript'],
  array['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'App Router', 'SSR', 'AbortController', 'Core Web Vitals', 'Accessibility', 'Git'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000103',
  null,
  'Full Stack Software Engineer (Next.js + Postgres)',
  'ScaleGrid Systems',
  'Hybrid / Bengaluru & Remote',
  'Full-Time',
  '$85k – $125k',
  E'About the Role:\nOwn full vertical slices from PostgreSQL schema & Row Level Security (RLS) up to TypeScript APIs and React UI.\n\nResponsibilities:\n• Design normalized PostgreSQL tables, indexes, and idempotent migrations.\n• Build authenticated REST/Server Action endpoints with Zod validation and rate limiting.\n• Ship resilient frontend workflows with optimistic updates and clear loading/error states.\n\nRequirements:\n• Production fluency in TypeScript, Next.js, PostgreSQL, and API security.',
  array['API Builder'],
  array['TypeScript', 'Next.js', 'PostgreSQL', 'REST API', 'Auth'],
  array['PostgreSQL', 'SQL', 'RLS', 'Next.js', 'TypeScript', 'REST API', 'Zod', 'Indexing', 'Transactions', 'Supabase'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000104',
  null,
  'Application Security Engineer (AppSec & Zero-Trust)',
  'Aegis Cloud Defense',
  'Remote',
  'Full-Time',
  '$125k – $165k',
  E'About the Role:\nHarden multi-tenant APIs, cloud workloads, and authentication boundaries against OWASP Top 10 threats.\n\nResponsibilities:\n• Perform threat modeling and code audits for IDOR, SSRF, XSS, and broken JWT verification.\n• Enforce strict Content-Security-Policy, HttpOnly cookie sessions, and least-privilege IAM/RLS policies.\n• Build automated security regression checks into GitHub Actions CI.\n\nRequirements:\n• Hands-on OWASP remediation, Linux/networking fundamentals, and API defense.',
  array['Security Ready'],
  array['OWASP', 'AppSec', 'Authentication', 'Linux', 'Networking'],
  array['OWASP', 'SSRF', 'IDOR', 'XSS', 'JWT', 'CSP', 'RLS', 'Least Privilege', 'Threat Modeling', 'Zero Trust'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000105',
  null,
  'Cloud & DevOps Platform Engineer (Docker / K8s)',
  'OrbitInfra',
  'Remote (EU / Global)',
  'Full-Time',
  '$115k – $150k',
  E'About the Role:\nAutomate multi-stage container builds, Kubernetes rollouts, and OpenTelemetry observability.\n\nResponsibilities:\n• Author lean non-root Dockerfiles, Helm/Kustomize manifests, and liveness/readiness probes.\n• Maintain GitHub Actions CI/CD pipelines with automated rollbacks and zero-downtime deployments.\n• Instrument Prometheus metrics and distributed tracing across microservices.\n\nRequirements:\n• Docker, Kubernetes, Linux, CI/CD, and cloud networking.',
  array['Cloud Ready'],
  array['Docker', 'Kubernetes', 'CI/CD', 'Linux', 'AWS'],
  array['Docker', 'Kubernetes', 'GitOps', 'CI/CD', 'Prometheus', 'OpenTelemetry', 'Linux', 'Readiness Probe', 'Helm', 'AWS'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000106',
  null,
  'AI / LLM Systems Engineer (RAG & Evaluations)',
  'VectorPulse AI',
  'Remote',
  'Full-Time',
  '$130k – $175k',
  E'About the Role:\nBuild grounded retrieval-augmented generation (RAG) pipelines and automated evaluation harnesses.\n\nResponsibilities:\n• Design hybrid vector + BM25 search pipelines with pgvector and metadata filtering.\n• Implement citation grounding, confidence fallbacks, and structured JSON outputs.\n• Build golden-dataset evaluation suites to catch prompt and retrieval regressions before deploy.\n\nRequirements:\n• Python/TypeScript, vector search, embeddings, and LLM evaluation metrics.',
  array['ML Builder'],
  array['RAG', 'LLM', 'Python', 'Embeddings', 'Evaluation'],
  array['RAG', 'Hybrid Search', 'BM25', 'pgvector', 'Embeddings', 'Evals', 'Golden Dataset', 'Python', 'Citations', 'Latency'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000107',
  null,
  'Frontend UI Engineer Intern (HTML/CSS/JS)',
  'PixelForge Labs',
  'Remote',
  'Internship',
  '$28/hr – $35/hr',
  E'About the Role:\nPaid 12-week engineering internship translating accessible wireframes into fast, responsive web interfaces.\n\nResponsibilities:\n• Build semantic HTML5 landmarks, Flexbox/Grid layouts, and interactive DOM components.\n• Ensure keyboard accessibility and mobile responsiveness across 375px–1440px screens.\n\nRequirements:\n• Verified HTML & CSS Foundations, clean Git commits, and live deployed portfolio.',
  array['HTML Verified', 'CSS & Layout Verified'],
  array['HTML', 'CSS', 'JavaScript', 'Responsive UI', 'Accessibility'],
  array['HTML', 'Semantic HTML', 'CSS Grid', 'Flexbox', 'Responsive UI', 'DOM', 'Accessibility', 'Git'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
),
(
  '60000000-0000-0000-0000-000000000108',
  null,
  'Android Mobile Engineer (Kotlin & Jetpack Compose)',
  'PocketFlow Apps',
  'Remote / Hybrid',
  'Full-Time',
  '$95k – $135k',
  E'About the Role:\nBuild offline-first mobile experiences in Kotlin, Jetpack Compose, and Room.\n\nResponsibilities:\n• Architect unidirectional state flows (UDF) with ViewModel and StateFlow.\n• Implement Room local caching with WorkManager background sync.\n\nRequirements:\n• Kotlin, Jetpack Compose, Android lifecycle, and REST API integration.',
  array['Android Ready'],
  array['Kotlin', 'Android', 'Jetpack Compose', 'Room', 'REST API'],
  array['Kotlin', 'Jetpack Compose', 'Room', 'WorkManager', 'ViewModel', 'StateFlow', 'Offline-First', 'Android'],
  50,
  'https://skillsync-home.vercel.app/candidate/jobs',
  'open'
);

-- 4. Seed 8 REAL Company Take-Home / Hackathon Open Projects (with Submission Templates & Hidden Tags)
insert into public.open_projects (id, author_id, is_expert_designed, is_recruiter_designed, is_hackathon, hire_reward, shortlist_limit, title, slug, track, level, description, build_guide, submission_template, tags, hidden_tags, credits_reward, resource_url)
values
(
  '70000000-0000-0000-0000-000000000101',
  null,
  false,
  true,
  true,
  'Top 50 Filtered -> 20 Shortlisted -> 5 Interviews -> 1 Frontend Hire',
  50,
  'Linearity Take-Home: Accessible Multi-Filter Command Table',
  'linearity-command-table-hackathon',
  'Frontend Development',
  'advanced',
  'Real company machine-coding sprint: build a 1,000-row searchable, multi-filterable issue/candidate table with keyboard shortcuts (⌘K), URL-synced filter state, debounced search, and zero layout shift.',
  array[
    '1. Initialize Next.js + TypeScript + Tailwind CSS with strict light/dark semantic tokens',
    '2. Implement debounced search + AbortController-safe filtering + URL query persistence',
    '3. Add keyboard navigation (ArrowUp/Down, Enter) and accessible empty/loading states',
    '4. Deploy live on Vercel and submit GitHub repo + Live URL'
  ],
  array[
    'State Management & URL Sync Architecture',
    'Performance Optimization (Debouncing / Virtualization / Memoization)',
    'Accessibility & Keyboard Navigation Details',
    'Trade-offs & What You Would Improve With More Time'
  ],
  array['React', 'Next.js', 'TypeScript', 'Tailwind CSS', 'Accessibility'],
  array['React', 'Next.js', 'TypeScript', 'Debounce', 'AbortController', 'Keyboard Navigation', 'URL State', 'Accessibility', 'CLS', 'Memoization'],
  150,
  'https://vercel.com/templates/next.js'
),
(
  '70000000-0000-0000-0000-000000000102',
  null,
  false,
  true,
  true,
  'Top 50 Filtered -> 15 Shortlisted -> 4 Interviews -> 1 Designer Hire',
  50,
  'Design System Sprint: Dual-Theme Fintech Onboarding in Figma',
  'fintech-dual-theme-onboarding-figma',
  'UX Design',
  'advanced',
  'Company product design challenge: design a 4-step KYC & bank-link onboarding flow in Figma with complete semantic Light/Dark variables, Auto-Layout components, and WCAG AA error/empty states.',
  array[
    '1. Create Figma Variables for Surface, Text, Border, and Semantic Status (Light + Dark modes)',
    '2. Build reusable Button, Input (Default/Focus/Error), and Stepper Components with Variants',
    '3. Design Desktop (1440px) and Mobile (375px) frames including edge/error states',
    '4. Wire an interactive Prototype and share public Inspect link'
  ],
  array[
    'Token Naming & Light/Dark Variable Strategy',
    'Accessibility & WCAG AA Contrast Audit',
    'Error Recovery & Edge-Case UX Decisions',
    'Handoff Readiness for Engineers'
  ],
  array['Figma', 'Design System', 'Auto-Layout', 'UI/UX', 'Accessibility'],
  array['Figma', 'Figma Variables', 'Auto-Layout', 'Design System', 'WCAG', 'Tokens', 'Prototyping', 'FigJam', 'Components', 'Variants'],
  140,
  'https://www.figma.com/best-practices/'
),
(
  '70000000-0000-0000-0000-000000000103',
  null,
  false,
  true,
  true,
  'Top 50 Filtered -> 20 Shortlisted -> 5 Interviews -> 2 Backend Hires',
  50,
  'ScaleGrid Take-Home: Idempotent Rate-Limited Webhook Service',
  'scalegrid-idempotent-webhook-api',
  'Backend Development',
  'advanced',
  'Production backend take-home: build an API service that ingests payment/credit webhooks with HMAC signature verification, database-enforced idempotency keys, sliding-window rate limiting, and dead-letter retry.',
  array[
    '1. Design PostgreSQL schema with UNIQUE(event_id) idempotency lock inside a transaction',
    '2. Verify HMAC webhook signatures and enforce sliding-window rate limiting',
    '3. Add Dead-Letter Queue (DLQ) table for failed deliveries with replay endpoint',
    '4. Include integration tests proving duplicate webhooks never double-credit'
  ],
  array[
    'Idempotency & Concurrency Control Design',
    'Rate-Limiting Algorithm Choice (Sliding Window / Token Bucket)',
    'Database Schema & Indexing Trade-offs',
    'How You Tested Duplicate/Failure Edge Cases'
  ],
  array['PostgreSQL', 'REST API', 'TypeScript', 'Rate Limiting', 'Backend'],
  array['Idempotency', 'PostgreSQL', 'Transaction', 'HMAC', 'Rate Limiting', 'Sliding Window', 'DLQ', 'Indexing', 'REST API', 'Concurrency'],
  160,
  'https://www.postgresql.org/docs/current/'
),
(
  '70000000-0000-0000-0000-000000000104',
  null,
  false,
  true,
  true,
  'Top 30 Filtered -> 10 Shortlisted -> 3 Interviews -> 1 AppSec Hire',
  30,
  'Aegis Security Challenge: Hardened Multi-Tenant Auth & SSRF Guard',
  'aegis-zero-trust-ssrf-guard',
  'Cybersecurity',
  'advanced',
  'AppSec hiring challenge: build a multi-tenant link-preview & auth microservice that blocks IDOR, SSRF (169.254.169.254 & private IP ranges), JWT alg=none confusion, and XSS, backed by a Threat Model.',
  array[
    '1. Implement strict tenant isolation (RLS or scoped ownership checks on every query)',
    '2. Build a DNS-resolving SSRF guard blocking private/loopback/link-local CIDRs',
    '3. Pin JWT verification algorithms and enforce HttpOnly + SameSite cookies',
    '4. Document 5 OWASP attack vectors and automated negative tests in THREAT_MODEL.md'
  ],
  array[
    'Threat Model & Top 3 Mitigated Attack Vectors',
    'SSRF & DNS Rebinding Prevention Approach',
    'Tenant Isolation & Authorization Enforcement',
    'Reproducible Negative Test Proof'
  ],
  array['OWASP', 'AppSec', 'Security', 'Authentication', 'API'],
  array['SSRF', 'IDOR', 'OWASP', 'JWT', 'CSP', 'RLS', 'Least Privilege', 'Threat Modeling', 'HttpOnly', 'DNS'],
  160,
  'https://owasp.org/www-project-top-ten/'
),
(
  '70000000-0000-0000-0000-000000000105',
  null,
  false,
  true,
  true,
  'Top 40 Filtered -> 15 Shortlisted -> 4 Interviews -> 1 AI Engineer Hire',
  40,
  'VectorPulse Hackathon: Hybrid RAG + Golden Eval Benchmark',
  'vectorpulse-hybrid-rag-eval',
  'AI & Data Science',
  'advanced',
  'AI Engineering sprint: build a document Q&A pipeline combining dense vector search + sparse BM25 keyword search (Reciprocal Rank Fusion) with inline citations and an automated 15-question golden evaluation script.',
  array[
    '1. Chunk technical docs cleanly with source/section metadata',
    '2. Implement hybrid retrieval (vector similarity + BM25/tsvector fusion)',
    '3. Return grounded answers with citations and explicit "Not found" fallback',
    '4. Run a reproducible golden-dataset evaluation script reporting precision & latency'
  ],
  array[
    'Chunking & Metadata Strategy',
    'Why Hybrid Search Beats Pure Vector Here',
    'Golden Evaluation Metrics & Failure Modes',
    'Latency & Hallucination Guardrails'
  ],
  array['RAG', 'Python', 'Embeddings', 'Evaluation', 'LLM'],
  array['RAG', 'Hybrid Search', 'BM25', 'RRF', 'pgvector', 'Embeddings', 'Golden Dataset', 'Citations', 'Chunking', 'Python'],
  150,
  'https://github.com/pgvector/pgvector'
),
(
  '70000000-0000-0000-0000-000000000106',
  null,
  true,
  false,
  false,
  'Verified Portfolio Project · +90 Credits',
  50,
  'OrbitInfra Lab: Multi-Stage Docker + K8s Readiness & Metrics',
  'orbitinfra-docker-k8s-observability',
  'DevOps & Cloud',
  'advanced',
  'Containerize a Node/Python API with a non-root multi-stage Dockerfile, Kubernetes Deployment/Service with /healthz & /readyz probes, resource limits, and Prometheus /metrics endpoint.',
  array[
    '1. Write a lean multi-stage Dockerfile running as a non-root user',
    '2. Add distinct /healthz (liveness) and /readyz (DB/dependency readiness) routes',
    '3. Create Kubernetes Deployment + HPA manifests + GitHub Actions CI build',
    '4. Document rollback procedure and Prometheus metric scraping'
  ],
  array[
    'Container Size & Non-Root Security Choices',
    'Liveness vs Readiness Probe Separation',
    'CI/CD & Rollback Strategy'
  ],
  array['Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Observability'],
  array['Docker', 'Multi-Stage', 'Kubernetes', 'Readiness Probe', 'Liveness', 'Prometheus', 'HPA', 'CI/CD', 'Non-Root'],
  90,
  'https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/'
),
(
  '70000000-0000-0000-0000-000000000107',
  null,
  true,
  false,
  false,
  'Verified Portfolio Project · +75 Credits',
  50,
  'SQL EXPLAIN Visualizer & Slow Query Optimizer',
  'sql-explain-visualizer-postgres',
  'Backend Development',
  'basic',
  'Build an interactive web tool that parses PostgreSQL EXPLAIN ANALYZE JSON plans, highlights sequential scans & high-cost nodes, and suggests concrete B-tree or composite indexes.',
  array[
    '1. Parse EXPLAIN (ANALYZE, FORMAT JSON) output into a visual node tree',
    '2. Flag Seq Scans, Hash Joins, and rows removed by filter',
    '3. Recommend exact CREATE INDEX statements with rationale',
    '4. Deploy live on Vercel with sample slow-query presets'
  ],
  array[
    'How You Parse & Score Query Plan Nodes',
    'Index Recommendation Rules Used',
    'Frontend Visualization Decisions'
  ],
  array['PostgreSQL', 'SQL', 'TypeScript', 'Indexing', 'React'],
  array['PostgreSQL', 'EXPLAIN ANALYZE', 'Indexing', 'B-Tree', 'Seq Scan', 'TypeScript', 'React', 'SQL'],
  75,
  'https://www.postgresql.org/docs/current/using-explain.html'
),
(
  '70000000-0000-0000-0000-000000000108',
  null,
  true,
  false,
  false,
  'Verified Portfolio Project · +70 Credits',
  50,
  'Offline-First Notes & Sync App (Android / Kotlin)',
  'offline-notes-kotlin-compose',
  'Android Development',
  'basic',
  'Build an offline-first Android notes app in Kotlin + Jetpack Compose with Room local persistence, search filtering, and WorkManager background sync.',
  array[
    '1. Implement Room database + DAO + Repository pattern',
    '2. Build reactive UI in Jetpack Compose with StateFlow',
    '3. Add WorkManager background sync when network returns',
    '4. Push clean GitHub repo with APK/demo GIF in README'
  ],
  array[
    'Offline Sync & Conflict Handling Strategy',
    'Compose State & ViewModel Architecture',
    'Edge Cases Tested'
  ],
  array['Kotlin', 'Android', 'Jetpack Compose', 'Room', 'WorkManager'],
  array['Kotlin', 'Jetpack Compose', 'Room', 'WorkManager', 'StateFlow', 'Offline-First', 'Android'],
  70,
  'https://developer.android.com/topic/architecture'
);
