"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  Check,
  Coins,
  Compass,
  FileCheck2,
  FolderGit2,
  GitBranch,
  HelpCircle,
  Home,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NotificationItem, Profile, UserRole, roleHomePath, roleLabel } from "@/lib/types";
import { SkillSyncLogo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { OnboardingTour } from "./onboarding-tour";

type NavIconName =
  | "home"
  | "flows"
  | "browse"
  | "projects"
  | "openProjects"
  | "jobs"
  | "messages"
  | "credentials"
  | "profile"
  | "reviews"
  | "overview"
  | "pipeline"
  | "search"
  | "company";

interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
}

const ICONS: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  home: Home,
  flows: GitBranch,
  browse: Compass,
  projects: FolderGit2,
  openProjects: Layers,
  jobs: Briefcase,
  messages: MessageSquare,
  credentials: Award,
  profile: User,
  reviews: FileCheck2,
  overview: LayoutDashboard,
  pipeline: LayoutDashboard,
  search: Search,
  company: Building2,
};

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  candidate: [
    { label: "Home", href: "/candidate", icon: "home" },
    { label: "My Flows", href: "/candidate/flows", icon: "flows" },
    { label: "Browse Flows", href: "/candidate/browse", icon: "browse" },
    { label: "Projects", href: "/candidate/projects", icon: "projects" },
    { label: "Open Projects", href: "/candidate/open-projects", icon: "openProjects" },
    { label: "Jobs", href: "/candidate/jobs", icon: "jobs" },
    { label: "Messages", href: "/candidate/messages", icon: "messages" },
    { label: "Credentials", href: "/candidate/credentials", icon: "credentials" },
    { label: "Profile", href: "/candidate/profile", icon: "profile" },
  ],
  expert: [
    { label: "Home", href: "/expert", icon: "home" },
    { label: "Review Queue", href: "/expert/reviews", icon: "reviews" },
    { label: "My Flows", href: "/expert/flows", icon: "flows" },
    { label: "Messages", href: "/expert/messages", icon: "messages" },
    { label: "Profile", href: "/expert/profile", icon: "profile" },
  ],
  recruiter: [
    { label: "Overview", href: "/recruiter", icon: "overview" },
    { label: "Jobs", href: "/recruiter/jobs", icon: "jobs" },
    { label: "Pipeline", href: "/recruiter/pipeline", icon: "pipeline" },
    { label: "Talent Search", href: "/recruiter/talent", icon: "search" },
    { label: "Messages", href: "/recruiter/messages", icon: "messages" },
    { label: "Company Profile", href: "/recruiter/profile", icon: "company" },
  ],
};

function getPageTitle(pathname: string, items: NavItem[]): string {
  const exact = items.find((i) => i.href === pathname);
  if (exact) return exact.label;
  const prefix = items.find((i) => i.href !== "/" && pathname.startsWith(i.href + "/"));
  return prefix?.label || "Workspace";
}

