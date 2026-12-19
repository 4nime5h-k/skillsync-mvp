-- SkillSync v1 — Seed Data (4 Flows, Steps, 80% Gate MCQs, 25 Screening Qs, 4 Matching Jobs)
-- Run AFTER supabase/schema.sql in Supabase SQL Editor.

-- ============================================================================
-- 1. 4 CONNECTED FLOWS
-- ============================================================================
insert into public.flows (id, title, slug, badge_name, description, submission_link_type, required_tags, pass_threshold, status) values
  (
    '20000000-0000-0000-0000-000000000001',
    'UI/UX & Figma',
    'ui-ux-figma',
    'UI/UX Verified',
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
    'Design REST APIs, relational PostgreSQL schemas, and secure authentication workflows.',
    'github',
    array['REST API', 'PostgreSQL', 'Auth'],
    80,
    'published'
  )
on conflict (id) do nothing;

-- ============================================================================
-- 2. FLOW STEPS
-- ============================================================================
insert into public.flow_steps (id, flow_id, step_order, level, title, resource_url, resource_label, description) values
  -- UI/UX & Figma
  ('30000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', 1, 'beginner', 'UI/UX Foundations & Spacing Grids', 'https://learnuiux.in', 'learnuiux.in', 'Understand 4pt/8pt spacing, contrast, and clean visual hierarchy.'),
  ('30000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', 2, 'beginner', 'Figma Frames, Auto-Layout & Shortcuts', 'https://help.figma.com/hc/en-us/articles/360040451373-Explore-auto-layout-properties', 'Figma Official Help', 'Build responsive frames with Hug/Fill sizing and keyboard shortcuts.'),
  ('30000000-0000-0000-0000-000000000103', '20000000-0000-0000-0000-000000000001', 3, 'intermediate', 'Laws of UX & Cognitive Load', 'https://lawsofux.com', 'lawsofux.com', 'Apply Hick''s Law, Jakob''s Law, and visual grouping to real interfaces.'),
  ('30000000-0000-0000-0000-000000000104', '20000000-0000-0000-0000-000000000001', 4, 'advanced', 'Daily UI Practice & Design Systems', 'https://www.figma.com/resource-library/design-systems/', 'Figma Design Systems', 'Create reusable component variants and export crisp SVG/PNG assets.'),

  -- Web Basics
  ('30000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 1, 'beginner', 'Semantic HTML & Accessibility', 'https://developer.mozilla.org/en-US/docs/Learn/Accessibility/HTML', 'MDN Web Docs', 'Use landmarks, accessible labels, and clean document structure.'),
  ('30000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 2, 'intermediate', 'Responsive CSS Grid & Flexbox', 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', 'freeCodeCamp', 'Build mobile-first responsive layouts without CSS hacks.'),
  ('30000000-0000-0000-0000-000000000203', '20000000-0000-0000-0000-000000000002', 3, 'advanced', 'Modern JavaScript & Async Fetch', 'https://javascript.info/', 'javascript.info', 'Master DOM events, promises, async/await, and error handling.'),

  -- Cloud & Migration
  ('30000000-0000-0000-0000-000000000301', '20000000-0000-0000-0000-000000000003', 1, 'beginner', 'AWS S3 & Cloud Fundamentals', 'https://skillbuilder.aws/', 'AWS Skill Builder', 'Understand object storage, IAM least privilege, and static hosting.'),
  ('30000000-0000-0000-0000-000000000302', '20000000-0000-0000-0000-000000000003', 2, 'intermediate', 'AWS to Azure Migration Concepts', 'https://learn.microsoft.com/en-us/azure/architecture/aws-professional/', 'Microsoft Learn', 'Map AWS services to Azure equivalents and plan zero-downtime migrations.'),
  ('30000000-0000-0000-0000-000000000303', '20000000-0000-0000-0000-000000000003', 3, 'advanced', 'Containerizing Apps with Docker', 'https://docs.docker.com/get-started/', 'Docker Official Docs', 'Write clean Dockerfiles and run reproducible multi-container apps.'),

  -- Backend & APIs
  ('30000000-0000-0000-0000-000000000401', '20000000-0000-0000-0000-000000000004', 1, 'beginner', 'HTTP Methods, Status Codes & REST', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview', 'MDN HTTP Guide', 'Design predictable REST endpoints with proper status codes.'),
  ('30000000-0000-0000-0000-000000000402', '20000000-0000-0000-0000-000000000004', 2, 'intermediate', 'PostgreSQL Relations & Indexing', 'https://www.postgresql.org/docs/current/tutorial.html', 'PostgreSQL Tutorial', 'Model normalized schemas, foreign keys, and fast queries.'),
  ('30000000-0000-0000-0000-000000000403', '20000000-0000-0000-0000-000000000004', 3, 'advanced', 'Supabase Auth, RLS & API Testing', 'https://supabase.com/docs/guides/getting-started', 'Supabase & Postman', 'Enforce Row-Level Security and verify endpoints with Postman.')
on conflict (id) do nothing;

-- ============================================================================
-- 3. PRACTICAL FLOW MCQS (80% PASS GATE)
-- ============================================================================
insert into public.flow_mcqs (id, flow_id, question, options_json, correct_answer) values
  -- UI/UX & Figma (5 questions)
  ('40000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', 'Which Figma shortcut creates an Auto-Layout frame from selected layers?', '["Shift + A", "Ctrl + G", "Alt + L", "Shift + F"]'::jsonb, 'Shift + A'),
  ('40000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', 'In Figma Auto-Layout, when should a child element use "Fill container"?', '["When it should stretch to match the parent frame width/height", "When it must stay a fixed 24px", "Only for icons", "To hide overflow"]'::jsonb, 'When it should stretch to match the parent frame width/height'),
  ('40000000-0000-0000-0000-000000000103', '20000000-0000-0000-0000-000000000001', 'Which format should you export UI icons in from Figma for crisp web rendering?', '["SVG", "BMP", "GIF", "72dpi JPG"]'::jsonb, 'SVG'),
  ('40000000-0000-0000-0000-000000000104', '20000000-0000-0000-0000-000000000001', 'What does Hick''s Law advise when designing a dashboard or navigation?', '["Minimize unnecessary choices to reduce decision time", "Use as many colors as possible", "Hide all navigation", "Increase font weights everywhere"]'::jsonb, 'Minimize unnecessary choices to reduce decision time'),
  ('40000000-0000-0000-0000-000000000105', '20000000-0000-0000-0000-000000000001', 'What is the minimum WCAG AA contrast ratio for normal body text?', '["4.5:1", "1.5:1", "2.0:1", "12:1"]'::jsonb, '4.5:1'),

  -- Web Basics (5 questions)
  ('40000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 'Which HTML element is semantic for primary site navigation?', '["<nav>", "<div>", "<span>", "<section>"]'::jsonb, '<nav>'),
  ('40000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 'In CSS, what does `box-sizing: border-box` do?', '["Includes padding and border in element width/height", "Adds a 1px border", "Centers children", "Removes margin"]'::jsonb, 'Includes padding and border in element width/height'),
  ('40000000-0000-0000-0000-000000000203', '20000000-0000-0000-0000-000000000002', 'Why must you check `response.ok` when using `fetch()`?', '["fetch() only rejects on network failure, not HTTP 404/500", "fetch() returns XML by default", "To parse CSS", "It speeds up DNS"]'::jsonb, 'fetch() only rejects on network failure, not HTTP 404/500'),
  ('40000000-0000-0000-0000-000000000204', '20000000-0000-0000-0000-000000000002', 'What does `===` check in JavaScript?', '["Value and type", "Value only", "Reference only", "Assignment"]'::jsonb, 'Value and type'),
  ('40000000-0000-0000-0000-000000000205', '20000000-0000-0000-0000-000000000002', 'Which CSS property creates equal columns in CSS Grid?', '["grid-template-columns: repeat(3, 1fr)", "flex-wrap: wrap", "display: block", "position: sticky"]'::jsonb, 'grid-template-columns: repeat(3, 1fr)'),

  -- Cloud & Migration (4 questions)
  ('40000000-0000-0000-0000-000000000301', '20000000-0000-0000-0000-000000000003', 'Which Azure service is the direct equivalent of AWS S3?', '["Azure Blob Storage", "Azure Functions", "Azure AD", "Azure DNS"]'::jsonb, 'Azure Blob Storage'),
  ('40000000-0000-0000-0000-000000000302', '20000000-0000-0000-0000-000000000003', 'Why follow least-privilege in IAM?', '["Limits blast radius if credentials leak", "Reduces S3 storage cost", "Speeds up builds", "Disables HTTPS"]'::jsonb, 'Limits blast radius if credentials leak'),
  ('40000000-0000-0000-0000-000000000303', '20000000-0000-0000-0000-000000000303', 'What does a Dockerfile define?', '["Reproducible steps to build a container image", "An S3 bucket policy", "A DNS A-record", "A SQL table"]'::jsonb, 'Reproducible steps to build a container image'),
  ('40000000-0000-0000-0000-000000000304', '20000000-0000-0000-0000-000000000003', 'Why store secrets in environment variables instead of source code?', '["Keeps credentials out of Git history and lets each environment differ", "Makes HTML smaller", "Required by CSS", "Avoids TLS"]'::jsonb, 'Keeps credentials out of Git history and lets each environment differ'),

  -- Backend & APIs (4 questions)
  ('40000000-0000-0000-0000-000000000401', '20000000-0000-0000-0000-000000000004', 'Which HTTP status code means a resource was successfully created?', '["201", "404", "401", "500"]'::jsonb, '201'),
  ('40000000-0000-0000-0000-000000000402', '20000000-0000-0000-0000-000000000004', 'What does Row-Level Security (RLS) in PostgreSQL enforce?', '["Per-row access rules at the database layer", "Frontend CSS themes", "DNS caching", "Image resizing"]'::jsonb, 'Per-row access rules at the database layer'),
  ('40000000-0000-0000-0000-000000000403', '20000000-0000-0000-0000-000000000004', 'What is the difference between 401 and 403 HTTP responses?', '["401 is unauthenticated; 403 is authenticated but forbidden", "They are identical", "403 means server crash", "401 means redirect"]'::jsonb, '401 is unauthenticated; 403 is authenticated but forbidden'),
  ('40000000-0000-0000-0000-000000000404', '20000000-0000-0000-0000-000000000004', 'Why add an index on a foreign key column?', '["Speeds up JOINs and filtered lookups", "Encrypts passwords", "Deletes duplicate rows", "Compresses JSON"]'::jsonb, 'Speeds up JOINs and filtered lookups')
on conflict (id) do nothing;

-- ============================================================================
-- 4. 25 ONBOARDING SCREENING MCQS
-- ============================================================================
insert into public.screening_questions (id, question, options_json, correct_answer, category) values
  ('50000000-0000-0000-0000-000000000001', 'What does HTTP status code 404 indicate?', '["Server crashed", "Resource not found", "Unauthorized", "Redirect"]'::jsonb, 'Resource not found', 'Backend'),
  ('50000000-0000-0000-0000-000000000002', 'In Git, which command creates and switches to a new branch?', '["git branch feat", "git checkout -b feat", "git merge feat", "git push feat"]'::jsonb, 'git checkout -b feat', 'Tools'),
  ('50000000-0000-0000-0000-000000000003', 'Average-case lookup complexity in a hash map?', '["O(n)", "O(log n)", "O(1)", "O(n^2)"]'::jsonb, 'O(1)', 'CS'),
  ('50000000-0000-0000-0000-000000000004', 'Semantic HTML tag for standalone article content?', '["<div>", "<span>", "<article>", "<b>"]'::jsonb, '<article>', 'Frontend'),
  ('50000000-0000-0000-0000-000000000005', 'What does `box-sizing: border-box` include in width/height?', '["Border only", "Padding and border", "Margin only", "Shadow"]'::jsonb, 'Padding and border', 'Frontend'),
  ('50000000-0000-0000-0000-000000000006', 'In JavaScript, what does `===` compare?', '["Value only", "Value and type", "Memory address", "Assignment"]'::jsonb, 'Value and type', 'Frontend'),
  ('50000000-0000-0000-0000-000000000007', 'Why use Figma before writing frontend code?', '["Figma compiles to Rust", "Align on layout, hierarchy, and states cheaply", "Replaces Postgres", "Hosts APIs"]'::jsonb, 'Align on layout, hierarchy, and states cheaply', 'UI/UX'),
  ('50000000-0000-0000-0000-000000000008', 'What is a primary key in SQL?', '["Encrypted password", "Unique identifier for each row", "CSS selector", "Backup file"]'::jsonb, 'Unique identifier for each row', 'Backend'),
  ('50000000-0000-0000-0000-000000000009', 'Which AWS service is primarily for object storage?', '["EC2", "S3", "RDS", "IAM"]'::jsonb, 'S3', 'Cloud'),
  ('50000000-0000-0000-0000-000000000010', 'What does DNS translate?', '["SQL to JSON", "Domain names to IP addresses", "HTML to DOM", "TS to JS"]'::jsonb, 'Domain names to IP addresses', 'Cloud'),
  ('50000000-0000-0000-0000-000000000011', 'Why do React list items need a stable `key` prop?', '["For SEO", "To track item identity across renders", "For Tailwind", "To encrypt props"]'::jsonb, 'To track item identity across renders', 'Frontend'),
  ('50000000-0000-0000-0000-000000000012', 'Authentication vs Authorization:', '["Identical", "AuthN verifies identity; AuthZ checks permissions", "AuthZ is passwords only", "AuthN is APIs only"]'::jsonb, 'AuthN verifies identity; AuthZ checks permissions', 'Backend'),
  ('50000000-0000-0000-0000-000000000013', 'What is WCAG contrast ratio about?', '["Animation speed", "Text legibility against background", "Image compression", "Grid columns"]'::jsonb, 'Text legibility against background', 'UI/UX'),
  ('50000000-0000-0000-0000-000000000014', 'Which Figma feature creates responsive resizing frames?', '["Auto-Layout", "Pen Tool", "Slice", "Eyedropper"]'::jsonb, 'Auto-Layout', 'UI/UX'),
  ('50000000-0000-0000-0000-000000000015', 'Which HTTP method is conventionally idempotent for full updates?', '["POST", "PUT", "CONNECT", "TRACE"]'::jsonb, 'PUT', 'Backend'),
  ('50000000-0000-0000-0000-000000000016', 'What must NEVER be committed to a public repo?', '["README.md", ".env secret keys", "package.json", "TypeScript types"]'::jsonb, '.env secret keys', 'Tools'),
  ('50000000-0000-0000-0000-000000000017', 'What does `npm run build` do in Next.js?', '["Deletes node_modules", "Compiles and optimizes for production", "Starts Postgres", "Runs ESLint only"]'::jsonb, 'Compiles and optimizes for production', 'Tools'),
  ('50000000-0000-0000-0000-000000000018', 'Base spacing unit in an 8pt design system?', '["5px", "8px", "10px", "13px"]'::jsonb, '8px', 'UI/UX'),
  ('50000000-0000-0000-0000-000000000019', 'What is a CDN used for?', '["Running SQL", "Caching assets near users at edge locations", "Writing tests", "Git branching"]'::jsonb, 'Caching assets near users at edge locations', 'Cloud'),
  ('50000000-0000-0000-0000-000000000020', 'What does Docker package together?', '["App code and its runtime dependencies", "Only CSS files", "Only SQL rows", "Browser bookmarks"]'::jsonb, 'App code and its runtime dependencies', 'Cloud'),
  ('50000000-0000-0000-0000-000000000021', 'Which HTML attribute labels an icon-only button for screen readers?', '["title", "aria-label", "data-icon", "placeholder"]'::jsonb, 'aria-label', 'Frontend'),
  ('50000000-0000-0000-0000-000000000022', 'What does `Array.prototype.map()` return?', '["undefined", "A new array of equal length", "A single sum", "Mutates only"]'::jsonb, 'A new array of equal length', 'Frontend'),
  ('50000000-0000-0000-0000-000000000023', 'Why use Component Variants in Figma?', '["Group related states like hover/disabled", "Export SQL", "Add audio", "Reduce RAM"]'::jsonb, 'Group related states like hover/disabled', 'UI/UX'),
  ('50000000-0000-0000-0000-000000000024', 'Which AWS service manages identities and permissions?', '["S3", "IAM", "EC2", "Route 53"]'::jsonb, 'IAM', 'Cloud'),
  ('50000000-0000-0000-0000-000000000025', 'What does `git status` show?', '["Database schema", "Working tree & staged changes", "Vercel logs", "CPU usage"]'::jsonb, 'Working tree & staged changes', 'Tools')
on conflict (id) do nothing;

-- ============================================================================
-- 5. 4 MATCHING BADGE-GATED JOBS
-- ============================================================================
insert into public.jobs (id, title, company, location, employment_type, salary_range, description, required_badges, required_tags, status) values
  (
    '60000000-0000-0000-0000-000000000001',
    'Junior Product Designer / UI Engineer',
    'Northstar Labs',
    'Remote',
    'Internship',
    '$28 - $35 / hr',
    'Design and ship clean interfaces from Figma auto-layout specs into responsive HTML/CSS.',
    array['Web Basics Verified', 'UI/UX Verified'],
    array['Figma', 'Auto-Layout', 'HTML/CSS'],
    'open'
  ),
  (
    '60000000-0000-0000-0000-000000000002',
    'Frontend Intern',
    'Northstar Labs',
    'Remote',
    'Internship',
    '$25 - $32 / hr',
    'Build accessible React components, manage Git workflows, and collaborate with product designers.',
    array['Web Basics Verified'],
    array['HTML/CSS', 'JavaScript', 'Git'],
    'open'
  ),
  (
    '60000000-0000-0000-0000-000000000003',
    'Junior Cloud Operations Intern',
    'Northstar Labs',
    'Hybrid',
    'Internship',
    '$30 - $38 / hr',
    'Support AWS S3 static hosting, Azure migrations, and containerized CI/CD deployments.',
    array['Web Basics Verified', 'Cloud Ready'],
    array['AWS S3', 'Azure', 'Migration'],
    'open'
  ),
  (
    '60000000-0000-0000-0000-000000000004',
    'Junior Backend Developer',
    'Northstar Labs',
    'Remote',
    'Full-time',
    '$70k - $85k',
    'Build REST APIs, PostgreSQL schemas with Row-Level Security, and reliable auth flows.',
    array['Web Basics Verified', 'API Builder'],
    array['REST API', 'PostgreSQL', 'Auth'],
    'open'
  )
on conflict (id) do nothing;
