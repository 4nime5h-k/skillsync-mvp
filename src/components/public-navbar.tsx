"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { SkillSyncLogo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export function PublicNavbar() {
  const [openMenu, setOpenMenu] = useState<"product" | "resources" | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 h-16 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <SkillSyncLogo href="/" />

        <nav className="hidden items-center gap-6 md:flex">
          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("product")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "product" ? null : "product")}
              className="inline-flex items-center gap-1 text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]"
            >
              Product <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {openMenu === "product" && (
              <div className="absolute left-0 top-full pt-2">
                <div className="w-60 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg">
                  <Link href="/#how-it-works" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Expert Flows
                  </Link>
                  <Link href="/#outcomes" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Practice &amp; Validation
                  </Link>
                  <Link href="/#hero-preview" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Candidate Portal Preview
                  </Link>
                  <Link href="/#for-experts" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    For Expert Validators
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => setOpenMenu("resources")}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === "resources" ? null : "resources")}
              className="inline-flex items-center gap-1 text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]"
            >
              Resources <ChevronDown className="h-3.5 w-3.5" />
            </button>
            {openMenu === "resources" && (
              <div className="absolute left-0 top-full pt-2">
                <div className="w-60 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg">
                  <Link href="/resources" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Curated Roadmaps
                  </Link>
                  <Link href="/#how-it-works" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    How Verification Works
                  </Link>
                  <Link href="/docs" onClick={() => setOpenMenu(null)} className="block rounded-md px-3 py-2 text-sm hover:bg-[var(--surface-muted)]">
                    Documentation / FAQ
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link href="/#who-its-for" className="text-sm text-[var(--text-muted)] transition hover:text-[var(--text)]">
            Customers
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          <Link
            href="/login"
            className="inline-flex h-8 items-center rounded-md px-3 text-sm font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-8 items-center rounded-md bg-[var(--accent)] px-3.5 text-sm font-medium text-[var(--accent-fg)] transition hover:opacity-90"
          >
            Sign up
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2 text-sm">
            <Link href="/#how-it-works" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Expert Flows</Link>
            <Link href="/#outcomes" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Practice &amp; Validation</Link>
            <Link href="/resources" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Curated Roadmaps</Link>
            <Link href="/docs" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Documentation / FAQ</Link>
            <Link href="/#who-its-for" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Customers</Link>
            <div className="mt-2 flex gap-2 border-t border-[var(--border)] pt-3">
              <Link href="/login" className="flex-1 rounded-md border border-[var(--border)] py-2 text-center font-medium">Login</Link>
              <Link href="/signup" className="flex-1 rounded-md bg-[var(--accent)] py-2 text-center font-medium text-[var(--accent-fg)]">Sign up</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
