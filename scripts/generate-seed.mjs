// Generates supabase/seed.sql with 16 playable flows, steps, 80% gate MCQs,
// 4 matching jobs, and 250 diagnostic screening questions (10 tracks x 25 Qs).
import fs from "node:fs";

const esc = (s) => String(s).replace(/'/g, "''");
const jsonSql = (arr) => `'${esc(JSON.stringify(arr))}'::jsonb`;

const FLOWS = [
  {
    id: "20000000-0000-0000-0000-000000000001",
    title: "UI/UX & Figma",
    slug: "ui-ux-figma",
    badge: "UI/UX Verified",
    track: "UI/UX Design",
    sub_skill: "UI/UX & Figma",
    prereqs: [],
    desc: "Master visual hierarchy, auto-layout frames, wireframing, and design systems using free industry guides and Figma.",
    link: "figma",
    tags: ["Figma", "Auto-Layout", "Wireframing", "Design System"],
  },
  {
    id: "20000000-0000-0000-0000-000000000002",
    title: "Web Basics",
    slug: "web-basics",
    badge: "Web Basics Verified",
    track: "Frontend Development",
    sub_skill: "Responsive UI",
    prereqs: [],
    desc: "Build rock-solid semantic HTML, responsive CSS layouts, and modern JavaScript fundamentals.",
    link: "github",
    tags: ["HTML/CSS", "JavaScript", "Responsive UI"],
  },
  {
    id: "20000000-0000-0000-0000-000000000003",
    title: "Cloud & Migration",
    slug: "cloud-migration",
    badge: "Cloud Ready",
    track: "DevOps & Cloud",
    sub_skill: "Cloud & AWS",
    prereqs: ["20000000-0000-0000-0000-000000000013", "20000000-0000-0000-0000-000000000008"],
    desc: "Learn AWS S3, Azure migration patterns, and containerized deployments beyond localhost.",
    link: "url",
    tags: ["AWS S3", "Azure", "Migration", "Docker"],
  },
  {
    id: "20000000-0000-0000-0000-000000000004",
    title: "Backend & APIs",
    slug: "backend-apis",
    badge: "API Builder",
    track: "Backend Development",
    sub_skill: "Backend & APIs",
    prereqs: ["20000000-0000-0000-0000-000000000007"],
    desc: "Design REST APIs, relational PostgreSQL schemas, and secure authentication workflows.",
    link: "github",
    tags: ["REST API", "PostgreSQL", "Auth"],
  },
  {
    id: "20000000-0000-0000-0000-000000000005",
    title: "HTML Foundations",
    slug: "html-foundations",
    badge: "HTML Verified",
    track: "Frontend Development",
    sub_skill: "HTML",
    prereqs: [],
    desc: "Master semantic landmarks, accessible forms, ARIA attributes, and clean document structure.",
    link: "github",
    tags: ["HTML/CSS", "Responsive UI"],
  },
  {
    id: "20000000-0000-0000-0000-000000000006",
    title: "CSS & Responsive Layouts",
    slug: "css-responsive-layouts",
    badge: "CSS & Layout Verified",
    track: "Frontend Development",
    sub_skill: "CSS",
    prereqs: ["20000000-0000-0000-0000-000000000005"],
    desc: "Master box-sizing, Flexbox, CSS Grid, media queries, and mobile-first spacing systems.",
    link: "github",
    tags: ["HTML/CSS", "Responsive UI", "Tailwind CSS"],
  },
  {
    id: "20000000-0000-0000-0000-000000000007",
    title: "JavaScript Core & DOM",
    slug: "javascript-core-dom",
    badge: "JavaScript Verified",
    track: "Frontend Development",
    sub_skill: "JavaScript",
    prereqs: ["20000000-0000-0000-0000-000000000005", "20000000-0000-0000-0000-000000000006"],
    desc: "Understand closures, async/await, fetch error handling, event delegation, and DOM manipulation.",
    link: "github",
    tags: ["JavaScript", "TypeScript"],
  },
  {
    id: "20000000-0000-0000-0000-000000000008",
    title: "Git & Developer Workflow",
    slug: "git-developer-workflow",
    badge: "Git Workflow Verified",
    track: "Frontend Development",
    sub_skill: "Git & Tooling",
    prereqs: [],
    desc: "Learn branching, pull requests, resolving merge conflicts, and keeping secrets out of Git.",
    link: "github",
    tags: ["Git", "CI/CD"],
  },
  {
    id: "20000000-0000-0000-0000-000000000009",
    title: "Cybersecurity Essentials",
    slug: "cybersecurity-essentials",
    badge: "Security Ready",
    track: "Cybersecurity",
    sub_skill: "Security & CIA",
    prereqs: ["20000000-0000-0000-0000-000000000013"],
    desc: "Learn CIA triad, authentication vs authorization, OWASP Top 10, and secure coding defenses.",
    link: "url",
    tags: ["Auth", "REST API"],
  },
  {
    id: "20000000-0000-0000-0000-000000000010",
    title: "AI & ML Foundations",
    slug: "ai-ml-foundations",
    badge: "ML Builder",
    track: "AI & Data Science",
    sub_skill: "ML & Data",
    prereqs: ["20000000-0000-0000-0000-000000000014"],
    desc: "Build clean Pandas data pipelines, avoid train/test leakage, and evaluate classification metrics.",
    link: "github",
    tags: ["Testing", "PostgreSQL"],
  },
  {
    id: "20000000-0000-0000-0000-000000000011",
    title: "Software Engineering & Testing",
    slug: "software-engineering-testing",
    badge: "Software Dev Ready",
    track: "Python & Software Development",
    sub_skill: "Testing & Clean Code",
    prereqs: ["20000000-0000-0000-0000-000000000014", "20000000-0000-0000-0000-000000000008"],
    desc: "Write unit/integration tests, structure clean OOP modules, and debug production issues.",
    link: "github",
    tags: ["TypeScript", "Testing", "Git"],
  },
  {
    id: "20000000-0000-0000-0000-000000000012",
    title: "React & Component Architecture",
    slug: "react-component-architecture",
    badge: "React Verified",
    track: "Frontend Development",
    sub_skill: "React & UI",
    prereqs: ["20000000-0000-0000-0000-000000000007"],
    desc: "Build state-driven React UIs, custom hooks, clean component composition, and accessible forms.",
    link: "github",
    tags: ["React", "TypeScript", "Tailwind CSS"],
  },
  {
    id: "20000000-0000-0000-0000-000000000013",
    title: "Linux & Networking Fundamentals",
    slug: "linux-networking-fundamentals",
    badge: "Linux & Net Verified",
    track: "DevOps & Cloud",
    sub_skill: "Linux & Networking",
    prereqs: [],
    desc: "Master Linux permissions, shell commands, TCP/IP, DNS resolution, ports, and HTTP/HTTPS.",
    link: "url",
    tags: ["Docker", "CI/CD"],
  },
  {
    id: "20000000-0000-0000-0000-000000000014",
    title: "Python & Data Structures",
    slug: "python-data-structures",
    badge: "Python Core Verified",
    track: "Python & Software Development",
    sub_skill: "Python & Core",
    prereqs: [],
    desc: "Master Python control flow, dicts/sets/lists, complexity basics, and clean modular functions.",
    link: "github",
    tags: ["Git", "Testing"],
  },
  {
    id: "20000000-0000-0000-0000-000000000015",
    title: "Android & Kotlin Foundations",
    slug: "android-kotlin-foundations",
    badge: "Android Ready",
    track: "Android Development",
    sub_skill: "Android & Kotlin",
    prereqs: ["20000000-0000-0000-0000-000000000008"],
    desc: "Build Android apps with Kotlin null-safety, Activity/ViewModel lifecycles, and Jetpack Compose.",
    link: "github",
    tags: ["Git", "REST API"],
  },
  {
    id: "20000000-0000-0000-0000-000000000016",
    title: "System Design & Scaling",
    slug: "system-design-scaling",
    badge: "Systems Ready",
    track: "System Design & Architecture",
    sub_skill: "System Design",
    prereqs: ["20000000-0000-0000-0000-000000000004"],
    desc: "Design scalable systems with caching, load balancing, rate limiting, indexing, and async queues.",
    link: "url",
    tags: ["PostgreSQL", "REST API", "AWS S3"],
  },
  {
    id: "20000000-0000-0000-0000-000000000017",
    title: "PostgreSQL & Database Indexing",
    slug: "postgresql-database-indexing",
    badge: "Postgres Verified",
    track: "Backend Development",
    sub_skill: "Backend & APIs",
    prereqs: ["20000000-0000-0000-0000-000000000004"],
    desc: "Master B-Tree indexes, query plans (EXPLAIN ANALYZE), N+1 elimination, and transactional locking.",
    link: "github",
    tags: ["PostgreSQL", "Supabase", "REST API"],
  },
  {
    id: "20000000-0000-0000-0000-000000000018",
    title: "Docker & CI/CD Pipelines",
    slug: "docker-cicd-pipelines",
    badge: "DevOps Pipeline Verified",
    track: "DevOps & Cloud",
    sub_skill: "Cloud & AWS",
    prereqs: ["20000000-0000-0000-0000-000000000013", "20000000-0000-0000-0000-000000000008"],
    desc: "Build multi-stage Dockerfiles, GitHub Actions CI gates, and OIDC-based zero-secret cloud deploys.",
    link: "github",
    tags: ["Docker", "CI/CD", "Git"],
  },
  {
    id: "20000000-0000-0000-0000-000000000019",
    title: "OWASP AppSec & Threat Defense",
    slug: "owasp-appsec-threat-defense",
    badge: "AppSec Verified",
    track: "Cybersecurity",
    sub_skill: "Security & CIA",
    prereqs: ["20000000-0000-0000-0000-000000000009", "20000000-0000-0000-0000-000000000004"],
    desc: "Prevent IDOR, CSRF, JWT algorithm confusion, and misconfigured cloud storage in production APIs.",
    link: "url",
    tags: ["Auth", "REST API", "PostgreSQL"],
  },
  {
    id: "20000000-0000-0000-0000-000000000020",
    title: "Jetpack Compose & Offline Android",
    slug: "jetpack-compose-offline-android",
    badge: "Compose Verified",
    track: "Android Development",
    sub_skill: "Android & Kotlin",
    prereqs: ["20000000-0000-0000-0000-000000000015"],
    desc: "Build offline-first Room + StateFlow architectures, Navigation Compose graphs, and R8-safe release AABs.",
    link: "github",
    tags: ["Git", "REST API", "Testing"],
  },
];

// Helper to build 25 questions cleanly per track (10 Foundations, 10 Practical, 5 Limit-Check)
function q(sub_skill, tier, question, options, correct_answer, category = sub_skill) {
  return { sub_skill, tier, question, options, correct_answer, category };
}

const TRACK_BANKS = {
  "Frontend Development": [
    // 1-10 True Foundations
    q("HTML", "core", "When you type a URL into a browser, what does DNS do first?", ["Translates the domain name into an IP address", "Compiles CSS into pixels", "Executes JavaScript", "Creates a SQL session"], "Translates the domain name into an IP address"),
    q("HTML", "core", "Which HTML element represents the main unique content of a document?", ["<main>", "<div class=\"body\">", "<aside>", "<span>"], "<main>"),
    q("HTML", "core", "Why use <button> instead of <div onclick=\"...\"> for interactive actions?", ["Native keyboard focus, Enter/Space support, and screen-reader role", "Divs cannot be styled", "Buttons load faster over HTTP", "Required by CSS Grid"], "Native keyboard focus, Enter/Space support, and screen-reader role"),
    q("HTML", "core", "Which attribute connects a <label> to a specific <input> element?", ["for", "name", "value", "rel"], "for"),
    q("CSS", "core", "What does `box-sizing: border-box` include inside an element's declared width?", ["Content, padding, and border", "Margin and shadow", "Content only", "Outline only"], "Content, padding, and border"),
    q("CSS", "core", "Which CSS unit scales relative to the root <html> font size?", ["rem", "px", "em", "vh"], "rem"),
    q("JavaScript", "core", "What is the difference between `==` and `===` in JavaScript?", ["=== compares value and type without coercion", "== is faster", "=== only works on numbers", "== checks memory references"], "=== compares value and type without coercion"),
    q("JavaScript", "core", "Which array method transforms each item and returns a new array of the same length?", ["map()", "forEach()", "push()", "splice()"], "map()"),
    q("Git & Tooling", "core", "Which Git command creates and switches to a new branch?", ["git checkout -b feat/nav", "git branch feat/nav", "git merge feat/nav", "git status"], "git checkout -b feat/nav"),
    q("Git & Tooling", "core", "Why must `.env.local` be listed in `.gitignore`?", ["To keep API keys and secrets out of Git history", "To make npm run build faster", "To enable TypeScript", "To minify CSS"], "To keep API keys and secrets out of Git history"),
    // 11-20 Practical Core
    q("CSS", "core", "Which CSS Grid declaration creates 3 equal-width columns?", ["grid-template-columns: repeat(3, 1fr)", "flex-direction: column", "grid-auto-flow: dense", "columns: 3px"], "grid-template-columns: repeat(3, 1fr)"),
    q("CSS", "core", "In Flexbox, which property centers items along the cross axis?", ["align-items: center", "justify-content: center", "flex-wrap: wrap", "order: 0"], "align-items: center"),
    q("HTML", "core", "An icon-only close button has no visible text. What makes it accessible?", ["aria-label=\"Close dialog\"", "placeholder=\"Close\"", "alt=\"Close\"", "data-tooltip=\"Close\""], "aria-label=\"Close dialog\""),
    q("JavaScript", "core", "Why must you check `response.ok` after `await fetch(url)`?", ["fetch() only rejects on network failures, not HTTP 404 or 500 responses", "fetch() returns XML by default", "It parses JSON automatically", "It retries failed requests"], "fetch() only rejects on network failures, not HTTP 404 or 500 responses"),
    q("JavaScript", "core", "What is event delegation in the DOM?", ["Attaching one listener to a parent element to handle events from child elements", "Calling preventDefault() on every click", "Using inline onclick attributes", "Cloning DOM nodes"], "Attaching one listener to a parent element to handle events from child elements"),
    q("React & UI", "core", "Why do rendered list items in React require a stable, unique `key` prop?", ["So React can match items across renders without losing state", "For CSS specificity", "To encrypt props", "To enable SSR"], "So React can match items across renders without losing state"),
    q("React & UI", "core", "When should state be lifted to a common parent component in React?", ["When two sibling components need to stay synchronized on the same data", "Always put all state in root layout", "Only when using Redux", "Never lift state"], "When two sibling components need to stay synchronized on the same data"),
    q("React & UI", "core", "What is the minimum WCAG AA contrast ratio for normal body text?", ["4.5:1", "1.5:1", "2.0:1", "10:1"], "4.5:1"),
    q("Git & Tooling", "core", "What does `npm run build` verify before deploying a Next.js app?", ["TypeScript types, route bundling, and production compilation", "Only CSS colors", "Database row counts", "Browser extensions"], "TypeScript types, route bundling, and production compilation"),
    q("CSS", "core", "Why write mobile-first `@media (min-width: 768px)` queries?", ["Base styles stay minimal for small screens and enhance upward", "Browsers ignore max-width", "It disables caching", "Required by SVG"], "Base styles stay minimal for small screens and enhance upward"),
    // 21-25 Limit-Check
    q("React & UI", "limit", "[Limit Check] A component fetches data in `useEffect` and updates state after unmounting during fast navigation. What prevents stale updates?", ["Pass an AbortController signal and abort in the cleanup function", "Add setTimeout(1000)", "Use var instead of const", "Disable StrictMode"], "Pass an AbortController signal and abort in the cleanup function"),
    q("CSS", "limit", "[Limit Check] Users see Cumulative Layout Shift (CLS) when hero images finish loading. What is the cleanest fix?", ["Reserve space with explicit width/height or CSS aspect-ratio", "Set z-index: 9999", "Use position: fixed", "Convert PNG to BMP"], "Reserve space with explicit width/height or CSS aspect-ratio"),
    q("JavaScript", "limit", "[Limit Check] You need results from 3 independent API calls even if one fails. Why choose `Promise.allSettled` over `Promise.all`?", ["Promise.all rejects immediately on the first failure; allSettled returns every outcome", "Promise.all runs sequentially", "allSettled retries failed requests", "Promise.all blocks the UI thread"], "Promise.all rejects immediately on the first failure; allSettled returns every outcome"),
    q("Git & Tooling", "limit", "[Limit Check] A secret key was committed 3 commits ago. Why is deleting it in a new commit insufficient?", ["The secret remains in earlier Git history and must be rotated and purged", "Git encrypts old commits", "GitHub deletes old commits automatically", "Only .gitignore matters"], "The secret remains in earlier Git history and must be rotated and purged"),
    q("React & UI", "limit", "[Limit Check] Typing in a search input lags because a 5,000-row table re-renders on every keystroke. What fixes this cleanly?", ["Debounce the filter query or memoize filtered rows with useMemo", "Remove all CSS classes", "Move input to footer", "Use document.write"], "Debounce the filter query or memoize filtered rows with useMemo"),
  ],

  "Backend Development": [
    // 1-10 True Foundations
    q("Backend & APIs", "core", "Which HTTP method is conventionally used to create a new resource?", ["POST", "GET", "HEAD", "OPTIONS"], "POST"),
    q("Backend & APIs", "core", "What does HTTP status code 201 indicate?", ["Resource was successfully created", "Unauthorized", "Resource not found", "Internal server error"], "Resource was successfully created"),
    q("Backend & APIs", "core", "What is the difference between HTTP 401 and 403?", ["401 means unauthenticated; 403 means authenticated but forbidden", "They are identical", "403 means server crash", "401 means redirect"], "401 means unauthenticated; 403 means authenticated but forbidden"),
    q("Backend & APIs", "core", "What is a primary key in a relational database table?", ["A unique, non-null identifier for each row", "An encrypted password", "A JSON column", "A backup log"], "A unique, non-null identifier for each row"),
    q("Backend & APIs", "core", "What does a foreign key constraint enforce?", ["Referential integrity between two related tables", "Alphabetical sorting", "TLS encryption", "JSON compression"], "Referential integrity between two related tables"),
    q("Security & CIA", "core", "Authentication vs. Authorization:", ["Authentication verifies who you are; authorization checks what you can access", "They mean the same thing", "Authorization is only for passwords", "Authentication is only for SQL"], "Authentication verifies who you are; authorization checks what you can access"),
    q("Security & CIA", "core", "Why hash user passwords with bcrypt or Argon2 instead of storing plaintext?", ["Even if the database leaks, attackers cannot directly read passwords", "Hashing makes SQL queries faster", "Browsers require hashed passwords in URLs", "It compresses strings"], "Even if the database leaks, attackers cannot directly read passwords"),
    q("Git & Tooling", "core", "Why store database URLs and JWT secrets in environment variables?", ["Separates secrets from source code and varies config per environment", "Makes Node.js compile to C++", "Required by HTML", "Disables CORS"], "Separates secrets from source code and varies config per environment"),
    q("System Design", "core", "What does JSON stand for in REST APIs?", ["JavaScript Object Notation", "Java Standard Output Network", "Joined SQL Object Node", "Just-in-time Server Object"], "JavaScript Object Notation"),
    q("Backend & APIs", "core", "Why use HTTPS instead of plain HTTP for API traffic?", ["Encrypts data in transit and verifies server identity via TLS", "Makes images larger", "Skips DNS lookup", "Bypasses ports"], "Encrypts data in transit and verifies server identity via TLS"),
    // 11-20 Practical Core
    q("Backend & APIs", "core", "What prevents SQL injection when querying PostgreSQL from an API?", ["Parameterized queries / prepared statements", "String concatenation with trim()", "Using GET instead of POST", "Hiding table names in CSS"], "Parameterized queries / prepared statements"),
    q("Backend & APIs", "core", "Why add a database index on a frequently queried `user_id` column?", ["Avoids full table scans and speeds up filtered lookups and JOINs", "Prevents null values", "Encrypts the column", "Reduces disk space"], "Avoids full table scans and speeds up filtered lookups and JOINs"),
    q("Backend & APIs", "core", "What does `PUT` vs `PATCH` conventionally mean in REST APIs?", ["PUT replaces the full resource; PATCH applies a partial update", "PATCH deletes the resource", "PUT is read-only", "They are identical"], "PUT replaces the full resource; PATCH applies a partial update"),
    q("Security & CIA", "core", "What does Row-Level Security (RLS) in PostgreSQL enforce?", ["Per-row read/write policies enforced directly at the database layer", "Frontend dark mode", "DNS load balancing", "Rate limiting by IP"], "Per-row read/write policies enforced directly at the database layer"),
    q("Security & CIA", "core", "Why set `HttpOnly` on a session cookie?", ["Prevents client-side JavaScript from reading the cookie via document.cookie", "Makes cookies expire in 1 second", "Compresses headers", "Disables HTTPS"], "Prevents client-side JavaScript from reading the cookie via document.cookie"),
    q("System Design", "core", "Why use pagination (limit/offset or cursor) on a `/jobs` endpoint?", ["Prevents loading thousands of rows into memory and slowing responses", "Required by JSON", "Improves password hashing", "Disables caching"], "Prevents loading thousands of rows into memory and slowing responses"),
    q("System Design", "core", "What is a cache (like Redis) commonly used for in backend services?", ["Serving frequent reads from memory to reduce database load", "Replacing primary keys", "Compiling TypeScript", "Sending emails"], "Serving frequent reads from memory to reduce database load"),
    q("Backend & APIs", "core", "When an API validates request payloads with Zod/schema validation and fails, what status code fits best?", ["400 Bad Request (or 422)", "200 OK", "503 Service Unavailable", "301 Moved Permanently"], "400 Bad Request (or 422)"),
    q("Git & Tooling", "core", "Why use database migration files (`schema.sql`) instead of manual UI edits?", ["Changes are version-controlled, reviewable, and reproducible across environments", "Manual edits are encrypted", "SQL files bypass RLS", "Migrations delete old data"], "Changes are version-controlled, reviewable, and reproducible across environments"),
    q("Security & CIA", "core", "What is CORS (Cross-Origin Resource Sharing)?", ["Browser security mechanism controlling which origins can read responses from an API", "A SQL join type", "A Docker network driver", "A password hashing algorithm"], "Browser security mechanism controlling which origins can read responses from an API"),
    // 21-25 Limit-Check
    q("Backend & APIs", "limit", "[Limit Check] An endpoint queries 50 projects, then runs 1 query per project for comments (51 queries total). What is this called and how do you fix it?", ["N+1 query problem; fix with a JOIN or batched `IN (...)` query", "Deadlock; fix by rebooting Postgres", "CORS error; fix with headers", "Memory leak; fix with CSS"], "N+1 query problem; fix with a JOIN or batched `IN (...)` query"),
    q("Security & CIA", "limit", "[Limit Check] A Postgres RLS policy on `profiles` queries `profiles` inside its own `USING` clause and throws infinite recursion. What fixes it?", ["Move the role lookup into a `SECURITY DEFINER` function", "Disable RLS permanently", "Add more indexes", "Use VARCHAR instead of TEXT"], "Move the role lookup into a `SECURITY DEFINER` function"),
    q("System Design", "limit", "[Limit Check] Two concurrent requests read balance = $100 and both subtract $60, leaving $40 instead of rejecting the second. What prevents this race condition?", ["Database transaction with row-level locking (`SELECT ... FOR UPDATE`) or atomic conditional update", "Adding a 2-second sleep", "Client-side validation only", "Using GET requests"], "Database transaction with row-level locking (`SELECT ... FOR UPDATE`) or atomic conditional update"),
    q("System Design", "limit", "[Limit Check] Payment webhooks can be delivered more than once. How do you make your webhook handler safe?", ["Store and check an idempotency key in a unique DB column before processing", "Return 500 on every request", "Disable TLS", "Process only on Mondays"], "Store and check an idempotency key in a unique DB column before processing"),
    q("Backend & APIs", "limit", "[Limit Check] A serverless API exhausts Postgres connection limits under traffic spikes. What architectural piece solves this?", ["Connection pooling (e.g., PgBouncer / Supabase Pooler)", "Increasing font size", "Removing primary keys", "Switching to FTP"], "Connection pooling (e.g., PgBouncer / Supabase Pooler)"),
  ],

  "Full Stack Development": [
    // 1-10 Foundations
    q("HTML", "core", "What is the role of the browser vs. the server in a web app?", ["Browser renders UI and sends requests; server handles auth, DB, and business logic", "Browser runs PostgreSQL directly", "Server renders monitor pixels", "They are identical"], "Browser renders UI and sends requests; server handles auth, DB, and business logic"),
    q("HTML", "core", "Which HTML element groups form controls with a shared label?", ["<fieldset>", "<span>", "<b>", "<meta>"], "<fieldset>"),
    q("CSS", "core", "What does `box-sizing: border-box` prevent?", ["Padding and borders unexpectedly expanding an element past its set width", "Images from loading", "JavaScript errors", "SQL timeouts"], "Padding and borders unexpectedly expanding an element past its set width"),
    q("JavaScript", "core", "What does `JSON.stringify()` do before sending data in a `POST` body?", ["Converts a JS object into a JSON-formatted string", "Encrypts the payload with AES", "Parses HTML into DOM", "Sends an email"], "Converts a JS object into a JSON-formatted string"),
    q("JavaScript", "core", "What does `async / await` simplify in JavaScript?", ["Writing and reading asynchronous Promise-based code", "Styling CSS Grid", "Creating SQL tables", "Compressing PNGs"], "Writing and reading asynchronous Promise-based code"),
    q("React & UI", "core", "In React, what triggers a component to re-render?", ["State updates (`setState`) or changed props from a parent", "Adding a comment in code", "Renaming a CSS file", "Opening DevTools"], "State updates (`setState`) or changed props from a parent"),
    q("Backend & APIs", "core", "Which HTTP status code represents a server-side unhandled exception?", ["500", "200", "201", "304"], "500"),
    q("Backend & APIs", "core", "Why normalize related data into separate SQL tables with foreign keys?", ["Avoids duplicate data and keeps updates consistent", "Makes CSS shorter", "Disables authentication", "Required by Tailwind"], "Avoids duplicate data and keeps updates consistent"),
    q("Git & Tooling", "core", "What is the purpose of a `.env.local.example` file in a repo?", ["Documents required env var names without exposing real secret values", "Stores production passwords", "Runs unit tests", "Replaces package.json"], "Documents required env var names without exposing real secret values"),
    q("Backend & APIs", "core", "Why must authorization checks happen on the server/database, not just by hiding UI buttons?", ["Anyone can inspect network calls and send direct HTTP requests to endpoints", "CSS hides buttons slowly", "Browsers block server checks", "React cannot render buttons"], "Anyone can inspect network calls and send direct HTTP requests to endpoints"),
    // 11-20 Practical Core
    q("React & UI", "core", "In Next.js App Router, why keep database secrets only in Server Components or API routes?", ["Client Components are bundled and sent to the user's browser", "Server Components cannot run JavaScript", "Browsers block TypeScript", "Cookies only work in CSS"], "Client Components are bundled and sent to the user's browser"),
    q("Backend & APIs", "core", "Why prefix public browser env vars with `NEXT_PUBLIC_` in Next.js?", ["Explicitly opts safe public keys into the client bundle while keeping private keys server-only", "Encrypts the key", "Makes builds 10x faster", "Required by PostgreSQL"], "Explicitly opts safe public keys into the client bundle while keeping private keys server-only"),
    q("JavaScript", "core", "When submitting a form in React, why call `e.preventDefault()`?", ["Prevents the browser's full-page reload so JS can handle the async submit", "Clears all cookies", "Validates SQL syntax", "Triggers CSS hover"], "Prevents the browser's full-page reload so JS can handle the async submit"),
    q("CSS", "core", "How do you prevent long unbroken URLs from overflowing a mobile card?", ["Apply `break-all` / `overflow-wrap: anywhere` or `truncate`", "Set `z-index: 10`", "Use `display: inline`", "Remove padding"], "Apply `break-all` / `overflow-wrap: anywhere` or `truncate`"),
    q("Backend & APIs", "core", "What does an `upsert` operation do in Supabase/PostgreSQL?", ["Inserts a row or updates it if a unique/primary key conflict occurs", "Deletes all rows", "Drops a column", "Restarts auth"], "Inserts a row or updates it if a unique/primary key conflict occurs"),
    q("React & UI", "core", "Why show loading and empty states in data-driven UIs?", ["Gives clear feedback while requests are in flight or when zero rows exist", "Required by HTTP 200", "Makes SQL faster", "Avoids TypeScript"], "Gives clear feedback while requests are in flight or when zero rows exist"),
    q("Git & Tooling", "core", "What happens when you push to `main` on a Vercel-connected GitHub repo?", ["Vercel automatically runs `npm run build` and deploys the new production build", "Supabase drops all tables", "Localhost stops", "Nothing"], "Vercel automatically runs `npm run build` and deploys the new production build"),
    q("Backend & APIs", "core", "Why use HTTP-only cookies for SSR auth sessions instead of `localStorage`?", ["Server routes and middleware can read cookies on initial SSR request", "localStorage has 1GB limit", "Cookies are unencrypted", "localStorage breaks CSS"], "Server routes and middleware can read cookies on initial SSR request"),
    q("JavaScript", "core", "What is the cleanest way to run two independent `fetch()` calls concurrently?", ["`await Promise.all([fetchA(), fetchB()])`", "Nest one inside the other's `.then()`", "Use a `while(true)` loop", "Call `setTimeout`"], "`await Promise.all([fetchA(), fetchB()])`"),
    q("HTML", "core", "Why add `rel=\"noreferrer\"` when opening external user-submitted URLs with `target=\"_blank\"`?", ["Protects privacy/referrer info and prevents reverse-tabnabbing", "Loads CSS faster", "Forces HTTPS", "Translates language"], "Protects privacy/referrer info and prevents reverse-tabnabbing"),
    // 21-25 Limit-Check
    q("React & UI", "limit", "[Limit Check] A hydration mismatch warning appears in Next.js when rendering `new Date().toLocaleTimeString()` in a Server+Client component. Why?", ["Server and client render different timestamps/timezones during initial hydration", "Tailwind CSS v4 blocks Date()", "Postgres changed timezone", "JSON.parse failed"], "Server and client render different timestamps/timezones during initial hydration"),
    q("Backend & APIs", "limit", "[Limit Check] You enabled RLS on a table in Supabase, and now authenticated inserts fail with `42501 permission denied`. What are the two things to check?", ["Both table `GRANT` privileges for `authenticated` and an `INSERT ... WITH CHECK` RLS policy", "Only CSS borders", "Only Vercel domain name", "Only browser cache"], "Both table `GRANT` privileges for `authenticated` and an `INSERT ... WITH CHECK` RLS policy"),
    q("JavaScript", "limit", "[Limit Check] An optimistic UI update adds a card immediately, then the API returns 500. What must the catch block do?", ["Roll back the optimistic state and surface an error message", "Reload the OS", "Delete localStorage", "Ignore the 500"], "Roll back the optimistic state and surface an error message"),
    q("Backend & APIs", "limit", "[Limit Check] A user signs up, `auth.users` gets a row, but `public.profiles` stays empty. Where is the bug?", ["The `on_auth_user_created` trigger or its `SECURITY DEFINER` insert permissions failed", "CSS font didn't load", "Vercel cache is full", "React key prop is missing"], "The `on_auth_user_created` trigger or its `SECURITY DEFINER` insert permissions failed"),
    q("React & UI", "limit", "[Limit Check] A dynamic route `/flows/[id]` reads `params.id` synchronously in Next.js 16 and TypeScript fails. Why?", ["In Next.js 15/16, `params` is a Promise and must be awaited", "Dynamic routes only accept numbers", "params was renamed to query", "TypeScript forbids brackets"], "In Next.js 15/16, `params` is a Promise and must be awaited"),
  ],

  "Cybersecurity": [
    // 1-10 True Foundations (NO exploits in Q1-10!)
    q("Linux & Networking", "core", "What is the role of an IP address on a network?", ["Uniquely identifies a device/host on an IP network for packet routing", "Encrypts passwords", "Compiles C code", "Stores browser cookies"], "Uniquely identifies a device/host on an IP network for packet routing"),
    q("Linux & Networking", "core", "Which default TCP port does HTTPS traffic use?", ["443", "80", "22", "53"], "443"),
    q("Linux & Networking", "core", "What does DNS translate?", ["Human-readable domain names into IP addresses", "HTML into CSS", "Passwords into hashes", "Files into zip archives"], "Human-readable domain names into IP addresses"),
    q("Linux & Networking", "core", "In Linux, what does `chmod 600 secret.key` set?", ["Read and write for the owner only; no access for group or others", "Execute permission for everyone", "Deletes the file", "Makes it a directory"], "Read and write for the owner only; no access for group or others"),
    q("Linux & Networking", "core", "Which Linux command lists running processes?", ["`ps aux`", "`mkdir`", "`chmod`", "`echo`"], "`ps aux`"),
    q("Security & CIA", "core", "What are the three pillars of the CIA Triad in information security?", ["Confidentiality, Integrity, Availability", "Cookies, Identity, Auth", "Cloud, Internet, APIs", "CPU, Input, Access"], "Confidentiality, Integrity, Availability"),
    q("Security & CIA", "core", "Which CIA pillar ensures data has NOT been tampered with in transit or at rest?", ["Integrity", "Availability", "Confidentiality", "Latency"], "Integrity"),
    q("Security & CIA", "core", "What does the Principle of Least Privilege mean?", ["Grant users and services only the minimum permissions needed for their task", "Give everyone admin access", "Disable all logins", "Share one root password"], "Grant users and services only the minimum permissions needed for their task"),
    q("Security & CIA", "core", "How does HTTPS protect data compared to HTTP?", ["Encrypts traffic with TLS so intermediaries cannot read or alter payloads", "Makes websites load offline", "Hides the domain name from DNS", "Replaces passwords"], "Encrypts traffic with TLS so intermediaries cannot read or alter payloads"),
    q("Security & CIA", "core", "What is the difference between symmetric and asymmetric encryption?", ["Symmetric uses one shared key; asymmetric uses a public/private key pair", "Asymmetric cannot encrypt text", "Symmetric is only for CSS", "They are identical"], "Symmetric uses one shared key; asymmetric uses a public/private key pair"),
    // 11-20 Practical Core
    q("Security & CIA", "core", "Why is hashing used for passwords instead of encryption?", ["Hashing is one-way; you verify without ever needing to decrypt the password", "Encryption is slower", "Hashing compresses images", "Browsers only send hashes"], "Hashing is one-way; you verify without ever needing to decrypt the password"),
    q("Security & CIA", "core", "What does MFA (Multi-Factor Authentication) combine?", ["Two or more independent factors (something you know, have, or are)", "Two different passwords", "Two browsers", "Two IP addresses"], "Two or more independent factors (something you know, have, or are)"),
    q("Backend & APIs", "core", "What prevents SQL Injection in database queries?", ["Parameterized queries / prepared statements", "Using POST instead of GET", "Hiding error messages in CSS", "Base64 encoding"], "Parameterized queries / prepared statements"),
    q("Backend & APIs", "core", "What does Cross-Site Scripting (XSS) allow an attacker to do?", ["Execute malicious JavaScript in a victim's browser session", "Reboot the Linux kernel", "Bypass DNS", "Format hard drives"], "Execute malicious JavaScript in a victim's browser session"),
    q("Backend & APIs", "core", "Which cookie attribute prevents JavaScript (`document.cookie`) from accessing a session token?", ["HttpOnly", "Max-Age", "Path=/", "Domain"], "HttpOnly"),
    q("Linux & Networking", "core", "What does a firewall (or AWS Security Group) control?", ["Allowed inbound and outbound network traffic by IP, protocol, and port", "SQL table schemas", "React state", "Password complexity"], "Allowed inbound and outbound network traffic by IP, protocol, and port"),
    q("Security & CIA", "core", "What is Broken Access Control (OWASP #1)?", ["A user can view or modify resources belonging to another user or role", "A slow CSS animation", "An expired domain", "A 404 page"], "A user can view or modify resources belonging to another user or role"),
    q("Linux & Networking", "core", "Why disable root SSH password login and require SSH keys?", ["Prevents brute-force password guessing against port 22", "Makes SSH use port 80", "Disables TLS", "Speeds up Git"], "Prevents brute-force password guessing against port 22"),
    q("Backend & APIs", "core", "What is the purpose of rate limiting on a `/login` endpoint?", ["Slows down credential-stuffing and brute-force attacks", "Improves SQL joins", "Increases cookie size", "Bypasses MFA"], "Slows down credential-stuffing and brute-force attacks"),
    q("Security & CIA", "core", "Why must security-sensitive checks never rely solely on client-side validation?", ["Attackers can bypass the UI and send raw requests with curl or Postman", "Browsers disable JS", "Client validation is encrypted", "Servers cannot read JSON"], "Attackers can bypass the UI and send raw requests with curl or Postman"),
    // 21-25 Limit-Check
    q("Security & CIA", "limit", "[Limit Check] An API uses JWTs signed with HS256, and an attacker changes `alg` to `none`. What defends against this?", ["Explicitly enforce the expected signing algorithm on the server when verifying", "Store the JWT in localStorage", "Use Base64 twice", "Increase token expiry"], "Explicitly enforce the expected signing algorithm on the server when verifying"),
    q("Backend & APIs", "limit", "[Limit Check] A user changes `/api/invoices/104` to `/api/invoices/105` and sees another company's invoice. What vulnerability is this?", ["IDOR (Insecure Direct Object Reference) — missing ownership check", "XSS", "DNS spoofing", "Buffer overflow"], "IDOR (Insecure Direct Object Reference) — missing ownership check"),
    q("Linux & Networking", "limit", "[Limit Check] You suspect a compromised container is opening an outbound reverse shell. Which command inspects active sockets and ports?", ["`ss -tulpn` or `netstat -tulpn`", "`ls -la`", "`cat /etc/hosts`", "`pwd`"], "`ss -tulpn` or `netstat -tulpn`"),
    q("Security & CIA", "limit", "[Limit Check] A public S3 bucket accidentally exposed customer PDFs. Which two controls prevent this by default?", ["Enable S3 Block Public Access and use short-lived pre-signed URLs", "Rename the files", "Use HTTP instead of HTTPS", "Disable IAM"], "Enable S3 Block Public Access and use short-lived pre-signed URLs"),
    q("Security & CIA", "limit", "[Limit Check] Why does CSRF (Cross-Site Request Forgery) target cookie-based auth, and what mitigates it?", ["Browsers auto-attach cookies on cross-site requests; mitigate with `SameSite=Lax/Strict` + CSRF tokens", "CSRF steals localStorage; mitigate with CSS", "CSRF targets SSH; mitigate with ports", "It only affects GET"], "Browsers auto-attach cookies on cross-site requests; mitigate with `SameSite=Lax/Strict` + CSRF tokens"),
  ],

  "DevOps & Cloud": [
    // 1-10 True Foundations
    q("Linux & Networking", "core", "In Linux, what does the command `pwd` output?", ["Current working directory path", "User password", "Process list", "Disk usage"], "Current working directory path"),
    q("Linux & Networking", "core", "What does `grep -rn \"PORT\" .` do?", ["Recursively searches files for \"PORT\" with line numbers", "Deletes files named PORT", "Restarts nginx", "Creates a symlink"], "Recursively searches files for \"PORT\" with line numbers"),
    q("Linux & Networking", "core", "What is DNS responsible for?", ["Resolving domain names into IP addresses", "Compiling containers", "Encrypting S3 buckets", "Running cron jobs"], "Resolving domain names into IP addresses"),
    q("Linux & Networking", "core", "What is the difference between TCP and UDP?", ["TCP guarantees ordered, reliable delivery; UDP is connectionless and lower-overhead", "UDP is encrypted by default", "TCP only works on localhost", "They are identical"], "TCP guarantees ordered, reliable delivery; UDP is connectionless and lower-overhead"),
    q("Git & Tooling", "core", "Why use Git branches for new features?", ["Isolates work-in-progress so `main` stays deployable", "Compresses Docker images", "Replaces CI/CD", "Deletes merge conflicts"], "Isolates work-in-progress so `main` stays deployable"),
    q("Git & Tooling", "core", "What does `git pull` do?", ["Fetches and merges/rebases remote changes into your current branch", "Pushes local commits", "Deletes remote branches", "Initializes a repo"], "Fetches and merges/rebases remote changes into your current branch"),
    q("Cloud & AWS", "core", "What is AWS S3 primarily used for?", ["Durable object storage for files, backups, and static assets", "Running relational SQL", "SSH tunneling", "Managing Git"], "Durable object storage for files, backups, and static assets"),
    q("Cloud & AWS", "core", "What does IAM stand for in AWS?", ["Identity and Access Management", "Internet Application Monitor", "Internal Asset Memory", "Instance Auto Migration"], "Identity and Access Management"),
    q("Cloud & AWS", "core", "What problem does Docker solve?", ["Packages an app with its exact runtime and dependencies so it runs consistently everywhere", "Replaces Git", "Provides free domain names", "Writes SQL queries"], "Packages an app with its exact runtime and dependencies so it runs consistently everywhere"),
    q("Cloud & AWS", "core", "What is a CDN (like CloudFront or Cloudflare)?", ["Network of edge servers caching assets geographically close to users", "A Linux text editor", "A SQL database", "An SSH key"], "Network of edge servers caching assets geographically close to users"),
    // 11-20 Practical Core
    q("Cloud & AWS", "core", "What is the difference between a Docker image and a Docker container?", ["An image is a read-only template; a container is a running instance of that image", "A container is stored on GitHub", "They are identical", "Images only run on Windows"], "An image is a read-only template; a container is a running instance of that image"),
    q("Cloud & AWS", "core", "Which Azure service is equivalent to AWS S3?", ["Azure Blob Storage", "Azure Functions", "Azure Virtual Network", "Azure Key Vault"], "Azure Blob Storage"),
    q("Git & Tooling", "core", "What does CI (Continuous Integration) automate on every pull request?", ["Linting, type-checking, tests, and build verification", "Manual server SSH", "Buying domains", "Deleting branches"], "Linting, type-checking, tests, and build verification"),
    q("Linux & Networking", "core", "What is an EC2 Security Group?", ["A stateful virtual firewall controlling inbound/outbound traffic to instances", "An IAM user group", "A DNS A-record", "A billing alert"], "A stateful virtual firewall controlling inbound/outbound traffic to instances"),
    q("Cloud & AWS", "core", "Why use multi-stage builds in a Dockerfile?", ["Excludes build tools/devDependencies from the final image to shrink size and attack surface", "Runs 2 containers on port 80", "Disables caching", "Encrypts logs"], "Excludes build tools/devDependencies from the final image to shrink size and attack surface"),
    q("Linux & Networking", "core", "Which DNS record type maps a domain name to an IPv4 address?", ["A record", "MX record", "TXT record", "CNAME only"], "A record"),
    q("Cloud & AWS", "core", "What is a \"cold start\" in serverless functions (AWS Lambda)?", ["Initial latency when the platform provisions a new execution environment", "A crashed EC2 disk", "An expired SSL cert", "A failed DNS lookup"], "Initial latency when the platform provisions a new execution environment"),
    q("Git & Tooling", "core", "Why pin dependency versions with `package-lock.json` (`npm ci`) in CI?", ["Ensures deterministic, identical dependency trees across builds", "Makes node_modules invisible", "Skips TypeScript", "Auto-deploys to S3"], "Ensures deterministic, identical dependency trees across builds"),
    q("Cloud & AWS", "core", "Why place CloudFront in front of a private S3 static site bucket?", ["Enforces HTTPS, caches globally, and keeps the S3 bucket private via OAC", "Runs PostgreSQL inside S3", "Replaces IAM", "Disables DNS"], "Enforces HTTPS, caches globally, and keeps the S3 bucket private via OAC"),
    q("Linux & Networking", "core", "What does `tail -f /var/log/nginx/error.log` do?", ["Streams new lines appended to the log file in real time", "Deletes the log file", "Restarts nginx", "Shows CPU cores"], "Streams new lines appended to the log file in real time"),
    // 21-25 Limit-Check
    q("Cloud & AWS", "limit", "[Limit Check] A Docker container starts and exits immediately with code 0 even though nginx is installed. Why?", ["Nginx daemonized into the background; containers need a foreground process (`daemon off;`)", "Docker requires root on Windows", "Port 80 is read-only", "Images cannot run nginx"], "Nginx daemonized into the background; containers need a foreground process (`daemon off;`)"),
    q("Linux & Networking", "limit", "[Limit Check] An EC2 app works on `curl localhost:3000` inside the VM, but times out from your browser. What two checks solve it?", ["Ensure app binds to `0.0.0.0` (not `127.0.0.1`) and Security Group allows inbound port 3000/443", "Change DNS to MX", "Increase RAM only", "Delete `.gitignore`"], "Ensure app binds to `0.0.0.0` (not `127.0.0.1`) and Security Group allows inbound port 3000/443"),
    q("Cloud & AWS", "limit", "[Limit Check] During an AWS-to-Azure migration, how do you cut over DNS with minimal downtime?", ["Lower DNS TTL ahead of time (e.g. 60s), sync data, verify health, then switch DNS", "Delete the AWS account first", "Set TTL to 7 days", "Hardcode IPs in HTML"], "Lower DNS TTL ahead of time (e.g. 60s), sync data, verify health, then switch DNS"),
    q("Git & Tooling", "limit", "[Limit Check] A GitHub Actions deploy job fails because `AWS_ACCESS_KEY_ID` was stored in a PR from a fork. Why?", ["GitHub hides repository secrets from forked PRs by default to prevent exfiltration", "AWS blocks GitHub IPs", "YAML doesn't support underscores", "npm ci deletes env vars"], "GitHub hides repository secrets from forked PRs by default to prevent exfiltration"),
    q("Cloud & AWS", "limit", "[Limit Check] Why prefer IAM Roles (OIDC) over long-lived static IAM Access Keys in CI/CD?", ["Short-lived temporary credentials eliminate leaked static keys", "OIDC is free only on Fridays", "Static keys cannot write to S3", "Roles bypass MFA"], "Short-lived temporary credentials eliminate leaked static keys"),
  ],

  "AI & Data Science": [
    // 1-10 True Foundations
    q("Python & Core", "core", "In Python, which data structure maps unique keys to values with average O(1) lookup?", ["dict", "list", "tuple", "str"], "dict"),
    q("Python & Core", "core", "What is the difference between a Python `list` and a `tuple`?", ["Lists are mutable; tuples are immutable", "Tuples cannot hold numbers", "Lists are faster for hashing", "They are identical"], "Lists are mutable; tuples are immutable"),
    q("ML & Data", "core", "Which Python library is standard for tabular DataFrames and CSV cleaning?", ["Pandas", "Flask", "Pygame", "Requests"], "Pandas"),
    q("ML & Data", "core", "When is median preferred over mean for summarizing a numeric column?", ["When the data has strong outliers or skewed distribution", "When all values are identical", "When values are strings", "Never"], "When the data has strong outliers or skewed distribution"),
    q("ML & Data", "core", "What is the difference between supervised and unsupervised learning?", ["Supervised learns from labeled targets; unsupervised finds structure in unlabeled data", "Unsupervised requires GPUs", "Supervised only uses SQL", "They are identical"], "Supervised learns from labeled targets; unsupervised finds structure in unlabeled data"),
    q("ML & Data", "core", "Predicting house prices in dollars is an example of:", ["Regression", "Classification", "Clustering", "Dimensionality reduction"], "Regression"),
    q("Backend & APIs", "core", "In SQL, which clause filters rows BEFORE grouping with `GROUP BY`?", ["WHERE", "HAVING", "ORDER BY", "LIMIT"], "WHERE"),
    q("Backend & APIs", "core", "What does `SELECT COUNT(*) FROM users WHERE active = true;` return?", ["Number of active user rows", "All columns of active users", "Deletes inactive users", "Average user ID"], "Number of active user rows"),
    q("ML & Data", "core", "Why split a dataset into training and test sets?", ["To measure how well the model generalizes to unseen data", "To double the dataset size", "To remove missing values", "To speed up Pandas"], "To measure how well the model generalizes to unseen data"),
    q("ML & Data", "core", "What is overfitting?", ["Model memorizes training noise and performs poorly on unseen test data", "Model trains too quickly", "Dataset has too many rows", "Accuracy is 0%"], "Model memorizes training noise and performs poorly on unseen test data"),
    // 11-20 Practical Core
    q("ML & Data", "core", "Which Pandas expression counts missing values per column?", ["`df.isna().sum()`", "`df.dropna()`", "`df.head()`", "`df.describe()`"], "`df.isna().sum()`"),
    q("ML & Data", "core", "Why must `StandardScaler` be fit ONLY on the training split?", ["Fitting on test data leaks test distribution statistics into training", "Scikit-learn throws a syntax error", "It reduces dataset size", "It converts floats to ints"], "Fitting on test data leaks test distribution statistics into training"),
    q("ML & Data", "core", "Why can Accuracy mislead on a 99% negative / 1% positive fraud dataset?", ["Predicting all negatives achieves 99% accuracy while catching 0% of fraud", "Accuracy cannot be computed on ints", "Python rounds it to 0", "It requires neural nets"], "Predicting all negatives achieves 99% accuracy while catching 0% of fraud"),
    q("ML & Data", "core", "What does Precision measure in binary classification?", ["Of all predicted positives, what fraction were actually positive", "Of all actual positives, how many were found", "Total correct / total rows", "Training loss"], "Of all predicted positives, what fraction were actually positive"),
    q("ML & Data", "core", "What does Recall measure?", ["Of all actual positives, what fraction did the model correctly identify", "False positives / total negatives", "Model inference speed", "Number of features"], "Of all actual positives, what fraction did the model correctly identify"),
    q("Python & Core", "core", "Why vectorize operations with NumPy instead of Python `for` loops on large arrays?", ["Runs contiguous C-level loops, orders of magnitude faster", "Uses less readable syntax", "Avoids imports", "Converts CSV to HTML"], "Runs contiguous C-level loops, orders of magnitude faster"),
    q("ML & Data", "core", "Why use k-fold cross-validation instead of a single train/val split on small datasets?", ["Reduces variance of the validation estimate by averaging across k splits", "Doubles test accuracy", "Skips feature scaling", "Eliminates overfitting completely"], "Reduces variance of the validation estimate by averaging across k splits"),
    q("Backend & APIs", "core", "In SQL, what is the difference between `INNER JOIN` and `LEFT JOIN`?", ["LEFT JOIN keeps all rows from the left table even without a match on the right", "INNER JOIN keeps nulls", "LEFT JOIN sorts descending", "They are identical"], "LEFT JOIN keeps all rows from the left table even without a match on the right"),
    q("ML & Data", "core", "What does Dropout do during neural network training?", ["Randomly zeros a fraction of activations to reduce co-adaptation and overfitting", "Deletes training rows", "Increases learning rate", "Normalizes SQL tables"], "Randomly zeros a fraction of activations to reduce co-adaptation and overfitting"),
    q("ML & Data", "core", "Why inspect a confusion matrix instead of a single metric?", ["Shows exact breakdown of TP, FP, TN, and FN errors", "Replaces test sets", "Trains faster", "Removes outliers"], "Shows exact breakdown of TP, FP, TN, and FN errors"),
    // 21-25 Limit-Check
    q("ML & Data", "limit", "[Limit Check] A churn model gets 98% AUC in offline evaluation, but fails in production. You find a feature `cancelled_at_timestamp` was included. What happened?", ["Target leakage—a post-outcome feature unavailable at prediction time leaked the label", "Underfitting", "Too much regularization", "Missing GPU drivers"], "Target leakage—a post-outcome feature unavailable at prediction time leaked the label"),
    q("ML & Data", "limit", "[Limit Check] In time-series forecasting, why does random `train_test_split` produce overly optimistic scores?", ["Future observations leak into training; you must use chronological time-based splits", "Random split deletes timestamps", "Pandas sorts alphabetically", "MSE becomes negative"], "Future observations leak into training; you must use chronological time-based splits"),
    q("ML & Data", "limit", "[Limit Check] High-cardinality categorical IDs (like `user_id`) are one-hot encoded and validation error spikes. Why?", ["Explodes feature dimensionality and causes the model to memorize IDs", "One-hot encoding only works on booleans", "SQL rejects wide tables", "It lowers training accuracy"], "Explodes feature dimensionality and causes the model to memorize IDs"),
    q("Python & Core", "limit", "[Limit Check] A Pandas merge silently triples your DataFrame row count. What is the most likely cause?", ["Duplicate keys on the join column creating a many-to-many Cartesian expansion", "Missing `import numpy`", "UTF-8 encoding", "Float precision"], "Duplicate keys on the join column creating a many-to-many Cartesian expansion"),
    q("ML & Data", "limit", "[Limit Check] Your training loss decreases steadily while validation loss starts rising after epoch 8. What should you apply?", ["Early stopping / stronger regularization (L2, dropout) or more training data", "Increase model size 10x", "Train for 200 more epochs", "Remove validation set"], "Early stopping / stronger regularization (L2, dropout) or more training data"),
  ],

  "UI/UX Design": [
    // 1-10 True Foundations
    q("UI/UX & Figma", "core", "What is visual hierarchy in UI design?", ["Arranging size, contrast, and spacing so users immediately see what matters most", "Using as many colors as possible", "Centering every paragraph", "Adding drop shadows everywhere"], "Arranging size, contrast, and spacing so users immediately see what matters most"),
    q("UI/UX & Figma", "core", "Why do design systems like Linear and Stripe use a strict 4pt/8pt spacing scale?", ["Creates consistent visual rhythm and eliminates arbitrary pixel guessing", "Makes PNGs smaller", "Required by Figma", "Disables responsive layouts"], "Creates consistent visual rhythm and eliminates arbitrary pixel guessing"),
    q("UI/UX & Figma", "core", "What is the minimum WCAG AA contrast ratio for normal body text?", ["4.5:1", "1.5:1", "2.0:1", "12:1"], "4.5:1"),
    q("UI/UX & Figma", "core", "What does Jakob's Law state?", ["Users spend most of their time on other sites, so they prefer familiar patterns", "Always invent new navigation icons", "Never use labels on buttons", "Put primary CTAs in the footer"], "Users spend most of their time on other sites, so they prefer familiar patterns"),
    q("UI/UX & Figma", "core", "What does Hick's Law advise for menus and forms?", ["Reducing unnecessary choices speeds up user decisions and lowers cognitive load", "Show 50 buttons in every sidebar", "Hide submit buttons", "Use 5 fonts per page"], "Reducing unnecessary choices speeds up user decisions and lowers cognitive load"),
    q("UI/UX & Figma", "core", "What is wireframing used for?", ["Validating layout, flow, and hierarchy quickly before visual polish", "Writing production CSS", "Setting up PostgreSQL", "Exporting SVGs"], "Validating layout, flow, and hierarchy quickly before visual polish"),
    q("UI/UX & Figma", "core", "In Figma, what is the difference between a Group and a Frame?", ["Frames support Auto-Layout, clipping, and constraints; Groups are just bounding boxes", "Groups support component variants", "Frames cannot be exported", "They are identical"], "Frames support Auto-Layout, clipping, and constraints; Groups are just bounding boxes"),
    q("HTML", "core", "Why should every form input have a visible label (not just placeholder text)?", ["Placeholders disappear when typing and hurt accessibility and scanning", "Labels make fonts bold", "Inputs cannot submit without labels", "Required by SVG"], "Placeholders disappear when typing and hurt accessibility and scanning"),
    q("UI/UX & Figma", "core", "Why avoid relying on color alone (e.g., red border only) to communicate errors?", ["Color-blind users may miss it; pair color with clear icon/text", "Red borders don't render in Safari", "It slows down Figma", "It increases file size"], "Color-blind users may miss it; pair color with clear icon/text"),
    q("CSS", "core", "What is \"whitespace\" (negative space) in interface design?", ["Intentional breathing room around elements that improves readability and grouping", "Wasted screen area to fill with banners", "White background color only", "Missing CSS"], "Intentional breathing room around elements that improves readability and grouping"),
    // 11-20 Practical Core
    q("UI/UX & Figma", "core", "Which Figma shortcut wraps selected layers into an Auto-Layout frame?", ["Shift + A", "Ctrl + G", "Alt + L", "Shift + F"], "Shift + A"),
    q("UI/UX & Figma", "core", "In Figma Auto-Layout, when should a button label or input use \"Fill container\"?", ["When it should stretch cleanly to match its parent card or column width", "When it must stay fixed 24px", "Only for logos", "To hide text"], "When it should stretch cleanly to match its parent card or column width"),
    q("UI/UX & Figma", "core", "Why group button states (`Default`, `Hover`, `Disabled`) as Component Variants?", ["Keeps one source of truth and lets designers swap states cleanly", "Adds audio effects", "Exports SQL", "Disables Auto-Layout"], "Keeps one source of truth and lets designers swap states cleanly"),
    q("UI/UX & Figma", "core", "Why name color tokens semantically (`surface-elevated`, `text-muted`) instead of `gray-900`?", ["Supports Light/Dark theming without rewriting component styles", "Required by browsers", "Shrinks SVG files", "Disables contrast"], "Supports Light/Dark theming without rewriting component styles"),
    q("UI/UX & Figma", "core", "Which format should you export UI icons from Figma for the web?", ["SVG", "BMP", "GIF", "72dpi JPG"], "SVG"),
    q("UI/UX & Figma", "core", "What is Progressive Disclosure in UX?", ["Showing essential actions first and revealing advanced options only when needed", "Hiding navigation forever", "Showing every database field at once", "Using bright gradients"], "Showing essential actions first and revealing advanced options only when needed"),
    q("UI/UX & Figma", "core", "What makes an empty state (e.g., 0 projects yet) well-designed?", ["Explains why it's empty and provides one clear next action", "Shows a blank white box", "Shows a 500 error", "Hides the page title"], "Explains why it's empty and provides one clear next action"),
    q("UI/UX & Figma", "core", "Why design destructive actions (e.g., Delete Account) with secondary/text styling + confirmation?", ["Prevents accidental clicks while keeping primary hierarchy clear", "Bright red everywhere looks good", "Browsers block red buttons", "Saves RAM"], "Prevents accidental clicks while keeping primary hierarchy clear"),
    q("CSS", "core", "What is a key difference between `1px solid` hairline borders vs heavy drop shadows for cards?", ["Hairline borders create crisp structure in dark/light mode without visual muddiness", "Borders cannot have radius", "Shadows are faster than borders", "Borders hide text"], "Hairline borders create crisp structure in dark/light mode without visual muddiness"),
    q("UI/UX & Figma", "core", "What should a developer handoff in Figma clearly specify?", ["Spacing tokens, typography scale, component states, and responsive constraints", "Only the app name", "Database passwords", "Git commit hashes"], "Spacing tokens, typography scale, component states, and responsive constraints"),
    // 21-25 Limit-Check
    q("UI/UX & Figma", "limit", "[Limit Check] A Kanban card has 12 badges, 4 buttons, and 3 paragraphs, making the board unreadable. Which UX fix aligns with Attio/Linear?", ["Show only 3–4 scannable fields on the card and move details into a right-side slide-over drawer", "Make the font 8px", "Use neon borders", "Put cards in a 1-column table"], "Show only 3–4 scannable fields on the card and move details into a right-side slide-over drawer"),
    q("UI/UX & Figma", "limit", "[Limit Check] Users keep missing an important tag filter because it's buried at the bottom of a long form, yet showing 40 checkboxes clutters the UI. Best pattern?", ["Collapsed-by-default expandable tag picker that opens a searchable popover on click", "40 always-visible checkboxes", "Remove tags completely", "Move to a separate website"], "Collapsed-by-default expandable tag picker that opens a searchable popover on click"),
    q("UI/UX & Figma", "limit", "[Limit Check] In Dark Mode, pure `#000000` background with `#FFFFFF` text causes eye strain/halation. What is the modern fix?", ["Use near-black canvas (`#08090A`) with off-white text (`#F7F8F8`) and subtle `1px` hairline steps", "Use bright yellow text", "Disable dark mode", "Add blur everywhere"], "Use near-black canvas (`#08090A`) with off-white text (`#F7F8F8`) and subtle `1px` hairline steps"),
    q("UI/UX & Figma", "limit", "[Limit Check] A modal opens over a page and keyboard `Tab` still focuses elements behind the modal. What accessibility requirement is missing?", ["Focus trap inside the modal + `Escape` to close + restore focus on close", "Larger border radius", "Higher font weight", "More padding"], "Focus trap inside the modal + `Escape` to close + restore focus on close"),
    q("UI/UX & Figma", "limit", "[Limit Check] Your Figma Auto-Layout card breaks when a user's name is 45 characters long. How do you fix it in Figma?", ["Set text layer to `Fill container` with truncation/wrap instead of fixed width", "Shorten the user's name", "Convert text to outline", "Remove Auto-Layout"], "Set text layer to `Fill container` with truncation/wrap instead of fixed width"),
  ],

  "Android Development": [
    // 1-10 True Foundations
    q("Android & Kotlin", "core", "In Kotlin, what is the difference between `val` and `var`?", ["`val` is read-only (immutable reference); `var` is mutable", "`var` is only for strings", "`val` is global", "They are identical"], "`val` is read-only (immutable reference); `var` is mutable"),
    q("Android & Kotlin", "core", "What does `String?` mean in Kotlin?", ["A nullable String that can hold text or `null`", "An optional CSS class", "A private variable", "An array of chars"], "A nullable String that can hold text or `null`"),
    q("Android & Kotlin", "core", "What does the safe-call operator `user?.name` do in Kotlin?", ["Returns `name` if `user` is non-null, otherwise evaluates to `null` without crashing", "Throws NullPointerException", "Converts user to JSON", "Deletes user"], "Returns `name` if `user` is non-null, otherwise evaluates to `null` without crashing"),
    q("Android & Kotlin", "core", "What is an `Activity` in Android?", ["An entry point representing a single screen with a user interface", "A SQLite table", "A Gradle plugin", "A background thread only"], "An entry point representing a single screen with a user interface"),
    q("Android & Kotlin", "core", "Which Android file declares app permissions, activities, and app metadata?", ["`AndroidManifest.xml`", "`package.json`", "`styles.css`", "`README.md`"], "`AndroidManifest.xml`"),
    q("Android & Kotlin", "core", "What is `Gradle` used for in Android projects?", ["Build automation, dependency management, and APK/AAB packaging", "Drawing UI icons", "Hosting APIs", "Querying Postgres"], "Build automation, dependency management, and APK/AAB packaging"),
    q("Android & Kotlin", "core", "In Jetpack Compose, what annotation marks a UI function?", ["`@Composable`", "`@Entity`", "`@Override`", "`@Inject`"], "`@Composable`"),
    q("Android & Kotlin", "core", "Why must network calls never run on Android's Main (UI) thread?", ["Blocks UI rendering and triggers an ANR (Application Not Responding) crash", "Kotlin forbids HTTP", "Main thread has no internet access", "Makes JSON larger"], "Blocks UI rendering and triggers an ANR (Application Not Responding) crash"),
    q("Git & Tooling", "core", "Which Git command stages and commits tracked changes?", ["`git add` + `git commit`", "`git branch`", "`git clone`", "`git init`"], "`git add` + `git commit`"),
    q("Backend & APIs", "core", "Which HTTP method fetches a list of items from a REST API?", ["GET", "POST", "DELETE", "PATCH"], "GET"),
    // 11-20 Practical Core
    q("Android & Kotlin", "core", "Why store UI state in a `ViewModel` instead of directly inside an `Activity`?", ["ViewModel survives configuration changes like screen rotation", "ViewModel runs on the server", "Activity cannot hold strings", "Required by XML"], "ViewModel survives configuration changes like screen rotation"),
    q("Android & Kotlin", "core", "In Jetpack Compose, what do `Row`, `Column`, and `Box` replace from legacy XML?", ["LinearLayout and FrameLayout", "SQLiteOpenHelper", "Gradle tasks", "BroadcastReceivers"], "LinearLayout and FrameLayout"),
    q("Android & Kotlin", "core", "Why use `remember { mutableStateOf(...) }` in Jetpack Compose?", ["Retains state across recompositions and triggers UI updates when changed", "Saves data to disk permanently", "Calls REST APIs", "Disables rotation"], "Retains state across recompositions and triggers UI updates when changed"),
    q("Android & Kotlin", "core", "What is `Room` in Android Jetpack?", ["An abstraction layer over SQLite providing compile-time SQL verification", "A video chat library", "A CSS framework", "A Git client"], "An abstraction layer over SQLite providing compile-time SQL verification"),
    q("Android & Kotlin", "core", "Why use `LazyColumn` instead of a regular `Column` with `verticalScroll` for 1,000 items?", ["LazyColumn composes and lays out only visible items on screen", "Column cannot scroll", "LazyColumn disables clicks", "Column only holds 5 items"], "LazyColumn composes and lays out only visible items on screen"),
    q("Android & Kotlin", "core", "What are Kotlin Coroutines (`suspend` functions) used for?", ["Writing clean, non-blocking asynchronous code for network/DB operations", "Drawing vector icons", "Signing APKs", "Replacing ViewModels"], "Writing clean, non-blocking asynchronous code for network/DB operations"),
    q("Android & Kotlin", "core", "What is `StateFlow` commonly used for between a ViewModel and Compose UI?", ["Exposing observable, lifecycle-aware UI state streams", "Uploading images to S3", "Compressing Gradle builds", "Editing Manifest"], "Exposing observable, lifecycle-aware UI state streams"),
    q("Backend & APIs", "core", "What is `Retrofit` / `Ktor` used for in Android apps?", ["Type-safe HTTP client for calling REST APIs and parsing JSON", "Local SQLite migrations", "Push notifications", "UI animations"], "Type-safe HTTP client for calling REST APIs and parsing JSON"),
    q("Android & Kotlin", "core", "Why test with Android's `Logcat` and Breakpoints?", ["Inspect runtime exceptions, stack traces, and state values step by step", "Publish to Play Store", "Generate Kotlin code", "Resize icons"], "Inspect runtime exceptions, stack traces, and state values step by step"),
    q("Android & Kotlin", "core", "What format does Google Play require for new app releases?", ["Android App Bundle (`.aab`)", "`.exe`", "`.zip`", "`.dmg`"], "Android App Bundle (`.aab`)"),
    // 21-25 Limit-Check
    q("Android & Kotlin", "limit", "[Limit Check] Rotating the phone resets a Compose screen's search text even though it used `remember`. Why and what fixes it?", ["`remember` only survives recomposition, not activity recreation; use `rememberSaveable` or `ViewModel`", "Use `var` instead of `val`", "Disable Compose", "Put it in `AndroidManifest.xml`"], "`remember` only survives recomposition, not activity recreation; use `rememberSaveable` or `ViewModel`"),
    q("Android & Kotlin", "limit", "[Limit Check] A coroutine launched in `GlobalScope` keeps running after the user leaves the screen and leaks memory. What should be used instead?", ["`viewModelScope.launch` so work is automatically cancelled when the ViewModel clears", "`Thread.sleep`", "`runBlocking` on Main", "A static singleton Activity"], "`viewModelScope.launch` so work is automatically cancelled when the ViewModel clears"),
    q("Android & Kotlin", "limit", "[Limit Check] Clicking \"Back\" from a home screen still navigates back to the Login screen. How do you fix Navigation Compose?", ["Use `popUpTo(\"login\") { inclusive = true }` when navigating to home", "Disable the system Back button", "Call `System.exit(0)`", "Use two Activities"], "Use `popUpTo(\"login\") { inclusive = true }` when navigating to home"),
    q("Android & Kotlin", "limit", "[Limit Check] An offline-first app shows stale data while fetching fresh data. Which pattern keeps UI responsive?", ["Single source of truth in Room DB: UI observes Room Flow while repository refreshes from API", "Block UI with a 10s spinner", "Clear DB on every launch", "Store JSON in strings.xml"], "Single source of truth in Room DB: UI observes Room Flow while repository refreshes from API"),
    q("Android & Kotlin", "limit", "[Limit Check] Your release `.aab` crashes with `ClassNotFoundException` on a DTO parsed by Gson/Moshi, while debug works. Why?", ["R8/ProGuard obfuscated/stripped the data class fields; add `@Keep` or ProGuard rules", "Play Store disables JSON", "Kotlin removes data classes", "Gradle version is even"], "R8/ProGuard obfuscated/stripped the data class fields; add `@Keep` or ProGuard rules"),
  ],

  "System Design & Architecture": [
    // 1-10 True Foundations
    q("System Design", "core", "What is the Client-Server model?", ["Clients request resources/actions; servers process, enforce rules, and respond", "Clients store all user passwords", "Servers render monitor pixels", "Peers never talk"], "Clients request resources/actions; servers process, enforce rules, and respond"),
    q("System Design", "core", "What is the difference between Latency and Throughput?", ["Latency is time for one request; throughput is requests handled per second", "They are identical", "Throughput is measured in bytes only", "Latency is always 0"], "Latency is time for one request; throughput is requests handled per second"),
    q("System Design", "core", "Vertical Scaling vs. Horizontal Scaling:", ["Vertical adds CPU/RAM to one machine; horizontal adds more machines", "Horizontal replaces databases with CSS", "Vertical means adding more servers", "They are identical"], "Vertical adds CPU/RAM to one machine; horizontal adds more machines"),
    q("Backend & APIs", "core", "Why do relational databases use B-Tree indexes?", ["Allows O(log n) lookups instead of O(n) full table scans", "Encrypts backups", "Compresses images", "Replaces primary keys"], "Allows O(log n) lookups instead of O(n) full table scans"),
    q("System Design", "core", "What does a Load Balancer do?", ["Distributes incoming client traffic across multiple healthy backend servers", "Compiles TypeScript", "Generates UUIDs", "Stores static videos"], "Distributes incoming client traffic across multiple healthy backend servers"),
    q("System Design", "core", "What is Caching?", ["Storing frequently accessed data in fast memory to avoid repeated slow DB/API work", "Deleting old logs", "Encrypting DNS", "Splitting SQL tables"], "Storing frequently accessed data in fast memory to avoid repeated slow DB/API work"),
    q("Cloud & AWS", "core", "What does a CDN improve for global users?", ["Serves static assets from edge nodes closer to the user, cutting network latency", "Runs SQL migrations", "Increases server CPU", "Bypasses TLS"], "Serves static assets from edge nodes closer to the user, cutting network latency"),
    q("Backend & APIs", "core", "What does ACID stand for in relational databases?", ["Atomicity, Consistency, Isolation, Durability", "Auth, Cache, Index, Data", "Async, Cloud, Input, Disk", "API, Client, ID, Domain"], "Atomicity, Consistency, Isolation, Durability"),
    q("System Design", "core", "Why make backend application servers stateless?", ["Any server instance can handle any request, enabling easy horizontal scaling", "Stateless servers need no RAM", "Databases become unnecessary", "Browsers run faster"], "Any server instance can handle any request, enabling easy horizontal scaling"),
    q("System Design", "core", "What is a Single Point of Failure (SPOF)?", ["A component whose failure brings down the entire system", "A fast cache hit", "A read replica", "An index scan"], "A component whose failure brings down the entire system"),
    // 11-20 Practical Core
    q("System Design", "core", "Why add Database Read Replicas for a read-heavy app?", ["Offloads SELECT queries from the primary write node", "Makes writes 10x faster", "Eliminates indexes", "Replaces caching"], "Offloads SELECT queries from the primary write node"),
    q("System Design", "core", "What is the Cache-Aside (Lazy Loading) pattern?", ["App checks cache first; on miss, reads DB, populates cache, and returns", "DB pushes every CSS file to browser", "Cache is never invalidated", "Writes skip the DB"], "App checks cache first; on miss, reads DB, populates cache, and returns"),
    q("System Design", "core", "Why add Rate Limiting (e.g., Token Bucket) in front of public APIs?", ["Protects downstream services from abuse, scraping, and traffic spikes", "Increases latency intentionally for all users", "Compresses JSON", "Replaces auth"], "Protects downstream services from abuse, scraping, and traffic spikes"),
    q("System Design", "core", "When should you use an asynchronous Message Queue (e.g., SQS/RabbitMQ)?", ["For slow or bursty background work like email sending or video processing", "For rendering login buttons", "For synchronous password checks", "To replace DNS"], "For slow or bursty background work like email sending or video processing"),
    q("System Design", "core", "What is Database Sharding?", ["Horizontally partitioning rows across multiple database instances by a shard key", "Adding a column", "Creating a backup zip", "Using HTTPS"], "Horizontally partitioning rows across multiple database instances by a shard key"),
    q("Backend & APIs", "core", "What tradeoff do indexes introduce on write-heavy tables?", ["Faster reads, but slightly slower INSERT/UPDATE/DELETE because indexes must update too", "Slower reads", "Data loss", "Higher TLS latency"], "Faster reads, but slightly slower INSERT/UPDATE/DELETE because indexes must update too"),
    q("System Design", "core", "What is a Dead Letter Queue (DLQ)?", ["A queue holding messages that failed processing after max retries for inspection", "A deleted SQL table", "An expired SSL cert", "A DNS cache"], "A queue holding messages that failed processing after max retries for inspection"),
    q("System Design", "core", "What does a Circuit Breaker pattern prevent in microservices?", ["Cascading failures by failing fast when a downstream dependency is unhealthy", "SQL syntax errors", "CSS layout shift", "Browser caching"], "Cascading failures by failing fast when a downstream dependency is unhealthy"),
    q("System Design", "core", "Why use cursor-based pagination instead of `OFFSET 100000` on huge tables?", ["`OFFSET` still scans and discards 100k rows; cursor seeks directly via index", "SQL forbids OFFSET", "Cursors don't need indexes", "OFFSET returns XML"], "`OFFSET` still scans and discards 100k rows; cursor seeks directly via index"),
    q("Cloud & AWS", "core", "What is the CAP Theorem tradeoff during a network partition?", ["A distributed store must choose between Consistency (C) and Availability (A)", "CPU vs RAM", "Cache vs Auth", "Client vs Server"], "A distributed store must choose between Consistency (C) and Availability (A)"),
    // 21-25 Limit-Check
    q("System Design", "limit", "[Limit Check] A popular cache key expires at 12:00 and 10,000 requests simultaneously miss and hammer the DB. What is this and how do you fix it?", ["Cache Stampede (Thundering Herd); fix with singleflight/locking, jittered TTLs, or background refresh", "Deadlock; fix by dropping tables", "XSS; fix with HttpOnly", "N+1; fix with CSS"], "Cache Stampede (Thundering Herd); fix with singleflight/locking, jittered TTLs, or background refresh"),
    q("System Design", "limit", "[Limit Check] Your read replica has 200ms replication lag. A user updates their profile and immediately refreshes, seeing old data. Cleanest fix?", ["Read-your-own-writes: route that user's reads to primary briefly after a write", "Remove all replicas", "Sleep 5 seconds in UI", "Disable caching"], "Read-your-own-writes: route that user's reads to primary briefly after a write"),
    q("System Design", "limit", "[Limit Check] A naive retry loop without backoff hammers a recovering service and keeps it down. What fixes it?", ["Exponential backoff with random jitter + max retry cap", "Infinite immediate retries", "Switch to UDP", "Disable timeouts"], "Exponential backoff with random jitter + max retry cap"),
    q("System Design", "limit", "[Limit Check] Choosing `user_id` as a shard key for a multi-tenant B2B app where one enterprise has 90% of rows creates:", ["A hot shard (data/traffic skew) overloading one DB node", "Zero latency", "Automatic load balancing", "Smaller indexes"], "A hot shard (data/traffic skew) overloading one DB node"),
    q("System Design", "limit", "[Limit Check] You need to design a URL shortener handling 10k redirects/sec and 100 writes/sec. Which storage/cache architecture fits best?", ["Primary DB for durable mappings + Redis/CDN edge cache for hot short-code reads", "Store URLs in localStorage", "Full table scan on every redirect", "Single CSV file"], "Primary DB for durable mappings + Redis/CDN edge cache for hot short-code reads"),
  ],

  "Python & Software Development": [
    // 1-10 True Foundations
    q("Python & Core", "core", "What is the time complexity of checking `x in my_set` vs `x in my_list` in Python?", ["O(1) average for set; O(n) for list", "O(n) for both", "O(1) for both", "O(n^2) for set"], "O(1) average for set; O(n) for list"),
    q("Python & Core", "core", "Why use virtual environments (`venv`) in Python projects?", ["Isolates project dependencies and versions from global system Python", "Makes Python compiled", "Replaces Git", "Encrypts source code"], "Isolates project dependencies and versions from global system Python"),
    q("Python & Core", "core", "What does `with open(\"data.txt\") as f:` guarantee?", ["Automatically closes the file even if an exception occurs", "Deletes the file after reading", "Converts text to JSON", "Runs in parallel"], "Automatically closes the file even if an exception occurs"),
    q("Python & Core", "core", "What is the difference between `==` and `is` in Python?", ["`==` checks value equality; `is` checks object identity in memory", "`is` checks types only", "`==` only works on ints", "They are identical"], "`==` checks value equality; `is` checks object identity in memory"),
    q("Testing & Clean Code", "core", "What is Encapsulation in Object-Oriented Programming?", ["Bundling data and methods on a class while hiding internal state behind a clean interface", "Copying code into 10 files", "Using global variables everywhere", "Writing SQL in HTML"], "Bundling data and methods on a class while hiding internal state behind a clean interface"),
    q("Testing & Clean Code", "core", "What does the Single Responsibility Principle (SRP) encourage?", ["Each function/module should have one clear reason to change", "Put the entire app in `main.py`", "Never write helper functions", "Use 1-letter variable names"], "Each function/module should have one clear reason to change"),
    q("Git & Tooling", "core", "Which Git command shows uncommitted changes in your working tree?", ["`git status` / `git diff`", "`git init`", "`git push`", "`git tag`"], "`git status` / `git diff`"),
    q("Git & Tooling", "core", "Why write meaningful commit messages?", ["Explains *why* a change was made for future debugging and code review", "Makes code run faster", "Required by Python syntax", "Encrypts diffs"], "Explains *why* a change was made for future debugging and code review"),
    q("Testing & Clean Code", "core", "What is a Unit Test?", ["An automated test verifying a small, isolated function or unit behaves as expected", "Manual clicking in production", "A SQL migration", "A Docker build"], "An automated test verifying a small, isolated function or unit behaves as expected"),
    q("Python & Core", "core", "How do you handle expected runtime errors cleanly in Python?", ["`try / except SpecificException`", "Ignore all errors with bare `except: pass`", "Restart the computer", "Use `print()` only"], "`try / except SpecificException`"),
    // 11-20 Practical Core
    q("Python & Core", "core", "Why is `def add_item(item, items=[]):` a classic Python bug?", ["The default mutable list is created once at function definition and shared across calls", "Python forbids lists in functions", "It raises a syntax error", "It sorts alphabetically"], "The default mutable list is created once at function definition and shared across calls"),
    q("Python & Core", "core", "When should you use a generator (`yield`) instead of returning a full list?", ["When streaming huge datasets lazily to keep memory usage O(1)", "When you need random indexing `items[50]`", "When sorting in place", "Never"], "When streaming huge datasets lazily to keep memory usage O(1)"),
    q("Testing & Clean Code", "core", "Why use Dependency Injection / passing interfaces in tests?", ["Lets you swap real DB/HTTP calls with fast deterministic fakes/mocks", "Makes files larger", "Disables type hints", "Bypasses Git"], "Lets you swap real DB/HTTP calls with fast deterministic fakes/mocks"),
    q("Testing & Clean Code", "core", "What does `pytest` fixture setup/teardown help with?", ["Providing clean, reusable test state without duplicating setup code", "Deploying to Vercel", "Styling CLI output", "Compiling C++"], "Providing clean, reusable test state without duplicating setup code"),
    q("Python & Core", "core", "Why use `dataclasses` and type hints (`def f(x: int) -> str`)?", ["Improves readability, IDE autocomplete, and static type checking (mypy/pyright)", "Makes Python statically compiled", "Removes need for tests", "Replaces JSON"], "Improves readability, IDE autocomplete, and static type checking (mypy/pyright)"),
    q("Testing & Clean Code", "core", "What is the \"early return\" (guard clause) pattern?", ["Returning early on invalid/edge cases to keep main logic shallow and readable", "Exiting the program immediately", "Using 5 levels of nested `if/else`", "Skipping validation"], "Returning early on invalid/edge cases to keep main logic shallow and readable"),
    q("Python & Core", "core", "When calling an external HTTP API with `requests` or `httpx`, why always pass `timeout=5`?", ["Prevents a hung remote server from blocking your worker forever", "Makes JSON smaller", "Skips DNS", "Retries 100 times"], "Prevents a hung remote server from blocking your worker forever"),
    q("Git & Tooling", "core", "What is the purpose of Code Review before merging a PR?", ["Catches edge-case bugs, improves clarity, and shares architectural context", "Delays releases", "Replaces automated tests", "Formats disk"], "Catches edge-case bugs, improves clarity, and shares architectural context"),
    q("Testing & Clean Code", "core", "Why avoid bare `except:` clauses in Python?", ["Swallows unexpected bugs and system signals like `KeyboardInterrupt`", "Runs slower", "Throws TypeError", "Disables imports"], "Swallows unexpected bugs and system signals like `KeyboardInterrupt`"),
    q("Python & Core", "core", "How do you safely read a nested key from a dict without `KeyError`?", ["`data.get(\"user\", {}).get(\"name\")`", "`data[\"user\"][\"name\"]`", "`data.pop()`", "`del data`"], "`data.get(\"user\", {}).get(\"name\")`"),
    // 21-25 Limit-Check
    q("Python & Core", "limit", "[Limit Check] A Python service has 200ms CPU-bound image processing inside an `async def` FastAPI endpoint, freezing all other requests. Why?", ["CPU-bound synchronous work blocks the single asyncio event loop; offload to a process pool or worker queue", "Asyncio is multi-threaded by default", "JSON is too slow", "Type hints blocked it"], "CPU-bound synchronous work blocks the single asyncio event loop; offload to a process pool or worker queue"),
    q("Testing & Clean Code", "limit", "[Limit Check] A test passes locally 90% of the time and fails randomly in CI because it calls `datetime.now()` and sleeps 50ms. What is this?", ["A flaky time-dependent test; fix by injecting a fake clock/time provider", "A Git merge conflict", "A DNS outage", "An OS kernel bug"], "A flaky time-dependent test; fix by injecting a fake clock/time provider"),
    q("Python & Core", "limit", "[Limit Check] Memory usage grows steadily in a long-running worker because results are appended to a module-level cache dict with no eviction. Fix?", ["Use a bounded `functools.lru_cache(maxsize=...)` or TTL cache", "Add more `print()` statements", "Use `tuple` instead", "Disable garbage collection"], "Use a bounded `functools.lru_cache(maxsize=...)` or TTL cache"),
    q("Testing & Clean Code", "limit", "[Limit Check] Two modules `a.py` and `b.py` import each other at top level and raise `ImportError: cannot import name`. Cleanest architectural fix?", ["Extract shared types/logic into a third module `c.py` so dependencies form a DAG", "Put everything in one 5,000-line file", "Use `eval()`", "Delete type hints"], "Extract shared types/logic into a third module `c.py` so dependencies form a DAG"),
    q("Python & Core", "limit", "[Limit Check] Profiling shows 85% of runtime is spent doing `if item in big_list:` inside a 50k-iteration loop. How do you drop it from O(n^2) to O(n)?", ["Convert `big_list` to a `set` once before the loop", "Use a `tuple`", "Sort the list inside the loop", "Use recursion"], "Convert `big_list` to a `set` once before the loop"),
  ],
};

// Verify exact counts
const trackNames = Object.keys(TRACK_BANKS);
if (trackNames.length !== 10) throw new Error(`Expected 10 tracks, got ${trackNames.length}`);
for (const t of trackNames) {
  if (TRACK_BANKS[t].length !== 25) throw new Error(`Track ${t} has ${TRACK_BANKS[t].length} questions, expected 25`);
}

let sql = `-- SkillSync v1 — 16 Playable Flows, 250 Diagnostic Questions (10 Tracks x 25 Qs), 4 Matching Jobs
-- Generated cleanly. Non-destructive and safe to re-run.

alter table public.profiles add column if not exists target_track text;
alter table public.flows add column if not exists track text not null default 'Frontend Development';
alter table public.flows add column if not exists sub_skill text not null default 'General';
alter table public.flows add column if not exists prerequisite_flow_ids uuid[] not null default '{}';

alter table public.screening_questions add column if not exists track text not null default 'Frontend Development';
alter table public.screening_questions add column if not exists sub_skill text not null default 'General';
alter table public.screening_questions add column if not exists tier text not null default 'core';

alter table public.screening_attempts add column if not exists track text not null default 'Frontend Development';
alter table public.screening_attempts add column if not exists limit_score_pct integer not null default 0;
alter table public.screening_attempts add column if not exists sub_skill_scores jsonb not null default '{}'::jsonb;
alter table public.screening_attempts add column if not exists roadmap_json jsonb not null default '[]'::jsonb;

-- ============================================================================
-- 1. 16 PLAYABLE FLOWS (ZERO DEAD RECOMMENDATIONS)
-- ============================================================================
insert into public.flows (id, title, slug, badge_name, track, sub_skill, prerequisite_flow_ids, description, submission_link_type, required_tags, pass_threshold, status) values
`;

sql += FLOWS.map((f) => {
  const prereqSql = f.prereqs.length
    ? `array[${f.prereqs.map((p) => `'${p}'::uuid`).join(", ")}]`
    : `'{}'::uuid[]`;
  const tagsSql = `array[${f.tags.map((t) => `'${esc(t)}'`).join(", ")}]`;
  return `  ('${f.id}', '${esc(f.title)}', '${esc(f.slug)}', '${esc(f.badge)}', '${esc(f.track)}', '${esc(f.sub_skill)}', ${prereqSql}, '${esc(f.desc)}', '${f.link}', ${tagsSql}, 80, 'published')`;
}).join(",\n");

sql += `\non conflict (id) do update set
  title = excluded.title,
  badge_name = excluded.badge_name,
  track = excluded.track,
  sub_skill = excluded.sub_skill,
  prerequisite_flow_ids = excluded.prerequisite_flow_ids,
  description = excluded.description,
  required_tags = excluded.required_tags;

-- ============================================================================
-- 2. FLOW STEPS & 80% PRACTICAL MCQS FOR ALL 16 FLOWS
-- ============================================================================
`;

const STEP_MAP = {
  "20000000-0000-0000-0000-000000000001": [
    ["beginner", "UI/UX Foundations & Spacing Grids", "https://learnuiux.in", "learnuiux.in", "Understand 4pt/8pt spacing, contrast, and clean visual hierarchy."],
    ["beginner", "Figma Frames, Auto-Layout & Shortcuts", "https://help.figma.com/hc/en-us/articles/360040451373-Explore-auto-layout-properties", "Figma Official Help", "Build responsive frames with Hug/Fill sizing and keyboard shortcuts."],
    ["intermediate", "Laws of UX & Cognitive Load", "https://lawsofux.com", "lawsofux.com", "Apply Hick's Law, Jakob's Law, and visual grouping to real interfaces."],
    ["advanced", "Daily UI Practice & Design Systems", "https://www.figma.com/resource-library/design-systems/", "Figma Design Systems", "Create reusable component variants and export crisp SVG/PNG assets."],
  ],
  "20000000-0000-0000-0000-000000000002": [
    ["beginner", "Semantic HTML & Accessibility", "https://developer.mozilla.org/en-US/docs/Learn/Accessibility/HTML", "MDN Web Docs", "Use landmarks, accessible labels, and clean document structure."],
    ["intermediate", "Responsive CSS Grid & Flexbox", "https://www.freecodecamp.org/learn/2022/responsive-web-design/", "freeCodeCamp", "Build mobile-first responsive layouts without CSS hacks."],
    ["advanced", "Modern JavaScript & Async Fetch", "https://javascript.info/", "javascript.info", "Master DOM events, promises, async/await, and error handling."],
  ],
  "20000000-0000-0000-0000-000000000003": [
    ["beginner", "AWS S3 & Cloud Fundamentals", "https://skillbuilder.aws/", "AWS Skill Builder", "Understand object storage, IAM least privilege, and static hosting."],
    ["intermediate", "AWS to Azure Migration Concepts", "https://learn.microsoft.com/en-us/azure/architecture/aws-professional/", "Microsoft Learn", "Map AWS services to Azure equivalents and plan zero-downtime migrations."],
    ["advanced", "Containerizing Apps with Docker", "https://docs.docker.com/get-started/", "Docker Official Docs", "Write clean Dockerfiles and run reproducible multi-container apps."],
  ],
  "20000000-0000-0000-0000-000000000004": [
    ["beginner", "HTTP Methods, Status Codes & REST", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview", "MDN HTTP Guide", "Design predictable REST endpoints with proper status codes."],
    ["intermediate", "PostgreSQL Relations & Indexing", "https://www.postgresql.org/docs/current/tutorial.html", "PostgreSQL Tutorial", "Model normalized schemas, foreign keys, and fast queries."],
    ["advanced", "Supabase Auth, RLS & API Testing", "https://supabase.com/docs/guides/getting-started", "Supabase & Postman", "Enforce Row-Level Security and verify endpoints with Postman."],
  ],
  "20000000-0000-0000-0000-000000000005": [
    ["beginner", "Document Structure & Semantic Landmarks", "https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/Document_and_website_structure", "MDN HTML Guide", "Replace div soup with header, nav, main, article, and footer."],
    ["intermediate", "Accessible Forms & ARIA Labels", "https://web.dev/learn/accessibility/forms", "web.dev Accessibility", "Connect labels, fieldsets, and aria-label for keyboard/screen-reader users."],
    ["advanced", "SEO Metadata & Roadmap HTML Review", "https://roadmap.sh/html", "roadmap.sh/html", "Audit semantic landmarks, OpenGraph tags, and WCAG keyboard navigation."],
  ],
  "20000000-0000-0000-0000-000000000006": [
    ["beginner", "Box Model & Border-Box Sizing", "https://web.dev/learn/css/box-model", "web.dev CSS", "Control padding, borders, and margins predictably with border-box."],
    ["intermediate", "Flexbox & CSS Grid Systems", "https://web.dev/learn/css/grid", "web.dev Grid", "Build 1D alignment with Flexbox and 2D page layouts with CSS Grid."],
    ["advanced", "Responsive Units, CLS & CSS Roadmap", "https://roadmap.sh/css", "roadmap.sh/css", "Use rem/clamp(), aspect-ratio to prevent CLS, and mobile-first media queries."],
  ],
  "20000000-0000-0000-0000-000000000007": [
    ["beginner", "DOM Events, Closures & Array Methods", "https://javascript.info/first-steps", "javascript.info", "Master strict equality, map/filter/reduce, and event delegation."],
    ["intermediate", "Async/Await, Fetch & Error Handling", "https://javascript.info/async-await", "javascript.info Async", "Handle HTTP 404/500 responses with response.ok and try/catch."],
    ["advanced", "Concurrency & Event Loop Deep Dive", "https://roadmap.sh/javascript", "roadmap.sh/javascript", "Compare Promise.all vs Promise.allSettled and abort stale requests cleanly."],
  ],
  "20000000-0000-0000-0000-000000000008": [
    ["beginner", "Branches, Commits & Pull Requests", "https://learngitbranching.js.org/", "Learn Git Branching", "Create feature branches, write clear commits, and open clean PRs."],
    ["intermediate", ".gitignore & Secret Hygiene", "https://git-scm.com/docs/gitignore", "Git Official Docs", "Keep .env files and API keys out of Git history."],
    ["advanced", "Rebasing, Cherry-Pick & History Cleanup", "https://roadmap.sh/git-github", "roadmap.sh/git-github", "Resolve merge conflicts and rotate/purge accidentally committed secrets."],
  ],
  "20000000-0000-0000-0000-000000000009": [
    ["beginner", "CIA Triad & Least Privilege", "https://owasp.org/www-project-top-ten/", "OWASP Top 10", "Understand confidentiality, integrity, availability, and access control."],
    ["intermediate", "Auth Cookies, XSS & SQLi Prevention", "https://cheatsheetseries.owasp.org/", "OWASP Cheat Sheets", "Enforce parameterized queries, HttpOnly cookies, and CSRF protections."],
    ["advanced", "Cybersecurity Roadmap & Threat Modeling", "https://roadmap.sh/cyber-security", "roadmap.sh/cyber-security", "Map attack surfaces across network, identity, and application layers."],
  ],
  "20000000-0000-0000-0000-000000000010": [
    ["beginner", "Pandas Data Cleaning & Splits", "https://pandas.pydata.org/docs/user_guide/10min.html", "Pandas 10-Min Guide", "Clean missing values and build leakage-free train/test splits."],
    ["intermediate", "Metrics, Precision/Recall & Overfitting", "https://developers.google.com/machine-learning/crash-course", "Google ML Crash Course", "Choose the right metric and prevent data leakage."],
    ["advanced", "AI & Data Science Roadmap Review", "https://roadmap.sh/ai-data-scientist", "roadmap.sh/ai-data-scientist", "Apply cross-validation, chronological splits, and regularization."],
  ],
  "20000000-0000-0000-0000-000000000011": [
    ["beginner", "Clean OOP & Guard Clauses", "https://refactoring.guru/refactoring", "Refactoring Guru", "Write modular, readable code with shallow nesting."],
    ["intermediate", "Unit Testing & Dependency Injection", "https://docs.pytest.org/en/stable/getting-started.html", "pytest Docs", "Write fast deterministic tests for edge cases."],
    ["advanced", "Architecture & Eliminating Flaky Tests", "https://roadmap.sh/software-design-architecture", "roadmap.sh/architecture", "Isolate clocks/IO and keep module dependency graphs acyclic."],
  ],
  "20000000-0000-0000-0000-000000000012": [
    ["beginner", "Thinking in React & State Lifting", "https://react.dev/learn/thinking-in-react", "React Official Docs", "Model component hierarchies and unidirectional data flow."],
    ["intermediate", "Custom Hooks & Effect Cleanups", "https://react.dev/learn/reusing-logic-with-custom-hooks", "React Hooks Guide", "Avoid stale closures and abort in-flight fetches cleanly."],
    ["advanced", "React Performance & Roadmap Patterns", "https://roadmap.sh/react", "roadmap.sh/react", "Prevent unnecessary re-renders with memoization and debounced inputs."],
  ],
  "20000000-0000-0000-0000-000000000013": [
    ["beginner", "Linux Filesystem, Permissions & Processes", "https://linuxjourney.com/", "Linux Journey", "Master chmod, ps, ss/netstat, and shell pipelines."],
    ["intermediate", "TCP/IP, DNS, Ports & Firewalls", "https://developer.mozilla.org/en-US/docs/Learn/Common_questions/Web_mechanics/How_does_the_Internet_work", "MDN Internet Guide", "Trace DNS resolution, TLS handshakes, and security groups."],
    ["advanced", "Linux & DevOps Diagnostics", "https://roadmap.sh/linux", "roadmap.sh/linux", "Debug socket bindings (`0.0.0.0` vs `127.0.0.1`) and live service logs."],
  ],
  "20000000-0000-0000-0000-000000000014": [
    ["beginner", "Python Data Structures & Complexity", "https://docs.python.org/3/tutorial/datastructures.html", "Python Official Docs", "Use dicts, sets, lists, and generators effectively."],
    ["intermediate", "Virtual Environments & Error Handling", "https://docs.python.org/3/tutorial/errors.html", "Python Errors & venv", "Isolate dependencies and handle exceptions cleanly."],
    ["advanced", "Asyncio, Caching & Python Roadmap", "https://roadmap.sh/python", "roadmap.sh/python", "Avoid blocking the event loop and bound memory with lru_cache."],
  ],
  "20000000-0000-0000-0000-000000000015": [
    ["beginner", "Kotlin Null Safety & Coroutines", "https://kotlinlang.org/docs/null-safety.html", "Kotlin Official Docs", "Write crash-free Kotlin with val/var, safe calls, and suspend functions."],
    ["intermediate", "Jetpack Compose & ViewModel Lifecycle", "https://developer.android.com/jetpack/compose/tutorial", "Android Developers", "Build reactive Compose layouts backed by ViewModel StateFlow."],
    ["advanced", "Android Roadmap & App Packaging", "https://roadmap.sh/android", "roadmap.sh/android", "Structure navigation back-stacks and build release `.aab` bundles."],
  ],
  "20000000-0000-0000-0000-000000000016": [
    ["beginner", "Client-Server, Indexing & Caching", "https://github.com/donnemartin/system-design-primer", "System Design Primer", "Understand B-Tree indexes, cache-aside, and read replicas."],
    ["intermediate", "Load Balancing, Rate Limiting & Queues", "https://aws.amazon.com/builders-library/", "AWS Builders Library", "Design resilient APIs with backpressure, DLQs, and idempotency."],
    ["advanced", "System Design Roadmap & Tradeoffs", "https://roadmap.sh/system-design", "roadmap.sh/system-design", "Prevent cache stampedes, hot shards, and replication lag bugs."],
  ],
  "20000000-0000-0000-0000-000000000017": [
    ["beginner", "Normalized Schemas & Foreign Keys", "https://www.postgresql.org/docs/current/tutorial.html", "PostgreSQL Tutorial", "Model relational tables and referential integrity."],
    ["intermediate", "B-Tree Indexes & Query Plans", "https://www.postgresql.org/docs/current/using-explain.html", "PostgreSQL EXPLAIN", "Eliminate sequential scans and N+1 query loops."],
    ["advanced", "Transactions, Locks & PgBouncer Pooling", "https://roadmap.sh/postgresql-dba", "roadmap.sh/postgresql-dba", "Prevent race conditions with row locks and connection pooling."],
  ],
  "20000000-0000-0000-0000-000000000018": [
    ["beginner", "Multi-Stage Dockerfiles & Foreground PIDs", "https://docs.docker.com/get-started/", "Docker Official Docs", "Keep containers alive cleanly and minimize image attack surface."],
    ["intermediate", "GitHub Actions CI & Lockfile Determinism", "https://docs.github.com/en/actions", "GitHub Actions Docs", "Run lint, typegen, tests, and `npm ci` on every pull request."],
    ["advanced", "OIDC Zero-Secret Cloud Deploys", "https://roadmap.sh/devops", "roadmap.sh/devops", "Replace static IAM keys with short-lived OIDC federation."],
  ],
  "20000000-0000-0000-0000-000000000019": [
    ["beginner", "IDOR & Broken Access Control", "https://owasp.org/Top10/A01_2021-Broken_Access_Control/", "OWASP A01", "Enforce server-side ownership checks on every resource endpoint."],
    ["intermediate", "JWT Verification & CSRF Defenses", "https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html", "OWASP CSRF Sheet", "Enforce expected signing algorithms and SameSite cookies."],
    ["advanced", "Cloud Bucket & RLS Hardening", "https://roadmap.sh/cyber-security", "roadmap.sh/cyber-security", "Lock down public storage buckets and audit RLS policies."],
  ],
  "20000000-0000-0000-0000-000000000020": [
    ["beginner", "Room DB & Single Source of Truth", "https://developer.android.com/training/data-storage/room", "Android Room Guide", "Serve cached Room Flows while refreshing from REST APIs."],
    ["intermediate", "Scoped Coroutines & Back-Stack Control", "https://developer.android.com/topic/libraries/architecture/coroutines", "Android Coroutines", "Use viewModelScope and popUpTo to prevent leaks and loops."],
    ["advanced", "R8/ProGuard & Release AAB Hardening", "https://developer.android.com/build/shrink-code", "Android R8 Docs", "Keep DTOs safe during minification with `@Keep` rules."],
  ],
};

sql += `insert into public.flow_steps (id, flow_id, step_order, level, title, resource_url, resource_label, description) values\n`;
const stepRows = [];
for (const [flowId, steps] of Object.entries(STEP_MAP)) {
  const fNum = flowId.slice(-2);
  steps.forEach((s, idx) => {
    const sid = `30000000-0000-0000-00${fNum}-00000000000${idx + 1}`;
    stepRows.push(`  ('${sid}', '${flowId}', ${idx + 1}, '${s[0]}', '${esc(s[2])}', '${esc(s[3])}', '${esc(s[1])}', '${esc(s[4])}')`);
  });
}
sql += stepRows.join(",\n") + `\non conflict (id) do nothing;\n\n`;

// Flow MCQs (at least 3-5 per flow)
const MCQ_MAP = {
  "20000000-0000-0000-0000-000000000001": [
    ["Which Figma shortcut creates an Auto-Layout frame from selected layers?", ["Shift + A", "Ctrl + G", "Alt + L", "Shift + F"], "Shift + A"],
    ["In Figma Auto-Layout, when should a child element use \"Fill container\"?", ["When it should stretch to match the parent frame width/height", "When it must stay fixed 24px", "Only for icons", "To hide overflow"], "When it should stretch to match the parent frame width/height"],
    ["Which format should you export UI icons in from Figma for crisp web rendering?", ["SVG", "BMP", "GIF", "72dpi JPG"], "SVG"],
    ["What does Hick's Law advise when designing a dashboard or navigation?", ["Minimize unnecessary choices to reduce decision time", "Use as many colors as possible", "Hide all navigation", "Increase font weights everywhere"], "Minimize unnecessary choices to reduce decision time"],
    ["What is the minimum WCAG AA contrast ratio for normal body text?", ["4.5:1", "1.5:1", "2.0:1", "12:1"], "4.5:1"],
  ],
  "20000000-0000-0000-0000-000000000002": [
    ["Which HTML element is semantic for primary site navigation?", ["<nav>", "<div>", "<span>", "<section>"], "<nav>"],
    ["In CSS, what does `box-sizing: border-box` do?", ["Includes padding and border in element width/height", "Adds a 1px border", "Centers children", "Removes margin"], "Includes padding and border in element width/height"],
    ["Why must you check `response.ok` when using `fetch()`?", ["fetch() only rejects on network failure, not HTTP 404/500", "fetch() returns XML", "To parse CSS", "It speeds up DNS"], "fetch() only rejects on network failure, not HTTP 404/500"],
  ],
  "20000000-0000-0000-0000-000000000003": [
    ["Which Azure service is the direct equivalent of AWS S3?", ["Azure Blob Storage", "Azure Functions", "Azure AD", "Azure DNS"], "Azure Blob Storage"],
    ["Why follow least-privilege in IAM?", ["Limits blast radius if credentials leak", "Reduces S3 storage cost", "Speeds up builds", "Disables HTTPS"], "Limits blast radius if credentials leak"],
    ["What does a Dockerfile define?", ["Reproducible steps to build a container image", "An S3 bucket policy", "A DNS A-record", "A SQL table"], "Reproducible steps to build a container image"],
  ],
  "20000000-0000-0000-0000-000000000004": [
    ["Which HTTP status code means a resource was successfully created?", ["201", "404", "401", "500"], "201"],
    ["What does Row-Level Security (RLS) in PostgreSQL enforce?", ["Per-row access rules at the database layer", "Frontend CSS themes", "DNS caching", "Image resizing"], "Per-row access rules at the database layer"],
    ["Why add an index on a foreign key column?", ["Speeds up JOINs and filtered lookups", "Encrypts passwords", "Deletes duplicate rows", "Compresses JSON"], "Speeds up JOINs and filtered lookups"],
  ],
};

// Default 3 practical MCQs for flows 05..16 derived from their domain
const EXTRA_MCQS = {
  "20000000-0000-0000-0000-000000000005": TRACK_BANKS["Frontend Development"].filter((x) => x.sub_skill === "HTML").slice(0, 3),
  "20000000-0000-0000-0000-000000000006": TRACK_BANKS["Frontend Development"].filter((x) => x.sub_skill === "CSS").slice(0, 3),
  "20000000-0000-0000-0000-000000000007": TRACK_BANKS["Frontend Development"].filter((x) => x.sub_skill === "JavaScript").slice(0, 3),
  "20000000-0000-0000-0000-000000000008": TRACK_BANKS["Frontend Development"].filter((x) => x.sub_skill === "Git & Tooling").slice(0, 3),
  "20000000-0000-0000-0000-000000000009": TRACK_BANKS["Cybersecurity"].filter((x) => x.sub_skill === "Security & CIA").slice(0, 3),
  "20000000-0000-0000-0000-000000000010": TRACK_BANKS["AI & Data Science"].filter((x) => x.sub_skill === "ML & Data").slice(0, 3),
  "20000000-0000-0000-0000-000000000011": TRACK_BANKS["Python & Software Development"].filter((x) => x.sub_skill === "Testing & Clean Code").slice(0, 3),
  "20000000-0000-0000-0000-000000000012": TRACK_BANKS["Frontend Development"].filter((x) => x.sub_skill === "React & UI").slice(0, 3),
  "20000000-0000-0000-0000-000000000013": TRACK_BANKS["DevOps & Cloud"].filter((x) => x.sub_skill === "Linux & Networking").slice(0, 3),
  "20000000-0000-0000-0000-000000000014": TRACK_BANKS["Python & Software Development"].filter((x) => x.sub_skill === "Python & Core").slice(0, 3),
  "20000000-0000-0000-0000-000000000015": TRACK_BANKS["Android Development"].filter((x) => x.sub_skill === "Android & Kotlin").slice(0, 3),
  "20000000-0000-0000-0000-000000000016": TRACK_BANKS["System Design & Architecture"].filter((x) => x.sub_skill === "System Design").slice(0, 3),
  "20000000-0000-0000-0000-000000000017": TRACK_BANKS["Backend Development"].filter((x) => x.tier === "limit").slice(0, 3),
  "20000000-0000-0000-0000-000000000018": TRACK_BANKS["DevOps & Cloud"].filter((x) => x.tier === "limit").slice(0, 3),
  "20000000-0000-0000-0000-000000000019": TRACK_BANKS["Cybersecurity"].filter((x) => x.tier === "limit").slice(0, 3),
  "20000000-0000-0000-0000-000000000020": TRACK_BANKS["Android Development"].filter((x) => x.tier === "limit").slice(0, 3),
};

sql += `insert into public.flow_mcqs (id, flow_id, question, options_json, correct_answer) values\n`;
const mcqRows = [];
for (const [flowId, items] of Object.entries(MCQ_MAP)) {
  const fNum = flowId.slice(-2);
  items.forEach((m, idx) => {
    const qid = `40000000-0000-0000-00${fNum}-00000000000${idx + 1}`;
    mcqRows.push(`  ('${qid}', '${flowId}', '${esc(m[0])}', ${jsonSql(m[1])}, '${esc(m[2])}')`);
  });
}
for (const [flowId, items] of Object.entries(EXTRA_MCQS)) {
  const fNum = flowId.slice(-2);
  items.forEach((m, idx) => {
    const qid = `40000000-0000-0000-00${fNum}-00000000000${idx + 1}`;
    mcqRows.push(`  ('${qid}', '${flowId}', '${esc(m.question)}', ${jsonSql(m.options)}, '${esc(m.correct_answer)}')`);
  });
}
sql += mcqRows.join(",\n") + `\non conflict (id) do nothing;\n\n`;

// 250 Screening Questions (10 tracks x 25)
sql += `-- ============================================================================
-- 3. 250 DIAGNOSTIC SCREENING QUESTIONS (10 TRACKS x 25 QUESTIONS EACH)
-- ============================================================================
delete from public.screening_questions;
insert into public.screening_questions (id, question, options_json, correct_answer, category, track, sub_skill, tier) values\n`;

const qRows = [];
trackNames.forEach((track, tIdx) => {
  const tCode = String(tIdx + 1).padStart(2, "0");
  TRACK_BANKS[track].forEach((item, qIdx) => {
    const qCode = String(qIdx + 1).padStart(4, "0");
    const id = `50000000-0000-0000-00${tCode}-00000000${qCode}`;
    qRows.push(
      `  ('${id}', '${esc(item.question)}', ${jsonSql(item.options)}, '${esc(item.correct_answer)}', '${esc(item.category)}', '${esc(track)}', '${esc(item.sub_skill)}', '${item.tier}')`
    );
  });
});
sql += qRows.join(",\n") + `;\n\n`;

// 4 Matching Badge-Gated Jobs (preserved intact)
sql += `-- ============================================================================
-- 4. 4 MATCHING BADGE-GATED JOBS (PRESERVED INTACT)
-- ============================================================================
insert into public.jobs (id, title, company, location, employment_type, salary_range, description, required_badges, required_tags, status) values
  ('60000000-0000-0000-0000-000000000001', 'Junior Product Designer / UI Engineer', 'Northstar Labs', 'Remote', 'Internship', '$28 - $35 / hr', 'Design and ship clean interfaces from Figma auto-layout specs into responsive HTML/CSS.', array['Web Basics Verified', 'UI/UX Verified'], array['Figma', 'Auto-Layout', 'HTML/CSS'], 'open'),
  ('60000000-0000-0000-0000-000000000002', 'Frontend Intern', 'Northstar Labs', 'Remote', 'Internship', '$25 - $32 / hr', 'Build accessible React components, manage Git workflows, and collaborate with product designers.', array['Web Basics Verified'], array['HTML/CSS', 'JavaScript', 'Git'], 'open'),
  ('60000000-0000-0000-0000-000000000003', 'Junior Cloud Operations Intern', 'Northstar Labs', 'Hybrid', 'Internship', '$30 - $38 / hr', 'Support AWS S3 static hosting, Azure migrations, and containerized CI/CD deployments.', array['Web Basics Verified', 'Cloud Ready'], array['AWS S3', 'Azure', 'Migration'], 'open'),
  ('60000000-0000-0000-0000-000000000004', 'Junior Backend Developer', 'Northstar Labs', 'Remote', 'Full-time', '$70k - $85k', 'Build REST APIs, PostgreSQL schemas with Row-Level Security, and reliable auth flows.', array['Web Basics Verified', 'API Builder'], array['REST API', 'PostgreSQL', 'Auth'], 'open')
on conflict (id) do nothing;
`;

fs.writeFileSync("supabase/seed.sql", sql);
console.log(`Generated supabase/seed.sql: ${FLOWS.length} flows, ${qRows.length} screening questions (${trackNames.length} tracks x 25).`);
