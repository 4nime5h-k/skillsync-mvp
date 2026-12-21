"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  Bell,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Compass,
  FileCheck2,
  Flame,
  FolderGit2,
  GitBranch,
  Home,
  Layers,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { NotificationItem, Profile, UserRole, roleHomePath, roleLabel } from "@/lib/types";
import { SkillSyncLogo } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { OnboardingTour } from "./onboarding-tour";
import { CommandSearchModal } from "./command-search";
import { UserAvatar } from "./user-avatar";

type NavIconName =
  | "home"
  | "flows"
  | "browse"
  | "projects"
  | "openProjects"
  | "credits"
  | "community"
  | "jobs"
  | "messages"
  | "credentials"
  | "profile"
  | "reviews"
  | "overview"
  | "pipeline"
  | "search"
  | "company"
  | "settings";

interface NavItem {
  label: string;
  href: string;
  icon: NavIconName;
  section?: string;
}

const ICONS: Record<NavIconName, React.ComponentType<{ className?: string }>> = {
  home: Home,
  flows: GitBranch,
  browse: Compass,
  projects: FolderGit2,
  openProjects: Layers,
  credits: Coins,
  community: Users,
  jobs: Briefcase,
  messages: MessageSquare,
  credentials: Award,
  profile: User,
  reviews: FileCheck2,
  overview: LayoutDashboard,
  pipeline: LayoutDashboard,
  search: Search,
  company: Building2,
  settings: Settings,
};

