"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import { TAG_CATEGORIES } from "@/lib/types";

interface TagPickerProps {
  selected: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}

export function TagPicker({
  selected,
  onChange,
  placeholder = "+ Add tags",
}: TagPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const toggleTag = (tag: string) => {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else {
      onChange([...selected, tag]);
    }
  };

  const q = query.trim().toLowerCase();
  const filteredCategories = TAG_CATEGORIES.map((cat) => ({
    ...cat,
    tags: cat.tags.filter((t) => !q || t.toLowerCase().includes(q)),
  })).filter((cat) => cat.tags.length > 0);

  return (
    <div ref={containerRef} className="relative">
      {/* Collapsed-by-default Trigger + Selected Chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        {selected.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-0.5 text-[12px] font-medium text-[var(--text-secondary)]"
          >
            {tag}
            <button
              type="button"
              onClick={() => toggleTag(tag)}
              aria-label={`Remove ${tag}`}
              className="text-[var(--text-muted)] transition hover:text-[var(--text)]"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium text-[var(--text-muted)] transition duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text)]"
        >
          <Plus className="h-3 w-3" />
          <span>{selected.length === 0 ? placeholder.replace(/^\+\s*/, "") : "Add tags"}</span>
        </button>
      </div>

      {/* Expanded Searchable Multi-Select Popover */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills & tools..."
              className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-[12px] text-[var(--text)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
            {filteredCategories.length === 0 ? (
              <p className="py-4 text-center text-[12px] text-[var(--text-muted)]">
                No matching tags.
              </p>
            ) : (
              filteredCategories.map((cat) => (
                <div key={cat.category}>
                  <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--text-faint)]">
                    {cat.category}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {cat.tags.map((tag) => {
                      const active = selected.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          className={`inline-flex items-center gap-1 rounded-[5px] border px-2 py-1 text-[12px] font-medium transition duration-150 ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                          }`}
                        >
                          {active && <Check className="h-3 w-3 text-[var(--accent)]" />}
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-2.5">
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {selected.length} selected
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-7 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)] transition hover:opacity-90"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
