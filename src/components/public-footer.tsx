import Link from "next/link";
import { SkillSyncLogo } from "./logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <SkillSyncLogo href="/" />
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Human-curated learning flows, gap detection, and project-backed verification for CS students and builders.
            </p>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Product</h4>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link href="/#how-it-works" className="hover:text-[var(--text)]">Expert Flows</Link></li>
              <li><Link href="/#outcomes" className="hover:text-[var(--text)]">Practice &amp; Validation</Link></li>
              <li><Link href="/#hero-preview" className="hover:text-[var(--text)]">Candidate Portal</Link></li>
              <li><Link href="/#for-experts" className="hover:text-[var(--text)]">For Expert Validators</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Resources</h4>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link href="/resources" className="hover:text-[var(--text)]">Curated Roadmaps</Link></li>
              <li><Link href="/#how-it-works" className="hover:text-[var(--text)]">How Verification Works</Link></li>
              <li><Link href="/docs" className="hover:text-[var(--text)]">Documentation / FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--text)]">Company</h4>
            <ul className="space-y-2 text-sm text-[var(--text-muted)]">
              <li><Link href="/#who-its-for" className="hover:text-[var(--text)]">Who It&apos;s For</Link></li>
              <li><Link href="/signup?role=expert" className="hover:text-[var(--text)]">Apply as Expert</Link></li>
              <li><Link href="/signup?role=recruiter" className="hover:text-[var(--text)]">For Recruiters</Link></li>
              <li><Link href="/login" className="hover:text-[var(--text)]">Sign in</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <span>&copy; 2026 SkillSync. Built for real foundations.</span>
          <span className="font-mono">v1.0 MVP</span>
        </div>
      </div>
    </footer>
  );
}