const NAV_BY_ROLE: Record<UserRole, NavItem[]> = {
  candidate: [
    { label: "Home", href: "/candidate", icon: "home", section: "Learn" },
    { label: "My Flows", href: "/candidate/flows", icon: "flows", section: "Learn" },
    { label: "Browse Flows", href: "/candidate/browse", icon: "browse", section: "Learn" },
    { label: "Projects", href: "/candidate/projects", icon: "projects", section: "Build & Earn" },
    { label: "Open Projects", href: "/candidate/open-projects", icon: "openProjects", section: "Build & Earn" },
    { label: "Credits", href: "/candidate/credits", icon: "credits", section: "Build & Earn" },
    { label: "Credentials", href: "/candidate/credentials", icon: "credentials", section: "Build & Earn" },
    { label: "Jobs", href: "/candidate/jobs", icon: "jobs", section: "Connect" },
    { label: "Community", href: "/candidate/community", icon: "community", section: "Connect" },
    { label: "Messages", href: "/candidate/messages", icon: "messages", section: "Connect" },
    { label: "Profile", href: "/candidate/profile", icon: "profile", section: "Connect" },
  ],
  expert: [
    { label: "Home", href: "/expert", icon: "home", section: "Validate" },
    { label: "Review Queue", href: "/expert/reviews", icon: "reviews", section: "Validate" },
    { label: "My Flows", href: "/expert/flows", icon: "flows", section: "Create" },
    { label: "Open Projects", href: "/expert/open-projects", icon: "openProjects", section: "Create" },
    { label: "Community", href: "/expert/community", icon: "community", section: "Connect" },
    { label: "Messages", href: "/expert/messages", icon: "messages", section: "Connect" },
    { label: "Profile", href: "/expert/profile", icon: "profile", section: "Connect" },
  ],
  recruiter: [
    { label: "Overview", href: "/recruiter", icon: "overview", section: "Hire" },
    { label: "Jobs", href: "/recruiter/jobs", icon: "jobs", section: "Hire" },
    { label: "Pipeline", href: "/recruiter/pipeline", icon: "pipeline", section: "Hire" },
    { label: "Talent Search", href: "/recruiter/talent", icon: "search", section: "Hire" },
    { label: "Sponsored Flows", href: "/recruiter/flows", icon: "flows", section: "Sponsor" },
    { label: "Open Challenges", href: "/recruiter/open-projects", icon: "openProjects", section: "Sponsor" },
    { label: "Community", href: "/recruiter/community", icon: "community", section: "Connect" },
    { label: "Messages", href: "/recruiter/messages", icon: "messages", section: "Connect" },
    { label: "Company Profile", href: "/recruiter/profile", icon: "company", section: "Connect" },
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [earnOpen, setEarnOpen] = useState(false);
  const [liveCredits, setLiveCredits] = useState<number>(profile.credits ?? 0);
  const [liveStreak, setLiveStreak] = useState<number>(profile.streak_days ?? 0);
  const [liveAvatarId, setLiveAvatarId] = useState<string>(profile.avatar_id || "avatar-1");
  const [liveFullName, setLiveFullName] = useState<string>(profile.full_name || "");
  const notifRef = useRef<HTMLDivElement>(null);
  const earnRef = useRef<HTMLDivElement>(null);

  const navItems = NAV_BY_ROLE[profile.role] || NAV_BY_ROLE.candidate;
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const pageTitle = getPageTitle(pathname, navItems);

  useEffect(() => {
    const supabase = createClient();
    const fetchNotifs = () => {
      supabase
        .from("notifications")
        .select("*")
        .eq("user_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(20)
        .then(({ data }) => {
          if (data) setNotifications(data as NotificationItem[]);
        });
    };
    fetchNotifs();
    const timer = setInterval(fetchNotifs, 15000);
    window.addEventListener("focus", fetchNotifs);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", fetchNotifs);
    };
  }, [profile.id, pathname]);

  useEffect(() => {
    const syncStats = () => {
      const supabase = createClient();
      supabase
        .from("profiles")
        .select("credits, streak_days, avatar_id, full_name")
        .eq("id", profile.id)
        .single()
        .then(({ data }) => {
          if (data) {
            if (profile.role === "candidate") {
              setLiveCredits(data.credits ?? 0);
              setLiveStreak(data.streak_days ?? 0);
            }
            if (data.avatar_id) setLiveAvatarId(data.avatar_id);
            if (data.full_name !== undefined) setLiveFullName(data.full_name || "");
          }
        });
    };

    syncStats();
    window.addEventListener("skillsync-profile-updated", syncStats);
    return () => window.removeEventListener("skillsync-profile-updated", syncStats);
  }, [profile.id, profile.role, pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setNotifOpen(false);
        setEarnOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (earnRef.current && !earnRef.current.contains(e.target as Node)) {
        setEarnOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, []);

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

  const initials = (profile.full_name || profile.username || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Left Sidebar (240px fixed, collapsible to 64px, fit to screen) */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between overflow-hidden border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-150 md:flex ${
          collapsed ? "w-16" : "w-[240px]"
        }`}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Top Brand + Role Badge */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--border)] px-3">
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

          {/* Nav Links (Grouped & Breathable) */}
          <nav className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2.5 py-3">
            {navItems.map((item, idx) => {
              const Icon = ICONS[item.icon];
              const active =
                item.href === `/${profile.role}`
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(item.href + "/");
              const showSection =
                !collapsed &&
                item.section &&
                (idx === 0 || navItems[idx - 1]?.section !== item.section);
              return (
                <div key={item.href}>
                  {showSection && (
                    <p
                      className={`px-2.5 pb-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)] ${
                        idx === 0 ? "pt-0" : "pt-3"
                      }`}
                    >
                      {item.section}
                    </p>
                  )}
                  <Link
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
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls: Settings & Theme Toggle (Sign out is inside Settings) */}
        <div className="shrink-0 border-t border-[var(--border)] p-2">
          <div className={`flex items-center ${collapsed ? "flex-col gap-2" : "justify-between gap-2"}`}>
            <Link
              href={`/${profile.role}/settings`}
              title={collapsed ? "Settings" : undefined}
              className={`flex h-8 flex-1 items-center gap-2 rounded-[6px] px-2.5 text-[13px] font-medium transition ${
                pathname === `/${profile.role}/settings`
                  ? "bg-[var(--surface-hover)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-secondary)]"
              } ${collapsed ? "justify-center px-0" : ""}`}
            >
              <Settings className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Settings</span>}
            </Link>
            <ThemeToggle />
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
              <div className="flex items-center justify-between">
                <Link
                  href={`/${profile.role}/settings`}
                  onClick={() => setMobileNav(false)}
                  className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--text-muted)]"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
                <ThemeToggle />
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
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border)] md:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => window.history.back()}
                title="Back"
                aria-label="Go back"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => window.history.forward()}
                title="Forward"
                aria-label="Go forward"
                className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2 text-[13px]">
              <span className="text-[var(--text-muted)]">{roleLabel(profile.role)}</span>
              <span className="text-[var(--text-faint)]">/</span>
              <span className="font-medium text-[var(--text)]">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {profile.role === "candidate" && (
              <>
                <Link
                  href="/candidate/credits"
                  title="Daily learning streak"
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono text-[11px] font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
                >
                  <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                  <span>{liveStreak}d</span>
                </Link>
                <Link
                  href="/candidate/credits"
                  title="SkillSync Credit Score"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text)] transition hover:border-[var(--border-strong)]"
                >
                  <Coins className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>{liveCredits}</span>
                  <span className="hidden text-[var(--text-muted)] sm:inline">Credits</span>
                </Link>

                <div ref={earnRef} className="relative">
                <button
                  type="button"
                  onClick={() => setEarnOpen((o) => !o)}
                  className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 font-mono text-[11px] font-medium text-[#10B981] transition hover:bg-[#10B981]/25"
                >
                  <span>Earn Credit</span>
                  <ChevronDown className="h-3 w-3" />
                </button>

                {earnOpen && (
                  <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-2 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
                    <p className="border-b border-[var(--border)] px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Ways to Earn Credits
                    </p>
                    <div className="mt-1 space-y-1">
                      {[
                        {
                          label: "Complete Your Profile",
                          pts: "+30",
                          sub: "Add GitHub, LinkedIn, Portfolio & Bio",
                          href: "/candidate/profile?action=complete",
                        },
                        {
                          label: "Pass Module 5-MCQ Quiz",
                          pts: "+10",
                          sub: "Per module inside any Flow",
                          href: "/candidate/flows",
                        },
                        {
                          label: "Pass 80% Final Flow Test",
                          pts: "+25",
                          sub: "Unlock project submission",
                          href: "/candidate/flows",
                        },
                        {
                          label: "Ship an Open Project",
                          pts: "+50–150",
                          sub: "Build & submit standalone projects",
                          href: "/candidate/open-projects",
                        },
                        {
                          label: "Get Verified by Expert",
                          pts: "+100",
                          sub: "Submit flow project & earn badge",
                          href: "/candidate/projects",
                        },
                        {
                          label: "Share in Community",
                          pts: "+5",
                          sub: "Post a showcase in c/channels",
                          href: "/candidate/community",
                        },
                      ].map((way) => (
                        <button
                          key={way.label}
                          type="button"
                          onClick={() => {
                            setEarnOpen(false);
                            router.push(way.href);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-2 text-left transition hover:bg-[var(--surface-hover)]"
                        >
                          <div>
                            <p className="text-[12px] font-medium text-[var(--text)]">{way.label}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{way.sub}</p>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] font-semibold text-[#10B981]">
                            {way.pts}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              </>
            )}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search"
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              <Search className="h-3 w-3" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden rounded border border-[var(--border)] px-1 text-[10px] text-[var(--text-faint)] sm:inline">
                ⌘K
              </span>
            </button>

            {/* Live Bell Notification Dropdown */}
            <div ref={notifRef} className="relative">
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

            {/* Profile Avatar Button */}
            <Link
              href={`/${profile.role}/profile`}
              title={`Open ${roleLabel(profile.role)} Profile (${profile.email})`}
              className="inline-flex rounded-full transition hover:opacity-90"
            >
              <UserAvatar
                avatarId={liveAvatarId}
                name={liveFullName}
                username={profile.username}
                sizeClass="h-8 w-8"
                textClass="text-[11px]"
                borderClass="border border-[var(--border-strong)]"
              />
            </Link>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-6 lg:p-8">{children}</main>
      </div>

      <OnboardingTour role={profile.role} open={tourOpen} onClose={handleCloseTour} />
      <CommandSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        role={profile.role}
        navItems={navItems.map((n) => ({ label: n.label, href: n.href }))}
      />
    </div>
  );
}
