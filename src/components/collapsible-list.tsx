"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

/**
 * Keeps only 1 line of tags visible by default with a subtle downward chevron (∨).
 * Clicking the chevron expands all remaining tags inline.
 */
export function CollapsibleTagRow({
  tags,
  initialCount = 4,
  selectedTag,
  onSelect,
}: {
  tags: string[];
  initialCount?: number;
  selectedTag?: string;
  onSelect?: (tag: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!tags || tags.length === 0) return null;

  const hasMore = tags.length > initialCount;
  const visible = expanded ? tags : tags.slice(0, initialCount);

  return (
    <div className="flex flex-wrap items-center gap-1">
      {visible.map((t) =>
        onSelect ? (
          <button
            key={t}
            type="button"
            onClick={() => onSelect(t)}
            className={`rounded-[4px] border px-2 py-0.5 font-mono text-[10px] transition ${
              selectedTag === t
                ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {t}
          </button>
        ) : (
          <span
            key={t}
            className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
          >
            {t}
          </span>
        )
      )}
      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? "Show fewer tags" : `Show all ${tags.length} tags`}
          className="inline-flex h-5 w-5 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      )}
    </div>
  );
}

/**
 * Wraps any long list or grid of cards/rows and collapses items past `limit`
 * behind a subtle centered chevron arrow (∨).
 */
export function CollapsibleListSection<T>({
  items,
  limit = 6,
  renderItems,
}: {
  items: T[];
  limit?: number;
  renderItems: (visibleItems: T[]) => React.ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasMore = items.length > limit;
  const visible = expanded || !hasMore ? items : items.slice(0, limit);

  return (
    <div className="space-y-3">
      {renderItems(visible)}
      {hasMore && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? "Show less" : `View all (${items.length})`}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                <span>Show less</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>View {items.length - limit} more</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
