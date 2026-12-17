"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Bell,
  Briefcase,
  Check,
  Compass,
  FileCheck2,
  FolderGit2,
  GitBranch,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldAlert,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NotificationItem, Profile, UserRole } from "@/lib/types";
import { SkillSyncLogo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

interface NavItem {
  label: string;
  href: string;
  icon: "home" | "flows" | "browse" | "projects" | "jobs" | "credentials" | "profile" | "reviews" | "pipeline" | "overview" | "approvals" | "users";
}

const ICONS = {
  home: Home,
  flows: GitBranch,
  browse: Compass,
  projects: FolderGit2,
  jobs: Briefcase,
  credentials: Award,
  profile: User,
  reviews: FileCheck2,
  pipeline: LayoutDashboard,
  overview: LayoutDashboard,
  approvals: ShieldAlert,
  users: Users,
};

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  candidate: [
    { label: "Home", href: "/candidate", icon: "home" },
    { label: "My Flows", href: "/candidate/flows", icon: "flows" },
    { label: "Browse Flows", href: "/candidate/browse", icon: "browse" },
    { label: "Projects", href: "/candidate/projects", icon: "projects" },
    { label: "Jobs", href: "/candidate/jobs", icon: "jobs" },
    { label: "Credentials", href: "/candidate/credentials", icon: "credentials" },
    { label: "Profile", href: "/candidate/profile", icon: "profile" },
  ],
  expert: [
    { label: "Home", href: "/expert", icon: "home" },
    { label: "Review Queue", href: "/expert/reviews", icon: "reviews" },
    { label: "My Flows", href: "/expert/flows", icon: "flows" },
    { label: "Profile", href: "/expert/profile", icon: "profile" },
  ],
  recruiter: [
    { label: "Home", href: "/recruiter", icon: "home" },
    { label: "Jobs", href: "/recruiter/jobs", icon: "jobs" },
    { label: "Pipeline", href: "/recruiter/pipeline", icon: "pipeline" },
    { label: "Company Profile", href: "/recruiter/profile", icon: "profile" },
  ],
  admin: [
    { label: "Overview", href: "/admin", icon: "overview" },
    { label: "Approvals", href: "/admin/approvals", icon: "approvals" },
    { label: "Flows", href: "/admin/flows", icon: "flows" },
    { label: "Users", href: "/admin/users", icon: "users" },
  ],
};

export function PortalShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileNav, setMobileNav] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const navItems = NAV_BY_ROLE[profile.role] || [];
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(12)
      .then(({ data }) => {
        if (data) setNotifications(data as NotificationItem[]);
      });
  }, [profile.id, pathname]);

  const markAllRead = async () => {
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", profile.id)
      .eq("is_read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const isPendingApproval =
    (profile.role === "expert" || profile.role === "recruiter") &&
    profile.approval_status !== "approved";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileNav(!mobileNav)}
            aria-label="Toggle sidebar"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] md:hidden"
          >
            {mobileNav ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <SkillSyncLogo href={`/${profile.role}`} />
          <span className="hidden rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-[11px] uppercase text-[var(--text-muted)] sm:inline-block">
            {profile.role}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* In-App Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10px] font-semibold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--border)] px-2 py-1.5">
                  <span className="text-xs font-semibold">Notifications</span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={markAllRead}
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline"
                    >
                      <Check className="h-3 w-3" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 space-y-1 overflow-y-auto pt-1">
                  {notifications.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-[var(--text-muted)]">
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "#"}
                        onClick={() => setNotifOpen(false)}
                        className={`block rounded-md p-2 text-xs transition hover:bg-[var(--surface-muted)] ${
                          n.is_read ? "opacity-70" : "bg-[var(--accent)]/5"
                        }`}
                      >
                        <p className="font-medium text-[var(--text)]">{n.title}</p>
                        {n.body && <p className="mt-0.5 text-[var(--text-muted)]">{n.body}</p>}
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <ThemeToggle />

          <div className="hidden items-center gap-2 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs sm:flex">
            <span className="max-w-[120px] truncate font-medium">
              {profile.full_name || profile.username}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            title="Sign out"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text)]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-56 shrink-0 border-r border-[var(--border)] bg-[var(--bg-subtle)] p-3 md:block">
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = ICONS[item.icon];
              const active =
                item.href === `/${profile.role}`
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-[var(--surface-muted)] text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--surface-muted)]/60 hover:text-[var(--text)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Drawer */}
        {mobileNav && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="w-60 border-r border-[var(--border)] bg-[var(--bg)] p-4">
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active =
                    item.href === `/${profile.role}`
                      ? pathname === item.href
                      : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNav(false)}
                      className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium ${
                        active
                          ? "bg-[var(--surface-muted)] text-[var(--text)]"
                          : "text-[var(--text-muted)]"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="flex-1 bg-black/50" onClick={() => setMobileNav(false)} />
          </div>
        )}

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {isPendingApproval && (
            <div className="mb-6 flex items-center gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-400">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                <strong>Pending Admin approval.</strong>{" "}
                {profile.role === "expert"
                  ? "You can set up your profile, but publishing flows is disabled until an Admin approves your account."
                  : "You can edit your Company Profile, but posting jobs is disabled until an Admin approves your account."}
              </span>
            </div>
          )}
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
