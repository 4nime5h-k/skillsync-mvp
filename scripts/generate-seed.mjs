// Generates supabase/seed.sql:
// - Non-destructive schema upgrades (credits, level_tier, next_flow_ids, is_expert_designed, is_paid, step_mcqs, open_projects)
// - 24 deep roadmap.sh-aligned flows (including Level 2 progressions & Expert-designed Magenta flows)
// - Per-step 5-MCQ checks + Hard 80% Final Gate MCQs
// - 38 tracks x 25 diagnostic questions = 950 screening questions
// - 18 Open Projects (roadmap.sh/projects inspired, credit-bearing)
// - 12 Badge-Gated Jobs
import fs from "node:fs";

const esc = (s) => String(s).replace(/'/g, "''");
const jsonSql = (arr) => `'${esc(JSON.stringify(arr))}'::jsonb`;
const uuidArrSql = (arr) =>
  arr.length ? `array[${arr.map((p) => `'${p}'::uuid`).join(", ")}]` : `'{}'::uuid[]`;
const textArrSql = (arr) =>
  arr.length ? `array[${arr.map((t) => `'${esc(t)}'`).join(", ")}]` : `'{}'::text[]`;

const FLOWS = [
  // Preserved Core 4 + Level 2 & Deep Specializations (24 total)
  { id: "20000000-0000-0000-0000-000000000001", title: "UI/UX & Figma", slug: "ui-ux-figma", badge: "UI/UX Verified", track: "UX Design", sub_skill: "UI/UX & Figma", prereqs: [], next: ["20000000-0000-0000-0000-000000000021", "20000000-0000-0000-0000-000000000012"], tier: 1, expert: true, paid: false, price: 0, desc: "Master visual hierarchy, auto-layout frames, wireframing, and design systems using free industry guides and Figma.", link: "figma", tags: ["Figma", "Auto-Layout", "Wireframing", "Design System"] },
  { id: "20000000-0000-0000-0000-000000000002", title: "Web Basics", slug: "web-basics", badge: "Web Basics Verified", track: "Frontend Development", sub_skill: "Responsive UI", prereqs: [], next: ["20000000-0000-0000-0000-000000000012", "20000000-0000-0000-0000-000000000001"], tier: 1, expert: false, paid: false, price: 0, desc: "Build rock-solid semantic HTML, responsive CSS layouts, and modern JavaScript fundamentals.", link: "github", tags: ["HTML/CSS", "JavaScript", "Responsive UI"] },
  { id: "20000000-0000-0000-0000-000000000003", title: "Cloud & Migration", slug: "cloud-migration", badge: "Cloud Ready", track: "DevOps & Cloud", sub_skill: "Cloud & AWS", prereqs: ["20000000-0000-0000-0000-000000000013", "20000000-0000-0000-0000-000000000008"], next: ["20000000-0000-0000-0000-000000000018", "20000000-0000-0000-0000-000000000022"], tier: 1, expert: false, paid: false, price: 0, desc: "Learn AWS S3, Azure migration patterns, and containerized deployments beyond localhost.", link: "url", tags: ["AWS S3", "Azure", "Migration", "Docker"] },
  { id: "20000000-0000-0000-0000-000000000004", title: "Backend & APIs", slug: "backend-apis", badge: "API Builder", track: "Backend Development", sub_skill: "Backend & APIs", prereqs: ["20000000-0000-0000-0000-000000000007"], next: ["20000000-0000-0000-0000-000000000017", "20000000-0000-0000-0000-000000000016"], tier: 1, expert: false, paid: false, price: 0, desc: "Design REST APIs, relational PostgreSQL schemas, and secure authentication workflows.", link: "github", tags: ["REST API", "PostgreSQL", "Auth"] },
  { id: "20000000-0000-0000-0000-000000000005", title: "HTML Foundations", slug: "html-foundations", badge: "HTML Verified", track: "Frontend Development", sub_skill: "HTML", prereqs: [], next: ["20000000-0000-0000-0000-000000000006"], tier: 1, expert: false, paid: false, price: 0, desc: "Master semantic landmarks, accessible forms, ARIA attributes, and clean document structure.", link: "github", tags: ["HTML/CSS", "Responsive UI", "Web Accessibility"] },
  { id: "20000000-0000-0000-0000-000000000006", title: "CSS & Responsive Layouts", slug: "css-responsive-layouts", badge: "CSS & Layout Verified", track: "Frontend Development", sub_skill: "CSS", prereqs: ["20000000-0000-0000-0000-000000000005"], next: ["20000000-0000-0000-0000-000000000007"], tier: 1, expert: false, paid: false, price: 0, desc: "Master box-sizing, Flexbox, CSS Grid, media queries, and mobile-first spacing systems.", link: "github", tags: ["HTML/CSS", "Responsive UI", "Tailwind CSS"] },
  { id: "20000000-0000-0000-0000-000000000007", title: "JavaScript Core & DOM", slug: "javascript-core-dom", badge: "JavaScript Verified", track: "Frontend Development", sub_skill: "JavaScript", prereqs: ["20000000-0000-0000-0000-000000000005", "20000000-0000-0000-0000-000000000006"], next: ["20000000-0000-0000-0000-000000000012", "20000000-0000-0000-0000-000000000004"], tier: 1, expert: false, paid: false, price: 0, desc: "Understand closures, async/await, fetch error handling, event delegation, and DOM manipulation.", link: "github", tags: ["JavaScript", "TypeScript"] },
  { id: "20000000-0000-0000-0000-000000000008", title: "Git & Developer Workflow", slug: "git-developer-workflow", badge: "Git Workflow Verified", track: "Frontend Development", sub_skill: "Git & Tooling", prereqs: [], next: ["20000000-0000-0000-0000-000000000018"], tier: 1, expert: false, paid: false, price: 0, desc: "Learn branching, pull requests, resolving merge conflicts, and keeping secrets out of Git.", link: "github", tags: ["Git", "GitHub", "CI/CD"] },
  { id: "20000000-0000-0000-0000-000000000009", title: "Cybersecurity Essentials", slug: "cybersecurity-essentials", badge: "Security Ready", track: "Cybersecurity", sub_skill: "Security & CIA", prereqs: ["20000000-0000-0000-0000-000000000013"], next: ["20000000-0000-0000-0000-000000000019"], tier: 1, expert: false, paid: false, price: 0, desc: "Learn CIA triad, authentication vs authorization, OWASP Top 10, and secure coding defenses.", link: "url", tags: ["Auth", "OWASP Top 10", "CIA Triad"] },
  { id: "20000000-0000-0000-0000-000000000010", title: "AI & ML Foundations", slug: "ai-ml-foundations", badge: "ML Builder", track: "AI & Data Scientist", sub_skill: "ML & Data", prereqs: ["20000000-0000-0000-0000-000000000014"], next: ["20000000-0000-0000-0000-000000000023"], tier: 1, expert: false, paid: false, price: 0, desc: "Build clean Pandas data pipelines, avoid train/test leakage, and evaluate classification metrics.", link: "github", tags: ["Pandas", "Scikit-learn", "Evaluation Metrics"] },
  { id: "20000000-0000-0000-0000-000000000011", title: "Software Engineering & Testing", slug: "software-engineering-testing", badge: "Software Dev Ready", track: "QA & Testing", sub_skill: "Testing & Clean Code", prereqs: ["20000000-0000-0000-0000-000000000014", "20000000-0000-0000-0000-000000000008"], next: ["20000000-0000-0000-0000-000000000016"], tier: 1, expert: false, paid: false, price: 0, desc: "Write unit/integration tests, structure clean OOP modules, and debug production issues.", link: "github", tags: ["TypeScript", "Testing", "Unit Testing", "Git"] },
  { id: "20000000-0000-0000-0000-000000000012", title: "React & Component Architecture", slug: "react-component-architecture", badge: "React Verified", track: "React & TypeScript", sub_skill: "React & UI", prereqs: ["20000000-0000-0000-0000-000000000007"], next: ["20000000-0000-0000-0000-000000000024"], tier: 1, expert: true, paid: false, price: 0, desc: "Build state-driven React UIs, custom hooks, clean component composition, and accessible forms.", link: "github", tags: ["React", "TypeScript", "Tailwind CSS"] },
  { id: "20000000-0000-0000-0000-000000000013", title: "Linux & Networking Fundamentals", slug: "linux-networking-fundamentals", badge: "Linux & Net Verified", track: "DevOps & Cloud", sub_skill: "Linux & Networking", prereqs: [], next: ["20000000-0000-0000-0000-000000000003", "20000000-0000-0000-0000-000000000009"], tier: 1, expert: false, paid: false, price: 0, desc: "Master Linux permissions, shell commands, TCP/IP, DNS resolution, ports, and HTTP/HTTPS.", link: "url", tags: ["Linux", "Bash", "TLS/HTTPS"] },
  { id: "20000000-0000-0000-0000-000000000014", title: "Python & Data Structures", slug: "python-data-structures", badge: "Python Core Verified", track: "Python", sub_skill: "Python & Core", prereqs: [], next: ["20000000-0000-0000-0000-000000000010", "20000000-0000-0000-0000-000000000011"], tier: 1, expert: false, paid: false, price: 0, desc: "Master Python control flow, dicts/sets/lists, complexity basics, and clean modular functions.", link: "github", tags: ["Python", "Git", "Testing"] },
  { id: "20000000-0000-0000-0000-000000000015", title: "Android & Kotlin Foundations", slug: "android-kotlin-foundations", badge: "Android Ready", track: "Android Development", sub_skill: "Android & Kotlin", prereqs: ["20000000-0000-0000-0000-000000000008"], next: ["20000000-0000-0000-0000-000000000020"], tier: 1, expert: false, paid: false, price: 0, desc: "Build Android apps with Kotlin null-safety, Activity/ViewModel lifecycles, and Jetpack Compose.", link: "github", tags: ["Kotlin", "Android", "Git"] },
  { id: "20000000-0000-0000-0000-000000000016", title: "System Design & Scaling", slug: "system-design-scaling", badge: "Systems Ready", track: "System Design", sub_skill: "System Design", prereqs: ["20000000-0000-0000-0000-000000000004"], next: ["20000000-0000-0000-0000-000000000022"], tier: 2, expert: true, paid: true, price: 19, desc: "Design scalable systems with caching, load balancing, rate limiting, indexing, and async queues.", link: "url", tags: ["System Design", "Caching", "Load Balancing", "PostgreSQL"] },
  { id: "20000000-0000-0000-0000-000000000017", title: "PostgreSQL & Database Indexing", slug: "postgresql-database-indexing", badge: "Postgres Verified", track: "PostgreSQL DBA", sub_skill: "Backend & APIs", prereqs: ["20000000-0000-0000-0000-000000000004"], next: ["20000000-0000-0000-0000-000000000016"], tier: 2, expert: false, paid: false, price: 0, desc: "Master B-Tree indexes, query plans (EXPLAIN ANALYZE), N+1 elimination, and transactional locking.", link: "github", tags: ["PostgreSQL", "SQL", "Database Indexing", "Supabase"] },
  { id: "20000000-0000-0000-0000-000000000018", title: "Docker & CI/CD Pipelines", slug: "docker-cicd-pipelines", badge: "DevOps Pipeline Verified", track: "Docker & Containers", sub_skill: "Cloud & AWS", prereqs: ["20000000-0000-0000-0000-000000000013", "20000000-0000-0000-0000-000000000008"], next: ["20000000-0000-0000-0000-000000000022"], tier: 2, expert: false, paid: false, price: 0, desc: "Build multi-stage Dockerfiles, GitHub Actions CI gates, and OIDC-based zero-secret cloud deploys.", link: "github", tags: ["Docker", "CI/CD", "GitHub Actions", "Git"] },
  { id: "20000000-0000-0000-0000-000000000019", title: "OWASP AppSec & Threat Defense", slug: "owasp-appsec-threat-defense", badge: "AppSec Verified", track: "DevSecOps", sub_skill: "Security & CIA", prereqs: ["20000000-0000-0000-0000-000000000009", "20000000-0000-0000-0000-000000000004"], next: [], tier: 2, expert: true, paid: false, price: 0, desc: "Prevent IDOR, CSRF, JWT algorithm confusion, and misconfigured cloud storage in production APIs.", link: "url", tags: ["AppSec", "OWASP Top 10", "JWT", "Auth"] },
  { id: "20000000-0000-0000-0000-000000000020", title: "Jetpack Compose & Offline Android", slug: "jetpack-compose-offline-android", badge: "Compose Verified", track: "Android Development", sub_skill: "Android & Kotlin", prereqs: ["20000000-0000-0000-0000-000000000015"], next: [], tier: 2, expert: false, paid: false, price: 0, desc: "Build offline-first Room + StateFlow architectures, Navigation Compose graphs, and R8-safe release AABs.", link: "github", tags: ["Jetpack Compose", "Kotlin", "Room DB", "Android"] },
  { id: "20000000-0000-0000-0000-000000000021", title: "UI/UX & Design Systems (Level 2)", slug: "ui-ux-design-systems-level-2", badge: "Design Systems Pro", track: "Design Systems", sub_skill: "UI/UX & Figma", prereqs: ["20000000-0000-0000-0000-000000000001"], next: ["20000000-0000-0000-0000-000000000012"], tier: 2, expert: true, paid: true, price: 15, desc: "Level 2 progression: semantic design tokens, multi-brand dark/light variables, WCAG AA audits, and Figma-to-React handoff.", link: "figma", tags: ["Design System", "Figma", "Component Variants", "WCAG AA"] },
  { id: "20000000-0000-0000-0000-000000000022", title: "Kubernetes & Cloud Orchestration", slug: "kubernetes-cloud-orchestration", badge: "Kubernetes Ready", track: "Kubernetes", sub_skill: "Cloud & AWS", prereqs: ["20000000-0000-0000-0000-000000000018"], next: [], tier: 2, expert: false, paid: false, price: 0, desc: "Deploy Pods, Services, Ingress, ConfigMaps, and zero-downtime rolling updates on Kubernetes.", link: "url", tags: ["Kubernetes", "Docker", "CloudFront", "Terraform"] },
  { id: "20000000-0000-0000-0000-000000000023", title: "LLM Engineering & RAG Pipelines", slug: "llm-engineering-rag-pipelines", badge: "AI Engineer Verified", track: "AI Engineer", sub_skill: "ML & Data", prereqs: ["20000000-0000-0000-0000-000000000010"], next: [], tier: 2, expert: true, paid: false, price: 0, desc: "Build structured prompt pipelines, vector retrieval (RAG), tool-calling agents, and evals.", link: "github", tags: ["LLMs", "Prompt Engineering", "RAG", "AI Agents", "Python"] },
  { id: "20000000-0000-0000-0000-000000000024", title: "Next.js Full-Stack App Router", slug: "nextjs-fullstack-app-router", badge: "Full Stack Verified", track: "Full Stack Development", sub_skill: "React & UI", prereqs: ["20000000-0000-0000-0000-000000000012", "20000000-0000-0000-0000-000000000004"], next: ["20000000-0000-0000-0000-000000000016"], tier: 2, expert: true, paid: false, price: 0, desc: "Ship production SSR apps with Next.js App Router, Supabase Auth, RLS, and Vercel Edge.", link: "github", tags: ["Next.js", "React", "TypeScript", "Supabase", "PostgreSQL"] },
];

// Question templates by sub_skill so all 38 tracks get 25 real, non-trivial diagnostic questions
const Q_POOL = {
  "HTML": [
    ["When you type a URL into a browser, what does DNS do first?", ["Translates the domain name into an IP address", "Compiles CSS into pixels", "Executes JavaScript", "Creates a SQL session"], "Translates the domain name into an IP address"],
    ["Which HTML element represents the main unique content of a document?", ["<main>", "<div class=\"body\">", "<aside>", "<span>"], "<main>"],
    ["Why use <button> instead of <div onclick=\"...\"> for interactive actions?", ["Native keyboard focus, Enter/Space support, and screen-reader role", "Divs cannot be styled", "Buttons load faster over HTTP", "Required by CSS Grid"], "Native keyboard focus, Enter/Space support, and screen-reader role"],
    ["Which attribute connects a <label> to a specific <input> element?", ["for", "name", "value", "rel"], "for"],
    ["An icon-only close button has no visible text. What makes it accessible?", ["aria-label=\"Close dialog\"", "placeholder=\"Close\"", "alt=\"Close\"", "data-tooltip=\"Close\""], "aria-label=\"Close dialog\""],
    ["Why add `rel=\"noreferrer\"` when opening external user-submitted URLs with `target=\"_blank\"`?", ["Protects referrer privacy and prevents reverse-tabnabbing", "Loads CSS faster", "Forces HTTPS", "Translates language"], "Protects referrer privacy and prevents reverse-tabnabbing"],
  ],
  "CSS": [
    ["What does `box-sizing: border-box` include inside an element's declared width?", ["Content, padding, and border", "Margin and shadow", "Content only", "Outline only"], "Content, padding, and border"],
    ["Which CSS unit scales relative to the root <html> font size?", ["rem", "px", "em", "vh"], "rem"],
    ["Which CSS Grid declaration creates 3 equal-width columns?", ["grid-template-columns: repeat(3, 1fr)", "flex-direction: column", "grid-auto-flow: dense", "columns: 3px"], "grid-template-columns: repeat(3, 1fr)"],
    ["In Flexbox, which property centers items along the cross axis?", ["align-items: center", "justify-content: center", "flex-wrap: wrap", "order: 0"], "align-items: center"],
    ["Why write mobile-first `@media (min-width: 768px)` queries?", ["Base styles stay minimal for small screens and enhance upward", "Browsers ignore max-width", "It disables caching", "Required by SVG"], "Base styles stay minimal for small screens and enhance upward"],
    ["[Limit Check] Users see Cumulative Layout Shift (CLS) when hero images finish loading. Cleanest fix?", ["Reserve space with explicit width/height or CSS aspect-ratio", "Set z-index: 9999", "Use position: fixed", "Convert PNG to BMP"], "Reserve space with explicit width/height or CSS aspect-ratio"],
  ],
  "JavaScript": [
    ["What is the difference between `==` and `===` in JavaScript?", ["=== compares value and type without coercion", "== is faster", "=== only works on numbers", "== checks memory references"], "=== compares value and type without coercion"],
    ["Which array method transforms each item and returns a new array of the same length?", ["map()", "forEach()", "push()", "splice()"], "map()"],
    ["Why must you check `response.ok` after `await fetch(url)`?", ["fetch() only rejects on network failures, not HTTP 404 or 500 responses", "fetch() returns XML by default", "It parses JSON automatically", "It retries failed requests"], "fetch() only rejects on network failures, not HTTP 404 or 500 responses"],
    ["What is event delegation in the DOM?", ["Attaching one listener to a parent element to handle events from child elements", "Calling preventDefault() on every click", "Using inline onclick attributes", "Cloning DOM nodes"], "Attaching one listener to a parent element to handle events from child elements"],
    ["[Limit Check] You need results from 3 independent API calls even if one fails. Why choose `Promise.allSettled` over `Promise.all`?", ["Promise.all rejects immediately on the first failure; allSettled returns every outcome", "Promise.all runs sequentially", "allSettled retries failed requests", "Promise.all blocks the UI thread"], "Promise.all rejects immediately on the first failure; allSettled returns every outcome"],
  ],
  "Git & Tooling": [
    ["Which Git command creates and switches to a new branch?", ["git checkout -b feat/nav", "git branch feat/nav", "git merge feat/nav", "git status"], "git checkout -b feat/nav"],
    ["Why must `.env.local` be listed in `.gitignore`?", ["To keep API keys and secrets out of Git history", "To make npm run build faster", "To enable TypeScript", "To minify CSS"], "To keep API keys and secrets out of Git history"],
    ["What does `npm run build` verify before deploying a Next.js app?", ["TypeScript types, route bundling, and production compilation", "Only CSS colors", "Database row counts", "Browser extensions"], "TypeScript types, route bundling, and production compilation"],
    ["Why pin dependency versions with `package-lock.json` (`npm ci`) in CI?", ["Ensures deterministic, identical dependency trees across builds", "Makes node_modules invisible", "Skips TypeScript", "Auto-deploys to S3"], "Ensures deterministic, identical dependency trees across builds"],
    ["[Limit Check] A secret key was committed 3 commits ago. Why is deleting it in a new commit insufficient?", ["The secret remains in earlier Git history and must be rotated and purged", "Git encrypts old commits", "GitHub deletes old commits automatically", "Only .gitignore matters"], "The secret remains in earlier Git history and must be rotated and purged"],
  ],
  "React & UI": [
    ["Why do rendered list items in React require a stable, unique `key` prop?", ["So React can match items across renders without losing state", "For CSS specificity", "To encrypt props", "To enable SSR"], "So React can match items across renders without losing state"],
    ["When should state be lifted to a common parent component in React?", ["When two sibling components need to stay synchronized on the same data", "Always put all state in root layout", "Only when using Redux", "Never lift state"], "When two sibling components need to stay synchronized on the same data"],
    ["In Next.js App Router, why keep database secrets only in Server Components or API routes?", ["Client Components are bundled and sent to the user's browser", "Server Components cannot run JavaScript", "Browsers block TypeScript", "Cookies only work in CSS"], "Client Components are bundled and sent to the user's browser"],
    ["[Limit Check] A component fetches data in `useEffect` and updates state after unmounting. What prevents stale updates?", ["Pass an AbortController signal and abort in the cleanup function", "Add setTimeout(1000)", "Use var instead of const", "Disable StrictMode"], "Pass an AbortController signal and abort in the cleanup function"],
    ["[Limit Check] Typing in a search input lags because a 5,000-row table re-renders on every keystroke. Best fix?", ["Debounce the filter query or memoize filtered rows with useMemo", "Remove all CSS classes", "Move input to footer", "Use document.write"], "Debounce the filter query or memoize filtered rows with useMemo"],
  ],
  "Backend & APIs": [
    ["Which HTTP method is conventionally used to create a new resource?", ["POST", "GET", "HEAD", "OPTIONS"], "POST"],
    ["What is the difference between HTTP 401 and 403?", ["401 means unauthenticated; 403 means authenticated but forbidden", "They are identical", "403 means server crash", "401 means redirect"], "401 means unauthenticated; 403 means authenticated but forbidden"],
    ["What prevents SQL injection when querying PostgreSQL from an API?", ["Parameterized queries / prepared statements", "String concatenation with trim()", "Using GET instead of POST", "Hiding table names in CSS"], "Parameterized queries / prepared statements"],
    ["Why add a database index on a frequently queried `user_id` column?", ["Avoids full table scans and speeds up filtered lookups and JOINs", "Prevents null values", "Encrypts the column", "Reduces disk space"], "Avoids full table scans and speeds up filtered lookups and JOINs"],
    ["[Limit Check] An endpoint queries 50 projects, then runs 1 query per project for comments (51 queries). What fixes this?", ["N+1 query problem; fix with a JOIN or batched `IN (...)` query", "Deadlock; fix by rebooting Postgres", "CORS error; fix with headers", "Memory leak; fix with CSS"], "N+1 query problem; fix with a JOIN or batched `IN (...)` query"],
  ],
  "System Design": [
    ["Vertical Scaling vs. Horizontal Scaling:", ["Vertical adds CPU/RAM to one machine; horizontal adds more machines", "Horizontal replaces databases with CSS", "Vertical means adding more servers", "They are identical"], "Vertical adds CPU/RAM to one machine; horizontal adds more machines"],
    ["What does a Load Balancer do?", ["Distributes incoming client traffic across multiple healthy backend servers", "Compiles TypeScript", "Generates UUIDs", "Stores static videos"], "Distributes incoming client traffic across multiple healthy backend servers"],
    ["What is the Cache-Aside (Lazy Loading) pattern?", ["App checks cache first; on miss, reads DB, populates cache, and returns", "DB pushes every CSS file to browser", "Cache is never invalidated", "Writes skip the DB"], "App checks cache first; on miss, reads DB, populates cache, and returns"],
    ["Why use cursor-based pagination instead of `OFFSET 100000` on huge tables?", ["`OFFSET` still scans and discards 100k rows; cursor seeks directly via index", "SQL forbids OFFSET", "Cursors don't need indexes", "OFFSET returns XML"], "`OFFSET` still scans and discards 100k rows; cursor seeks directly via index"],
    ["[Limit Check] A popular cache key expires and 10,000 requests simultaneously hammer the DB. What is this and how do you fix it?", ["Cache Stampede; fix with singleflight locking, jittered TTLs, or background refresh", "Deadlock; fix by dropping tables", "XSS; fix with HttpOnly", "N+1; fix with CSS"], "Cache Stampede; fix with singleflight locking, jittered TTLs, or background refresh"],
  ],
  "Linux & Networking": [
    ["Which default TCP port does HTTPS traffic use?", ["443", "80", "22", "53"], "443"],
    ["In Linux, what does `chmod 600 secret.key` set?", ["Read and write for the owner only; no access for group or others", "Execute permission for everyone", "Deletes the file", "Makes it a directory"], "Read and write for the owner only; no access for group or others"],
    ["Which Linux command lists running processes?", ["`ps aux`", "`mkdir`", "`chmod`", "`echo`"], "`ps aux`"],
    ["What is the difference between TCP and UDP?", ["TCP guarantees ordered, reliable delivery; UDP is connectionless and lower-overhead", "UDP is encrypted by default", "TCP only works on localhost", "They are identical"], "TCP guarantees ordered, reliable delivery; UDP is connectionless and lower-overhead"],
    ["[Limit Check] An EC2 app works on `curl localhost:3000` inside the VM, but times out from your browser. What two checks solve it?", ["Bind to `0.0.0.0` (not `127.0.0.1`) and allow inbound port in Security Group", "Change DNS to MX", "Increase RAM only", "Delete `.gitignore`"], "Bind to `0.0.0.0` (not `127.0.0.1`) and allow inbound port in Security Group"],
  ],
  "Security & CIA": [
    ["What are the three pillars of the CIA Triad in information security?", ["Confidentiality, Integrity, Availability", "Cookies, Identity, Auth", "Cloud, Internet, APIs", "CPU, Input, Access"], "Confidentiality, Integrity, Availability"],
    ["What does the Principle of Least Privilege mean?", ["Grant users and services only the minimum permissions needed for their task", "Give everyone admin access", "Disable all logins", "Share one root password"], "Grant users and services only the minimum permissions needed for their task"],
    ["Why hash user passwords with bcrypt or Argon2 instead of storing plaintext?", ["Even if the database leaks, attackers cannot directly read passwords", "Hashing makes SQL queries faster", "Browsers require hashed passwords", "Compresses strings"], "Even if the database leaks, attackers cannot directly read passwords"],
    ["Which cookie attribute prevents client-side JS from reading a session token?", ["HttpOnly", "Max-Age", "Path=/", "Domain"], "HttpOnly"],
    ["[Limit Check] A user changes `/api/invoices/104` to `/api/invoices/105` and sees another company's invoice. Vulnerability?", ["IDOR (Insecure Direct Object Reference) — missing ownership check", "XSS", "DNS spoofing", "Buffer overflow"], "IDOR (Insecure Direct Object Reference) — missing ownership check"],
  ],
  "Cloud & AWS": [
    ["What is AWS S3 primarily used for?", ["Durable object storage for files, backups, and static assets", "Running relational SQL", "SSH tunneling", "Managing Git"], "Durable object storage for files, backups, and static assets"],
    ["What is the difference between a Docker image and a Docker container?", ["An image is a read-only template; a container is a running instance of that image", "A container is stored on GitHub", "They are identical", "Images only run on Windows"], "An image is a read-only template; a container is a running instance of that image"],
    ["Why use multi-stage builds in a Dockerfile?", ["Excludes build tools/devDependencies from the final image to shrink size and attack surface", "Runs 2 containers on port 80", "Disables caching", "Encrypts logs"], "Excludes build tools/devDependencies from the final image to shrink size and attack surface"],
    ["What is a \"cold start\" in serverless functions (AWS Lambda)?", ["Initial latency when the platform provisions a new execution environment", "A crashed EC2 disk", "An expired SSL cert", "A failed DNS lookup"], "Initial latency when the platform provisions a new execution environment"],
    ["[Limit Check] Why prefer IAM Roles (OIDC) over long-lived static IAM Access Keys in CI/CD?", ["Short-lived temporary credentials eliminate leaked static keys", "OIDC is free only on Fridays", "Static keys cannot write to S3", "Roles bypass MFA"], "Short-lived temporary credentials eliminate leaked static keys"],
  ],
  "UI/UX & Figma": [
    ["Why do design systems like Linear and Stripe use a strict 4pt/8pt spacing scale?", ["Creates consistent visual rhythm and eliminates arbitrary pixel guessing", "Makes PNGs smaller", "Required by Figma", "Disables responsive layouts"], "Creates consistent visual rhythm and eliminates arbitrary pixel guessing"],
    ["What is the minimum WCAG AA contrast ratio for normal body text?", ["4.5:1", "1.5:1", "2.0:1", "12:1"], "4.5:1"],
    ["Which Figma shortcut wraps selected layers into an Auto-Layout frame?", ["Shift + A", "Ctrl + G", "Alt + L", "Shift + F"], "Shift + A"],
    ["Why name color tokens semantically (`surface-elevated`, `text-muted`) instead of `gray-900`?", ["Supports Light/Dark theming without rewriting component styles", "Required by browsers", "Shrinks SVG files", "Disables contrast"], "Supports Light/Dark theming without rewriting component styles"],
    ["[Limit Check] In Dark Mode, pure `#000000` background with `#FFFFFF` text causes eye strain. What is the modern fix?", ["Use near-black canvas (`#08090A`) with off-white text (`#F7F8F8`) and `1px` hairline borders", "Use bright yellow text", "Disable dark mode", "Add blur everywhere"], "Use near-black canvas (`#08090A`) with off-white text (`#F7F8F8`) and `1px` hairline borders"],
  ],
  "Python & Core": [
    ["What is the time complexity of checking `x in my_set` vs `x in my_list` in Python?", ["O(1) average for set; O(n) for list", "O(n) for both", "O(1) for both", "O(n^2) for set"], "O(1) average for set; O(n) for list"],
    ["Why use virtual environments (`venv`) in Python projects?", ["Isolates project dependencies and versions from global system Python", "Makes Python compiled", "Replaces Git", "Encrypts source code"], "Isolates project dependencies and versions from global system Python"],
    ["Why is `def add_item(item, items=[]):` a classic Python bug?", ["The default mutable list is created once at function definition and shared across calls", "Python forbids lists in functions", "It raises a syntax error", "It sorts alphabetically"], "The default mutable list is created once at function definition and shared across calls"],
    ["When should you use a generator (`yield`) instead of returning a full list?", ["When streaming huge datasets lazily to keep memory usage O(1)", "When you need random indexing", "When sorting in place", "Never"], "When streaming huge datasets lazily to keep memory usage O(1)"],
    ["[Limit Check] A Python service has 200ms CPU-bound image processing inside an `async def` endpoint, freezing other requests. Why?", ["CPU-bound synchronous work blocks the single asyncio event loop; offload to a process pool", "Asyncio is multi-threaded by default", "JSON is too slow", "Type hints blocked it"], "CPU-bound synchronous work blocks the single asyncio event loop; offload to a process pool"],
  ],
  "ML & Data": [
    ["Which Python library is standard for tabular DataFrames and CSV cleaning?", ["Pandas", "Flask", "Pygame", "Requests"], "Pandas"],
    ["Why must `StandardScaler` be fit ONLY on the training split?", ["Fitting on test data leaks test distribution statistics into training", "Scikit-learn throws a syntax error", "It reduces dataset size", "It converts floats to ints"], "Fitting on test data leaks test distribution statistics into training"],
    ["Why can Accuracy mislead on a 99% negative / 1% positive fraud dataset?", ["Predicting all negatives achieves 99% accuracy while catching 0% of fraud", "Accuracy cannot be computed on ints", "Python rounds it to 0", "It requires neural nets"], "Predicting all negatives achieves 99% accuracy while catching 0% of fraud"],
    ["What does Dropout do during neural network training?", ["Randomly zeros a fraction of activations to reduce co-adaptation and overfitting", "Deletes training rows", "Increases learning rate", "Normalizes SQL tables"], "Randomly zeros a fraction of activations to reduce co-adaptation and overfitting"],
    ["[Limit Check] A churn model gets 98% AUC offline, but fails in production due to `cancelled_at_timestamp`. What happened?", ["Target leakage—a post-outcome feature unavailable at prediction time leaked the label", "Underfitting", "Too much regularization", "Missing GPU drivers"], "Target leakage—a post-outcome feature unavailable at prediction time leaked the label"],
  ],
  "Testing & Clean Code": [
    ["What does the Single Responsibility Principle (SRP) encourage?", ["Each function/module should have one clear reason to change", "Put the entire app in main.py", "Never write helper functions", "Use 1-letter variable names"], "Each function/module should have one clear reason to change"],
    ["Why use Dependency Injection / passing interfaces in tests?", ["Lets you swap real DB/HTTP calls with fast deterministic fakes/mocks", "Makes files larger", "Disables type hints", "Bypasses Git"], "Lets you swap real DB/HTTP calls with fast deterministic fakes/mocks"],
    ["What is the \"early return\" (guard clause) pattern?", ["Returning early on invalid/edge cases to keep main logic shallow and readable", "Exiting immediately", "Using 5 levels of nested if/else", "Skipping validation"], "Returning early on invalid/edge cases to keep main logic shallow and readable"],
    ["Why write TypeScript interfaces for API payloads?", ["Catch shape mismatches at compile time before runtime", "Make CSS faster", "Bypass database RLS", "Compress PNGs"], "Catch shape mismatches at compile time before runtime"],
    ["[Limit Check] A test passes locally 90% of the time and fails randomly in CI because it calls `datetime.now()`. Fix?", ["A flaky time-dependent test; inject a fake clock/time provider", "A Git merge conflict", "A DNS outage", "An OS kernel bug"], "A flaky time-dependent test; inject a fake clock/time provider"],
  ],
  "Android & Kotlin": [
    ["In Kotlin, what is the difference between `val` and `var`?", ["`val` is read-only (immutable reference); `var` is mutable", "`var` is only for strings", "`val` is global", "They are identical"], "`val` is read-only (immutable reference); `var` is mutable"],
    ["Why store UI state in a `ViewModel` instead of directly inside an `Activity`?", ["ViewModel survives configuration changes like screen rotation", "ViewModel runs on the server", "Activity cannot hold strings", "Required by XML"], "ViewModel survives configuration changes like screen rotation"],
    ["Why use `LazyColumn` instead of a regular `Column` for 1,000 items?", ["LazyColumn composes and lays out only visible items on screen", "Column cannot scroll", "LazyColumn disables clicks", "Column only holds 5 items"], "LazyColumn composes and lays out only visible items on screen"],
    ["What is `Room` in Android Jetpack?", ["An abstraction layer over SQLite providing compile-time SQL verification", "A video chat library", "A CSS framework", "A Git client"], "An abstraction layer over SQLite providing compile-time SQL verification"],
    ["[Limit Check] Rotating the phone resets Compose search text even though it used `remember`. Why and what fixes it?", ["`remember` only survives recomposition, not activity recreation; use `rememberSaveable` or `ViewModel`", "Use `var` instead of `val`", "Disable Compose", "Put it in AndroidManifest.xml"], "`remember` only survives recomposition, not activity recreation; use `rememberSaveable` or `ViewModel`"],
  ],
  "Responsive UI": [
    ["Base spacing unit in an 8pt design system?", ["8px", "5px", "10px", "13px"], "8px"],
    ["What is Progressive Disclosure in UX?", ["Showing essential actions first and revealing advanced options only when needed", "Hiding navigation forever", "Showing every DB field at once", "Using bright gradients"], "Showing essential actions first and revealing advanced options only when needed"],
    ["How do you prevent long unbroken URLs from overflowing a mobile card?", ["Apply `break-all` / `overflow-wrap: anywhere` or `truncate`", "Set `z-index: 10`", "Use `display: inline`", "Remove padding"], "Apply `break-all` / `overflow-wrap: anywhere` or `truncate`"],
    ["Why should every form input have a visible label (not just placeholder text)?", ["Placeholders disappear when typing and hurt accessibility and scanning", "Labels make fonts bold", "Inputs cannot submit without labels", "Required by SVG"], "Placeholders disappear when typing and hurt accessibility and scanning"],
    ["[Limit Check] A modal opens and keyboard `Tab` still focuses elements behind it. What accessibility feature is missing?", ["Focus trap inside the modal + Escape to close + restore focus on close", "Larger border radius", "Higher font weight", "More padding"], "Focus trap inside the modal + Escape to close + restore focus on close"],
  ],
};

// All 38 tracks from src/lib/types.ts mapped to their sub-skills
const TRACK_SUBSKILLS = {
  "Frontend Development": ["HTML", "CSS", "JavaScript", "Git & Tooling", "React & UI"],
  "Backend Development": ["Backend & APIs", "System Design", "Security & CIA", "Git & Tooling"],
  "Full Stack Development": ["HTML", "CSS", "JavaScript", "React & UI", "Backend & APIs"],
  "DevOps & Cloud": ["Linux & Networking", "Git & Tooling", "Cloud & AWS"],
  "AI Engineer": ["Python & Core", "ML & Data", "Backend & APIs"],
  "AI & Data Scientist": ["Python & Core", "ML & Data", "Backend & APIs"],
  "Machine Learning": ["Python & Core", "ML & Data"],
  "Data Analyst": ["Backend & APIs", "ML & Data", "Python & Core"],
  "Data Engineer": ["Backend & APIs", "Python & Core", "Cloud & AWS"],
  "Cybersecurity": ["Linux & Networking", "Security & CIA", "Backend & APIs"],
  "DevSecOps": ["Linux & Networking", "Security & CIA", "Cloud & AWS"],
  "Network Engineer": ["Linux & Networking", "Security & CIA"],
  "QA & Testing": ["Testing & Clean Code", "JavaScript", "Git & Tooling"],
  "Software Architect": ["System Design", "Testing & Clean Code", "Backend & APIs"],
  "Android Development": ["Android & Kotlin", "Backend & APIs", "Git & Tooling"],
  "iOS & Swift": ["Android & Kotlin", "UI/UX & Figma", "Git & Tooling"],
  "UX Design": ["UI/UX & Figma", "CSS", "HTML"],
  "Product Design": ["UI/UX & Figma", "Responsive UI"],
  "PostgreSQL DBA": ["Backend & APIs", "System Design"],
  "MLOps": ["ML & Data", "Cloud & AWS", "Linux & Networking"],
  "Blockchain": ["Security & CIA", "JavaScript", "Testing & Clean Code"],
  "Game Developer": ["Python & Core", "Testing & Clean Code"],
  "React & TypeScript": ["React & UI", "JavaScript", "CSS"],
  "Next.js": ["React & UI", "Backend & APIs", "Cloud & AWS"],
  "Node.js": ["JavaScript", "Backend & APIs", "Testing & Clean Code"],
  "Python": ["Python & Core", "Testing & Clean Code"],
  "Java & Spring Boot": ["Backend & APIs", "Testing & Clean Code"],
  "Go (Golang)": ["Backend & APIs", "System Design"],
  "Rust": ["Testing & Clean Code", "System Design"],
  "SQL & Databases": ["Backend & APIs", "System Design"],
  "Docker & Containers": ["Cloud & AWS", "Linux & Networking"],
  "Kubernetes": ["Cloud & AWS", "Linux & Networking"],
  "AWS & Cloud": ["Cloud & AWS", "Security & CIA"],
  "Linux & Bash": ["Linux & Networking", "Git & Tooling"],
  "System Design": ["System Design", "Backend & APIs", "Cloud & AWS"],
  "API Design & GraphQL": ["Backend & APIs", "Security & CIA"],
  "Data Structures & Algorithms": ["Python & Core", "Testing & Clean Code"],
  "Design Systems": ["UI/UX & Figma", "CSS", "React & UI"],
};

function build25ForTrack(track) {
  const skills = TRACK_SUBSKILLS[track];
  const corePool = [];
  const limitPool = [];
  for (const s of skills) {
    const items = Q_POOL[s] || [];
    for (const item of items) {
      if (item[0].startsWith("[Limit Check]")) {
        limitPool.push({ sub_skill: s, ...itemObj(item) });
      } else {
        corePool.push({ sub_skill: s, ...itemObj(item) });
      }
    }
  }
  // Fill corePool up to 20 from adjacent fundamentals if track has fewer than 20 unique core items
  const fallbackCoreSkills = ["Git & Tooling", "Linux & Networking", "Backend & APIs", "Testing & Clean Code", "HTML", "CSS"];
  for (const fsName of fallbackCoreSkills) {
    if (corePool.length >= 20) break;
    for (const item of Q_POOL[fsName]) {
      if (!item[0].startsWith("[Limit Check]") && !corePool.some((x) => x.question === item[0])) {
        corePool.push({ sub_skill: fsName, ...itemObj(item) });
        if (corePool.length >= 20) break;
      }
    }
  }
  const fallbackLimitSkills = ["System Design", "Security & CIA", "Backend & APIs", "Testing & Clean Code", "JavaScript", "React & UI"];
  for (const fsName of fallbackLimitSkills) {
    if (limitPool.length >= 5) break;
    for (const item of Q_POOL[fsName]) {
      if (item[0].startsWith("[Limit Check]") && !limitPool.some((x) => x.question === item[0])) {
        limitPool.push({ sub_skill: fsName, ...itemObj(item) });
        if (limitPool.length >= 5) break;
      }
    }
  }
  const core20 = corePool.slice(0, 20).map((x) => ({ ...x, tier: "core" }));
  const limit5 = limitPool.slice(0, 5).map((x) => ({ ...x, tier: "limit" }));
  return [...core20, ...limit5];
}

function itemObj(arr) {
  return { question: arr[0], options: arr[1], correct_answer: arr[2] };
}

let sql = `-- SkillSync — Expanded roadmap.sh-Aligned Seed (24 Flows, Step MCQs + 80% Gates, 38 Tracks x 25 Qs = 950 Qs, 18 Open Projects, 12 Jobs)
-- Non-destructive and safe to re-run.

-- ============================================================================
-- 0. NON-DESTRUCTIVE SCHEMA UPGRADES
-- ============================================================================
alter table public.profiles add column if not exists target_track text;
alter table public.profiles add column if not exists credits integer not null default 0;
alter table public.profiles add column if not exists streak_days integer not null default 0;
alter table public.profiles add column if not exists last_active_date date;
alter table public.profiles add column if not exists banner_url text not null default '';
alter table public.profiles add column if not exists headline text not null default '';
alter table public.profiles add column if not exists location text not null default '';
alter table public.profiles add column if not exists linkedin_url text not null default '';
alter table public.profiles add column if not exists website_url text not null default '';
alter table public.profiles add column if not exists custom_links jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists external_certs jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists custom_sections jsonb not null default '[]'::jsonb;
alter table public.profiles add column if not exists settings_json jsonb not null default '{"email_notifications":true,"public_profile":true,"show_on_leaderboard":true}'::jsonb;

alter table public.flows add column if not exists track text not null default 'Frontend Development';
alter table public.flows add column if not exists sub_skill text not null default 'General';
alter table public.flows add column if not exists prerequisite_flow_ids uuid[] not null default '{}';
alter table public.flows add column if not exists next_flow_ids uuid[] not null default '{}';
alter table public.flows add column if not exists level_tier integer not null default 1;
alter table public.flows add column if not exists is_expert_designed boolean not null default false;
alter table public.flows add column if not exists is_recruiter_designed boolean not null default false;
alter table public.flows add column if not exists is_paid boolean not null default false;
alter table public.flows add column if not exists price_usd integer not null default 0;
alter table public.flows add column if not exists project_title text not null default '';
alter table public.flows add column if not exists project_brief text not null default '';
alter table public.flows add column if not exists project_requirements text[] not null default '{}';
alter table public.flows add column if not exists expected_deliverables text[] not null default '{}';

alter table public.flow_mcqs add column if not exists step_id uuid references public.flow_steps(id) on delete cascade;

alter table public.flow_steps add column if not exists extra_resources jsonb not null default '[]'::jsonb;
alter table public.enrollments add column if not exists learning_mode text check (learning_mode in ('fresh', 'placed'));

alter table public.step_progress add column if not exists quiz_score_pct integer;
alter table public.step_progress add column if not exists quiz_passed boolean not null default false;

alter table public.screening_questions add column if not exists track text not null default 'Frontend Development';
alter table public.screening_questions add column if not exists sub_skill text not null default 'General';
alter table public.screening_questions add column if not exists tier text not null default 'core';

alter table public.screening_attempts add column if not exists track text not null default 'Frontend Development';
alter table public.screening_attempts add column if not exists limit_score_pct integer not null default 0;
alter table public.screening_attempts add column if not exists sub_skill_scores jsonb not null default '{}'::jsonb;
alter table public.screening_attempts add column if not exists roadmap_json jsonb not null default '[]'::jsonb;

create table if not exists public.open_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.profiles(id) on delete set null,
  is_expert_designed boolean not null default false,
  title text not null,
  slug text not null unique,
  track text not null,
  level text not null default 'basic',
  description text not null,
  build_guide text[] not null default '{}',
  tags text[] not null default '{}',
  credits_reward integer not null default 50,
  resource_url text not null default ''
);

alter table public.open_projects add column if not exists author_id uuid references public.profiles(id) on delete set null;
alter table public.open_projects add column if not exists is_expert_designed boolean not null default false;
alter table public.open_projects add column if not exists is_recruiter_designed boolean not null default false;
alter table public.open_projects add column if not exists build_guide text[] not null default '{}';
alter table public.open_projects drop constraint if exists open_projects_level_check;
alter table public.open_projects add constraint open_projects_level_check check (level in ('basic', 'advanced', 'beginner', 'intermediate'));

create table if not exists public.open_project_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid not null references public.open_projects(id) on delete cascade,
  submission_url text not null,
  explanation text not null,
  tags text[] not null default '{}',
  status text not null default 'submitted',
  credits_awarded integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, project_id)
);

alter table public.open_project_submissions add column if not exists status text not null default 'submitted';

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  category text not null default 'activity',
  created_at timestamptz not null default now()
);

create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  track text not null default 'General',
  created_at timestamptz not null default now()
);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null default '',
  post_type text not null default 'discussion' check (post_type in ('showcase', 'discussion', 'question', 'hiring_spotlight')),
  link_url text not null default '',
  tags text[] not null default '{}',
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.community_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.community_upvotes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(post_id, user_id)
);

alter table public.credit_transactions enable row level security;
alter table public.communities enable row level security;
alter table public.community_posts enable row level security;
alter table public.community_comments enable row level security;
alter table public.community_upvotes enable row level security;

do $$ begin
  create policy "Users read own credit transactions" on public.credit_transactions for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users insert credit transactions" on public.credit_transactions for insert with check (auth.uid() is not null);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Communities readable by everyone" on public.communities for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Community posts readable by everyone" on public.community_posts for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users manage community posts" on public.community_posts for all using (auth.uid() is not null);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Community comments readable by everyone" on public.community_comments for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Authenticated users manage community comments" on public.community_comments for all using (auth.uid() is not null);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Community upvotes readable by everyone" on public.community_upvotes for select using (true);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Users manage own upvotes" on public.community_upvotes for all using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

grant select, insert on public.credit_transactions to authenticated;
grant select on public.communities, public.community_posts, public.community_comments, public.community_upvotes to anon, authenticated;
grant insert, update, delete on public.community_posts, public.community_comments, public.community_upvotes to authenticated;

create or replace function public.award_user_credits(
  target_user_id uuid,
  pts integer,
  reason_text text,
  cat text default 'activity'
) returns void as $$
declare
  today_d date := current_date;
  prev_d date;
  cur_streak integer;
  next_streak integer;
begin
  select last_active_date, coalesce(streak_days, 0)
    into prev_d, cur_streak
    from public.profiles
   where id = target_user_id;

  if prev_d is null then
    next_streak := 1;
  elsif prev_d = today_d then
    next_streak := greatest(cur_streak, 1);
  elsif prev_d = (today_d - interval '1 day')::date then
    next_streak := cur_streak + 1;
  else
    next_streak := 1;
  end if;

  update public.profiles
     set credits = coalesce(credits, 0) + pts,
         streak_days = next_streak,
         last_active_date = today_d
   where id = target_user_id;

  insert into public.credit_transactions (user_id, amount, reason, category)
  values (target_user_id, pts, reason_text, cat);
end;
$$ language plpgsql security definer;

grant execute on function public.award_user_credits(uuid, integer, text, text) to authenticated;

alter table public.open_projects enable row level security;
alter table public.open_project_submissions enable row level security;

do $$ begin
  create policy "Open projects readable by everyone" on public.open_projects for select using (true);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Authenticated users manage open projects" on public.open_projects for all using (auth.uid() is not null);
exception when duplicate_object then null; end $$;

do $$ begin
  create policy "Users manage own open project submissions" on public.open_project_submissions for all using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;

grant select, insert, update, delete on public.open_projects to authenticated;
grant select on public.open_projects to anon;
grant select, insert, update, delete on public.open_project_submissions to authenticated;

create table if not exists public.candidate_contact_info (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  contact_email text not null default '',
  contact_phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.candidate_contact_info enable row level security;

do $$ begin
  create policy "Candidates read own contact info" on public.candidate_contact_info for select using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Candidates insert own contact info" on public.candidate_contact_info for insert with check (auth.uid() = user_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Candidates update own contact info" on public.candidate_contact_info for update using (auth.uid() = user_id);
exception when duplicate_object then null; end $$;
do $$ begin
  create policy "Recruiters only read candidate contact info" on public.candidate_contact_info for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'recruiter')
  );
exception when duplicate_object then null; end $$;

revoke select on public.candidate_contact_info from anon;
grant select, insert, update on public.candidate_contact_info to authenticated;

-- ============================================================================
-- 1. 24 PLAYABLE FLOWS (LEVEL 1 + LEVEL 2 + EXPERT-DESIGNED MAGENTA FLOWS)
-- ============================================================================
insert into public.flows (id, title, slug, badge_name, track, sub_skill, prerequisite_flow_ids, next_flow_ids, level_tier, is_expert_designed, is_paid, price_usd, description, project_title, project_brief, project_requirements, expected_deliverables, submission_link_type, required_tags, pass_threshold, status) values
`;

const CUSTOM_PROJECTS = {
  "20000000-0000-0000-0000-000000000001": [
    "SaaS Onboarding & Dashboard Prototype in Figma",
    "Design a clean 3-screen SaaS onboarding and analytics dashboard flow in Figma using 8pt spacing, Auto-Layout, and WCAG AA contrast.",
    ["Use Auto-Layout with Hug/Fill constraints on all cards and navbars", "Define a clear typographic hierarchy (H1/H2/Body/Mono)", "Include Desktop (1440px) and Mobile (375px) frames"],
    ["Public Figma link with View/Inspect access", "Short written explanation of spacing, contrast & UX tradeoffs"]
  ],
  "20000000-0000-0000-0000-000000000005": [
    "Semantic & Accessible Portfolio Page",
    "Build a single-page developer portfolio using pure semantic HTML5 landmarks, accessible forms, and keyboard navigation.",
    ["Use <header>, <nav>, <main>, <article>, and <footer> landmarks (zero div soup)", "Pair every form input with <label for=...> and aria-describedby", "Include OpenGraph meta tags and clean alt attributes"],
    ["Public GitHub repository URL", "Written accessibility & semantic structure summary"]
  ],
  "20000000-0000-0000-0000-000000000006": [
    "Responsive Multi-Column Bento Grid Layout",
    "Implement a responsive SaaS dashboard layout using CSS Grid, Flexbox, border-box sizing, and mobile-first media queries.",
    ["Use box-sizing: border-box and rem/clamp() fluid typography", "Build 1D navbars with Flexbox and 2D Bento cards with CSS Grid", "Verify zero horizontal overflow at 375px and 1440px"],
    ["Public GitHub repository URL", "Written breakdown of Flexbox vs Grid choices & CLS prevention"]
  ],
  "20000000-0000-0000-0000-000000000007": [
    "Interactive Issue Tracker with Async Fetch",
    "Build a vanilla JavaScript issue tracker using event delegation, local state, and async/await fetch with explicit error handling.",
    ["Use event delegation on list containers instead of per-item listeners", "Check response.ok on all fetch calls and handle 404/500 states", "Persist filter/search state cleanly without page reloads"],
    ["Public GitHub repository URL", "Written explanation of DOM event delegation & async error handling"]
  ],
};

sql += FLOWS.map((f) => {
  const proj = CUSTOM_PROJECTS[f.id] || [
    `${f.title} — Capstone Implementation`,
    `Build and ship a practical ${f.title} project demonstrating real-world workflows, clean structure, and edge-case handling across ${f.tags.join(", ")}.`,
    [
      `Apply core ${f.sub_skill} patterns covered in Modules 1–5`,
      `Include clean documentation/README explaining setup and architecture`,
      `Verify edge cases, error handling, and production readiness`
    ],
    [
      `Valid ${f.link.toUpperCase()} submission URL`,
      `Written defense explaining architecture, tradeoffs, and verification`
    ]
  ];
  return `  ('${f.id}', '${esc(f.title)}', '${esc(f.slug)}', '${esc(f.badge)}', '${esc(f.track)}', '${esc(f.sub_skill)}', ${uuidArrSql(f.prereqs)}, ${uuidArrSql(f.next)}, ${f.tier}, ${f.expert}, ${f.paid}, ${f.price}, '${esc(f.desc)}', '${esc(proj[0])}', '${esc(proj[1])}', ${textArrSql(proj[2])}, ${textArrSql(proj[3])}, '${f.link}', ${textArrSql(f.tags)}, 80, 'published')`;
}).join(",\n");

sql += `\non conflict (id) do update set
  title = excluded.title,
  badge_name = excluded.badge_name,
  track = excluded.track,
  sub_skill = excluded.sub_skill,
  prerequisite_flow_ids = excluded.prerequisite_flow_ids,
  next_flow_ids = excluded.next_flow_ids,
  level_tier = excluded.level_tier,
  is_expert_designed = excluded.is_expert_designed,
  is_paid = excluded.is_paid,
  price_usd = excluded.price_usd,
  description = excluded.description,
  project_title = excluded.project_title,
  project_brief = excluded.project_brief,
  project_requirements = excluded.project_requirements,
  expected_deliverables = excluded.expected_deliverables,
  required_tags = excluded.required_tags;\n\n`;

// Curated multi-source free resources (Top YouTube Channels, Official Docs, GitHub Repos, Community Picks)
const RESOURCE_PACKS = {
  "UI/UX & Figma": [
    { label: "YouTube: Flux Academy — UI/UX Basics", url: "https://www.youtube.com/@FluxAcademy", kind: "YouTube" },
    { label: "YouTube: DesignCourse — Visual Hierarchy", url: "https://www.youtube.com/@DesignCourse", kind: "YouTube" },
    { label: "Docs: learnuiux.in Free Guide", url: "https://learnuiux.in", kind: "Docs" },
    { label: "Docs: Laws of UX", url: "https://lawsofux.com", kind: "Docs" },
    { label: "GitHub: Awesome Design Systems", url: "https://github.com/alexpate/awesome-design-systems", kind: "GitHub" },
  ],
  "HTML": [
    { label: "YouTube: freeCodeCamp — Full HTML Course", url: "https://www.youtube.com/@freecodecamp", kind: "YouTube" },
    { label: "YouTube: Traversy Media — HTML Crash Course", url: "https://www.youtube.com/@TraversyMedia", kind: "YouTube" },
    { label: "Docs: MDN HTML Learning Area", url: "https://developer.mozilla.org/en-US/docs/Learn/HTML", kind: "Docs" },
    { label: "Docs: roadmap.sh/html", url: "https://roadmap.sh/html", kind: "Docs" },
    { label: "GitHub: The Odin Project Foundations", url: "https://github.com/TheOdinProject/curriculum", kind: "GitHub" },
  ],
  "CSS": [
    { label: "YouTube: Kevin Powell — CSS & Layouts", url: "https://www.youtube.com/@KevinPowell", kind: "YouTube" },
    { label: "YouTube: Web Dev Simplified — Flexbox & Grid", url: "https://www.youtube.com/@WebDevSimplified", kind: "YouTube" },
    { label: "Docs: web.dev Learn CSS", url: "https://web.dev/learn/css", kind: "Docs" },
    { label: "Docs: roadmap.sh/css", url: "https://roadmap.sh/css", kind: "Docs" },
    { label: "GitHub: You-Dont-Need-JavaScript", url: "https://github.com/you-dont-need/You-Dont-Need-JavaScript", kind: "GitHub" },
  ],
  "JavaScript": [
    { label: "YouTube: Namaste JavaScript (Akshay Saini)", url: "https://www.youtube.com/@akshaymarch7", kind: "YouTube" },
    { label: "YouTube: Fireship — JS in 100 Seconds & Beyond", url: "https://www.youtube.com/@Fireship", kind: "YouTube" },
    { label: "Docs: javascript.info Modern Tutorial", url: "https://javascript.info", kind: "Docs" },
    { label: "Docs: roadmap.sh/javascript", url: "https://roadmap.sh/javascript", kind: "Docs" },
    { label: "GitHub: 33 Concepts Every JS Dev Should Know", url: "https://github.com/leonardomso/33-js-concepts", kind: "GitHub" },
  ],
  "React & UI": [
    { label: "YouTube: Jack Herrington — React & TypeScript", url: "https://www.youtube.com/@jherr", kind: "YouTube" },
    { label: "YouTube: Theo / t3.gg — Modern React & Next.js", url: "https://www.youtube.com/@t3dotgg", kind: "YouTube" },
    { label: "Docs: react.dev Official Learn Guide", url: "https://react.dev/learn", kind: "Docs" },
    { label: "Docs: roadmap.sh/react", url: "https://roadmap.sh/react", kind: "Docs" },
    { label: "GitHub: Bulletproof React Architecture", url: "https://github.com/alan2207/bulletproof-react", kind: "GitHub" },
  ],
  "Backend & APIs": [
    { label: "YouTube: Hussein Nasser — Backend Engineering", url: "https://www.youtube.com/@hnasr", kind: "YouTube" },
    { label: "YouTube: freeCodeCamp — SQL & APIs", url: "https://www.youtube.com/@freecodecamp", kind: "YouTube" },
    { label: "Docs: PostgreSQL Official Tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html", kind: "Docs" },
    { label: "Docs: roadmap.sh/backend", url: "https://roadmap.sh/backend", kind: "Docs" },
    { label: "GitHub: Public APIs Directory", url: "https://github.com/public-apis/public-apis", kind: "GitHub" },
  ],
  "Security & CIA": [
    { label: "YouTube: NetworkChuck — Networking & Security", url: "https://www.youtube.com/@NetworkChuck", kind: "YouTube" },
    { label: "YouTube: John Hammond — AppSec & CTFs", url: "https://www.youtube.com/@_JohnHammond", kind: "YouTube" },
    { label: "Docs: OWASP Top 10 Official", url: "https://owasp.org/www-project-top-ten/", kind: "Docs" },
    { label: "Docs: roadmap.sh/cyber-security", url: "https://roadmap.sh/cyber-security", kind: "Docs" },
    { label: "GitHub: Awesome Cybersecurity Blue Team", url: "https://github.com/fabionoth/awesome-cyber-security", kind: "GitHub" },
  ],
  "Cloud & AWS": [
    { label: "YouTube: TechWorld with Nana — Docker & K8s", url: "https://www.youtube.com/@TechWorldwithNana", kind: "YouTube" },
    { label: "YouTube: Abhishek Veeramalla — DevOps Zero to Hero", url: "https://www.youtube.com/@AbhishekVeeramalla", kind: "YouTube" },
    { label: "Docs: AWS Skill Builder Free Tier", url: "https://explore.skillbuilder.aws", kind: "Docs" },
    { label: "Docs: roadmap.sh/devops", url: "https://roadmap.sh/devops", kind: "Docs" },
    { label: "GitHub: DevOps Exercises (1000+ Qs)", url: "https://github.com/bregman-arie/devops-exercises", kind: "GitHub" },
  ],
  "ML & Data": [
    { label: "YouTube: StatQuest with Josh Starmer", url: "https://www.youtube.com/@statquest", kind: "YouTube" },
    { label: "YouTube: 3Blue1Brown — Neural Networks", url: "https://www.youtube.com/@3blue1brown", kind: "YouTube" },
    { label: "Docs: Kaggle Learn Micro-Courses", url: "https://www.kaggle.com/learn", kind: "Docs" },
    { label: "Docs: roadmap.sh/ai-data-scientist", url: "https://roadmap.sh/ai-data-scientist", kind: "Docs" },
    { label: "GitHub: Made With ML (Goku Mohandas)", url: "https://github.com/GokuMohandas/Made-With-ML", kind: "GitHub" },
  ],
  "System Design": [
    { label: "YouTube: ByteByteGo — System Design Visuals", url: "https://www.youtube.com/@ByteByteGo", kind: "YouTube" },
    { label: "YouTube: Gaurav Sen — Distributed Systems", url: "https://www.youtube.com/@gkcs", kind: "YouTube" },
    { label: "Docs: roadmap.sh/system-design", url: "https://roadmap.sh/system-design", kind: "Docs" },
    { label: "GitHub: System Design Primer (280k+ Stars)", url: "https://github.com/donnemartin/system-design-primer", kind: "GitHub" },
    { label: "Community: High Scalability Archive", url: "https://highscalability.com", kind: "Community" },
  ],
  "Android & Kotlin": [
    { label: "YouTube: Philipp Lackner — Kotlin & Compose", url: "https://www.youtube.com/@PhilippLackner", kind: "YouTube" },
    { label: "YouTube: Android Developers Official", url: "https://www.youtube.com/@AndroidDevelopers", kind: "YouTube" },
    { label: "Docs: Android Basics with Compose", url: "https://developer.android.com/courses/android-basics-compose/course", kind: "Docs" },
    { label: "Docs: roadmap.sh/android", url: "https://roadmap.sh/android", kind: "Docs" },
    { label: "GitHub: Now in Android (Google Official)", url: "https://github.com/android/nowinandroid", kind: "GitHub" },
  ],
};

// Flow Steps: 5 True-Basics-First Modules per Flow (Oracle-style progression)
const DEFAULT_5_STEPS = (f) => [
  ["beginner", `Module 1: What & Why — True Basics of ${f.sub_skill}`, "https://roadmap.sh", "roadmap.sh", `Start from absolute zero: core terminology, mental model, and where ${f.title} fits in real engineering.`],
  ["beginner", `Module 2: Core Building Blocks & First Hands-On`, "https://developer.mozilla.org", "Official Docs", `Learn the essential syntax, primitives, and beginner workflows step by step.`],
  ["intermediate", `Module 3: Real-World Patterns & Tooling`, "https://roadmap.sh", "roadmap.sh", `Combine core concepts into clean, maintainable patterns used on real engineering teams.`],
  ["intermediate", `Module 4: Debugging, Pitfalls & Best Practices`, "https://roadmap.sh/best-practices", "Best Practices", `Spot common beginner mistakes, read error outputs, and apply industry conventions.`],
  ["advanced", `Module 5: Production Readiness & Architecture Check`, "https://roadmap.sh/best-practices", "Best Practices", `Audit edge cases, performance, security, and scalability before taking the Final Gate.`],
];

const CUSTOM_STEPS = {
  "20000000-0000-0000-0000-000000000001": [
    ["beginner", "Module 1: What is UI vs UX & Visual Hierarchy", "https://learnuiux.in", "learnuiux.in", "Start from scratch: learn how eye tracking, contrast, and hierarchy guide users before opening any tool."],
    ["beginner", "Module 2: Typography, Color Contrast & 8pt Grids", "https://learnuiux.in", "learnuiux.in", "Master readable font scales, WCAG AA contrast, and consistent 4pt/8pt spacing."],
    ["intermediate", "Module 3: Wireframing & User Flows", "https://lawsofux.com", "lawsofux.com", "Map user journeys, reduce cognitive load (Hick's Law), and sketch low-fidelity screens."],
    ["intermediate", "Module 4: Figma Frames, Constraints & Auto-Layout", "https://help.figma.com/hc/en-us/articles/360040451373-Explore-auto-layout-properties", "Figma Official Help", "Build responsive frames with Hug/Fill sizing, padding, and pro keyboard shortcuts."],
    ["advanced", "Module 5: Reusable Components & Handoff", "https://roadmap.sh/ux-design", "roadmap.sh/ux-design", "Organize component variants, export crisp SVGs, and prepare clean specs for developers."],
  ],
  "20000000-0000-0000-0000-000000000005": [
    ["beginner", "Module 1: How Browsers Work & Your First HTML Page", "https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/Getting_started", "MDN Getting Started", "Understand HTML tags, attributes, head/body structure, and how browsers render the DOM."],
    ["beginner", "Module 2: Text, Links, Images & Lists", "https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/HTML_text_fundamentals", "MDN Text & Links", "Structure headings (h1-h6), alt text on images, relative vs absolute links, and lists."],
    ["intermediate", "Module 3: Semantic Landmarks (Replacing Div Soup)", "https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/Document_and_website_structure", "MDN Landmarks", "Use header, nav, main, article, section, and footer meaningfully."],
    ["intermediate", "Module 4: Accessible Forms & Native Validation", "https://web.dev/learn/accessibility/forms", "web.dev Forms", "Connect labels, fieldsets, input types, and keyboard-friendly form controls."],
    ["advanced", "Module 5: ARIA, SEO Metadata & WCAG Audits", "https://roadmap.sh/html", "roadmap.sh/html", "Audit screen-reader labels, OpenGraph tags, and reverse-tabnabbing link security."],
  ],
  "20000000-0000-0000-0000-000000000006": [
    ["beginner", "Module 1: CSS Selectors, Cascade & Specificity", "https://web.dev/learn/css/selectors", "web.dev Selectors", "Start from basics: understand how browsers resolve conflicting CSS rules."],
    ["beginner", "Module 2: Box Model & Border-Box Sizing", "https://web.dev/learn/css/box-model", "web.dev Box Model", "Control content, padding, border, and margin predictably with box-sizing: border-box."],
    ["intermediate", "Module 3: 1D Layouts with Flexbox", "https://web.dev/learn/css/flexbox", "web.dev Flexbox", "Align navbars, cards, and toolbars along main and cross axes cleanly."],
    ["intermediate", "Module 4: 2D Page Layouts with CSS Grid", "https://web.dev/learn/css/grid", "web.dev Grid", "Build responsive multi-column grids using fr units, minmax(), and gap."],
    ["advanced", "Module 5: Responsive Units, Media Queries & CLS Prevention", "https://roadmap.sh/css", "roadmap.sh/css", "Use rem, clamp(), aspect-ratio, and mobile-first @media (min-width) breakpoints."],
  ],
  "20000000-0000-0000-0000-000000000007": [
    ["beginner", "Module 1: Variables, Data Types & Strict Equality", "https://javascript.info/first-steps", "javascript.info Basics", "Start from fundamentals: let vs const, primitives vs objects, and === vs ==."],
    ["beginner", "Module 2: Functions, Arrays & Object Transformations", "https://javascript.info/array-methods", "javascript.info Arrays", "Write pure functions and master map, filter, reduce, and destructuring."],
    ["intermediate", "Module 3: DOM Selection & Event Delegation", "https://javascript.info/event-delegation", "javascript.info DOM", "Query DOM nodes, attach listeners efficiently, and prevent default form reloads."],
    ["intermediate", "Module 4: Async/Await, Fetch & Error Handling", "https://javascript.info/async-await", "javascript.info Async", "Check response.ok on HTTP 404/500 responses and handle errors cleanly with try/catch."],
    ["advanced", "Module 5: Closures, Event Loop & Promise Concurrency", "https://roadmap.sh/javascript", "roadmap.sh/javascript", "Understand microtasks vs macrotasks, Promise.allSettled, and AbortController."],
  ],
};

sql += `-- ============================================================================
-- 2. FLOW STEPS (5 TRUE-BASICS-FIRST MODULES PER FLOW + MULTI-SOURCE RESOURCES)
-- ============================================================================
insert into public.flow_steps (id, flow_id, step_order, level, title, resource_url, resource_label, description, extra_resources) values\n`;
const stepRows = [];
const stepIdsByFlow = {};
for (const f of FLOWS) {
  const fNum = f.id.slice(-2);
  const steps = CUSTOM_STEPS[f.id] || DEFAULT_5_STEPS(f);
  const pack = RESOURCE_PACKS[f.sub_skill] || RESOURCE_PACKS["Backend & APIs"];
  stepIdsByFlow[f.id] = [];
  steps.forEach((s, idx) => {
    const sid = `30000000-0000-0000-00${fNum}-00000000000${idx + 1}`;
    stepIdsByFlow[f.id].push({ id: sid, level: s[0], title: s[1] });
    stepRows.push(`  ('${sid}', '${f.id}', ${idx + 1}, '${s[0]}', '${esc(s[1])}', '${esc(s[2])}', '${esc(s[3])}', '${esc(s[4])}', ${jsonSql(pack)})`);
  });
}
sql += stepRows.join(",\n") + `\non conflict (id) do update set
  step_order = excluded.step_order,
  level = excluded.level,
  title = excluded.title,
  resource_url = excluded.resource_url,
  resource_label = excluded.resource_label,
  description = excluded.description,
  extra_resources = excluded.extra_resources;\n\n`;

// Flow MCQs: 5 per step (step_id set) + 3-5 Hard Final Gate MCQs (step_id = NULL)
sql += `-- ============================================================================
-- 3. PER-STEP MINI-TESTS (5 MCQS/STEP) + HARD 80% FINAL GATES (step_id IS NULL)
-- ============================================================================
insert into public.flow_mcqs (id, flow_id, step_id, question, options_json, correct_answer) values\n`;
const mcqRows = [];

FLOWS.forEach((f) => {
  const fNum = f.id.slice(-2);
  const pool = Q_POOL[f.sub_skill] || Q_POOL["Backend & APIs"];
  const stepList = stepIdsByFlow[f.id];

  // 5 MCQs per step
  stepList.forEach((st, sIdx) => {
    for (let k = 0; k < 5; k++) {
      const qItem = pool[(sIdx + k) % pool.length];
      const qid = `40000000-00${fNum}-000${sIdx + 1}-0000-00000000000${k + 1}`;
      mcqRows.push(
        `  ('${qid}', '${f.id}', '${st.id}', '${esc(qItem[0])}', ${jsonSql(qItem[1])}, '${esc(qItem[2])}')`
      );
    }
  });

  // Final Hard 80% Gate (step_id = NULL): 4 harder questions
  const finalPool = pool.slice(0, 4);
  finalPool.forEach((qItem, k) => {
    const qid = `40000000-00${fNum}-9999-0000-00000000000${k + 1}`;
    mcqRows.push(
      `  ('${qid}', '${f.id}', null, '${esc(qItem[0])}', ${jsonSql(qItem[1])}, '${esc(qItem[2])}')`
    );
  });
});

sql += mcqRows.join(",\n") + `\non conflict (id) do nothing;\n\n`;

// 950 Screening Questions (38 tracks x 25)
sql += `-- ============================================================================
-- 4. 950 DIAGNOSTIC SCREENING QUESTIONS (38 TRACKS x 25 QUESTIONS EACH)
-- ============================================================================
delete from public.screening_questions;
insert into public.screening_questions (id, question, options_json, correct_answer, category, track, sub_skill, tier) values\n`;
const qRows = [];
Object.keys(TRACK_SUBSKILLS).forEach((track, tIdx) => {
  const tCode = String(tIdx + 1).padStart(2, "0");
  const qs = build25ForTrack(track);
  qs.forEach((item, qIdx) => {
    const qCode = String(qIdx + 1).padStart(4, "0");
    const id = `50000000-0000-0000-00${tCode}-00000000${qCode}`;
    qRows.push(
      `  ('${id}', '${esc(item.question)}', ${jsonSql(item.options)}, '${esc(item.correct_answer)}', '${esc(item.sub_skill)}', '${esc(track)}', '${esc(item.sub_skill)}', '${item.tier}')`
    );
  });
});
sql += qRows.join(",\n") + `;\n\n`;

// 24 Open Projects (12 Basic + 12 Advanced, each with Expected Build Flow)
const OPEN_PROJECTS = [
  ["70000000-0000-0000-0000-000000000001", "Single-Page Accessible CV", "single-page-accessible-cv", "Frontend Development", "basic", "Create a semantic, keyboard-accessible single-page CV using pure HTML5 landmarks and clean typography.", ["HTML5", "Web Accessibility", "Vercel"], 50, "https://roadmap.sh/projects/single-page-cv", [
    "1. Structure the document with <header>, <main>, <section>, and <footer> landmarks.",
    "2. Add OpenGraph meta tags, semantic headings (h1-h3), and keyboard focus styles.",
    "3. Style with responsive CSS Grid/Flexbox and verify print-friendly layout.",
    "4. Push to GitHub and deploy the static site to Vercel."
  ]],
  ["70000000-0000-0000-0000-000000000002", "Accessible Form & Validation UI", "accessible-form-ui", "Frontend Development", "basic", "Build an accessible signup form with proper labels, live error states, and WCAG-compliant focus rings.", ["HTML/CSS", "Web Accessibility", "Responsive UI"], 60, "https://roadmap.sh/projects/accessible-form-ui", [
    "1. Pair every <input> with a <label for=...> and aria-describedby error hint.",
    "2. Implement client-side validation for email format and password strength.",
    "3. Add password show/hide toggle with aria-pressed state.",
    "4. Deploy to Vercel and test full keyboard-only Tab navigation."
  ]],
  ["70000000-0000-0000-0000-000000000003", "Theme Switcher with CSS Variables", "theme-switcher-css", "Frontend Development", "basic", "Build a Linear/Attio-style dark & light theme switcher using semantic CSS custom properties.", ["CSS3", "JavaScript", "Design System", "Vercel"], 70, "https://roadmap.sh/projects/theme-switcher", [
    "1. Define :root and [data-theme='light'] CSS tokens (--bg, --surface, --border, --text).",
    "2. Persist theme preference in localStorage without flash on reload.",
    "3. Build an accessible toggle button and verify contrast ratios.",
    "4. Host on Vercel and share the live preview link."
  ]],
  ["70000000-0000-0000-0000-000000000004", "GitHub Random Repository Finder", "github-random-repo", "React & TypeScript", "basic", "Fetch GitHub repositories by language with clean loading, empty, retry, and error states.", ["React", "TypeScript", "REST API", "Vercel"], 80, "https://roadmap.sh/projects/github-random-repo", [
    "1. Scaffold a React + TypeScript app (Vite or Next.js).",
    "2. Fetch repositories from the GitHub Search API filtered by selected language.",
    "3. Handle loading skeletons, rate-limit errors, and a 'Refresh' button.",
    "4. Deploy to Vercel and include your GitHub repository URL."
  ]],
  ["70000000-0000-0000-0000-000000000005", "Task Tracker CLI", "task-tracker-cli", "Python", "basic", "Build a CLI task manager storing tasks in a local JSON file with status filtering and unit tests.", ["Python", "Git", "Unit Testing"], 60, "https://roadmap.sh/projects/task-tracker", [
    "1. Parse subcommands (add, update, delete, mark-done, list) using argparse or sys.argv.",
    "2. Safely read/write tasks.json with atomic file handling and timestamps.",
    "3. Write pytest unit tests covering edge cases (missing ID, empty file).",
    "4. Push clean commits and README usage examples to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000006", "Full-Stack Notes App (Next.js + Supabase + Vercel)", "fullstack-notes-supabase-vercel", "Full Stack Development", "basic", "Build a working notes web app with Supabase Auth + PostgreSQL RLS and deploy it live on Vercel.", ["Next.js", "Supabase", "PostgreSQL", "Vercel", "Auth"], 100, "https://supabase.com/docs/guides/getting-started/quickstarts/nextjs", [
    "1. Initialize Next.js App Router + Tailwind CSS and install @supabase/ssr.",
    "2. Create a `notes` table in Supabase with RLS policies (auth.uid() = user_id).",
    "3. Build Sign Up / Login + CRUD UI (Create, Edit, Delete notes).",
    "4. Add NEXT_PUBLIC_SUPABASE_URL & ANON_KEY in Vercel and deploy live."
  ]],
  ["70000000-0000-0000-0000-000000000007", "URL Shortening Service API", "url-shortening-service", "Backend Development", "basic", "Build a REST API that shortens URLs, redirects cleanly, tracks click counts, and validates payloads.", ["REST API", "PostgreSQL", "Node.js", "Supabase"], 90, "https://roadmap.sh/projects/url-shortening-service", [
    "1. Design a `short_urls` table (id, short_code, original_url, clicks, created_at).",
    "2. Implement POST /shorten with URL validation and unique short_code generation.",
    "3. Implement GET /:code to increment clicks atomically and return 302 redirect.",
    "4. Deploy API (Vercel Serverless / Render) and document endpoints in README."
  ]],
  ["70000000-0000-0000-0000-000000000008", "Server Performance Stats Script", "server-performance-stats", "Linux & Bash", "basic", "Write a bash script reporting CPU, memory, disk usage, and top 5 resource-heavy processes.", ["Linux", "Bash", "Git"], 50, "https://roadmap.sh/projects/server-stats", [
    "1. Query CPU load via /proc/stat or top/mpstat and memory via free -m.",
    "2. Query disk usage with df -h and list top 5 CPU/memory processes with ps.",
    "3. Format clean terminal output with clear section headers.",
    "4. Push executable script (chmod +x) with sample output to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000009", "Clean the Netflix Dataset", "clean-netflix-dataset", "AI & Data Scientist", "basic", "Clean missing values, normalize dates, and plot genre & release-year trends using Pandas.", ["Pandas", "Python", "Data Visualization"], 70, "https://roadmap.sh/projects/cleaning-netflix-dataset", [
    "1. Load the dataset in Pandas and inspect nulls, duplicates, and data types.",
    "2. Impute or drop missing director/country rows with documented rationale.",
    "3. Parse date_added into datetime and extract release year/month trends.",
    "4. Push the Jupyter Notebook + summary charts to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000010", "GitHub Actions CI/CD Workflow", "github-actions-cicd", "DevOps & Cloud", "basic", "Automate ESLint, TypeScript checks, and static deployment via GitHub Actions on every push.", ["GitHub Actions", "CI/CD", "Git", "Vercel"], 70, "https://roadmap.sh/projects/github-actions-deployment-workflow", [
    "1. Create .github/workflows/ci.yml triggered on push and pull_request to main.",
    "2. Run npm ci, npm run lint, and npm run build in the workflow job.",
    "3. Add GitHub Pages or Vercel CLI deploy step using repository secrets.",
    "4. Verify a green workflow run on GitHub and submit the repo URL."
  ]],
  ["70000000-0000-0000-0000-000000000011", "Mobile-First SaaS Landing Page", "mobile-first-saas-landing", "UX Design", "basic", "Design a clean SaaS landing page in Figma using 8pt spacing, Auto-Layout, and responsive frames.", ["Figma", "Auto-Layout", "Wireframing"], 75, "https://learnuiux.in", [
    "1. Set up 12-column desktop (1440px) and mobile (375px) Figma frames.",
    "2. Build reusable Button, Card, and Navbar components with Auto-Layout.",
    "3. Apply a restrained 1-accent color palette and check WCAG AA text contrast.",
    "4. Share a public Figma link with view access."
  ]],
  ["70000000-0000-0000-0000-000000000012", "Markdown Blog with Next.js + Vercel", "markdown-blog-nextjs", "Frontend Development", "basic", "Build a static MDX/Markdown developer blog with dynamic routes, syntax highlighting, and SEO metadata.", ["Next.js", "TypeScript", "Tailwind CSS", "Vercel"], 80, "https://nextjs.org/docs", [
    "1. Store .md posts in /content and parse frontmatter using gray-matter.",
    "2. Generate static routes with generateStaticParams in /blog/[slug].",
    "3. Add dynamic OpenGraph metadata and clean reading typography.",
    "4. Deploy to Vercel and submit the live blog URL."
  ]],
  ["70000000-0000-0000-0000-000000000013", "Multi-Tenant SaaS Kanban Board (Next.js + Supabase + Vercel)", "saas-kanban-supabase-vercel", "Full Stack Development", "advanced", "Build a real-time Trello/Linear-style Kanban board with Supabase Auth, RLS, drag-and-drop, and Vercel deploy.", ["Next.js", "Supabase", "PostgreSQL", "TypeScript", "Vercel"], 150, "https://supabase.com/docs/guides/realtime", [
    "1. Design `boards`, `columns`, and `tasks` tables in Supabase with strict RLS.",
    "2. Build Next.js App Router workspace with optimistic UI + stage updates.",
    "3. Subscribe to Supabase Realtime changes so updates sync across tabs.",
    "4. Deploy production build to Vercel with env vars and share live + GitHub URLs."
  ]],
  ["70000000-0000-0000-0000-000000000014", "E-Commerce API with Auth & Transactions", "ecommerce-api-auth", "Backend Development", "advanced", "Design a production e-commerce REST API with JWT auth, role checks, cart, and atomic order transactions.", ["REST API", "PostgreSQL", "JWT", "Auth"], 140, "https://roadmap.sh/projects/ecommerce-api", [
    "1. Model users, products, carts, and orders with foreign keys and constraints.",
    "2. Implement JWT access/refresh auth with bcrypt password hashing.",
    "3. Wrap checkout in a SQL transaction that decrements stock atomically.",
    "4. Add integration tests and push API docs + code to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000015", "Caching Proxy Server", "caching-proxy-server", "System Design", "advanced", "Build a CLI HTTP caching proxy that caches upstream responses, handles TTL, and sets X-Cache HIT/MISS headers.", ["Caching", "System Design", "Node.js", "Redis"], 130, "https://roadmap.sh/projects/caching-server", [
    "1. Accept --port and --origin flags to start the local proxy server.",
    "2. Cache GET responses in Redis or in-memory LRU keyed by method + URL.",
    "3. Return X-Cache: HIT on cached responses and X-Cache: MISS on origin fetch.",
    "4. Support --clear-cache command and benchmark latency reduction."
  ]],
  ["70000000-0000-0000-0000-000000000016", "Multi-Container Docker Compose App", "multi-container-docker", "Docker & Containers", "advanced", "Containerize a backend API, worker, and PostgreSQL DB with multi-stage Dockerfiles, Compose, and healthchecks.", ["Docker", "PostgreSQL", "CI/CD", "Linux"], 120, "https://roadmap.sh/projects/multi-container-service", [
    "1. Write a lean multi-stage Dockerfile for the API (non-root user).",
    "2. Configure docker-compose.yml with postgres healthcheck and named volume.",
    "3. Wire environment variables cleanly via .env.example (no committed secrets).",
    "4. Document `docker compose up --build` verification in GitHub README."
  ]],
  ["70000000-0000-0000-0000-000000000017", "File Integrity Checker & Tamper Monitor", "file-integrity-checker", "Cybersecurity", "advanced", "Build a SHA-256 file integrity monitor that detects unauthorized edits, deletions, and permission changes.", ["AppSec", "Python", "Linux", "OWASP Top 10"], 120, "https://roadmap.sh/projects/file-integrity-checker", [
    "1. Walk target directories and compute SHA-256 hashes + file permissions.",
    "2. Store baseline manifest securely and compare subsequent scans.",
    "3. Flag modified, added, deleted, or chmod-altered files with timestamps.",
    "4. Add unit tests simulating tampering and push to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000018", "SaaS Dashboard Design System (Level 2)", "saas-dashboard-design-system", "UX Design", "advanced", "Build a multi-brand Figma Design System with semantic dark/light Variables, Variants, and WCAG AA audit.", ["Figma", "Auto-Layout", "Design System", "WCAG AA"], 120, "https://learnuiux.in", [
    "1. Define Figma Variables for Dark & Light semantic tokens (bg, surface, accent).",
    "2. Build multi-variant Button, Input, Table, and Slide-Over Drawer components.",
    "3. Annotate keyboard focus order and spacing specs for developer handoff.",
    "4. Submit public Figma URL with Inspect access enabled."
  ]],
  ["70000000-0000-0000-0000-000000000019", "Offline-First Notes Android App", "offline-notes-android", "Android Development", "advanced", "Build an offline-first Jetpack Compose app backed by Room DB, StateFlow, and clean MVVM architecture.", ["Kotlin", "Jetpack Compose", "Room DB", "Android"], 130, "https://developer.android.com/jetpack/compose", [
    "1. Set up Room Entity, DAO (Flow), and Repository in Kotlin.",
    "2. Expose immutable UI state via ViewModel StateFlow.",
    "3. Build Compose screens with Material 3 and search/filter support.",
    "4. Push complete Android Studio project + screenshots to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000020", "Real-Time Leaderboard System", "realtime-leaderboard", "System Design", "advanced", "Design and implement a Redis sorted-set leaderboard handling high write throughput and paginated top-K queries.", ["Redis", "System Design", "PostgreSQL", "TypeScript"], 150, "https://roadmap.sh/projects/realtime-leaderboard-system", [
    "1. Use Redis ZADD / ZREVRANGE for O(log N) score updates and top-N queries.",
    "2. Persist historical snapshots to PostgreSQL for durability.",
    "3. Add rate-limiting middleware and concurrent load test script.",
    "4. Deploy or push full architecture + benchmark results to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000021", "Playwright E2E Checkout Suite", "playwright-e2e-suite", "QA & Testing", "advanced", "Write a reliable Playwright end-to-end test suite covering auth, cart state, and checkout flows in CI.", ["Playwright", "E2E Testing", "TypeScript", "CI/CD"], 130, "https://roadmap.sh/projects/e2e-test-ecommerce-app", [
    "1. Configure Playwright with Page Object Model and isolated test fixtures.",
    "2. Write E2E specs for login, search, add-to-cart, and checkout validation.",
    "3. Run headless in GitHub Actions with trace/screenshot artifacts on failure.",
    "4. Submit GitHub repo with passing CI badge."
  ]],
  ["70000000-0000-0000-0000-000000000022", "RAG Document Q&A Assistant", "rag-document-qa", "AI Engineer", "advanced", "Build a Python RAG pipeline that chunks markdown docs, embeds vectors, and answers with source citations.", ["LLMs", "RAG", "Python", "AI Agents"], 150, "https://roadmap.sh/ai-engineer", [
    "1. Chunk markdown files with overlap and generate embeddings.",
    "2. Store vectors in pgvector / FAISS and retrieve top-k relevant chunks.",
    "3. Enforce grounded answers that cite exact source filenames and sections.",
    "4. Add an evaluation script measuring retrieval recall and push to GitHub."
  ]],
  ["70000000-0000-0000-0000-000000000023", "Job Board Portal (Next.js + Supabase + Vercel)", "job-board-supabase-vercel", "Full Stack Development", "advanced", "Build a role-based Job Board where recruiters post jobs, candidates apply, and status updates live on Vercel.", ["Next.js", "Supabase", "PostgreSQL", "Vercel", "Auth"], 150, "https://nextjs.org/docs", [
    "1. Create `jobs` and `applications` tables in Supabase with role-aware RLS.",
    "2. Implement Recruiter job posting form and Candidate filterable job board.",
    "3. Add application status pipeline (Applied -> Shortlisted -> Hired).",
    "4. Deploy to Vercel with production env vars and share the live URL."
  ]],
  ["70000000-0000-0000-0000-000000000024", "Kubernetes Rolling-Update Microservice", "k8s-rolling-update-service", "Kubernetes", "advanced", "Deploy a containerized API on Kubernetes with Liveness/Readiness probes, ConfigMaps, and zero-downtime rollouts.", ["Kubernetes", "Docker", "CI/CD", "Linux"], 140, "https://kubernetes.io/docs/tutorials/kubernetes-basics/", [
    "1. Containerize a health-checked HTTP service (/healthz, /readyz).",
    "2. Author Deployment, Service, and ConfigMap YAML manifests with resource limits.",
    "3. Verify rolling update strategy (maxUnavailable: 0) on kind/minikube.",
    "4. Push manifests + rollout verification steps to GitHub."
  ]],
];

sql += `-- ============================================================================
-- 5. 24 OPEN PROJECTS (12 BASIC + 12 ADVANCED WITH EXPECTED BUILD FLOW)
-- ============================================================================
insert into public.open_projects (title, slug, track, level, description, build_guide, tags, credits_reward, resource_url) values\n`;
sql += OPEN_PROJECTS.map(
  (p) => `  ('${esc(p[1])}', '${esc(p[2])}', '${esc(p[3])}', '${p[4]}', '${esc(p[5])}', ${textArrSql(p[9])}, ${textArrSql(p[6])}, ${p[7]}, '${esc(p[8])}')`
).join(",\n") + `\non conflict (slug) do update set
  title = excluded.title,
  track = excluded.track,
  level = excluded.level,
  description = excluded.description,
  build_guide = excluded.build_guide,
  tags = excluded.tags,
  credits_reward = excluded.credits_reward,
  resource_url = excluded.resource_url;\n\n`;

// 12 Badge-Gated Jobs (preserving the original 4 + adding 8 more)
const JOBS = [
  ["60000000-0000-0000-0000-000000000001", "Junior Product Designer / UI Engineer", "Northstar Labs", "Remote", "Internship", "$28 - $35 / hr", "Design and ship clean interfaces from Figma auto-layout specs into responsive HTML/CSS.", ["Web Basics Verified", "UI/UX Verified"], ["Figma", "Auto-Layout", "HTML/CSS"]],
  ["60000000-0000-0000-0000-000000000002", "Frontend Intern", "Northstar Labs", "Remote", "Internship", "$25 - $32 / hr", "Build accessible React components, manage Git workflows, and collaborate with product designers.", ["Web Basics Verified"], ["HTML/CSS", "JavaScript", "Git"]],
  ["60000000-0000-0000-0000-000000000003", "Junior Cloud Operations Intern", "Northstar Labs", "Hybrid", "Internship", "$30 - $38 / hr", "Support AWS S3 static hosting, Azure migrations, and containerized CI/CD deployments.", ["Web Basics Verified", "Cloud Ready"], ["AWS S3", "Azure", "Migration"]],
  ["60000000-0000-0000-0000-000000000004", "Junior Backend Developer", "Northstar Labs", "Remote", "Full-time", "$70k - $85k", "Build REST APIs, PostgreSQL schemas with Row-Level Security, and reliable auth flows.", ["Web Basics Verified", "API Builder"], ["REST API", "PostgreSQL", "Auth"]],
  ["60000000-0000-0000-0000-000000000005", "React & TypeScript Engineer", "Linearity Studio", "Remote", "Full-time", "$85k - $110k", "Own state-driven UI architecture, custom hooks, and WCAG AA accessibility.", ["React Verified", "JavaScript Verified"], ["React", "TypeScript", "Tailwind CSS"]],
  ["60000000-0000-0000-0000-000000000006", "Full-Stack Next.js Engineer", "Vercel Ecosystem", "Remote", "Full-time", "$95k - $125k", "Ship App Router applications backed by Supabase PostgreSQL and Row-Level Security.", ["Full Stack Verified", "API Builder"], ["Next.js", "React", "PostgreSQL", "Supabase"]],
  ["60000000-0000-0000-0000-000000000007", "Design Systems Specialist", "Linearity Studio", "Remote", "Contract", "$50 - $65 / hr", "Maintain multi-brand semantic Figma tokens and component variants.", ["UI/UX Verified", "Design Systems Pro"], ["Design System", "Figma", "WCAG AA"]],
  ["60000000-0000-0000-0000-000000000008", "Junior Security Analyst (AppSec)", "Sentinel Guard", "Hybrid", "Full-time", "$80k - $100k", "Audit REST APIs for IDOR, CSRF, JWT flaws, and secure cloud bucket policies.", ["Security Ready", "AppSec Verified"], ["OWASP Top 10", "AppSec", "Auth"]],
  ["60000000-0000-0000-0000-000000000009", "DevOps & Kubernetes Associate", "CloudScale Inc", "Remote", "Full-time", "$90k - $115k", "Manage Docker multi-stage pipelines, GitHub Actions OIDC, and Kubernetes clusters.", ["DevOps Pipeline Verified", "Kubernetes Ready"], ["Docker", "Kubernetes", "CI/CD"]],
  ["60000000-0000-0000-0000-000000000010", "Junior AI / ML Engineer", "VectorWorks AI", "Remote", "Full-time", "$95k - $120k", "Build leakage-free ML pipelines, Pandas ETL, and RAG document assistants.", ["ML Builder", "AI Engineer Verified"], ["Python", "Pandas", "RAG", "LLMs"]],
  ["60000000-0000-0000-0000-000000000011", "Android Kotlin Developer", "PocketApps", "Remote", "Full-time", "$80k - $105k", "Build offline-first Jetpack Compose apps with Room DB and ViewModel StateFlow.", ["Android Ready", "Compose Verified"], ["Kotlin", "Jetpack Compose", "Android"]],
  ["60000000-0000-0000-0000-000000000012", "QA & Test Automation Engineer", "Northstar Labs", "Hybrid", "Full-time", "$75k - $95k", "Design unit, integration, and Playwright E2E suites integrated into CI.", ["Software Dev Ready"], ["Testing", "Playwright", "TypeScript", "Git"]],
];

sql += `-- ============================================================================
-- 6. 12 BADGE-GATED JOBS
-- ============================================================================
insert into public.jobs (id, title, company, location, employment_type, salary_range, description, required_badges, required_tags, status) values\n`;
sql += JOBS.map(
  (j) => `  ('${j[0]}', '${esc(j[1])}', '${esc(j[2])}', '${esc(j[3])}', '${esc(j[4])}', '${esc(j[5])}', '${esc(j[6])}', ${textArrSql(j[7])}, ${textArrSql(j[8])}, 'open')`
).join(",\n") + `\non conflict (id) do nothing;\n\n`;

const COMMUNITIES = [
  ["80000000-0000-0000-0000-000000000001", "uiux", "c/uiux", "Figma, Auto-Layout, Design Systems, WCAG accessibility, and design critiques.", "UX Design"],
  ["80000000-0000-0000-0000-000000000002", "frontend", "c/frontend", "HTML, CSS Grid, TypeScript, React, Next.js, and frontend engineering showcases.", "Frontend Development"],
  ["80000000-0000-0000-0000-000000000003", "backend", "c/backend", "REST APIs, PostgreSQL indexing, auth, and distributed backend builds.", "Backend Development"],
  ["80000000-0000-0000-0000-000000000004", "cybersecurity", "c/cybersecurity", "AppSec, OWASP Top 10, Linux hardening, threat modeling, and CTF writeups.", "Cybersecurity"],
  ["80000000-0000-0000-0000-000000000005", "cloud", "c/cloud", "AWS, Docker, Kubernetes, Terraform, and CI/CD pipeline discussions.", "DevOps & Cloud"],
  ["80000000-0000-0000-0000-000000000006", "ai-ml", "c/ai-ml", "Python, Pandas, ML evaluation, RAG pipelines, and AI engineering.", "AI Engineer"],
  ["80000000-0000-0000-0000-000000000007", "system-design", "c/system-design", "Caching, rate limiting, queues, and large-scale architecture breakdowns.", "System Design"],
  ["80000000-0000-0000-0000-000000000008", "mobile", "c/mobile", "Kotlin, Jetpack Compose, offline-first Android, and mobile engineering.", "Android Development"],
  ["80000000-0000-0000-0000-000000000009", "qa-testing", "c/qa-testing", "Playwright E2E, Vitest, testing strategy, and clean code reviews.", "QA & Testing"],
  ["80000000-0000-0000-0000-000000000010", "hiring-showcase", "c/hiring-showcase", "Top verified builds, recruiter spotlights, and expert endorsements.", "Full Stack Development"],
];

sql += `-- ============================================================================
-- 7. 10 REDDIT-STYLE DOMAIN COMMUNITIES (c/uiux, c/frontend, etc.)
-- ============================================================================
insert into public.communities (id, slug, name, description, track) values\n`;
sql += COMMUNITIES.map(
  (c) => `  ('${c[0]}', '${c[1]}', '${c[2]}', '${esc(c[3])}', '${esc(c[4])}')`
).join(",\n") + `\non conflict (id) do nothing;\n`;

fs.writeFileSync("supabase/seed.sql", sql);
console.log(`Generated supabase/seed.sql: ${FLOWS.length} flows, ${mcqRows.length} flow MCQs, ${qRows.length} screening Qs (38 tracks x 25), ${OPEN_PROJECTS.length} open projects, ${JOBS.length} jobs.`);
