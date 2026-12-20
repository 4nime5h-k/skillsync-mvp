"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Coins, ExternalLink, Flame, MessageSquare, Search, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";

interface CandidateCard {
  id: string;
  full_name: string;
  username: string;
  bio: string;
  credits: number;
  streak_days: number;
  badges: string[];
  tags: string[];
  isReferred: boolean;
}

export default function RecruiterTalentSearchPage() {
  const [candidates, setCandidates] = useState<CandidateCard[]>([]);
  const [availableBadges, setAvailableBadges] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("");
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [referredOnly, setReferredOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [{ data: profs }, { data: badges }, { data: subs }, { data: flows }] =
        await Promise.all([
          supabase.from("profiles").select("id, full_name, username, bio, credits, streak_days").eq("role", "candidate"),
          supabase.from("verified_badges").select("user_id, badge_name"),
          supabase.from("submissions").select("user_id, tags, is_referred").eq("status", "approved"),
          supabase.from("flows").select("badge_name"),
        ]);

      const badgeMap: Record<string, string[]> = {};
      for (const b of (badges as { user_id: string; badge_name: string }[]) || []) {
        badgeMap[b.user_id] = badgeMap[b.user_id] || [];
        badgeMap[b.user_id].push(b.badge_name);
      }

      const tagMap: Record<string, Set<string>> = {};
      const refMap: Record<string, boolean> = {};
      for (const s of (subs as { user_id: string; tags: string[]; is_referred: boolean }[]) || []) {
        tagMap[s.user_id] = tagMap[s.user_id] || new Set<string>();
        for (const t of s.tags || []) tagMap[s.user_id].add(t);
        if (s.is_referred) refMap[s.user_id] = true;
      }

      const list: CandidateCard[] = ((profs as { id: string; full_name: string; username: string; bio: string; credits?: number; streak_days?: number }[]) || [])
        .map((p) => ({
          id: p.id,
          full_name: p.full_name,
          username: p.username,
          bio: p.bio,
          credits: p.credits ?? 0,
          streak_days: p.streak_days ?? 0,
          badges: badgeMap[p.id] || [],
          tags: Array.from(tagMap[p.id] || []),
          isReferred: Boolean(refMap[p.id]),
        }))
        .sort(
          (a, b) =>
            b.badges.length * 100 +
            b.credits +
            b.streak_days * 15 -
            (a.badges.length * 100 + a.credits + a.streak_days * 15)
        );

      setCandidates(list);
      setAvailableBadges(
        Array.from(new Set(((flows as { badge_name: string }[]) || []).map((f) => f.badge_name)))
      );
      setLoading(false);
    };

    queueMicrotask(() => {
      void load();
    });
  }, []);

  const filtered = candidates
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (
        q &&
        !c.full_name.toLowerCase().includes(q) &&
        !c.username.toLowerCase().includes(q) &&
        !c.bio.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (badgeFilter && !c.badges.includes(badgeFilter)) return false;
      if (referredOnly && !c.isReferred) return false;
      if (tagFilter.length > 0) {
        const cTagsLower = new Set(c.tags.map((t) => t.toLowerCase()));
        if (!tagFilter.every((t) => cTagsLower.has(t.toLowerCase()))) return false;
      }
      return true;
    })
    .sort((a, b) => Number(b.isReferred) - Number(a.isReferred));

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading talent pool...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Talent Search</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Filter verified builders by earned SkillSync badges, tags, or ★ Expert Referred status.
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, @username, bio..."
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-[13px] outline-none"
            />
          </div>

          <select
            value={badgeFilter}
            onChange={(e) => setBadgeFilter(e.target.value)}
            className="h-9 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
          >
            <option value="">All Verified Badges</option>
            {availableBadges.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setReferredOnly((v) => !v)}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[6px] border text-[12px] font-medium transition ${
              referredOnly
                ? "border-[#5E6AD2] bg-[#5E6AD2]/15 text-[#5E6AD2]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
            }`}
          >
            <Star className="h-3.5 w-3.5" /> ★ Expert Referred Only
          </button>
        </div>

        <div>
          <TagPicker selected={tagFilter} onChange={setTagFilter} placeholder="+ Filter by skill tags" />
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No candidates match your current filters.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((c) => (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[15px] font-semibold">{c.full_name || c.username}</h2>
                    <p className="font-mono text-[11px] text-[var(--text-faint)]">@{c.username}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[#10B981]">
                      <Coins className="h-3 w-3" /> {c.credits} cr
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[#F97316]">
                      <Flame className="h-3 w-3" /> {c.streak_days}d
                    </span>
                    {c.isReferred && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#D946EF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#D946EF]">
                        <Star className="h-3 w-3" /> ★ Expert Referred
                      </span>
                    )}
                  </div>
                </div>

                {c.bio && (
                  <p className="mt-2 text-[12px] leading-relaxed text-[var(--text-muted)]">{c.bio}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.badges.map((b) => (
                    <span
                      key={b}
                      className="inline-flex items-center gap-1 rounded-full bg-[#27A644]/15 px-2 py-0.5 text-[11px] font-medium text-[#27A644]"
                    >
                      <CheckCircle2 className="h-3 w-3" /> {b}
                    </span>
                  ))}
                  {c.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                <Link
                  href={`/u/${c.username}`}
                  target="_blank"
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                >
                  Public Proof <ExternalLink className="h-3 w-3" />
                </Link>
                <Link
                  href="/recruiter/messages"
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                >
                  <MessageSquare className="h-3 w-3" /> Message
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
