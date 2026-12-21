"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface ExpandableTextProps {
  text: string;
  lines?: 2 | 3;
  className?: string;
}

export function ExpandableText({ text, lines = 2, className = "" }: ExpandableTextProps) {
  const [expanded, setExpanded] = useState(false);

  if (!text) return null;

  const shouldClamp = text.length > (lines === 2 ? 110 : 165);
  const clampClass = lines === 2 ? "line-clamp-2" : "line-clamp-3";

  return (
    <div className={className}>
      <p
        className={`text-[12px] leading-relaxed text-[var(--text-muted)] ${
          !expanded && shouldClamp ? clampClass : ""
        }`}
      >
        {text}
      </p>
      {shouldClamp && (
        <div className="mt-1 flex justify-center">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((prev) => !prev);
            }}
            title={expanded ? "Show less" : "View more"}
            aria-label={expanded ? "Show less" : "View more"}
            className="group relative inline-flex h-5 items-center justify-center rounded-full px-2 text-[var(--text-faint)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
          >
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text)] opacity-0 shadow-sm ring-1 ring-[var(--border)] transition group-hover:opacity-100">
              {expanded ? "Show less" : "View more"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
