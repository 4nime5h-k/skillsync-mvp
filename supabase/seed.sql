-- SkillSync MVP — Starter Seed Data
-- Run this AFTER supabase/schema.sql in your Supabase SQL Editor.
-- Safe to re-run (uses fixed UUIDs + ON CONFLICT DO NOTHING).

-- ============================================================================
-- 1. STARTER DOMAINS (4)
-- ============================================================================
insert into public.domains (id, name, slug, description) values
  ('10000000-0000-0000-0000-000000000001', 'Frontend Web Dev', 'frontend-web-dev', 'Semantic HTML, modern CSS, JavaScript fundamentals, TypeScript, and React architecture.'),
  ('10000000-0000-0000-0000-000000000002', 'UI/UX & Figma', 'ui-ux-figma', 'Visual hierarchy, design systems, wireframing, auto-layout, and interactive prototyping in Figma.'),
  ('10000000-0000-0000-0000-000000000003', 'Cloud / AWS Basics', 'cloud-aws-basics', 'IAM, S3, EC2, serverless fundamentals, DNS, and deploying real web applications.'),
  ('10000000-0000-0000-0000-000000000004', 'Machine Learning Basics', 'machine-learning-basics', 'Python data workflows, linear models, evaluation metrics, and practical neural network intuition.')
on conflict (id) do nothing;

-- ============================================================================
-- 2. STARTER FLOWS (4)
-- ============================================================================
insert into public.flows (id, domain_id, author_id, title, description, status) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', null, 'Frontend Foundations to Production React', 'Bridge the gap between basic HTML/CSS scripts and structured, accessible, state-driven React applications.', 'published'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', null, 'UI/UX & Figma for Engineers', 'Learn spacing grids, typography, component variants, and handoff workflows so your apps look intentional.', 'published'),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', null, 'Cloud & AWS Deployment Essentials', 'Stop keeping projects on localhost. Understand IAM, S3 static hosting, compute, and CI/CD.', 'published'),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000004', null, 'Applied Machine Learning Foundations', 'Go from NumPy & Pandas data prep to training, validating, and explaining baseline ML models.', 'published')
on conflict (id) do nothing;

-- ============================================================================
-- 3. FLOW STEPS
-- ============================================================================
-- Flow 1: Frontend Web Dev
insert into public.flow_steps (id, flow_id, step_order, level, title, resource_url, resource_type, task_type, task_prompt, task_options_json, task_answer) values
  ('30000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', 1, 'beginner', 'Semantic HTML & Accessibility Landmarks', 'https://developer.mozilla.org/en-US/docs/Learn/Accessibility/HTML', 'docs', 'mcq', 'Which HTML element best represents the primary navigation block of a page?', '["<div class=\"nav\">", "<nav>", "<section>", "<header>"]'::jsonb, '<nav>'),
  ('30000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', 2, 'beginner', 'CSS Flexbox & Grid Layout Systems', 'https://web.dev/learn/css/grid', 'guide', 'code', 'Write a CSS rule for `.grid-3` that creates 3 equal columns with a 16px gap using CSS Grid.', '[]'::jsonb, 'grid-template-columns'),
  ('30000000-0000-0000-0000-000000000103', '20000000-0000-0000-0000-000000000001', 3, 'intermediate', 'Async JavaScript, Fetch & Error Boundaries', 'https://javascript.info/async-await', 'docs', 'text', 'In 2-3 sentences, explain why `try/catch` around `await fetch()` alone does not catch HTTP 404 or 500 responses.', '[]'::jsonb, ''),
  ('30000000-0000-0000-0000-000000000104', '20000000-0000-0000-0000-000000000001', 4, 'advanced', 'React State Architecture & Custom Hooks', 'https://react.dev/learn/reusing-logic-with-custom-hooks', 'docs', 'mcq', 'When should state be lifted to a common parent component?', '["Always put all state in App.tsx", "When two sibling components need to stay in sync on the same data", "Only when using Redux", "Never lift state"]'::jsonb, 'When two sibling components need to stay in sync on the same data'),

