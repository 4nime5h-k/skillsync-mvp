"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { UserAvatar } from "@/components/user-avatar";
import {
  Check,
  Coins,
  Copy,
  ExternalLink,
  Flame,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Star,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";
import { BadgeEmblem } from "@/components/badge-emblem";
import { ExpandableText } from "@/components/expandable-text";
import { normalizeTag } from "@/lib/tag-dictionary";

interface CandidateCard {
  id: string;
  full_name: string;
  username: string;
  avatar_id?: string;
  headline: string;
  location: string;
  bio: string;
  credits: number;
  streak_days: number;
  badges: string[];
  tags: string[];
  isReferred: boolean;
  contact_email?: string;
  contact_phone?: string;
}

export default function RecruiterTalentSearchPage() {
  const [candidates, setCandidates] = useState<CandidateCard[]>([]);
  const [availableBadges, setAvailableBadges] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [badgeFilter, setBadgeFilter] = useState("");
  const [tagFilter, setTagFilter] = useState<string[]>([]);
  const [referredOnly, setReferredOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [{ data: profs }, { data: badges }, { data: subs }, { data: flows }, { data: contacts }] =
        await Promise.all([
          supabase
            .from("profiles")
            .select("id, full_name, username, avatar_id, headline, location, bio, credits, streak_days")
            .eq("role", "candidate"),
          supabase.from("verified_badges").select("user_id, badge_name"),
          supabase.from("submissions").select("user_id, tags, is_referred").eq("status", "approved"),
          supabase.from("flows").select("badge_name"),
          supabase.from("candidate_contact_info").select("user_id, contact_email, contact_phone"),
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
        for (const t of s.tags || []) tagMap[s.user_id].add(normalizeTag(t));
        if (s.is_referred) refMap[s.user_id] = true;
      }

      const contactMap: Record<string, { contact_email?: string; contact_phone?: string }> = {};
      for (const ct of (contacts as { user_id: string; contact_email?: string; contact_phone?: string }[]) || []) {
        contactMap[ct.user_id] = ct;
      }

      const list: CandidateCard[] = (
        (profs as {
          id: string;
          full_name: string;
          username: string;
          avatar_id?: string;
          headline?: string;
          location?: string;
          bio: string;
          credits?: number;
          streak_days?: number;
        }[]) || []
      )
        .map((p) => ({
          id: p.id,
          full_name: p.full_name,
          username: p.username,
          avatar_id: p.avatar_id,
          headline: p.headline || "",
          location: p.location || "",
          bio: p.bio,
          credits: p.credits ?? 0,
          streak_days: p.streak_days ?? 0,
          badges: badgeMap[p.id] || [],
          tags: Array.from(tagMap[p.id] || []),
          isReferred: Boolean(refMap[p.id]),
          contact_email: contactMap[p.id]?.contact_email || "",
          contact_phone: contactMap[p.id]?.contact_phone || "",
        }))
        .sort((a, b) => {
          if (a.isReferred !== b.isReferred) return a.isReferred ? -1 : 1;
          return (
            b.badges.length * 100 +
            b.credits +
            b.streak_days * 15 -
            (a.badges.length * 100 + a.credits + a.streak_days * 15)
          );
        });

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

  const copyText = (id: string, val: string) => {
    navigator.clipboard.writeText(val);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const filtered = candidates
    .filter((c) => {
      const q = query.trim().toLowerCase();
      if (
        q &&
        !c.full_name.toLowerCase().includes(q) &&
        !c.username.toLowerCase().includes(q) &&
        !c.headline.toLowerCase().includes(q) &&
        !c.bio.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (badgeFilter && !c.badges.includes(badgeFilter)) return false;
      if (referredOnly && !c.isReferred) return false;
      if (tagFilter.length > 0) {
        const cTagsLower = new Set(c.tags.map((t) => normalizeTag(t).toLowerCase()));
        if (!tagFilter.every((t) => cTagsLower.has(normalizeTag(t).toLowerCase()))) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.isReferred !== b.isReferred) return a.isReferred ? -1 : 1;
      return b.badges.length - a.badges.length;
    });

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading talent directory...</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Talent Discovery</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          LinkedIn-style verified talent search. Filter by Verified Badges, canonical skill tags, or ★ Expert Validator referrals, and access Recruiter-only private contacts.
        </p>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, headline, @username..."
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
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-[6px] border px-3 text-[12px] font-medium transition ${
              referredOnly
                ? "border-[#D946EF] bg-[#D946EF]/15 text-[#D946EF]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
            }`}
          >
            <Star className="h-3.5 w-3.5" /> ★ Expert Referred Only
          </button>
        </div>

        <TagPicker selected={tagFilter} onChange={setTagFilter} placeholder="+ Filter by skill tags" />
      </div>

      {/* LinkedIn-Style Candidate Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No candidates match your current filters.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {filtered.map((c) => {
            return (
              <div
                key={c.id}
                className={`flex flex-col justify-between rounded-[12px] border bg-[var(--surface)] p-5 ${
                  c.isReferred ? "border-[#D946EF]/45" : "border-[var(--border)]"
                }`}
              >
                <div>
                  {c.isReferred && (
                    <div className="mb-3 inline-flex items-center gap-1 rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#D946EF]">
                      <Star className="h-3 w-3" /> ★ Expert Referred Talent
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <UserAvatar
                        avatarId={c.avatar_id}
                        name={c.full_name}
                        username={c.username}
                        sizeClass="h-11 w-11"
                        textClass="text-[13px]"
                        borderClass="border border-[var(--border-strong)]"
                      />
                      <div>
                        <h2 className="text-[15px] font-semibold">{c.full_name || c.username}</h2>
                        <p className="text-[12px] text-[var(--text-secondary)]">
                          {c.headline || `@${c.username}`}
                        </p>
                        {c.location && (
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--text-faint)]">
                            <MapPin className="h-3 w-3" /> {c.location}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[#10B981]">
                        <Coins className="h-3 w-3" /> {c.credits} cr
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[#F97316]">
                        <Flame className="h-3 w-3" /> {c.streak_days}d
                      </span>
                    </div>
                  </div>

                  {c.bio && <ExpandableText text={c.bio} lines={2} className="mt-3" />}

                  {/* SVG Verified Badges + Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.badges.map((b) => (
                      <BadgeEmblem key={b} badgeName={b} compact />
                    ))}
                    {c.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-faint)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>

                  {/* Recruiter-Only Private Contact Info */}
                  {(c.contact_email || c.contact_phone) && (
                    <div className="mt-3 space-y-1 rounded-[8px] border border-[#F59E0B]/35 bg-[#F59E0B]/5 p-2.5 text-[11px]">
                      <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#F59E0B]">
                        <Lock className="h-3 w-3" /> Private Recruiter Contact
                      </p>
                      {c.contact_email && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 truncate text-[var(--text-secondary)]">
                            <Mail className="h-3 w-3 shrink-0" /> {c.contact_email}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(`em-${c.id}`, c.contact_email!)}
                            className="text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            {copiedId === `em-${c.id}` ? (
                              <Check className="h-3 w-3 text-[#27A644]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      )}
                      {c.contact_phone && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 truncate text-[var(--text-secondary)]">
                            <Phone className="h-3 w-3 shrink-0" /> {c.contact_phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText(`ph-${c.id}`, c.contact_phone!)}
                            className="text-[var(--text-muted)] hover:text-[var(--text)]"
                          >
                            {copiedId === `ph-${c.id}` ? (
                              <Check className="h-3 w-3 text-[#27A644]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2 border-t border-[var(--border)] pt-3">
                  <Link
                    href={`/u/${c.username}`}
                    target="_blank"
                    className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                  >
                    Public Showcase <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href="/recruiter/messages"
                    className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                  >
                    <MessageSquare className="h-3 w-3" /> Message
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
