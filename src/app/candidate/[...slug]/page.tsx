export default function CandidateSubpagePlaceholder() {
  return (
    <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
        Phase 2 Module
      </p>
      <h1 className="mt-2 text-[18px] font-semibold">Coming in Phase 2</h1>
      <p className="mt-1 text-[13px] text-[var(--text-muted)]">
        This Candidate route is wired into the Phase 1 navigation shell and will be implemented in Phase 2.
      </p>
    </div>
  );
}
