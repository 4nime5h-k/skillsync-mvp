import Link from "next/link";

export function SkillSyncLogo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight text-[var(--text)]">
      <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface-muted)]">
        <svg viewBox="0 0 24 24" className="h-4 w-4 text-[var(--accent)]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 7h7l3 5-3 5H4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M13 7h7M13 17h7" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-sm font-semibold">SkillSync</span>
    </Link>
  );
}
