"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Briefcase,
  Compass,
  GitBranch,
  Hash,
  Layers,
  Search,
  User,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { UserRole } from "@/lib/types";

interface SearchResultItem {
  id: string;
  category: "Page" | "Flow" | "Open Project" | "Job" | "Community" | "Builder";
  title: string;
  subtitle: string;
  href: string;
}

interface NavPage {
  label: string;
  href: string;
}

export function CommandSearchModal({
  open,
  onClose,
  role,
  navItems,
}: {
  open: boolean;
  onClose: () => void;
  role: UserRole;
  navItems: NavPage[];
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [dataItems, setDataItems] = useState<SearchResultItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 20);
    if (loaded) return;

    const loadIndex = async () => {
      const supabase = createClient();
      const [
        { data: flows },
        { data: openProjs },
        { data: jobs },
        { data: comms },
        { data: profs },
      ] = await Promise.all([
        supabase
          .from("flows")
          .select("id, title, badge_name, track")
          .eq("status", "published")
          .limit(50),
        supabase.from("open_projects").select("id, title, track, level").limit(30),
        supabase.from("jobs").select("id, title, company, location").eq("status", "open").limit(30),
        supabase.from("communities").select("id, name, description").limit(20),
        supabase.from("profiles").select("id, full_name, username, role").limit(40),
      ]);

      const items: SearchResultItem[] = [];

      for (const f of flows || []) {
        items.push({
          id: `flow-${f.id}`,
          category: "Flow",
          title: f.title,
          subtitle: `${f.track} · ${f.badge_name}`,
          href: role === "candidate" ? `/candidate/flows/${f.id}` : `/${role}/flows`,
        });
      }

      if (role === "candidate") {
        for (const op of openProjs || []) {
          items.push({
            id: `op-${op.id}`,
            category: "Open Project",
            title: op.title,
            subtitle: `${op.track} · ${op.level}`,
            href: "/candidate/open-projects",
          });
        }
      }

      for (const j of jobs || []) {
        items.push({
          id: `job-${j.id}`,
          category: "Job",
          title: j.title,
          subtitle: `${j.company} · ${j.location}`,
          href: role === "recruiter" ? "/recruiter/jobs" : "/candidate/jobs",
        });
      }

      for (const c of comms || []) {
        items.push({
          id: `comm-${c.id}`,
          category: "Community",
          title: c.name,
          subtitle: c.description,
          href: `/${role}/community`,
        });
      }

      for (const p of profs || []) {
        items.push({
          id: `prof-${p.id}`,
          category: "Builder",
          title: p.full_name || p.username,
          subtitle: `@${p.username} · ${p.role}`,
          href: `/u/${p.username}`,
        });
      }

      setDataItems(items);
      setLoaded(true);
    };

    queueMicrotask(() => {
      void loadIndex();
    });
  }, [open, loaded, role]);

  const results = useMemo(() => {
    const pageResults: SearchResultItem[] = navItems.map((n) => ({
      id: `page-${n.href}`,
      category: "Page",
      title: n.label,
      subtitle: n.href,
      href: n.href,
    }));

    const q = query.trim().toLowerCase();
    const combined = [...pageResults, ...dataItems];
    if (!q) return combined.slice(0, 12);

    return combined
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [query, navItems, dataItems]);

  const selectItem = (item: SearchResultItem) => {
    onClose();
    setQuery("");
    router.push(item.href);
  };

  if (!open) return null;

  const iconFor = (cat: SearchResultItem["category"]) => {
    switch (cat) {
      case "Flow":
        return <GitBranch className="h-3.5 w-3.5 text-[#10B981]" />;
      case "Open Project":
        return <Layers className="h-3.5 w-3.5 text-[#5E6AD2]" />;
      case "Job":
        return <Briefcase className="h-3.5 w-3.5 text-[#F0BF00]" />;
      case "Community":
        return <Hash className="h-3.5 w-3.5 text-[#D946EF]" />;
      case "Builder":
        return <User className="h-3.5 w-3.5 text-[#38BDF8]" />;
      default:
        return <Compass className="h-3.5 w-3.5 text-[var(--text-muted)]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/55 px-4 pt-20 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(results.length - 1, i + 1));
              }
              if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              }
              if (e.key === "Enter" && results[activeIdx]) {
                e.preventDefault();
                selectItem(results[activeIdx]);
              }
            }}
            placeholder="Search flows, c/communities, open projects, jobs, builders, or pages..."
            className="h-7 flex-1 bg-transparent text-[13px] text-[var(--text)] outline-none placeholder:text-[var(--text-faint)]"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-[5px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-[12px] text-[var(--text-muted)]">
              No matching flows, jobs, communities, or builders found.
            </p>
          ) : (
            results.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => selectItem(item)}
                onMouseEnter={() => setActiveIdx(idx)}
                className={`flex w-full items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-left transition ${
                  idx === activeIdx ? "bg-[var(--surface-hover)]" : ""
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {iconFor(item.category)}
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[var(--text)]">
                      {item.title}
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-faint)]">
                    {item.category}
                  </span>
                  <ArrowRight className="h-3 w-3 text-[var(--text-faint)]" />
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 font-mono text-[10px] text-[var(--text-faint)]">
          <span>↑↓ Navigate · ↵ Open · Esc Close</span>
          <span>SkillSync Global Search</span>
        </div>
      </div>
    </div>
  );
}
