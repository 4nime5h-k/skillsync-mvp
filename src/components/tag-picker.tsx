"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus, Search, Sparkles, X } from "lucide-react";
import { TAG_CATEGORIES } from "@/lib/types";
import { normalizeTag, suggestTags } from "@/lib/tag-dictionary";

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
  const [activeSuggestIdx, setActiveSuggestIdx] = useState(0);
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

  const addNormalizedTag = (raw: string) => {
    const canonical = normalizeTag(raw);
    if (!canonical) return;
    const exists = selected.some((s) => s.toLowerCase() === canonical.toLowerCase());
    if (!exists) {
      onChange([...selected, canonical]);
    }
    setQuery("");
    setActiveSuggestIdx(0);
  };

  const toggleTag = (tag: string) => {
    const canonical = normalizeTag(tag);
    if (selected.some((t) => t.toLowerCase() === canonical.toLowerCase())) {
      onChange(selected.filter((t) => t.toLowerCase() !== canonical.toLowerCase()));
    } else {
      onChange([...selected, canonical]);
    }
  };

  const q = query.trim();
  const qLower = q.toLowerCase();
  const rawSuggestions = q ? suggestTags(q, 8) : [];
  const suggestions = [...rawSuggestions]
    .sort((a, b) => {
      const aStarts = a.tag.toLowerCase().startsWith(qLower) ? 0 : 1;
      const bStarts = b.tag.toLowerCase().startsWith(qLower) ? 0 : 1;
      return aStarts - bStarts;
    })
    .slice(0, 6);

  const filteredCategories = TAG_CATEGORIES.map((cat) => ({
    ...cat,
    tags: cat.tags.filter((t) => !qLower || t.toLowerCase().includes(qLower)),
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

      {/* Expanded Searchable + Manual + VS Code Autocomplete Popover */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-80 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
          {/* Input with VS Code-style Floating Suggestion Box Directly ABOVE it */}
          <div className="relative mb-3">
            {q && suggestions.length > 0 && (
              <div className="absolute bottom-full left-0 z-50 mb-1.5 w-full overflow-hidden rounded-[8px] border border-[var(--accent)]/50 bg-[var(--surface-elevated)] p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
                <p className="flex items-center gap-1 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
                  <Sparkles className="h-3 w-3" /> Autocomplete (↑↓ Tab/Enter)
                </p>
                {suggestions.map((s, idx) => (
                  <button
                    key={s.tag}
                    type="button"
                    onMouseEnter={() => setActiveSuggestIdx(idx)}
                    onClick={() => addNormalizedTag(s.tag)}
                    className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[12px] transition ${
                      idx === activeSuggestIdx
                        ? "bg-[var(--accent)]/15 text-[var(--text)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <span>
                      {s.isFuzzyCorrection ? (
                        <>
                          <span className="text-[var(--text-muted)]">Did you mean: </span>
                          <strong className="font-semibold text-[var(--text)]">{s.tag}</strong>
                        </>
                      ) : (
                        s.tag
                      )}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-faint)]">↵</span>
                  </button>
                ))}
              </div>
            )}

            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveSuggestIdx(0);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" && suggestions.length > 0) {
                  e.preventDefault();
                  setActiveSuggestIdx((i) => Math.min(suggestions.length - 1, i + 1));
                } else if (e.key === "ArrowUp" && suggestions.length > 0) {
                  e.preventDefault();
                  setActiveSuggestIdx((i) => Math.max(0, i - 1));
                } else if (e.key === "Tab" && suggestions.length > 0) {
                  e.preventDefault();
                  addNormalizedTag(suggestions[activeSuggestIdx]?.tag || q);
                } else if (e.key === "Enter") {
                  e.preventDefault();
                  if (suggestions[activeSuggestIdx]) {
                    addNormalizedTag(suggestions[activeSuggestIdx].tag);
                  } else if (q) {
                    addNormalizedTag(q);
                  }
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              placeholder="Type any skill or custom tech (Enter)..."
              className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-[12px] text-[var(--text)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          {q && (
            <button
              type="button"
              onClick={() => addNormalizedTag(q)}
              className="mb-2.5 flex w-full items-center justify-between rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[12px] text-[var(--text)] hover:border-[var(--accent)]"
            >
              <span>
                Add custom tag: <strong className="font-mono">{normalizeTag(q)}</strong>
              </span>
              <Plus className="h-3.5 w-3.5 text-[var(--accent)]" />
            </button>
          )}

          <div className="max-h-56 space-y-3 overflow-y-auto pr-1">
            {filteredCategories.map((cat) => (
              <div key={cat.category}>
                <p className="mb-1.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--text-faint)]">
                  {cat.category}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {cat.tags.map((tag) => {
                    const active = selected.some((s) => s.toLowerCase() === tag.toLowerCase());
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`inline-flex items-center gap-1 rounded-[5px] border px-2 py-0.5 text-[12px] transition duration-150 ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                        }`}
                      >
                        {active && <Check className="h-3 w-3 text-[var(--accent)]" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 flex justify-end border-t border-[var(--border)] pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-[6px] bg-[var(--btn-primary-bg)] px-3 py-1 text-[12px] font-medium text-[var(--btn-primary-fg)]"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
