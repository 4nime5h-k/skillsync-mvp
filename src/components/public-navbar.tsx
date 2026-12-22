"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { SkillSyncLogo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { UserAvatar } from "./user-avatar";
import { useUserProfile } from "./user-profile-provider";
import { roleHomePath } from "@/lib/types";

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { profile } = useUserProfile();

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <SkillSyncLogo href="/" />

        <nav className="hidden items-center gap-6 md:flex">
          <Link href="/#the-problem" className="text-[13px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]">
            Why SkillSync
          </Link>
          <Link href="/#three-roles" className="text-[13px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]">
            The 3-Role Loop
          </Link>
          <Link href="/resources" className="text-[13px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]">
            Flows
          </Link>
          <Link href="/docs" className="text-[13px] font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]">
            FAQ
          </Link>
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeToggle />
          {profile ? (
            <Link
              href={roleHomePath(profile.role)}
              className="inline-flex h-8 items-center gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] font-medium transition hover:border-[var(--border-strong)]"
            >
              <UserAvatar
                avatarId={profile.avatar_id}
                name={profile.full_name}
                username={profile.username}
                sizeClass="h-5 w-5"
                textClass="text-[9px]"
              />
              <span className="max-w-[120px] truncate">{profile.full_name || profile.username}</span>
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-8 items-center rounded-[6px] px-3 text-[13px] font-medium text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-8 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition hover:opacity-90"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle navigation"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border)]"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-b border-[var(--border)] bg-[var(--bg)] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2 text-[13px]">
            <Link href="/#the-problem" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Why SkillSync</Link>
            <Link href="/#three-roles" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">The 3-Role Loop</Link>
            <Link href="/resources" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">Flows</Link>
            <Link href="/docs" onClick={() => setMobileOpen(false)} className="py-1.5 text-[var(--text-muted)]">FAQ</Link>
            <div className="mt-2 flex gap-2 border-t border-[var(--border)] pt-3">
              {profile ? (
                <Link
                  href={roleHomePath(profile.role)}
                  onClick={() => setMobileOpen(false)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-[6px] border border-[var(--border)] py-2 text-center font-medium"
                >
                  <UserAvatar
                    avatarId={profile.avatar_id}
                    name={profile.full_name}
                    username={profile.username}
                    sizeClass="h-5 w-5"
                    textClass="text-[9px]"
                  />
                  <span>Go to Workspace</span>
                </Link>
              ) : (
                <>
                  <Link href="/login" className="flex-1 rounded-[6px] border border-[var(--border)] py-2 text-center font-medium">Login</Link>
                  <Link href="/signup" className="flex-1 rounded-[6px] bg-[var(--btn-primary-bg)] py-2 text-center font-medium text-[var(--btn-primary-fg)]">Sign up</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