-- Flow 2: UI/UX & Figma
  ('30000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 1, 'beginner', '4pt/8pt Spacing & Visual Hierarchy', 'https://www.refactoringui.com/', 'guide', 'mcq', 'Why do design systems like Linear and Stripe use a strict 4pt/8pt spacing scale?', '["To make CSS files smaller", "To create consistent visual rhythm and eliminate arbitrary pixel guessing", "Because browsers only render multiples of 8", "To increase font size"]'::jsonb, 'To create consistent visual rhythm and eliminate arbitrary pixel guessing'),
  ('30000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 2, 'beginner', 'Figma Frames, Constraints & Auto Layout', 'https://help.figma.com/hc/en-us/articles/360040451373-Explore-auto-layout-properties', 'docs', 'text', 'Describe when you would use Auto Layout "Hug contents" vs "Fill container" for a button inside a card.', '[]'::jsonb, ''),
  ('30000000-0000-0000-0000-000000000203', '20000000-0000-0000-0000-000000000002', 3, 'intermediate', 'Component Variants & Design Tokens', 'https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants', 'video', 'mcq', 'What is the main benefit of naming color tokens semantically (e.g., `surface-muted`) instead of `gray-900`?', '["Faster rendering", "Supports light/dark themes without rewriting component styles", "Required by Figma", "Disables contrast checks"]'::jsonb, 'Supports light/dark themes without rewriting component styles'),
  ('30000000-0000-0000-0000-000000000204', '20000000-0000-0000-0000-000000000002', 4, 'advanced', 'Usability Heuristics & Developer Handoff', 'https://www.nngroup.com/articles/ten-usability-heuristics/', 'guide', 'text', 'Pick one Nielsen usability heuristic and explain how you would apply it to a form with validation errors.', '[]'::jsonb, ''),

-- Flow 3: Cloud / AWS Basics
  ('30000000-0000-0000-0000-000000000301', '20000000-0000-0000-0000-000000000003', 1, 'beginner', 'IAM Users, Roles & Least Privilege', 'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html', 'docs', 'mcq', 'Why should you avoid using the AWS root account for daily development?', '["Root accounts cannot access S3", "Root has unrestricted access and cannot be scoped with least-privilege policies", "Root accounts expire after 30 days", "Root costs extra"]'::jsonb, 'Root has unrestricted access and cannot be scoped with least-privilege policies'),
  ('30000000-0000-0000-0000-000000000302', '20000000-0000-0000-0000-000000000003', 2, 'intermediate', 'S3 Storage, Static Hosting & CloudFront', 'https://docs.aws.amazon.com/AmazonS3/latest/userguide/WebsiteHosting.html', 'docs', 'text', 'Explain why placing CloudFront in front of an S3 bucket improves both latency and security.', '[]'::jsonb, ''),
  ('30000000-0000-0000-0000-000000000303', '20000000-0000-0000-0000-000000000003', 3, 'intermediate', 'EC2, Security Groups & Environment Variables', 'https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/concepts.html', 'guide', 'code', 'Write a minimal GitHub Actions step snippet or bash command that checks if `AWS_REGION` is set before running a deploy.', '[]'::jsonb, ''),
  ('30000000-0000-0000-0000-000000000304', '20000000-0000-0000-0000-000000000003', 4, 'advanced', 'Serverless APIs with Lambda & API Gateway', 'https://docs.aws.amazon.com/lambda/latest/dg/welcome.html', 'docs', 'mcq', 'What is a "cold start" in AWS Lambda?', '["When an EC2 instance reboots", "Initial latency when AWS provisions a new execution environment for a function", "A failed S3 upload", "A DNS timeout"]'::jsonb, 'Initial latency when AWS provisions a new execution environment for a function'),

-- Flow 4: Machine Learning Basics
  ('30000000-0000-0000-0000-000000000401', '20000000-0000-0000-0000-000000000004', 1, 'beginner', 'NumPy & Pandas Data Exploration', 'https://pandas.pydata.org/docs/user_guide/10min.html', 'docs', 'code', 'Write a 2-line Pandas snippet to load `data.csv` and print the count of missing values per column.', '[]'::jsonb, 'isna'),
  ('30000000-0000-0000-0000-000000000402', '20000000-0000-0000-0000-000000000004', 2, 'beginner', 'Train/Validation/Test Splits & Data Leakage', 'https://scikit-learn.org/stable/modules/cross_validation.html', 'docs', 'mcq', 'Why must feature scaling (e.g., StandardScaler) be fit ONLY on the training set?', '["To make training faster", "Fitting on test data leaks test distribution statistics into training", "Scikit-learn throws an error otherwise", "It reduces dataset size"]'::jsonb, 'Fitting on test data leaks test distribution statistics into training'),
  ('30000000-0000-0000-0000-000000000403', '20000000-0000-0000-0000-000000000004', 3, 'intermediate', 'Classification Metrics: Precision, Recall & F1', 'https://developers.google.com/machine-learning/crash-course/classification/precision-and-recall', 'guide', 'text', 'In a medical screening classifier where missing a positive case is very costly, would you optimize for higher precision or recall? Why?', '[]'::jsonb, ''),
  ('30000000-0000-0000-0000-000000000404', '20000000-0000-0000-0000-000000000004', 4, 'advanced', 'Practical Neural Nets & Overfitting Controls', 'https://course.fast.ai/', 'video', 'mcq', 'Which technique randomly zeros activations during training to reduce overfitting?', '["Batch Normalization", "Dropout", "One-hot encoding", "Gradient clipping"]'::jsonb, 'Dropout')
on conflict (id) do nothing;

-- ============================================================================
-- 4. FLOW END PROJECTS (2-3 per flow)
-- ============================================================================
insert into public.flow_end_projects (id, flow_id, title, description) values
  ('40000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', 'Accessible Issue Tracker UI', 'Build a keyboard-navigable issue board with filtering, optimistic state updates, and clean empty states.'),
  ('40000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', 'API-Driven Developer Portfolio & Metrics', 'Fetch live GitHub repository data with proper loading/error boundaries and responsive CSS Grid cards.'),
  ('40000000-0000-0000-0000-000000000201', '20000000-0000-0000-0000-000000000002', 'SaaS Dashboard Design System in Figma', 'Create a token-driven Figma file with light/dark modes, 8pt spacing, and reusable button/input/card variants.'),
  ('40000000-0000-0000-0000-000000000202', '20000000-0000-0000-0000-000000000002', 'Mobile Onboarding & Checkout Redesign', 'Audit an existing cluttered flow, wireframe improvements, and deliver an interactive Figma prototype.'),
  ('40000000-0000-0000-0000-000000000301', '20000000-0000-0000-0000-000000000003', 'Static App on S3 + CloudFront + CI/CD', 'Deploy a static frontend to S3 behind CloudFront with least-privilege IAM and automated GitHub Actions deploys.'),
  ('40000000-0000-0000-0000-000000000302', '20000000-0000-0000-0000-000000000003', 'Serverless URL Shortener on Lambda', 'Build a REST endpoint with AWS Lambda, API Gateway, and DynamoDB with clear IAM permissions documented.'),
  ('40000000-0000-0000-0000-000000000401', '20000000-0000-0000-0000-000000000004', 'Student Dropout Risk Classifier', 'Clean an open tabular dataset, compare logistic regression vs random forest, and document precision/recall tradeoffs.'),
  ('40000000-0000-0000-0000-000000000402', '20000000-0000-0000-0000-000000000004', 'House Price Regression Pipeline', 'Build an end-to-end Scikit-learn Pipeline preventing data leakage, with error analysis in your README.')
on conflict (id) do nothing;

-- ============================================================================
-- 5. ONBOARDING SCREENING QUESTIONS (25 MIXED: 20 MCQ + 5 TEXT)
-- ============================================================================
insert into public.screening_questions (id, scope, flow_id, question_type, prompt, options_json, correct_answer) values
  ('50000000-0000-0000-0000-000000000001', 'onboarding', null, 'mcq', 'What does HTTP status code 404 indicate?', '["Server crashed", "Resource not found", "Unauthorized", "Redirect"]'::jsonb, 'Resource not found'),
  ('50000000-0000-0000-0000-000000000002', 'onboarding', null, 'mcq', 'In Git, which command creates and switches to a new branch named `feat/auth`?', '["git branch feat/auth", "git checkout -b feat/auth", "git merge feat/auth", "git push feat/auth"]'::jsonb, 'git checkout -b feat/auth'),
  ('50000000-0000-0000-0000-000000000003', 'onboarding', null, 'mcq', 'What is the time complexity of looking up a key in a hash table on average?', '["O(n)", "O(log n)", "O(1)", "O(n^2)"]'::jsonb, 'O(1)'),
  ('50000000-0000-0000-0000-000000000004', 'onboarding', null, 'mcq', 'Which HTML tag is semantic for standalone article content?', '["<div>", "<span>", "<article>", "<b>"]'::jsonb, '<article>'),
  ('50000000-0000-0000-0000-000000000005', 'onboarding', null, 'mcq', 'In CSS, what does `box-sizing: border-box` do?', '["Adds a 1px border", "Includes padding and border inside the element width/height", "Centers the box", "Hides overflow"]'::jsonb, 'Includes padding and border inside the element width/height'),
  ('50000000-0000-0000-0000-000000000006', 'onboarding', null, 'mcq', 'In JavaScript, what does `===` check?', '["Value only", "Value and type", "Memory reference only", "Assignment"]'::jsonb, 'Value and type'),
  ('50000000-0000-0000-0000-000000000007', 'onboarding', null, 'mcq', 'Why do teams use Figma before writing frontend code?', '["Figma compiles to Rust", "To align on layout, hierarchy, and edge cases cheaply before engineering", "To replace databases", "To host APIs"]'::jsonb, 'To align on layout, hierarchy, and edge cases cheaply before engineering'),
  ('50000000-0000-0000-0000-000000000008', 'onboarding', null, 'mcq', 'What is a primary key in a relational database?', '["An encrypted password", "A unique identifier for each row in a table", "A CSS selector", "A backup file"]'::jsonb, 'A unique identifier for each row in a table'),
  ('50000000-0000-0000-0000-000000000009', 'onboarding', null, 'mcq', 'Which AWS service is primarily used for object storage (files, images, static assets)?', '["EC2", "S3", "RDS", "IAM"]'::jsonb, 'S3'),
  ('50000000-0000-0000-0000-000000000010', 'onboarding', null, 'mcq', 'What does DNS translate?', '["SQL to JSON", "Human-readable domain names into IP addresses", "HTML to DOM", "TypeScript to JavaScript"]'::jsonb, 'Human-readable domain names into IP addresses'),
  ('50000000-0000-0000-0000-000000000011', 'onboarding', null, 'mcq', 'In React, why do list items need a stable `key` prop?', '["For SEO", "So React can track which items changed, added, or removed", "To style with Tailwind", "To encrypt props"]'::jsonb, 'So React can track which items changed, added, or removed'),
  ('50000000-0000-0000-0000-000000000012', 'onboarding', null, 'mcq', 'What is the difference between authentication and authorization?', '["They are identical", "Authentication verifies who you are; authorization checks what you can access", "Authorization is only for passwords", "Authentication is only for APIs"]'::jsonb, 'Authentication verifies who you are; authorization checks what you can access'),
  ('50000000-0000-0000-0000-000000000013', 'onboarding', null, 'mcq', 'In UI design, what is WCAG contrast ratio primarily about?', '["Animation speed", "Ensuring text is legible against its background for all users", "Image compression", "Grid columns"]'::jsonb, 'Ensuring text is legible against its background for all users'),
  ('50000000-0000-0000-0000-000000000014', 'onboarding', null, 'mcq', 'In supervised machine learning, what is overfitting?', '["Model performs well on training data but poorly on unseen test data", "Model trains too fast", "Dataset is too clean", "Using too few features"]'::jsonb, 'Model performs well on training data but poorly on unseen test data'),
  ('50000000-0000-0000-0000-000000000015', 'onboarding', null, 'mcq', 'Which HTTP method is conventionally idempotent for updating a full resource?', '["POST", "PUT", "CONNECT", "TRACE"]'::jsonb, 'PUT'),
  ('50000000-0000-0000-0000-000000000016', 'onboarding', null, 'mcq', 'What should NEVER be committed to a public GitHub repository?', '["README.md", "API secret keys / .env files", "package.json", "TypeScript types"]'::jsonb, 'API secret keys / .env files'),
  ('50000000-0000-0000-0000-000000000017', 'onboarding', null, 'mcq', 'What does `npm run build` typically do in a Next.js project?', '["Deletes node_modules", "Compiles and optimizes the app for production", "Starts Postgres", "Runs unit tests only"]'::jsonb, 'Compiles and optimizes the app for production'),
  ('50000000-0000-0000-0000-000000000018', 'onboarding', null, 'mcq', 'In Figma, what does Auto Layout help you build?', '["Database schemas", "Responsive frames that resize cleanly as content changes", "Serverless functions", "Git commits"]'::jsonb, 'Responsive frames that resize cleanly as content changes'),
  ('50000000-0000-0000-0000-000000000019', 'onboarding', null, 'mcq', 'What is a CDN (like CloudFront) used for?', '["Running SQL queries", "Caching and serving assets from edge locations close to users", "Writing unit tests", "Managing Git branches"]'::jsonb, 'Caching and serving assets from edge locations close to users'),
  ('50000000-0000-0000-0000-000000000020', 'onboarding', null, 'mcq', 'In Python ML workflows, which library is standard for tabular DataFrames?', '["Pygame", "Pandas", "Flask", "BeautifulSoup"]'::jsonb, 'Pandas'),
  ('50000000-0000-0000-0000-000000000021', 'onboarding', null, 'text', 'What technologies or languages have you already built something with (even small class projects)?', '[]'::jsonb, ''),
  ('50000000-0000-0000-0000-000000000022', 'onboarding', null, 'text', 'When you get stuck on a bug, what is your usual debugging process?', '[]'::jsonb, ''),
  ('50000000-0000-0000-0000-000000000023', 'onboarding', null, 'text', 'Explain in your own words what happens between typing a URL in a browser and seeing the page.', '[]'::jsonb, ''),
  ('50000000-0000-0000-0000-000000000024', 'onboarding', null, 'text', 'Which area feels most unfamiliar to you right now: UI/UX design, Cloud deployment, or Machine Learning? Why?', '[]'::jsonb, ''),
  ('50000000-0000-0000-0000-000000000025', 'onboarding', null, 'text', 'What kind of role or project do you want to be ready for in the next 3-6 months?', '[]'::jsonb, '')
on conflict (id) do nothing;

-- ============================================================================
-- 6. PER-FLOW SCREENING QUESTIONS (5 per flow)
-- ============================================================================
insert into public.screening_questions (id, scope, flow_id, question_type, prompt, options_json, correct_answer) values
  -- Frontend
  ('60000000-0000-0000-0000-000000000101', 'flow', '20000000-0000-0000-0000-000000000001', 'mcq', 'Which HTML attribute improves accessibility for an icon-only button?', '["title", "aria-label", "data-icon", "placeholder"]'::jsonb, 'aria-label'),
  ('60000000-0000-0000-0000-000000000102', 'flow', '20000000-0000-0000-0000-000000000001', 'mcq', 'What does `flex-direction: column` change in CSS Flexbox?', '["Main axis becomes vertical", "Hides items", "Converts flex to grid", "Centers text"]'::jsonb, 'Main axis becomes vertical'),
  ('60000000-0000-0000-0000-000000000103', 'flow', '20000000-0000-0000-0000-000000000001', 'mcq', 'What does `Array.prototype.map` return?', '["undefined", "A new array of the same length", "A single reduced value", "Mutates in place only"]'::jsonb, 'A new array of the same length'),
  ('60000000-0000-0000-0000-000000000104', 'flow', '20000000-0000-0000-0000-000000000001', 'mcq', 'Why should you avoid mutating React state directly?', '["React compares references to detect changes and trigger re-renders", "Browsers block mutations", "It breaks CSS", "TypeScript forbids objects"]'::jsonb, 'React compares references to detect changes and trigger re-renders'),
  ('60000000-0000-0000-0000-000000000105', 'flow', '20000000-0000-0000-0000-000000000001', 'text', 'Briefly describe a frontend component you have built or want to build.', '[]'::jsonb, ''),

  -- UI/UX & Figma
  ('60000000-0000-0000-0000-000000000201', 'flow', '20000000-0000-0000-0000-000000000002', 'mcq', 'Which spacing unit is the base of an 8pt grid system?', '["5px", "8px", "10px", "13px"]'::jsonb, '8px'),
  ('60000000-0000-0000-0000-000000000202', 'flow', '20000000-0000-0000-0000-000000000002', 'mcq', 'In Figma, what is the difference between a Group and a Frame?', '["No difference", "Frames support Auto Layout, clipping, and constraints; Groups are just bounding boxes", "Groups support variants", "Frames cannot be exported"]'::jsonb, 'Frames support Auto Layout, clipping, and constraints; Groups are just bounding boxes'),
  ('60000000-0000-0000-0000-000000000203', 'flow', '20000000-0000-0000-0000-000000000002', 'mcq', 'What is the minimum recommended WCAG AA contrast ratio for normal body text?', '["2.0:1", "4.5:1", "1.5:1", "10:1"]'::jsonb, '4.5:1'),
  ('60000000-0000-0000-0000-000000000204', 'flow', '20000000-0000-0000-0000-000000000002', 'mcq', 'Why use Component Variants in Figma?', '["To group related states (default, hover, disabled) under one component set", "To add animations", "To export SQL", "To reduce file count"]'::jsonb, 'To group related states (default, hover, disabled) under one component set'),
  ('60000000-0000-0000-0000-000000000205', 'flow', '20000000-0000-0000-0000-000000000002', 'text', 'Have you used Figma or any design tool before? What felt confusing?', '[]'::jsonb, ''),

  -- Cloud / AWS Basics
  ('60000000-0000-0000-0000-000000000301', 'flow', '20000000-0000-0000-0000-000000000003', 'mcq', 'Which AWS service manages user identities and permissions?', '["S3", "IAM", "EC2", "Route 53"]'::jsonb, 'IAM'),
  ('60000000-0000-0000-0000-000000000302', 'flow', '20000000-0000-0000-0000-000000000003', 'mcq', 'What is an EC2 Security Group?', '["A billing alert", "A virtual firewall controlling inbound and outbound traffic", "An S3 folder", "A DNS record"]'::jsonb, 'A virtual firewall controlling inbound and outbound traffic'),
  ('60000000-0000-0000-0000-000000000303', 'flow', '20000000-0000-0000-0000-000000000003', 'mcq', 'Which record type maps a domain name to an IPv4 address in DNS?', '["MX", "A", "TXT", "SRV"]'::jsonb, 'A'),
  ('60000000-0000-0000-0000-000000000304', 'flow', '20000000-0000-0000-0000-000000000003', 'mcq', 'Why use environment variables for database URLs in cloud deploys?', '["Faster queries", "Separates secrets and config from source code", "Required by HTML", "Compresses assets"]'::jsonb, 'Separates secrets and config from source code'),
  ('60000000-0000-0000-0000-000000000305', 'flow', '20000000-0000-0000-0000-000000000003', 'text', 'Have you deployed an app beyond localhost before? Which platform did you use?', '[]'::jsonb, ''),

  -- ML Basics
  ('60000000-0000-0000-0000-000000000401', 'flow', '20000000-0000-0000-0000-000000000004', 'mcq', 'Which task is an example of supervised regression?', '["Grouping customers without labels", "Predicting house prices in dollars", "Spam vs not-spam", "PCA dimensionality reduction"]'::jsonb, 'Predicting house prices in dollars'),
  ('60000000-0000-0000-0000-000000000402', 'flow', '20000000-0000-0000-0000-000000000004', 'mcq', 'Why split data into training and test sets?', '["To evaluate generalization on unseen examples", "To double dataset size", "To remove nulls", "To speed up Pandas"]'::jsonb, 'To evaluate generalization on unseen examples'),
  ('60000000-0000-0000-0000-000000000403', 'flow', '20000000-0000-0000-0000-000000000004', 'mcq', 'Why can accuracy be misleading on a 99% negative / 1% positive dataset?', '["Predicting all negatives gives 99% accuracy while missing every positive", "Accuracy is always 0", "Python rounds it down", "It requires GPUs"]'::jsonb, 'Predicting all negatives gives 99% accuracy while missing every positive'),
  ('60000000-0000-0000-0000-000000000404', 'flow', '20000000-0000-0000-0000-000000000004', 'mcq', 'Which Scikit-learn method computes parameters on training data and transforms it?', '["predict()", "fit_transform()", "score()", "drop()"]'::jsonb, 'fit_transform()'),
  ('60000000-0000-0000-0000-000000000405', 'flow', '20000000-0000-0000-0000-000000000004', 'text', 'What Python or math background are you bringing into Machine Learning?', '[]'::jsonb, '')
on conflict (id) do nothing;
