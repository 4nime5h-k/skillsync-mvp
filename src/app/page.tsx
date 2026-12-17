import Link from "next/link";
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Code2,
  Compass,
  ExternalLink,
  FolderGit2,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { RequestDemoButton } from "@/components/demo-button";
import { ActivityHeatmap } from "@/components/activity-heatmap";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />

      <main className="flex-1">
        {/* SECTION 1: HERO + CANDIDATE PORTAL MOCKUP */}
        <section id="hero-preview" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Human-curated learning paths &amp; verified proof
              </div>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl sm:leading-[1.1]">
                A learning platform that grows with you—and tells you what to learn next.
              </h1>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
                SkillSync looks at what you already know, finds the gaps you didn&apos;t know existed, and guides you step by step with free resources and real projects—like an older brother who already knows the field.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-white transition hover:opacity-90"
                >
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
                <RequestDemoButton />
              </div>
            </div>

            {/* Framed Browser Mockup */}
            <div className="mt-14 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-400/50" />
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-400/50" />
                  <span className="h-2.5 w-2.5 rounded-full bg-zinc-400/50" />
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)]">
                  skillsync.app/candidate
                </span>
                <span className="rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                  Sample data
                </span>
              </div>

              <div className="grid md:grid-cols-[200px_1fr]">
                {/* Sidebar */}
                <aside className="hidden border-r border-[var(--border)] bg-[var(--bg-subtle)] p-4 md:block">
                  <div className="space-y-1 text-xs">
                    {[
                      { label: "Home", active: true },
                      { label: "My Flows", active: false },
                      { label: "Browse", active: false },
                      { label: "Projects", active: false },
                      { label: "Credentials", active: false },
                      { label: "Profile", active: false },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`rounded-md px-3 py-2 font-medium ${
                          item.active
                            ? "bg-[var(--surface-muted)] text-[var(--text)]"
                            : "text-[var(--text-muted)]"
                        }`}
                      >
                        {item.label}
                      </div>
                    ))}
                  </div>
                </aside>

                {/* Main Mockup Content */}
                <div className="space-y-5 p-5 sm:p-6">
                  {/* Resume Card */}
                  <div className="flex flex-col justify-between gap-4 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 sm:flex-row sm:items-center">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
                        Resume Current Step
                      </p>
                      <h3 className="mt-1 text-sm font-semibold">
                        Frontend Foundations → Async JavaScript &amp; Error Boundaries
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        Placed at Intermediate · 2 earlier steps skipped
                      </p>
                    </div>
                    <span className="inline-flex h-8 shrink-0 items-center rounded-md bg-[var(--accent)] px-3 text-xs font-medium text-white">
                      Continue Step →
                    </span>
                  </div>

                  {/* Visual Flow Bar */}
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                    <p className="mb-3 text-xs font-medium text-[var(--text-muted)]">Flow Progress</p>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-400">
                        <Check className="h-3.5 w-3.5" /> HTML/CSS
                      </span>
                      <span className="text-[var(--text-muted)]">→</span>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-2.5 py-1 text-[var(--accent)]">
                        JS Active
                      </span>
                      <span className="text-[var(--text-muted)]">→</span>
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 text-[var(--text-muted)]">
                        <Lock className="h-3 w-3" /> Git &amp; End Project
                      </span>
                    </div>
                  </div>

                  {/* Snapshot + Heatmap */}
                  <div className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold">Skill Snapshot</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">Sample data</span>
                      </div>
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <div className="mb-1 flex justify-between">
                            <span>Frontend Web Dev</span>
                            <span className="font-mono text-[var(--text-muted)]">68%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-muted)]">
                            <div className="h-1.5 w-[68%] rounded-full bg-[var(--accent)]" />
                          </div>
                        </div>
                        <div>
                          <div className="mb-1 flex justify-between">
                            <span>UI/UX &amp; Figma</span>
                            <span className="font-mono text-[var(--text-muted)]">24%</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-muted)]">
                            <div className="h-1.5 w-[24%] rounded-full bg-amber-500" />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="text-xs font-semibold">Activity Heatmap</span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)]">Sample data</span>
                      </div>
                      <ActivityHeatmap sampleMode weeks={14} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: AUDIENCE STRIP */}
        <section id="who-its-for" className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
            <span className="font-mono text-xs uppercase tracking-wider text-[var(--text-muted)]">
              Built for
            </span>
            <div className="flex flex-wrap gap-2">
              {["Undergraduate CS", "Postgraduate", "Tech Enthusiasts", "Verified Experts"].map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 3: THE PROBLEM */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">The Problem</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                You don&apos;t lack resources. You lack direction.
              </h2>
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-5 text-sm leading-relaxed text-[var(--text-muted)]">
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h3 className="font-semibold text-[var(--text)]">Unknown unknowns</h3>
                  <p className="mt-1.5">
                    Students learn HTML, CSS, and JavaScript in isolation without knowing that real teams rely on Figma, design tokens, Git workflows, or AWS deployment.
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h3 className="font-semibold text-[var(--text)]">Shallow MCQ certificates</h3>
                  <p className="mt-1.5">
                    Clicking through multiple-choice quizzes produces PDF certificates that recruiters ignore because they don&apos;t prove you can build or explain your own decisions.
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                  <h3 className="font-semibold text-[var(--text)]">The vibe-coding trap</h3>
                  <p className="mt-1.5">
                    Generating code without understanding foundations leaves beginners stuck the moment something breaks in production or comes up in a technical interview.
                  </p>
                </div>
              </div>

              {/* Inline SVG Contrast Diagram */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="grid gap-6 sm:grid-cols-2">
                  <div className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-rose-400">
                      Scattered Chaos
                    </span>
                    <svg viewBox="0 0 200 150" className="w-full" aria-label="Scattered learning diagram">
                      <circle cx="35" cy="30" r="14" className="fill-zinc-500/20 stroke-zinc-500" strokeWidth="1.5" />
                      <circle cx="155" cy="28" r="14" className="fill-zinc-500/20 stroke-zinc-500" strokeWidth="1.5" />
                      <circle cx="95" cy="75" r="14" className="fill-zinc-500/20 stroke-zinc-500" strokeWidth="1.5" />
                      <circle cx="40" cy="122" r="14" className="fill-zinc-500/20 stroke-zinc-500" strokeWidth="1.5" />
                      <circle cx="160" cy="118" r="14" className="fill-zinc-500/20 stroke-zinc-500" strokeWidth="1.5" />
                      <path d="M48 35 L142 30 M45 115 L145 35 M95 60 L45 110 M105 85 L150 112" stroke="#71717a" strokeWidth="1.2" strokeDasharray="3 3" />
                      <text x="20" y="34" fontSize="8" fill="currentColor">Video</text>
                      <text x="142" y="32" fontSize="8" fill="currentColor">Blog</text>
                      <text x="82" y="79" fontSize="8" fill="currentColor">AI?</text>
                      <text x="26" y="126" fontSize="8" fill="currentColor">Quiz</text>
                      <text x="146" y="122" fontSize="8" fill="currentColor">Copy</text>
                    </svg>
                    <p className="text-xs text-[var(--text-muted)]">
                      Random playlists, skipped fundamentals, zero feedback.
                    </p>
                  </div>

                  <div className="space-y-3 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent)]/5 p-4">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-emerald-400">
                      Real Industry Foundations
                    </span>
                    <svg viewBox="0 0 200 150" className="w-full" aria-label="Structured SkillSync flow diagram">
                      <rect x="20" y="16" width="160" height="22" rx="4" className="fill-indigo-500/15 stroke-indigo-500" strokeWidth="1.5" />
                      <rect x="20" y="54" width="160" height="22" rx="4" className="fill-indigo-500/15 stroke-indigo-500" strokeWidth="1.5" />
                      <rect x="20" y="92" width="160" height="22" rx="4" className="fill-emerald-500/15 stroke-emerald-500" strokeWidth="1.5" />
                      <path d="M100 38 L100 54 M100 76 L100 92" stroke="#6366f1" strokeWidth="1.5" />
                      <text x="32" y="31" fontSize="9" fill="currentColor">1. Screen &amp; Find Gaps</text>
                      <text x="32" y="69" fontSize="9" fill="currentColor">2. Free Curated Steps + Tasks</text>
                      <text x="32" y="107" fontSize="9" fill="currentColor">3. End Project + Expert Defense</text>
                    </svg>
                    <p className="text-xs text-[var(--text-muted)]">
                      Structured flows, real projects, verified proof.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: WHAT WE SOLVE + ANKIT WALKTHROUGH CARD */}
        <section className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">What We Solve</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Targeted guidance from day one.
              </h2>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: Compass,
                  title: "Start Where You Are",
                  desc: "Take a 25-question onboarding screening. SkillSync skips what you already know and surfaces the exact gaps holding you back.",
                },
                {
                  icon: Layers,
                  title: "End-Project Driven Paths",
                  desc: "Every flow ends with a real project choice—not endless lectures. Each step uses free external docs and videos plus a hands-on mini task.",
                },
                {
                  icon: ShieldCheck,
                  title: "Real Proof, Not Just Certificates",
                  desc: "Submit your GitHub repo, live demo, and written explanation. Human Expert Validators review your reasoning before awarding a badge.",
                },
              ].map((card) => (
                <div key={card.title} className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                  <card.icon className="h-5 w-5 text-[var(--accent)]" />
                  <h3 className="mt-3 text-sm font-semibold">{card.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">{card.desc}</p>
                </div>
              ))}
            </div>

            {/* Ankit Walkthrough Card */}
            <div className="mt-8 rounded-xl border border-[var(--accent)]/30 bg-[var(--surface)] p-6 sm:p-8">
              <div className="inline-flex items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
                Walkthrough Example
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--text)] sm:text-base">
                &ldquo;Meet Ankit. He just joined BTech and already knows HTML, CSS, and JavaScript. He has never heard of Figma, UI/UX, or AWS. First, he creates his profile and takes his screening. SkillSync sees his web basics are solid, flags what he is missing, and recommends starting with UI/UX &amp; Figma, followed by AWS—with free resources and practice projects for each step.&rdquo;
              </p>

              {/* Inline SVG Flow */}
              <div className="mt-6 overflow-x-auto">
                <div className="flex min-w-[600px] items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4 font-mono text-xs">
                  {[
                    "Profile Created",
                    "Screened",
                    "Gaps Found: UI/UX, AWS",
                    "Guided Flow Unlocked",
                  ].map((node, idx, arr) => (
                    <div key={node} className="flex items-center gap-2">
                      <span
                        className={`rounded-md border px-3 py-1.5 ${
                          idx === 2
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-400"
                            : idx === 3
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
                        }`}
                      >
                        [{node}]
                      </span>
                      {idx < arr.length - 1 && (
                        <span className="text-[var(--text-muted)]">→</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5: HOW IT WORKS (6-STEP CONNECTED NODE DIAGRAM) */}
        <section id="how-it-works" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">How It Works</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Six steps from scattered tutorials to verified proof.
              </h2>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { step: "01", title: "Expert Builds Flow", desc: "Domain experts curate free docs, videos, mini tasks, and real end-project briefs." },
                { step: "02", title: "Entry Placement", desc: "Screening checks what you already know and skips redundant beginner steps." },
                { step: "03", title: "Learn from Free Sources", desc: "Follow MDN, official docs, and open-source guides—zero paywalled courses." },
                { step: "04", title: "Mini Tasks & Practice", desc: "Complete quick MCQs, written explanations, or code snippets to unlock the next step." },
                { step: "05", title: "Project + Defense", desc: "Ship your chosen end project on GitHub and explain your architecture choices." },
                { step: "06", title: "Verified Profile", desc: "Human Expert Validators review your work and issue a shareable credential." },
              ].map((item) => (
                <div key={item.step} className="relative rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[var(--accent)]">STEP {item.step}</span>
                    <CheckCircle2 className="h-4 w-4 text-[var(--text-muted)]" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 6: CORE BENEFITS (2x2 BENTO GRID, TAGGED SAMPLE DATA) */}
        <section className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">Core Benefits</p>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                  Clear signals of real progress.
                </h2>
              </div>
              <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--text-muted)]">
                Sample data
              </span>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {/* 1. Growth Tracking Chart */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Growth Tracking</h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">Sample data</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Completed steps &amp; verified projects over 8 weeks.
                </p>
                <svg viewBox="0 0 320 110" className="mt-4 w-full" aria-label="Growth tracking chart">
                  <line x1="20" y1="90" x2="305" y2="90" stroke="currentColor" strokeOpacity="0.15" />
                  <line x1="20" y1="55" x2="305" y2="55" stroke="currentColor" strokeOpacity="0.1" />
                  <line x1="20" y1="20" x2="305" y2="20" stroke="currentColor" strokeOpacity="0.1" />
                  <polyline
                    fill="none"
                    stroke="#6366f1"
                    strokeWidth="2.5"
                    points="24,84 64,76 104,68 144,58 184,48 224,36 264,28 300,18"
                  />
                  {[
                    [24, 84],
                    [64, 76],
                    [104, 68],
                    [144, 58],
                    [184, 48],
                    [224, 36],
                    [264, 28],
                    [300, 18],
                  ].map(([cx, cy], i) => (
                    <circle key={i} cx={cx} cy={cy} r="3.5" fill="#6366f1" />
                  ))}
                </svg>
              </div>

              {/* 2. Activity Heatmap */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Activity Heatmap</h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">Sample data</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Every mini-task or project submission lights up a day. No red guilt streaks.
                </p>
                <div className="mt-5">
                  <ActivityHeatmap sampleMode weeks={16} />
                </div>
              </div>

              {/* 3. Domain Progress Bar Chart */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Domain Progress</h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">Sample data</span>
                </div>
                <div className="mt-5 space-y-3 text-xs">
                  {[
                    { name: "Frontend Web Dev", pct: 85, color: "bg-indigo-500" },
                    { name: "UI/UX & Figma", pct: 50, color: "bg-emerald-500" },
                    { name: "Cloud / AWS Basics", pct: 25, color: "bg-amber-500" },
                  ].map((d) => (
                    <div key={d.name}>
                      <div className="mb-1 flex justify-between">
                        <span>{d.name}</span>
                        <span className="font-mono text-[var(--text-muted)]">{d.pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--surface-muted)]">
                        <div className={`h-2 rounded-full ${d.color}`} style={{ width: `${d.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 4. Weak-Domain Detection Callout */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Weak-Domain Detection</h3>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">Sample data</span>
                </div>
                <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-amber-400">
                    Focus Suggestion
                  </p>
                  <p className="mt-1.5 text-sm font-medium">
                    Cloud / AWS Basics is your lowest active flow (25%).
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    Complete &ldquo;S3 Storage &amp; CloudFront&rdquo; next to balance your full-stack profile.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 7: HOW WE STAND OUT (COMPARISON MATRIX) */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">Comparison</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                How SkillSync stands out.
              </h2>
            </div>

            <div className="mt-8 overflow-x-auto rounded-lg border border-[var(--border)]">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]">
                    <th className="px-4 py-3 font-medium text-[var(--text-muted)]">Dimension</th>
                    <th className="px-4 py-3 font-medium text-[var(--text-muted)]">Video Course Platforms</th>
                    <th className="px-4 py-3 font-medium text-[var(--text-muted)]">Static Roadmaps</th>
                    <th className="px-4 py-3 font-semibold text-[var(--accent)]">SkillSync</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm">
                  {[
                    ["Path Source", "Individual instructors", "Generic community trees", "Human Domain Experts"],
                    ["Content Cost", "Paywalled subscriptions", "Free links", "100% Free external resources"],
                    ["Entry Point", "Start at Lesson 1", "No placement", "Diagnostic screening + skip"],
                    ["Validation", "Auto-graded MCQs", "None", "Project + Written Defense + Expert"],
                    ["Goal Alignment", "Course completion", "Checkboxes", "End-project & job-ready proof"],
                    ["Core Guidance", "Passive watching", "Self-directed", "Weak-domain detection & next step"],
                  ].map(([dim, video, road, sync]) => (
                    <tr key={dim}>
                      <td className="px-4 py-3 font-medium">{dim}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{video}</td>
                      <td className="px-4 py-3 text-[var(--text-muted)]">{road}</td>
                      <td className="px-4 py-3 font-medium text-[var(--text)]">{sync}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 8: OUTPUTS & OUTCOMES */}
        <section id="outcomes" className="border-b border-[var(--border)] bg-[var(--bg-subtle)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--accent)]">Outputs &amp; Outcomes</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
                Proof that recruiters can actually evaluate.
              </h2>
            </div>

            <div className="mt-10 grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <h3 className="text-sm font-semibold">Skill Snapshot</h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Separates what you built from how well you can explain and defend your choices.
                </p>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                    <p className="font-mono text-[11px] uppercase text-[var(--text-muted)]">Domain Skills</p>
                    <ul className="mt-3 space-y-2 text-xs">
                      <li className="flex items-center justify-between">
                        <span>Frontend Web Dev</span>
                        <span className="font-mono text-emerald-400">Verified</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>UI/UX &amp; Figma</span>
                        <span className="font-mono text-amber-400">In Progress</span>
                      </li>
                    </ul>
                  </div>
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                    <p className="font-mono text-[11px] uppercase text-[var(--text-muted)]">Explain / Defend</p>
                    <ul className="mt-3 space-y-2 text-xs">
                      <li className="flex items-center justify-between">
                        <span>Architecture Notes</span>
                        <span className="font-mono text-emerald-400">Approved</span>
                      </li>
                      <li className="flex items-center justify-between">
                        <span>Tradeoff Reasoning</span>
                        <span className="font-mono text-emerald-400">Expert Reviewed</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Shareable Showcase</h3>
                  <span className="font-mono text-xs text-[var(--accent)]">/u/ankit</span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  One public link with verified badges, GitHub repos, and written project explanations.
                </p>
                <div className="mt-5 rounded-lg border border-[var(--border)] bg-[var(--bg-subtle)] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">Ankit Sharma</p>
                      <p className="text-xs text-[var(--text-muted)]">Verified: Frontend Web Dev</p>
                    </div>
                    <Award className="h-5 w-5 text-emerald-400" />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                    &ldquo;Built an Accessible Issue Tracker with optimistic updates and keyboard navigation; documented state-lifting tradeoffs.&rdquo;
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px]">
                      <FolderGit2 className="h-3 w-3" /> GitHub Repo
                    </span>
                    <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px]">
                      <ExternalLink className="h-3 w-3" /> Share on LinkedIn
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 9: DUAL-ROLE PREVIEW */}
        <section id="for-experts" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <Code2 className="h-5 w-5 text-[var(--accent)]" />
                <h3 className="mt-3 text-lg font-semibold">For Candidates</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Get placed at your real level, learn from free curated resources, ship end projects, and earn proof recruiters trust.
                </p>
                <Link
                  href="/signup?role=candidate"
                  className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 text-sm font-medium text-white"
                >
                  Join as Candidate <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6">
                <UserCheck className="h-5 w-5 text-emerald-400" />
                <h3 className="mt-3 text-lg font-semibold">For Expert Validators</h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">
                  Design structured flows using the best free docs &amp; videos, review student code + explanations, and award verified badges.
                </p>
                <Link
                  href="/signup?role=expert"
                  className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-4 text-sm font-medium text-[var(--text)] hover:bg-[var(--bg)]"
                >
                  Apply as Expert <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 10: FINAL CTA BAND */}
        <section className="bg-[var(--bg-subtle)]">
          <div className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Stop collecting tutorials. Start building real foundations.
            </h2>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--accent)] px-5 text-sm font-medium text-white"
              >
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
              <RequestDemoButton />
            </div>
          </div>
        </section>
      </main>

      {/* SECTION 11: FOOTER */}
      <PublicFooter />
    </div>
  );
}
