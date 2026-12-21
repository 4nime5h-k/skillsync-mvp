"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { THEME_OPTIONS, UI_STYLE_OPTIONS, useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, themePreset, uiStyle, setThemePreset, setUiStyle } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Theme & UI style"
        title="Theme & UI Style"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      {open && (
        <div className="absolute bottom-10 left-0 z-50 w-60 rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3 shadow-2xl">
          <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
            <Palette className="h-3 w-3" /> Color Theme
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_OPTIONS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemePreset(t.id)}
                className={`flex items-center gap-1.5 rounded-[6px] border px-2 py-1.5 text-left text-[11px] font-medium transition ${
                  themePreset === t.id
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                  style={{ backgroundColor: t.swatch }}
                />
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-3 border-t border-[var(--border)] pt-2.5">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              UI Surface Style
            </p>
            <div className="space-y-1">
              {UI_STYLE_OPTIONS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setUiStyle(s.id)}
                  className={`flex w-full items-center justify-between rounded-[6px] border px-2.5 py-1 text-[11px] font-medium ${
                    uiStyle === s.id
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  <span>{s.label}</span>
                  {uiStyle === s.id && <Check className="h-3 w-3 text-[var(--accent)]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
