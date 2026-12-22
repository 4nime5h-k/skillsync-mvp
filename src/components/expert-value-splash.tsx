"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, X } from "lucide-react";

export function ExpertValueSplash() {
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        setDismissed(window.localStorage.getItem("skillsync-expert-splash") === "1");
      } catch (err) {
        console.warn("Unable to read expert splash state:", err);
        setDismissed(false);
      }
    });
  }, []);

  if (dismissed) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem("skillsync-expert-splash", "1");
    } catch (err) {
      console.warn("Unable to persist expert splash state:", err);
    }
    setDismissed(true);
  };

  return (
    <div className="flex items-start justify-between gap-4 rounded-[12px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 p-5">
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <div>
          <p className="text-[14px] font-semibold text-[var(--text)]">
            Zero Beginner Noise — Top 1% Pre-Filtered Reviews
          </p>
          <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-muted)]">
            Every candidate in your queue has already passed an 80% practical MCQ gate and 50%+ tag filter. Approve real builds to issue Verified Badges, build your public validator reputation, showcase curated flows, and ★ Refer standouts straight to Recruiters.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss value splash"
        className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
