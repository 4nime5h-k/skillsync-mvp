-- SkillSync v1 — Non-Destructive Upgrade & Seed Data
-- Safe to run on an existing v1 database OR a fresh schema.sql database.

-- ============================================================================
-- 0. NON-DESTRUCTIVE COLUMN UPGRADES
-- ============================================================================
alter table public.profiles add column if not exists target_track text;
alter table public.flows add column if not exists track text not null default 'Web Development';
alter table public.flows add column if not exists sub_skill text not null default 'General';
alter table public.flows add column if not exists prerequisite_flow_ids uuid[] not null default '{}';

alter table public.screening_questions add column if not exists track text not null default 'Web Development';
alter table public.screening_questions add column if not exists sub_skill text not null default 'General';
alter table public.screening_questions add column if not exists tier text not null default 'core';

alter table public.screening_attempts add column if not exists track text not null default 'Web Development';
alter table public.screening_attempts add column if not exists limit_score_pct integer not null default 0;
alter table public.screening_attempts add column if not exists sub_skill_scores jsonb not null default '{}'::jsonb;
alter table public.screening_attempts add column if not exists roadmap_json jsonb not null default '[]'::jsonb;

-- ============================================================================
-- 1. ALL PLAYABLE FLOWS ACROSS TRACKS (ZERO DEAD RECOMMENDATIONS)
-- ============================================================================
insert into public.flows (id, title, slug, badge_name, track, sub_skill, prerequisite_flow_ids, description, submission_link_type, required_tags, pass_threshold, status) values
  -- Preserved Core Flows (4)
  (
    '20000000-0000-0000-0000-000000000001',
    'UI/UX & Figma',
    'ui-ux-figma',
    'UI/UX Verified',
    'UI/UX & Design',
    'UI/UX & Figma',
    '{}'::uuid[],
    'Master visual hierarchy, auto-layout frames, wireframing, and design systems using free industry guides and Figma.',
    'figma',
    array['Figma', 'Auto-Layout', 'Wireframing', 'Design System'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000002',
    'Web Basics',
    'web-basics',
    'Web Basics Verified',
    'Web Development',
    'Responsive UI',
    '{}'::uuid[],
    'Build rock-solid semantic HTML, responsive CSS layouts, and modern JavaScript fundamentals.',
    'github',
    array['HTML/CSS', 'JavaScript', 'Responsive UI'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000003',
    'Cloud & Migration',
    'cloud-migration',
    'Cloud Ready',
    'Cloud & DevOps',
    'Cloud & AWS',
    array['20000000-0000-0000-0000-000000000007'::uuid, '20000000-0000-0000-0000-000000000008'::uuid],
    'Learn AWS S3, Azure migration patterns, and containerized deployments beyond localhost.',
    'url',
    array['AWS S3', 'Azure', 'Migration', 'Docker'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000004',
    'Backend & APIs',
    'backend-apis',
    'API Builder',
    'Backend & Databases',
    'Backend & APIs',
    array['20000000-0000-0000-0000-000000000007'::uuid],
    'Design REST APIs, relational PostgreSQL schemas, and secure authentication workflows.',
    'github',
    array['REST API', 'PostgreSQL', 'Auth'],
    80,
    'published'
  ),

  -- Standalone Granular Web Development Flows (4)
  (
    '20000000-0000-0000-0000-000000000005',
    'HTML Foundations',
    'html-foundations',
    'HTML Verified',
    'Web Development',
    'HTML',
    '{}'::uuid[],
    'Master semantic landmarks, accessible forms, ARIA attributes, and clean document structure.',
    'github',
    array['HTML/CSS', 'Responsive UI'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000006',
    'CSS & Responsive Layouts',
    'css-responsive-layouts',
    'CSS & Layout Verified',
    'Web Development',
    'CSS',
    array['20000000-0000-0000-0000-000000000005'::uuid],
    'Master box-sizing, Flexbox, CSS Grid, media queries, and mobile-first spacing systems.',
    'github',
    array['HTML/CSS', 'Responsive UI', 'Tailwind CSS'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000007',
    'JavaScript Core & DOM',
    'javascript-core-dom',
    'JavaScript Verified',
    'Web Development',
    'JavaScript',
    array['20000000-0000-0000-0000-000000000005'::uuid, '20000000-0000-0000-0000-000000000006'::uuid],
    'Understand closures, async/await, fetch error handling, event delegation, and DOM manipulation.',
    'github',
    array['JavaScript', 'TypeScript'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000008',
    'Git & Developer Workflow',
    'git-developer-workflow',
    'Git Workflow Verified',
    'Web Development',
    'Git & Tooling',
    '{}'::uuid[],
    'Learn branching, pull requests, resolving merge conflicts, and keeping secrets out of Git.',
    'github',
    array['Git', 'CI/CD'],
    80,
    'published'
  ),

  -- Starter Flows for Remaining Tracks (3)
  (
    '20000000-0000-0000-0000-000000000009',
    'Cybersecurity Essentials',
    'cybersecurity-essentials',
    'Security Ready',
    'Cybersecurity',
    'Security Basics',
    array['20000000-0000-0000-0000-000000000002'::uuid],
    'Learn OWASP Top 10, authentication vs authorization, XSS/SQLi prevention, and HTTPS basics.',
    'url',
    array['Auth', 'REST API'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000010',
    'AI & ML Foundations',
    'ai-ml-foundations',
    'ML Builder',
    'AI & ML',
    'ML & Python',
    '{}'::uuid[],
    'Build clean data pipelines, avoid train/test leakage, and evaluate classification metrics.',
    'github',
    array['Testing', 'PostgreSQL'],
    80,
    'published'
  ),
  (
    '20000000-0000-0000-0000-000000000011',
    'Software Engineering & Testing',
    'software-engineering-testing',
    'Software Dev Ready',
    'Software Dev',
    'Architecture & Testing',
    array['20000000-0000-0000-0000-000000000007'::uuid, '20000000-0000-0000-0000-000000000008'::uuid],
    'Write unit/integration tests, structure clean TypeScript modules, and debug production issues.',
    'github',
    array['TypeScript', 'Testing', 'Git'],
    80,
    'published'
  )
on conflict (id) do update set
  track = excluded.track,
  sub_skill = excluded.sub_skill,
  prerequisite_flow_ids = excluded.prerequisite_flow_ids,
  description = excluded.description,
  required_tags = excluded.required_tags;

-- ============================================================================
-- 2. FLOW STEPS FOR ALL 11 FLOWS
-- ============================================================================
insert into public.flow_steps (id, flow_id, step_order, level, title, resource_url, resource_label, description) values
  -- Existing 4 flows
  ('30000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', 1, 'beginner', 'UI/UX Foundations & Spacing Grids', 'https://learnuiux.in', 'learnuiux.in', 'Understand 4pt/8pt spacing, contrast, and clean visual hierarchy.'),
  ('30000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', 2, 'beginner', 'Figma Frames, Auto-Layout & Shortcuts', 'https://help.figma.com/hc/en-us/articles/360040451373-Explore-auto-layout-properties', 'Figma Official Help', 'Build responsive frames with Hug/Fill sizing and keyboard shortcuts.'),
  ('30000000-0000-0000-0000-000000000103', '20000000-0000-0000-0000-000000000001', 3, 'intermediate', 'Laws of UX & Cognitive Load', 'https://lawsofux.com', 'lawsofux.com', 'Apply Hick''s Law, Jakob''s Law, and visual grouping to real interfaces.'),
  ('30000000-0000-0000-0000-000000000104', '20000000-0000-0000-0000-000000000001', 4, 'advanced', 'Daily UI Practice & Design Systems', 'https://www.figma.com/resource-library/design-systems/', 'Figma Design Systems', 'Create reusable component variants and export crisp SVG/PNG assets.'),

  ('30000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 1, 'beginner', 'Semantic HTML & Accessibility', 'https://developer.mozilla.org/en-US/docs/Learn/Accessibility/HTML', 'MDN Web Docs', 'Use landmarks, accessible labels, and clean document structure.'),
  ('30000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 2, 'intermediate', 'Responsive CSS Grid & Flexbox', 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', 'freeCodeCamp', 'Build mobile-first responsive layouts without CSS hacks.'),
  ('30000000-0000-0000-0000-000000000203', '20000000-0000-0000-0000-000000000002', 3, 'advanced', 'Modern JavaScript & Async Fetch', 'https://javascript.info/', 'javascript.info', 'Master DOM events, promises, async/await, and error handling.'),

  ('30000000-0000-0000-0000-000000000301', '20000000-0000-0000-0000-000000000003', 1, 'beginner', 'AWS S3 & Cloud Fundamentals', 'https://skillbuilder.aws/', 'AWS Skill Builder', 'Understand object storage, IAM least privilege, and static hosting.'),
  ('30000000-0000-0000-0000-000000000302', '20000000-0000-0000-0000-000000000003', 2, 'intermediate', 'AWS to Azure Migration Concepts', 'https://learn.microsoft.com/en-us/azure/architecture/aws-professional/', 'Microsoft Learn', 'Map AWS services to Azure equivalents and plan zero-downtime migrations.'),
  ('30000000-0000-0000-0000-000000000303', '20000000-0000-0000-0000-000000000003', 3, 'advanced', 'Containerizing Apps with Docker', 'https://docs.docker.com/get-started/', 'Docker Official Docs', 'Write clean Dockerfiles and run reproducible multi-container apps.'),

  ('30000000-0000-0000-0000-000000000401', '20000000-0000-0000-0000-000000000004', 1, 'beginner', 'HTTP Methods, Status Codes & REST', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', 'MDN HTTP Guide', 'Design predictable REST endpoints with proper status codes.'),
  ('30000000-0000-0000-0000-000000000402', '20000000-0000-0000-0000-000000000004', 2, 'intermediate', 'PostgreSQL Relations & Indexing', 'https://www.postgresql.org/docs/current/tutorial.html', 'PostgreSQL Tutorial', 'Model normalized schemas, foreign keys, and fast queries.'),
  ('30000000-0000-0000-0000-000000000403', '20000000-0000-0000-0000-000000000004', 3, 'advanced', 'Supabase Auth, RLS & API Testing', 'https://supabase.com/docs/guides/getting-started', 'Supabase & Postman', 'Enforce Row-Level Security and verify endpoints with Postman.'),

  -- Granular Web Dev Flows (5-8)
  ('30000000-0000-0000-0000-000000000501', '20000000-0000-0000-0000-000000000005', 1, 'beginner', 'Document Structure & Semantic Landmarks', 'https://developer.mozilla.org/en-US/docs/Learn/HTML/Introduction_to_HTML/Document_and_website_structure', 'MDN HTML Guide', 'Replace div soup with header, nav, main, article, and footer.'),
  ('30000000-0000-0000-0000-000000000502', '20000000-0000-0000-0000-000000000005', 2, 'intermediate', 'Accessible Forms & ARIA Labels', 'https://web.dev/learn/accessibility/forms', 'web.dev Accessibility', 'Connect labels, fieldsets, and aria-label for keyboard/screen-reader users.'),

  ('30000000-0000-0000-0000-000000000601', '20000000-0000-0000-0000-000000000006', 1, 'beginner', 'Box Model & Border-Box Sizing', 'https://web.dev/learn/css/box-model', 'web.dev CSS', 'Control padding, borders, and margins predictably with border-box.'),
  ('30000000-0000-0000-0000-000000000602', '20000000-0000-0000-0000-000000000006', 2, 'intermediate', 'Flexbox & CSS Grid Systems', 'https://web.dev/learn/css/grid', 'web.dev Grid', 'Build 1D alignment with Flexbox and 2D page layouts with CSS Grid.'),

  ('30000000-0000-0000-0000-000000000701', '20000000-0000-0000-0000-000000000007', 1, 'beginner', 'DOM Events, Closures & Array Methods', 'https://javascript.info/first-steps', 'javascript.info', 'Master strict equality, map/filter/reduce, and event delegation.'),
  ('30000000-0000-0000-0000-000000000702', '20000000-0000-0000-0000-000000000007', 2, 'intermediate', 'Async/Await, Fetch & Error Handling', 'https://javascript.info/async-await', 'javascript.info Async', 'Handle HTTP 404/500 responses with response.ok and try/catch.'),

  ('30000000-0000-0000-0000-000000000801', '20000000-0000-0000-0000-000000000008', 1, 'beginner', 'Branches, Commits & Pull Requests', 'https://learngitbranching.js.org/', 'Learn Git Branching', 'Create feature branches, write clear commits, and open clean PRs.'),
  ('30000000-0000-0000-0000-000000000802', '20000000-0000-0000-0000-000000000008', 2, 'intermediate', '.gitignore & Secret Hygiene', 'https://git-scm.com/docs/gitignore', 'Git Official Docs', 'Keep .env files and API keys out of Git history.'),

  -- Remaining Track Starter Flows (9-11)
  ('30000000-0000-0000-0000-000000000901', '20000000-0000-0000-0000-000000000009', 1, 'beginner', 'OWASP Top 10 & AuthN vs AuthZ', 'https://owasp.org/www-project-top-ten/', 'OWASP Top 10', 'Understand injection, broken access control, and XSS defenses.'),
  ('30000000-0000-0000-0000-000000001001', '20000000-0000-0000-0000-000000000010', 1, 'beginner', 'Train/Test Splits & Evaluation Metrics', 'https://developers.google.com/machine-learning/crash-course', 'Google ML Crash Course', 'Prevent data leakage and choose precision/recall vs accuracy.'),
  ('30000000-0000-0000-0000-000000001101', '20000000-0000-0000-0000-000000000011', 1, 'intermediate', 'TypeScript Contracts & Unit Testing', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'TypeScript Handbook', 'Write type-safe interfaces and test edge cases systematically.')
on conflict (id) do nothing;

-- ============================================================================
-- 3. FLOW MCQS (80% GATE) FOR ALL NEW FLOWS
-- ============================================================================
insert into public.flow_mcqs (id, flow_id, question, options_json, correct_answer) values
  -- HTML Foundations
  ('40000000-0000-0000-0000-000000000501', '20000000-0000-0000-0000-000000000005', 'Which HTML element represents the main unique content of a page?', '["<main>", "<div id=\"content\">", "<section>", "<aside>"]'::jsonb, '<main>'),
  ('40000000-0000-0000-0000-000000000502', '20000000-0000-0000-0000-000000000005', 'How should an icon-only button be labeled for screen readers?', '["aria-label", "placeholder", "alt", "data-name"]'::jsonb, 'aria-label'),
  ('40000000-0000-0000-0000-000000000503', '20000000-0000-0000-0000-000000000005', 'Which attribute links a <label> to an <input> element?', '["for", "name", "type", "rel"]'::jsonb, 'for'),

  -- CSS & Responsive Layouts
  ('40000000-0000-0000-0000-000000000601', '20000000-0000-0000-0000-000000000006', 'What does `box-sizing: border-box` include in width/height?', '["Padding and border", "Margin only", "Outline only", "Nothing extra"]'::jsonb, 'Padding and border'),
  ('40000000-0000-0000-0000-000000000602', '20000000-0000-0000-0000-000000000006', 'Which CSS Grid rule creates 3 equal columns?', '["grid-template-columns: repeat(3, 1fr)", "flex-direction: row", "columns: 3px", "display: inline"]'::jsonb, 'grid-template-columns: repeat(3, 1fr)'),
  ('40000000-0000-0000-0000-000000000603', '20000000-0000-0000-0000-000000000006', 'In Flexbox, which property centers items along the main axis?', '["justify-content: center", "align-items: stretch", "flex-wrap: wrap", "order: 1"]'::jsonb, 'justify-content: center'),

  -- JavaScript Core & DOM
  ('40000000-0000-0000-0000-000000000701', '20000000-0000-0000-0000-000000000007', 'Why check `response.ok` after `await fetch(url)`?', '["fetch() does not reject on HTTP 404/500", "fetch() returns CSS", "It parses JSON automatically", "It retries 3 times"]'::jsonb, 'fetch() does not reject on HTTP 404/500'),
  ('40000000-0000-0000-0000-000000000702', '20000000-0000-0000-0000-000000000007', 'What does `===` check in JavaScript?', '["Value and type", "Value only", "Reference only", "Truthiness"]'::jsonb, 'Value and type'),
  ('40000000-0000-0000-0000-000000000703', '20000000-0000-0000-0000-000000000007', 'What does `Array.prototype.map()` return?', '["A new array of the same length", "undefined", "A boolean", "Mutates original array only"]'::jsonb, 'A new array of the same length'),

  -- Git & Developer Workflow
  ('40000000-0000-0000-0000-000000000801', '20000000-0000-0000-0000-000000000008', 'Which command creates and switches to a new branch?', '["git checkout -b feat/ui", "git branch feat/ui", "git merge feat/ui", "git status"]'::jsonb, 'git checkout -b feat/ui'),
  ('40000000-0000-0000-0000-000000000802', '20000000-0000-0000-0000-000000000008', 'Where should `.env.local` be listed so secrets are never pushed?', '["In .gitignore", "In package.json", "In README.md", "In tsconfig.json"]'::jsonb, 'In .gitignore'),
  ('40000000-0000-0000-0000-000000000803', '20000000-0000-0000-0000-000000000008', 'What does `git status` show?', '["Modified, staged, and untracked files", "Remote Vercel logs", "Database rows", "NPM vulnerabilities"]'::jsonb, 'Modified, staged, and untracked files'),

  -- Cybersecurity, AI/ML, Software Dev
  ('40000000-0000-0000-0000-000000000901', '20000000-0000-0000-0000-000000000009', 'What prevents SQL injection in backend queries?', '["Parameterized queries / prepared statements", "Using HTTP instead of HTTPS", "Storing passwords in plaintext", "Disabling CORS"]'::jsonb, 'Parameterized queries / prepared statements'),
  ('40000000-0000-0000-0000-000000001001', '20000000-0000-0000-0000-000000000010', 'Why fit StandardScaler ONLY on training data?', '["To prevent test-set distribution leakage", "To reduce RAM", "Python requires it", "To double accuracy"]'::jsonb, 'To prevent test-set distribution leakage'),
  ('40000000-0000-0000-0000-000000001101', '20000000-0000-0000-0000-000000000011', 'Why write TypeScript interfaces for API payloads?', '["Catch shape mismatches at compile time before runtime", "Make CSS faster", "Bypass database RLS", "Compress PNGs"]'::jsonb, 'Catch shape mismatches at compile time before runtime')
on conflict (id) do nothing;

-- ============================================================================
-- 4. GRANULAR 25-QUESTION WEB DEVELOPMENT BANK (20 CORE + 5 LIMIT-CHECK)
-- ============================================================================
insert into public.screening_questions (id, question, options_json, correct_answer, category, track, sub_skill, tier) values
  -- CORE: HTML (4)
  ('50000000-0000-0000-0000-000000000001', 'Which HTML tag is semantic for standalone article content?', '["<div>", "<span>", "<article>", "<b>"]'::jsonb, '<article>', 'HTML', 'Web Development', 'HTML', 'core'),
  ('50000000-0000-0000-0000-000000000002', 'Which HTML attribute labels an icon-only button for screen readers?', '["title", "aria-label", "data-icon", "placeholder"]'::jsonb, 'aria-label', 'HTML', 'Web Development', 'HTML', 'core'),
  ('50000000-0000-0000-0000-000000000003', 'Which element represents the primary navigation block of a page?', '["<nav>", "<header>", "<section>", "<aside>"]'::jsonb, '<nav>', 'HTML', 'Web Development', 'HTML', 'core'),
  ('50000000-0000-0000-0000-000000000004', 'Which attribute binds a <label> to a specific <input> id?', '["for", "name", "value", "type"]'::jsonb, 'for', 'HTML', 'Web Development', 'HTML', 'core'),

  -- CORE: CSS (4)
  ('50000000-0000-0000-0000-000000000005', 'What does `box-sizing: border-box` include in width/height?', '["Border only", "Padding and border", "Margin only", "Shadow"]'::jsonb, 'Padding and border', 'CSS', 'Web Development', 'CSS', 'core'),
  ('50000000-0000-0000-0000-000000000006', 'Which CSS property creates equal columns in CSS Grid?', '["grid-template-columns: repeat(3, 1fr)", "flex-wrap: wrap", "display: block", "position: sticky"]'::jsonb, 'grid-template-columns: repeat(3, 1fr)', 'CSS', 'Web Development', 'CSS', 'core'),
  ('50000000-0000-0000-0000-000000000007', 'Which Flexbox property aligns items along the cross axis?', '["align-items", "justify-content", "flex-basis", "gap"]'::jsonb, 'align-items', 'CSS', 'Web Development', 'CSS', 'core'),
  ('50000000-0000-0000-0000-000000000008', 'Which selector has the highest CSS specificity?', '["#header", ".header", "header", "*"]'::jsonb, '#header', 'CSS', 'Web Development', 'CSS', 'core'),

  -- CORE: JavaScript (4)
  ('50000000-0000-0000-0000-000000000009', 'In JavaScript, what does `===` compare?', '["Value only", "Value and type", "Memory address", "Assignment"]'::jsonb, 'Value and type', 'JavaScript', 'Web Development', 'JavaScript', 'core'),
  ('50000000-0000-0000-0000-000000000010', 'What does `Array.prototype.map()` return?', '["undefined", "A new array of equal length", "A single sum", "Mutates only"]'::jsonb, 'A new array of equal length', 'JavaScript', 'Web Development', 'JavaScript', 'core'),
  ('50000000-0000-0000-0000-000000000011', 'Why check `response.ok` after `await fetch(url)`?', '["fetch() only rejects on network error, not HTTP 404/500", "fetch() returns XML", "To parse CSS", "To cache DNS"]'::jsonb, 'fetch() only rejects on network error, not HTTP 404/500', 'JavaScript', 'Web Development', 'JavaScript', 'core'),
  ('50000000-0000-0000-0000-000000000012', 'Why do React list items need a stable `key` prop?', '["For SEO", "To track item identity across renders", "For Tailwind", "To encrypt props"]'::jsonb, 'To track item identity across renders', 'JavaScript', 'Web Development', 'JavaScript', 'core'),

  -- CORE: Git & Tooling (4)
  ('50000000-0000-0000-0000-000000000013', 'In Git, which command creates and switches to a new branch?', '["git branch feat", "git checkout -b feat", "git merge feat", "git push feat"]'::jsonb, 'git checkout -b feat', 'Git & Tooling', 'Web Development', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000014', 'What must NEVER be committed to a public repo?', '["README.md", ".env secret keys", "package.json", "TypeScript types"]'::jsonb, '.env secret keys', 'Git & Tooling', 'Web Development', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000015', 'What does `npm run build` do in Next.js?', '["Deletes node_modules", "Compiles and optimizes for production", "Starts Postgres", "Runs ESLint only"]'::jsonb, 'Compiles and optimizes for production', 'Git & Tooling', 'Web Development', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000016', 'What does `git status` show?', '["Database schema", "Working tree & staged changes", "Vercel logs", "CPU usage"]'::jsonb, 'Working tree & staged changes', 'Git & Tooling', 'Web Development', 'Git & Tooling', 'core'),

  -- CORE: Responsive UI (4)
  ('50000000-0000-0000-0000-000000000017', 'What is the minimum WCAG AA contrast ratio for normal body text?', '["1.5:1", "2.0:1", "4.5:1", "10:1"]'::jsonb, '4.5:1', 'Responsive UI', 'Web Development', 'Responsive UI', 'core'),
  ('50000000-0000-0000-0000-000000000018', 'Base spacing unit in an 8pt design system?', '["5px", "8px", "10px", "13px"]'::jsonb, '8px', 'Responsive UI', 'Web Development', 'Responsive UI', 'core'),
  ('50000000-0000-0000-0000-000000000019', 'Why use mobile-first `@media (min-width: ...)` queries?', '["Styles progressively enhance from small screens up", "Browsers block max-width", "Images load slower", "Required by HTML5"]'::jsonb, 'Styles progressively enhance from small screens up', 'Responsive UI', 'Web Development', 'Responsive UI', 'core'),
  ('50000000-0000-0000-0000-000000000020', 'Which relative CSS unit scales with the root `<html>` font size?', '["rem", "px", "em", "vw"]'::jsonb, 'rem', 'Responsive UI', 'Web Development', 'Responsive UI', 'core'),

  -- LIMIT-CHECK (5 High-Level Debugging / Architecture / Performance Questions)
  ('50000000-0000-0000-0000-000000000021', '[Limit Check] A React component fetches data in `useEffect` and calls `setState` after unmounting on fast navigation. What prevents stale updates?', '["Return an AbortController / cleanup flag from useEffect", "Add more console.log calls", "Wrap in CSS display:none", "Use var instead of const"]'::jsonb, 'Return an AbortController / cleanup flag from useEffect', 'Architecture', 'Web Development', 'JavaScript', 'limit'),
  ('50000000-0000-0000-0000-000000000022', '[Limit Check] A page has Cumulative Layout Shift (CLS) when images load. What is the cleanest fix?', '["Set explicit width/height or aspect-ratio on images", "Increase z-index", "Use position: fixed", "Disable caching"]'::jsonb, 'Set explicit width/height or aspect-ratio on images', 'Performance', 'Web Development', 'CSS', 'limit'),
  ('50000000-0000-0000-0000-000000000023', '[Limit Check] Why does `Promise.all([a(), b()])` fail fast if `a()` rejects while `b()` is still running?', '["Promise.all rejects immediately on the first rejection; use Promise.allSettled to await all", "JavaScript is multi-threaded", "b() is deleted from memory", "It retries a()"]'::jsonb, 'Promise.all rejects immediately on the first rejection; use Promise.allSettled to await all', 'Debugging', 'Web Development', 'JavaScript', 'limit'),
  ('50000000-0000-0000-0000-000000000024', '[Limit Check] A secret API key was committed 3 commits ago. Why is deleting the line in a new commit NOT enough?', '["The key still exists in Git commit history and must be rotated + purged", "Git automatically encrypts old commits", "GitHub deletes old commits after 1 hour", "Only .gitignore matters"]'::jsonb, 'The key still exists in Git commit history and must be rotated + purged', 'Security', 'Web Development', 'Git & Tooling', 'limit'),
  ('50000000-0000-0000-0000-000000000025', '[Limit Check] Which HTTP status code and header pattern best prevents redundant data transfer for unchanged static assets?', '["304 Not Modified with ETag / Cache-Control", "500 Internal Server Error", "201 Created with no-store", "404 Not Found"]'::jsonb, '304 Not Modified with ETag / Cache-Control', 'Architecture', 'Web Development', 'Responsive UI', 'limit')
on conflict (id) do update set
  question = excluded.question,
  options_json = excluded.options_json,
  correct_answer = excluded.correct_answer,
  category = excluded.category,
  track = excluded.track,
  sub_skill = excluded.sub_skill,
  tier = excluded.tier;

-- ============================================================================
-- 5. TRACK-SPECIFIC SCREENING QUESTIONS FOR REMAINING 6 TRACKS
-- ============================================================================
insert into public.screening_questions (id, question, options_json, correct_answer, category, track, sub_skill, tier) values
  -- UI/UX & Design
  ('50000000-0000-0000-0000-000000000101', 'Which Figma shortcut creates an Auto-Layout frame from selected layers?', '["Shift + A", "Ctrl + G", "Alt + L", "Shift + F"]'::jsonb, 'Shift + A', 'UI/UX', 'UI/UX & Design', 'UI/UX & Figma', 'core'),
  ('50000000-0000-0000-0000-000000000102', 'What is the minimum WCAG AA contrast ratio for normal body text?', '["4.5:1", "1.5:1", "2.0:1", "12:1"]'::jsonb, '4.5:1', 'UI/UX', 'UI/UX & Design', 'UI/UX & Figma', 'core'),
  ('50000000-0000-0000-0000-000000000103', 'Which format should UI icons be exported in for crisp web scaling?', '["SVG", "BMP", "GIF", "72dpi JPG"]'::jsonb, 'SVG', 'UI/UX', 'UI/UX & Design', 'UI/UX & Figma', 'core'),
  ('50000000-0000-0000-0000-000000000104', 'Base spacing unit in an 8pt design system?', '["8px", "5px", "10px", "13px"]'::jsonb, '8px', 'UI/UX', 'UI/UX & Design', 'Responsive UI', 'core'),
  ('50000000-0000-0000-0000-000000000105', '[Limit Check] Why name color tokens semantically (e.g. `surface-elevated`) instead of `gray-900`?', '["Enables theme switching without rewriting component styles", "Reduces PNG file size", "Required by HTML5", "Disables contrast checks"]'::jsonb, 'Enables theme switching without rewriting component styles', 'Design Systems', 'UI/UX & Design', 'UI/UX & Figma', 'limit'),

  -- Cloud & DevOps
  ('50000000-0000-0000-0000-000000000201', 'Which AWS service provides object storage for static assets?', '["S3", "EC2", "RDS", "IAM"]'::jsonb, 'S3', 'Cloud', 'Cloud & DevOps', 'Cloud & AWS', 'core'),
  ('50000000-0000-0000-0000-000000000202', 'Which Azure service is the direct equivalent of AWS S3?', '["Azure Blob Storage", "Azure Functions", "Azure AD", "Azure DNS"]'::jsonb, 'Azure Blob Storage', 'Cloud', 'Cloud & DevOps', 'Cloud & AWS', 'core'),
  ('50000000-0000-0000-0000-000000000203', 'What does a Dockerfile define?', '["Reproducible steps to build a container image", "An S3 bucket policy", "A DNS record", "A SQL schema"]'::jsonb, 'Reproducible steps to build a container image', 'DevOps', 'Cloud & DevOps', 'Cloud & AWS', 'core'),
  ('50000000-0000-0000-0000-000000000204', 'What must NEVER be committed to a public Git repo?', '[".env secret keys", "README.md", "package.json", "Dockerfile"]'::jsonb, '.env secret keys', 'Git', 'Cloud & DevOps', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000205', '[Limit Check] Why avoid using the AWS root account for daily deployments?', '["Root has unrestricted access and cannot be scoped with least-privilege IAM policies", "Root cannot access S3", "Root expires after 30 days", "Root costs extra"]'::jsonb, 'Root has unrestricted access and cannot be scoped with least-privilege IAM policies', 'Security', 'Cloud & DevOps', 'Cloud & AWS', 'limit'),

  -- Backend & Databases
  ('50000000-0000-0000-0000-000000000301', 'Which HTTP status code means a resource was successfully created?', '["201", "404", "401", "500"]'::jsonb, '201', 'HTTP', 'Backend & Databases', 'Backend & APIs', 'core'),
  ('50000000-0000-0000-0000-000000000302', 'What is the difference between 401 and 403 HTTP responses?', '["401 is unauthenticated; 403 is authenticated but forbidden", "They are identical", "403 means server crash", "401 means redirect"]'::jsonb, '401 is unauthenticated; 403 is authenticated but forbidden', 'Auth', 'Backend & Databases', 'Backend & APIs', 'core'),
  ('50000000-0000-0000-0000-000000000303', 'What does Row-Level Security (RLS) in PostgreSQL enforce?', '["Per-row access rules at the database layer", "Frontend CSS themes", "DNS caching", "Image resizing"]'::jsonb, 'Per-row access rules at the database layer', 'Postgres', 'Backend & Databases', 'Backend & APIs', 'core'),
  ('50000000-0000-0000-0000-000000000304', 'Why add an index on a foreign key column?', '["Speeds up JOINs and filtered lookups", "Encrypts passwords", "Deletes duplicate rows", "Compresses JSON"]'::jsonb, 'Speeds up JOINs and filtered lookups', 'Postgres', 'Backend & Databases', 'Backend & APIs', 'core'),
  ('50000000-0000-0000-0000-000000000305', '[Limit Check] Why must a PostgreSQL RLS helper reading `profiles` inside a `profiles` policy use `SECURITY DEFINER`?', '["Prevents infinite recursion in RLS policy evaluation", "Makes SQL run in the browser", "Disables authentication", "Compresses UUIDs"]'::jsonb, 'Prevents infinite recursion in RLS policy evaluation', 'Architecture', 'Backend & Databases', 'Backend & APIs', 'limit'),

  -- Cybersecurity
  ('50000000-0000-0000-0000-000000000401', 'What prevents SQL injection in backend queries?', '["Parameterized queries / prepared statements", "Using HTTP instead of HTTPS", "Storing passwords in plaintext", "Disabling CORS"]'::jsonb, 'Parameterized queries / prepared statements', 'AppSec', 'Cybersecurity', 'Security Basics', 'core'),
  ('50000000-0000-0000-0000-000000000402', 'Authentication vs Authorization:', '["AuthN verifies identity; AuthZ checks permissions", "Identical", "AuthZ is passwords only", "AuthN is APIs only"]'::jsonb, 'AuthN verifies identity; AuthZ checks permissions', 'AppSec', 'Cybersecurity', 'Security Basics', 'core'),
  ('50000000-0000-0000-0000-000000000403', 'Which header/flag prevents client-side JS from reading an auth cookie?', '["HttpOnly", "SameOrigin-CSS", "Cache-Control", "ETag"]'::jsonb, 'HttpOnly', 'WebSec', 'Cybersecurity', 'Security Basics', 'core'),
  ('50000000-0000-0000-0000-000000000404', 'What does XSS (Cross-Site Scripting) exploit?', '["Unsanitized user input rendered as executable script in the browser", "Weak DNS TTL", "Slow SQL JOINs", "Missing CSS grid"]'::jsonb, 'Unsanitized user input rendered as executable script in the browser', 'WebSec', 'Cybersecurity', 'Security Basics', 'core'),
  ('50000000-0000-0000-0000-000000000405', '[Limit Check] Why is hashing passwords with bcrypt/Argon2 preferred over SHA-256?', '["Adaptive work factor + salt slows down GPU brute-force attacks", "SHA-256 is reversible", "bcrypt compresses passwords", "Argon2 skips salting"]'::jsonb, 'Adaptive work factor + salt slows down GPU brute-force attacks', 'Crypto', 'Cybersecurity', 'Security Basics', 'limit'),

  -- AI & ML
  ('50000000-0000-0000-0000-000000000501', 'Why fit StandardScaler ONLY on training data?', '["Prevents test-set distribution leakage", "Reduces RAM", "Python requires it", "Doubles accuracy"]'::jsonb, 'Prevents test-set distribution leakage', 'ML', 'AI & ML', 'ML & Python', 'core'),
  ('50000000-0000-0000-0000-000000000502', 'In supervised ML, what is overfitting?', '["Model memorizes training data and generalizes poorly to unseen test data", "Model trains too fast", "Dataset has zero nulls", "Too few features"]'::jsonb, 'Model memorizes training data and generalizes poorly to unseen test data', 'ML', 'AI & ML', 'ML & Python', 'core'),
  ('50000000-0000-0000-0000-000000000503', 'Why can accuracy mislead on a 99% negative / 1% positive dataset?', '["Predicting all negatives yields 99% accuracy while missing every positive", "Accuracy is always 0", "Python rounds down", "Requires GPUs"]'::jsonb, 'Predicting all negatives yields 99% accuracy while missing every positive', 'Metrics', 'AI & ML', 'ML & Python', 'core'),
  ('50000000-0000-0000-0000-000000000504', 'Which Python library is standard for tabular DataFrames?', '["Pandas", "Pygame", "Flask", "BeautifulSoup"]'::jsonb, 'Pandas', 'Python', 'AI & ML', 'ML & Python', 'core'),
  ('50000000-0000-0000-0000-000000000505', '[Limit Check] In medical screening where false negatives are costly, which metric should you prioritize?', '["Recall", "Training speed", "Model file size", "R-squared"]'::jsonb, 'Recall', 'Evaluation', 'AI & ML', 'ML & Python', 'limit'),

  -- Software Dev (App & Software Development)
  ('50000000-0000-0000-0000-000000000601', 'Why write TypeScript interfaces for API payloads?', '["Catch shape mismatches at compile time before runtime", "Make CSS faster", "Bypass database RLS", "Compress PNGs"]'::jsonb, 'Catch shape mismatches at compile time before runtime', 'TypeScript', 'Software Dev', 'Architecture & Testing', 'core'),
  ('50000000-0000-0000-0000-000000000602', 'In Git, which command creates and switches to a new branch?', '["git checkout -b feat", "git branch feat", "git merge feat", "git status"]'::jsonb, 'git checkout -b feat', 'Git', 'Software Dev', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000603', 'What is the main purpose of a unit test?', '["Verify an isolated function or module behaves as expected", "Deploy to Vercel", "Style HTML buttons", "Create SQL tables"]'::jsonb, 'Verify an isolated function or module behaves as expected', 'Testing', 'Software Dev', 'Architecture & Testing', 'core'),
  ('50000000-0000-0000-0000-000000000604', 'What does `npm run build` verify in Next.js?', '["Production bundle compilation and TypeScript checks", "Only CSS colors", "Only Git history", "Supabase billing"]'::jsonb, 'Production bundle compilation and TypeScript checks', 'Tooling', 'Software Dev', 'Git & Tooling', 'core'),
  ('50000000-0000-0000-0000-000000000605', '[Limit Check] Why keep business logic (like tag matching) in pure functions outside React components?', '["Enables fast deterministic unit testing without mounting UI", "Prevents Tailwind from loading", "Required by browsers", "Disables TypeScript"]'::jsonb, 'Enables fast deterministic unit testing without mounting UI', 'Architecture', 'Software Dev', 'Architecture & Testing', 'limit')
on conflict (id) do update set
  question = excluded.question,
  options_json = excluded.options_json,
  correct_answer = excluded.correct_answer,
  category = excluded.category,
  track = excluded.track,
  sub_skill = excluded.sub_skill,
  tier = excluded.tier;
