"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { THEME_OPTIONS, UI_STYLE_OPTIONS, useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, themePreset, uiStyle, setThemePreset, setUiStyle } = useTheme();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number }>({ top: 80, left: 16 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);

  const toggleOpen = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const popW = 260;
      const popH = 310;
      const left = Math.min(Math.max(12, rect.left), window.innerWidth - popW - 12);
      const fitsAbove = rect.top > popH + 12;
      const top = fitsAbove
        ? rect.top - popH - 8
        : Math.min(rect.bottom + 8, window.innerHeight - popH - 12);
      setPos({ top, left });
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (
        popRef.current &&
        !popRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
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
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggleOpen}
        aria-label="Theme & UI style"
        title="Theme & UI Style"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
      >
        {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      {open && (
        <div
          ref={popRef}
          style={{ top: pos.top, left: pos.left, width: 260 }}
          className="fixed z-[9999] rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-3.5 shadow-2xl"
        >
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
                  className={`flex w-full items-center justify-between rounded-[6px] border px-2.5 py-1.5 text-[11px] font-medium ${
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
    </>
  );
}
