import Link from "next/link";
import { ArrowRight, Briefcase, Check, ShieldCheck, UserCheck } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />

      <main className="flex-1">
        {/* HERO */}
        <section className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 sm:py-28">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--text-muted)]">
                Candidate · Expert Validator · Recruiter
              </span>
              <h1 className="mt-5 text-[40px] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-[56px]">
                The bridge between being ready and being industry-ready
              </h1>
              <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-[var(--text-muted)] sm:text-[16px]">
                SkillSync connects structured learning from free resources, human Expert project validation, and badge-gated hiring—so builders prove real capability and recruiters hire without resume noise.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/signup"
                  className="inline-flex h-9 items-center gap-2 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] transition hover:opacity-90"
                >
                  Get Started <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-hover)]"
                >
                  Login to Portal
                </Link>
              </div>
            </div>

            {/* Quiet 3-Step Flow Strip */}
            <div className="mt-14 grid gap-3 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Diagnose & Pass the 80% Gate",
                  desc: "Candidates learn from curated free resources and clear a practical MCQ gate before submitting real links.",
                },
                {
                  step: "02",
                  title: "Top 1% Expert Validation",
                  desc: "Deterministic tag filtering removes beginner noise so Experts only review qualified builds and ★ Refer standouts.",
                },
                {
                  step: "03",
                  title: "Badge-Gated Recruiter Pipeline",
                  desc: "Recruiters see ★ Referred candidates pinned first, sorted by keyword match ratio—never unverified resumes.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <span className="font-mono text-[11px] font-medium text-[var(--accent)]">
                    STEP {item.step}
                  </span>
                  <h2 className="mt-2 text-[15px] font-medium text-[var(--text)]">{item.title}</h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* THE 3 CORE PROBLEMS */}
        <section id="the-problem" className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Why SkillSync Exists
            </p>
            <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.015em]">
              Fixing all three sides of early-career tech hiring.
            </h2>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-5">
                <h3 className="text-[15px] font-medium">1. Learning Judgment</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  Beginners don&apos;t lack free tutorials—they lack judgment on what is missing (like Figma, Git, or Cloud) and how to prove they can actually build.
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-5">
                <h3 className="text-[15px] font-medium">2. Expert Overload</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  Senior engineers want to mentor, not grade 100 incomplete beginner submissions. SkillSync&apos;s 80% MCQ gate and tag filter surface only Top 1% finalists.
                </p>
              </div>
              <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-5">
                <h3 className="text-[15px] font-medium">3. Hiring Noise</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  Recruiters drown in identical resumes and shallow MCQ certificates. Badge-gated jobs ensure applicants already hold verified proof.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* THE 3-ROLE LOOP */}
        <section id="three-roles" className="border-b border-[var(--border)]">
          <div className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
              Three Connected Portals
            </p>
            <h2 className="mt-2 text-[24px] font-semibold tracking-[-0.015em]">
              Choose your role and enter the loop.
            </h2>

            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {[
                {
                  icon: UserCheck,
                  role: "Candidate",
                  href: "/signup?role=candidate",
                  cta: "Join as Candidate",
                  points: [
                    "25-question onboarding diagnostic",
                    "Curated free flows + 80% practical MCQ gate",
                    "Verified Badges + public /u/username showcase",
                  ],
                },
                {
                  icon: ShieldCheck,
                  role: "Expert Validator",
                  href: "/signup?role=expert",
                  cta: "Join as Validator",
                  points: [
                    "Zero beginner noise via automated pre-filters",
                    "Issue Verified Badges in 1 click",
                    "★ Refer standout builders to Recruiters",
                  ],
                },
                {
                  icon: Briefcase,
                  role: "Recruiter",
                  href: "/signup?role=recruiter",
                  cta: "Join as Recruiter",
                  points: [
                    "Post badge-gated jobs with required skill tags",
                    "Kanban pipeline with ★ Referred pinned first",
                    "Inspect live proofs & rate Validator quality",
                  ],
                },
              ].map((card) => (
                <div
                  key={card.role}
                  className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
                >
                  <div>
                    <card.icon className="h-4 w-4 text-[var(--accent)]" />
                    <h3 className="mt-3 text-[16px] font-semibold">{card.role}</h3>
                    <ul className="mt-4 space-y-2 text-[13px] text-[var(--text-muted)]">
                      {card.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#27A644]" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={card.href}
                    className="mt-6 inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[13px] font-medium text-[var(--text)] transition hover:bg-[var(--surface-hover)]"
                  >
                    {card.cta} <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="bg-[var(--surface)]">
          <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 py-14 sm:flex-row sm:items-center sm:px-6">
            <div>
              <h2 className="text-[20px] font-semibold tracking-[-0.01em]">
                Ready to test the full 3-role workflow?
              </h2>
              <p className="mt-1 text-[13px] text-[var(--text-muted)]">
                Sign up or log in and switch between Candidate, Validator, and Recruiter anytime from the sidebar.
              </p>
            </div>
            <div className="flex gap-2.5">
              <Link
                href="/login"
                className="inline-flex h-9 items-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[13px] font-medium"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
              >
                Sign up <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