export function PortalShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [tourOpen, setTourOpen] = useState(!profile.tour_completed);
  const [switchingRole, setSwitchingRole] = useState(false);

  const navItems = NAV_BY_ROLE[profile.role] || NAV_BY_ROLE.candidate;
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pageTitle = getPageTitle(pathname, navItems);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(15)
      .then(({ data }) => {
        if (data) setNotifications(data as NotificationItem[]);
      });
  }, [profile.id, pathname]);

  const handleNotificationClick = async (n: NotificationItem) => {
    setNotifOpen(false);
    if (!n.is_read) {
      const supabase = createClient();
      await supabase.from("notifications").update({ is_read: true }).eq("id", n.id);
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item))
      );
    }
    if (n.target_url) {
      router.push(n.target_url);
    }
  };

  const markAllRead = async () => {
    const supabase = createClient();
    await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", profile.id)
      .eq("is_read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleCloseTour = async () => {
    setTourOpen(false);
    if (!profile.tour_completed) {
      const supabase = createClient();
      await supabase.from("profiles").update({ tour_completed: true }).eq("id", profile.id);
    }
  };

  const handleSwitchRole = async (nextRole: UserRole) => {
    if (nextRole === profile.role || switchingRole) return;
    setSwitchingRole(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ role: nextRole }).eq("id", profile.id);
    router.push(roleHomePath(nextRole));
    router.refresh();
    setSwitchingRole(false);
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const initials = (profile.full_name || profile.username || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Left Sidebar (240px fixed, collapsible to 64px) */}
      <aside
        className={`hidden shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-150 md:flex ${
          collapsed ? "w-16" : "w-[240px]"
        }`}
      >
        <div>
          {/* Top Brand + Role Badge */}
          <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-3">
            {!collapsed && (
              <div className="flex items-center gap-2">
                <SkillSyncLogo href={roleHomePath(profile.role)} />
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)]">
                  {roleLabel(profile.role)}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[var(--text-muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="space-y-0.5 p-2">
            {navItems.map((item) => {
              const Icon = ICONS[item.icon];
              const active =
                item.href === `/${profile.role}`
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex h-8 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium transition duration-150 ${
                    active
                      ? "bg-[var(--surface-hover)] text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-secondary)]"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls: Role Switcher, Theme Toggle, Replay Tour, Sign Out */}
        <div className="space-y-2 border-t border-[var(--border)] p-2.5">
          {!collapsed && (
            <div className="space-y-1">
              <p className="px-1 text-[11px] font-medium text-[var(--text-faint)]">
                Switch Role (Test Mode)
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-0.5">
                {(["candidate", "expert", "recruiter"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    disabled={switchingRole}
                    onClick={() => handleSwitchRole(r)}
                    className={`rounded-[4px] py-1 text-[11px] font-medium transition ${
                      profile.role === r
                        ? "bg-[var(--surface-hover)] text-[var(--text)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {roleLabel(r)}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={`flex items-center ${collapsed ? "flex-col gap-2" : "justify-between"} pt-1`}>
            <ThemeToggle />
            {!collapsed && (
              <button
                type="button"
                onClick={() => setTourOpen(true)}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] px-2 text-[12px] font-medium text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Replay Tour
              </button>
            )}
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="flex w-64 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-3">
            <div>
              <div className="mb-3 flex items-center justify-between border-b border-[var(--border)] pb-3">
                <SkillSyncLogo href={roleHomePath(profile.role)} />
                <button type="button" onClick={() => setMobileNav(false)}>
                  <X className="h-4 w-4 text-[var(--text-muted)]" />
                </button>
              </div>
              <nav className="space-y-1">
                {navItems.map((item) => {
                  const Icon = ICONS[item.icon];
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileNav(false)}
                      className={`flex h-9 items-center gap-2.5 rounded-[6px] px-2.5 text-[13px] font-medium ${
                        active
                          ? "bg-[var(--surface-hover)] text-[var(--text)]"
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
            <div className="space-y-2 border-t border-[var(--border)] pt-3">
              <div className="grid grid-cols-3 gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-0.5">
                {(["candidate", "expert", "recruiter"] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setMobileNav(false);
                      handleSwitchRole(r);
                    }}
                    className={`rounded-[4px] py-1 text-[11px] font-medium ${
                      profile.role === r
                        ? "bg-[var(--surface-hover)] text-[var(--text)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {roleLabel(r)}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => {
                    setMobileNav(false);
                    setTourOpen(true);
                  }}
                  className="text-[12px] text-[var(--text-muted)]"
                >
                  Replay Tour
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-[12px] text-[var(--text-muted)]"
                >
                  Sign out
                </button>
              </div>
            </div>
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNav(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar (56px height, 1px bottom border) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--bg)]/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border)] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="text-[var(--text-muted)]">{roleLabel(profile.role)}</span>
              <span className="text-[var(--text-faint)]">/</span>
              <span className="font-medium text-[var(--text)]">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href={profile.role === "candidate" ? "/candidate/open-projects" : roleHomePath(profile.role)}
              title="SkillSync Credit Score — earn credits by passing step quizzes, open projects & verified badges"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
            >
              <Coins className="h-3.5 w-3.5 text-[#10B981]" />
              <span>{profile.credits ?? 0}</span>
              <span className="hidden text-[var(--text-muted)] sm:inline">Credits</span>
            </Link>
            <span className="hidden items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-faint)] sm:inline-flex">
              <Search className="h-3 w-3" /> Cmd+K
            </span>

            {/* Live Bell Notification Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--accent)]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
                  <div className="flex items-center justify-between border-b border-[var(--border)] px-2 py-1.5">
                    <span className="text-[12px] font-semibold">
                      Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                    </span>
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
                      <p className="py-6 text-center text-[12px] text-[var(--text-muted)]">
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`block w-full rounded-[6px] p-2 text-left text-[12px] transition hover:bg-[var(--surface-hover)] ${
                            n.is_read ? "opacity-65" : "bg-[var(--accent)]/10"
                          }`}
                        >
                          <p className="font-medium text-[var(--text)]">{n.title}</p>
                          {n.body && (
                            <p className="mt-0.5 text-[var(--text-muted)]">{n.body}</p>
                          )}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Avatar Pill */}
            <div
              title={profile.email}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium text-[var(--text-secondary)]"
            >
              {initials}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-6 lg:p-8">{children}</main>
      </div>

      <OnboardingTour role={profile.role} open={tourOpen} onClose={handleCloseTour} />
    </div>
  );
}
