"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowBigDown,
  ArrowBigUp,
  Award,
  Check,
  Coins,
  ExternalLink,
  Flame,
  Hash,
  HelpCircle,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { getStarterPostsForCommunities } from "@/lib/community-starter-posts";
import { Profile, UserRole, roleLabel } from "@/lib/types";
import { TagPicker } from "./tag-picker";
import { ExpandableText } from "./expandable-text";
import { getGlobalRankTier, RANK_FORMULA_TOOLTIP } from "@/lib/ranks";
import { UserAvatar } from "./user-avatar";
import { useUserProfile } from "./user-profile-provider";
import { roleHomePath } from "@/lib/types";

interface CommunityRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  track: string;
}

interface PostAuthor {
  id: string;
  full_name: string;
  username: string;
  role: UserRole;
  avatar_id?: string;
  credits?: number;
  streak_days?: number;
}

interface PostRow {
  id: string;
  community_id: string;
  author_id: string;
  title: string;
  body: string;
  post_type: "showcase" | "discussion" | "question" | "hiring_spotlight";
  link_url: string;
  tags: string[];
  upvotes_count: number;
  created_at: string;
  isStarter?: boolean;
  communities?: { slug: string; name: string } | null;
  profiles?: PostAuthor | null;
}

interface CommentRow {
  id: string;
  post_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name: string; username: string; role: UserRole } | null;
}

interface LeaderboardEntry {
  id: string;
  full_name: string;
  username: string;
  avatar_id?: string;
  credits: number;
  streak_days: number;
  badgesCount: number;
  rankScore: number;
}

function getRankTier(score: number) {
  if (score >= 1000) return { label: "Platinum", cls: "text-[#D946EF]" };
  if (score >= 500) return { label: "Gold", cls: "text-[#F0BF00]" };
  if (score >= 200) return { label: "Silver", cls: "text-[var(--text)]" };
  return { label: "Builder", cls: "text-[#10B981]" };
}

function timeAgo(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function CommunityHub({ currentRole }: { currentRole: UserRole }) {
  const router = useRouter();
  const { profile: liveProfile } = useUserProfile();
  const [me, setMe] = useState<Profile | null>(null);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentRow[]>>({});
  const [myUpvotes, setMyUpvotes] = useState<Set<string>>(new Set());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  const [joinedSlugs, setJoinedSlugs] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHighlightIdx, setSearchHighlightIdx] = useState(0);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"hot" | "new" | "top">("hot");
  const [feedFilter, setFeedFilter] = useState<"all" | "showcase" | "question" | "top">("all");
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);

  // Post composer modal
  const [composerOpen, setComposerOpen] = useState(false);
  const [postCommunityId, setPostCommunityId] = useState("");
  const [postType, setPostType] = useState<"showcase" | "discussion" | "question" | "hiring_spotlight">("showcase");
  const [postTitle, setPostTitle] = useState("");
  const [postBody, setPostBody] = useState("");
  const [postLink, setPostLink] = useState("");
  const [postTags, setPostTags] = useState<string[]>([]);
  const [posting, setPosting] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [
      { data: myProf },
      { data: commRows },
      { data: postRows },
      { data: commCommentRows },
      { data: upvoteRows },
      { data: candidateProfiles },
      { data: allBadges },
    ] = await Promise.all([
      user ? supabase.from("profiles").select("*").eq("id", user.id).single() : Promise.resolve({ data: null }),
      supabase.from("communities").select("*").order("name"),
      supabase
        .from("community_posts")
        .select("*, communities(slug, name), profiles:author_id(id, full_name, username, role, avatar_id, credits, streak_days)")
        .order("created_at", { ascending: false })
        .limit(80),
      supabase
        .from("community_comments")
        .select("id, post_id, body, created_at, profiles:author_id(full_name, username, role)")
        .order("created_at", { ascending: true }),
      user
        ? supabase.from("community_upvotes").select("post_id").eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      supabase
        .from("profiles")
        .select("id, full_name, username, avatar_id, credits, streak_days, settings_json")
        .eq("role", "candidate"),
      supabase.from("verified_badges").select("user_id"),
    ]);

    setMe((myProf as Profile) || null);
    const comms = (commRows as CommunityRow[]) || [];
    setCommunities(comms);
    if (comms.length > 0 && !postCommunityId) {
      setPostCommunityId(comms[0].id);
    }

    const dbPosts = (postRows as PostRow[]) || [];
    const { posts: starterPosts, commentsByPost: starterComments } =
      getStarterPostsForCommunities(comms);

    // Guarantee at least 5 posts per community
    const mergedPosts: PostRow[] = [...dbPosts];
    for (const c of comms) {
      const existingCount = dbPosts.filter((p) => p.communities?.slug === c.slug).length;
      if (existingCount < 5) {
        const needed = 5 - existingCount;
        const fillers = starterPosts
          .filter((sp) => sp.communities.slug === c.slug)
          .slice(0, needed);
        mergedPosts.push(...fillers);
      }
    }
    setPosts(mergedPosts);

    const grouped: Record<string, CommentRow[]> = { ...starterComments };
    for (const c of (commCommentRows as unknown as CommentRow[]) || []) {
      grouped[c.post_id] = grouped[c.post_id] || [];
      grouped[c.post_id].push(c);
    }
    setCommentsByPost(grouped);
    setMyUpvotes(new Set((upvoteRows || []).map((u: { post_id: string }) => u.post_id)));

    const badgeCounts: Record<string, number> = {};
    for (const b of allBadges || []) {
      badgeCounts[b.user_id] = (badgeCounts[b.user_id] || 0) + 1;
    }

    const ranked: LeaderboardEntry[] = ((candidateProfiles || []) as Profile[])
      .filter((c) => c.settings_json?.show_on_leaderboard !== false)
      .map((c) => {
        const credits = c.credits ?? 0;
        const streak = c.streak_days ?? 0;
        const badgesCount = badgeCounts[c.id] || 0;
        const rankScore = badgesCount * 100 + credits + streak * 15;
        return {
          id: c.id,
          full_name: c.full_name || c.username,
          username: c.username,
          avatar_id: c.avatar_id,
          credits,
          streak_days: streak,
          badgesCount,
          rankScore,
        };
      })
      .sort((a, b) => b.rankScore - a.rankScore);

    setLeaderboard(ranked);
    setLoading(false);
  };

  useEffect(() => {
    if (!liveProfile) return;
    queueMicrotask(() => {
      setMe(liveProfile);
      setPosts((prev) =>
        prev.map((p) =>
          p.author_id === liveProfile.id && p.profiles
            ? {
                ...p,
                profiles: {
                  ...p.profiles,
                  full_name: liveProfile.full_name,
                  avatar_id: liveProfile.avatar_id,
                },
              }
            : p
        )
      );
      setLeaderboard((prev) =>
        prev.map((entry) =>
          entry.id === liveProfile.id
            ? {
                ...entry,
                full_name: liveProfile.full_name || liveProfile.username,
                avatar_id: liveProfile.avatar_id,
              }
            : entry
        )
      );
    });
  }, [liveProfile]);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const r = JSON.parse(localStorage.getItem("skillsync-recent-communities") || "[]");
        if (Array.isArray(r)) setRecentSlugs(r);
        const j = JSON.parse(localStorage.getItem("skillsync-joined-communities") || "[]");
        if (Array.isArray(j)) setJoinedSlugs(j);
      } catch {
        // ignore
      }
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectCommunity = (slug: string, commId?: string) => {
    setSelectedSlug(slug);
    if (commId) setPostCommunityId(commId);
    setFeedFilter("all");
    if (slug !== "all") {
      setRecentSlugs((prev) => {
        const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 4);
        try {
          localStorage.setItem("skillsync-recent-communities", JSON.stringify(next));
        } catch (err) {
          console.warn("Unable to save recent communities:", err);
        }
        return next;
      });
    }
  };

  const toggleJoinCommunity = (slug: string) => {
    setJoinedSlugs((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      try {
        localStorage.setItem("skillsync-joined-communities", JSON.stringify(next));
      } catch (err) {
        console.warn("Unable to save joined communities:", err);
      }
      return next;
    });
  };

  const toggleVote = async (post: PostRow, dir: 1 | -1) => {
    if (post.isStarter) {
      const hasUpvoted = myUpvotes.has(post.id);
      const nextSet = new Set(myUpvotes);
      let delta = 0;
      if (dir === 1 && !hasUpvoted) {
        nextSet.add(post.id);
        delta = 1;
      } else if (hasUpvoted) {
        nextSet.delete(post.id);
        delta = -1;
      }
      setMyUpvotes(nextSet);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === post.id ? { ...p, upvotes_count: Math.max(0, p.upvotes_count + delta) } : p
        )
      );
      return;
    }

    if (!me) return;
    const supabase = createClient();
    const hasUpvoted = myUpvotes.has(post.id);

    if (dir === 1 && !hasUpvoted) {
      await supabase.from("community_upvotes").insert({ post_id: post.id, user_id: me.id });
      await supabase
        .from("community_posts")
        .update({ upvotes_count: post.upvotes_count + 1 })
        .eq("id", post.id);
      if (post.author_id && post.author_id !== me.id) {
        const targetRole = post.profiles?.role || "candidate";
        await supabase.from("notifications").insert({
          user_id: post.author_id,
          title: `New Upvote: ${post.title.slice(0, 45)}`,
          body: `${me.full_name || me.username} upvoted your post in ${post.communities?.name || "Community"}.`,
          target_url: `${roleHomePath(targetRole)}/community`,
        });
      }
    } else if (hasUpvoted) {
      await supabase
        .from("community_upvotes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", me.id);
      await supabase
        .from("community_posts")
        .update({ upvotes_count: Math.max(0, post.upvotes_count - 1) })
        .eq("id", post.id);
    }

    await load();
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!me || !postCommunityId || !postTitle.trim()) return;
    setPosting(true);

    const supabase = createClient();
    await supabase.from("community_posts").insert({
      community_id: postCommunityId,
      author_id: me.id,
      title: postTitle.trim(),
      body: postBody.trim(),
      post_type: postType,
      link_url: postLink.trim(),
      tags: postTags,
    });

    if (me.role === "candidate") {
      await awardCreditsAndStreak(
        supabase,
        me.id,
        5,
        `Shared post in Community: ${postTitle.trim()}`,
        "community"
      );
      router.refresh();
    }

    setPostTitle("");
    setPostBody("");
    setPostLink("");
    setPostTags([]);
    setPosting(false);
    setComposerOpen(false);
    await load();
  };

  const handleAddComment = async (postId: string) => {
    if (!me || !commentDraft.trim()) return;
    if (postId.startsWith("starter-")) {
      const newC: CommentRow = {
        id: `local-${Date.now()}`,
        post_id: postId,
        body: commentDraft.trim(),
        created_at: new Date().toISOString(),
        profiles: {
          full_name: me.full_name || me.username,
          username: me.username,
          role: me.role,
        },
      };
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), newC],
      }));
      setCommentDraft("");
      return;
    }
    const supabase = createClient();
    await supabase.from("community_comments").insert({
      post_id: postId,
      author_id: me.id,
      body: commentDraft.trim(),
    });
    const targetPost = posts.find((p) => p.id === postId);
    if (targetPost && targetPost.author_id && targetPost.author_id !== me.id) {
      const targetRole = targetPost.profiles?.role || "candidate";
      await supabase.from("notifications").insert({
        user_id: targetPost.author_id,
        title: `New Comment on "${targetPost.title.slice(0, 40)}"`,
        body: `${me.full_name || me.username}: ${commentDraft.trim().slice(0, 80)}`,
        target_url: `${roleHomePath(targetRole)}/community`,
      });
    }
    setCommentDraft("");
    await load();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading Reddit-style community...</p>;
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredCommunities = communities
    .filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.name.replace(/^c\//, "").toLowerCase().startsWith(q) ||
        c.description.toLowerCase().includes(q)
    )
    .sort((a, b) => {
      if (!q) return 0;
      const aStarts = a.name.replace(/^c\//, "").toLowerCase().startsWith(q) ? 0 : 1;
      const bStarts = b.name.replace(/^c\//, "").toLowerCase().startsWith(q) ? 0 : 1;
      return aStarts - bStarts;
    });
  const activeCommunity = communities.find((c) => c.slug === selectedSlug) || null;

  const visiblePosts = posts
    .filter((p) => selectedSlug === "all" || p.communities?.slug === selectedSlug)
    .filter((p) => {
      if (feedFilter === "showcase") return p.post_type === "showcase";
      if (feedFilter === "question") return p.post_type === "question";
      if (feedFilter === "top") return (p.profiles?.credits ?? 0) >= 50 || p.upvotes_count >= 1;
      return true;
    })
    .filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.body.toLowerCase().includes(q) ||
        p.communities?.name.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q))
    )
    .sort((a, b) => {
      if (sortBy === "top") return b.upvotes_count - a.upvotes_count;
      if (sortBy === "new") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      // Hot = upvotes + comments weighted by recency
      const aScore = a.upvotes_count * 2 + (commentsByPost[a.id]?.length || 0);
      const bScore = b.upvotes_count * 2 + (commentsByPost[b.id]?.length || 0);
      return bScore - aScore || new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

  const myRankIdx = me ? leaderboard.findIndex((l) => l.id === me.id) : -1;

  return (
    <div className="space-y-4">
      {/* Reddit-Style Top Search & Create Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            title={sidebarOpen ? "Collapse communities sidebar" : "Expand communities sidebar"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FF4500]/15 font-mono text-[13px] font-bold text-[#FF4500]">
            c/
          </span>
          <div>
            <h1 className="text-[17px] font-semibold leading-tight">
              {activeCommunity ? activeCommunity.name : "SkillSync Community"}
            </h1>
            {activeCommunity && (
              <p className="text-[11px] text-[var(--text-muted)]">
                {activeCommunity.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchDropdownOpen(true)}
              onBlur={() => setTimeout(() => setSearchDropdownOpen(false), 150)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchHighlightIdx(0);
                setSearchDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (!searchDropdownOpen || filteredCommunities.length === 0) return;
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setSearchHighlightIdx((i) => Math.min(filteredCommunities.length - 1, i + 1));
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setSearchHighlightIdx((i) => Math.max(0, i - 1));
                } else if (e.key === "Enter" && q) {
                  e.preventDefault();
                  const chosen = filteredCommunities[searchHighlightIdx] || filteredCommunities[0];
                  if (chosen) {
                    selectCommunity(chosen.slug, chosen.id);
                    setSearchQuery("");
                    setSearchDropdownOpen(false);
                  }
                }
              }}
              placeholder="Search c/channels (↑↓ Enter)..."
              className="h-8 w-56 rounded-full border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 text-[12px] outline-none focus:border-[var(--accent)] sm:w-64"
            />
            {searchDropdownOpen && q && filteredCommunities.length > 0 && (
              <div className="absolute left-0 top-full z-40 mt-1.5 w-full overflow-hidden rounded-[10px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-1 shadow-xl">
                {filteredCommunities.slice(0, 6).map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      selectCommunity(c.slug, c.id);
                      setSearchQuery("");
                      setSearchDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left text-[12px] ${
                      idx === searchHighlightIdx
                        ? "bg-[var(--accent)]/15 text-[var(--text)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <span className="font-mono font-medium">{c.name}</span>
                    <span className="font-mono text-[10px] text-[var(--text-faint)]">↵</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> Create Post
          </button>
        </div>
      </div>

      {/* Reddit 3-Column Layout (Collapsible Left Sidebar) */}
      <div
        className={`grid gap-5 ${
          sidebarOpen ? "lg:grid-cols-[235px_1fr_300px]" : "lg:grid-cols-[1fr_300px]"
        }`}
      >
        {/* Left Navigation Rail */}
        {sidebarOpen && (
          <aside className="space-y-4 self-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3">
            <div className="space-y-0.5">
              <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                Feeds
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug("all");
                  setSortBy("hot");
                  setFeedFilter("all");
                }}
                className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium ${
                  selectedSlug === "all" && feedFilter === "all"
                    ? "bg-[var(--surface-hover)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Home Feed
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedSlug("all");
                  setSortBy("top");
                  setFeedFilter("top");
                }}
                className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium ${
                  feedFilter === "top"
                    ? "bg-[var(--surface-hover)] text-[var(--text)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" /> Popular &amp; Top Builders
              </button>
            </div>

            {/* Recent Visits */}
            {recentSlugs.length > 0 && (
              <div className="space-y-0.5 border-t border-[var(--border)] pt-3">
                <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                  Recent Visits
                </p>
                {recentSlugs.map((slug) => {
                  const c = communities.find((x) => x.slug === slug);
                  if (!c) return null;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectCommunity(c.slug, c.id)}
                      className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium transition ${
                        selectedSlug === c.slug
                          ? "bg-[var(--surface-hover)] text-[var(--text)]"
                          : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                      }`}
                    >
                      <Hash className="h-3 w-3 shrink-0 text-[#FF4500]" />
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Your Communities */}
            {joinedSlugs.length > 0 && (
              <div className="space-y-0.5 border-t border-[var(--border)] pt-3">
                <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                  Your Communities
                </p>
                {joinedSlugs.map((slug) => {
                  const c = communities.find((x) => x.slug === slug);
                  if (!c) return null;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => selectCommunity(c.slug, c.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium transition ${
                        selectedSlug === c.slug
                          ? "bg-[var(--surface-hover)] text-[var(--text)]"
                          : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Hash className="h-3 w-3 shrink-0 text-[#27A644]" />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="font-mono text-[9px] text-[#27A644]">Joined</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="space-y-0.5 border-t border-[var(--border)] pt-3">
              <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                All Communities
              </p>
              {filteredCommunities.map((c) => {
                const count = posts.filter((p) => p.communities?.slug === c.slug).length;
                const joined = joinedSlugs.includes(c.slug);
                return (
                  <div
                    key={c.id}
                    className={`flex items-center justify-between gap-1 rounded-[6px] px-2 py-1 transition ${
                      selectedSlug === c.slug
                        ? "bg-[var(--surface-hover)] text-[var(--text)]"
                        : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => selectCommunity(c.slug, c.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 py-0.5 text-left text-[12px] font-medium"
                    >
                      <Hash className="h-3.5 w-3.5 shrink-0 text-[#FF4500]" />
                      <span className="truncate">{c.name}</span>
                      {count > 0 && (
                        <span className="font-mono text-[10px] text-[var(--text-faint)]">
                          {count}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleJoinCommunity(c.slug)}
                      className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] ${
                        joined
                          ? "bg-[#27A644]/15 text-[#27A644]"
                          : "border border-[var(--border)] text-[var(--text-faint)] hover:text-[var(--text)]"
                      }`}
                    >
                      {joined ? "Joined" : "Join"}
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>
        )}

        {/* Center Reddit Feed */}
        <div className="space-y-3">
          {/* Sort & Flair Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="flex items-center gap-1">
              {(
                [
                  ["hot", "Hot"],
                  ["new", "New"],
                  ["top", "Top"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSortBy(id)}
                  className={`rounded-full px-3 py-1 text-[12px] font-medium transition ${
                    sortBy === id
                      ? "bg-[var(--surface-hover)] text-[var(--text)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1">
              {(
                [
                  ["all", "All"],
                  ["showcase", "Showcases"],
                  ["question", "Questions"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFeedFilter(id)}
                  className={`rounded-[6px] border px-2.5 py-0.5 font-mono text-[11px] transition ${
                    feedFilter === id
                      ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {visiblePosts.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
              No posts here yet. Click <strong>Create Post</strong> to start the discussion!
            </div>
          ) : (
            <div className="space-y-3">
              {visiblePosts.map((post) => {
                const upvoted = myUpvotes.has(post.id);
                const postComments = commentsByPost[post.id] || [];
                const isCommentsOpen = openCommentsPostId === post.id;
                const author = post.profiles;

                return (
                  <article
                    key={post.id}
                    className={`rounded-[12px] border bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)] ${
                      author?.role === "expert"
                        ? "border-[#D946EF]/45"
                        : author?.role === "recruiter"
                        ? "border-[#F59E0B]/45"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {/* Post Header Meta */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                      <span className="font-mono font-semibold text-[var(--text)]">
                        {post.communities?.name || "c/general"}
                      </span>
                      <span>•</span>
                      <span>Posted by</span>
                      {author &&
                        (author.role === "recruiter" ? (
                          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                            Hiring Partner
                          </span>
                        ) : (
                          <Link
                            href={`/u/${author.username}`}
                            target="_blank"
                            className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:underline"
                          >
                            <UserAvatar
                              avatarId={author.avatar_id}
                              name={author.full_name}
                              username={author.username}
                              sizeClass="h-5 w-5"
                              textClass="text-[8px]"
                            />
                            u/{author.username}
                          </Link>
                        ))}
                      {author && (
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                            author.role === "expert"
                              ? "border-[#D946EF]/40 bg-[#D946EF]/15 text-[#D946EF]"
                              : author.role === "recruiter"
                              ? "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]"
                              : "border-[var(--border)] bg-[var(--bg)]"
                          }`}
                        >
                          {roleLabel(author.role)}
                        </span>
                      )}
                      {author?.role === "candidate" && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#10B981]">
                          <Coins className="h-3 w-3" /> {author.credits ?? 0}
                        </span>
                      )}
                      <span>•</span>
                      <span>{timeAgo(post.created_at)}</span>
                      <span className="ml-auto rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] uppercase">
                        {post.post_type.replace("_", " ")}
                      </span>
                    </div>

                    {/* Title & Expandable Body */}
                    <h2 className="mt-2 text-[16px] font-semibold leading-snug">{post.title}</h2>
                    {post.body && <ExpandableText text={post.body} lines={3} className="mt-1.5" />}

                    {post.link_url && post.link_url.startsWith("data:image/") ? (
                      <div className="mt-2.5 overflow-hidden rounded-[8px] border border-[var(--border)] bg-[var(--bg)]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={post.link_url}
                          alt={post.title}
                          className="max-h-80 w-full object-contain"
                        />
                      </div>
                    ) : post.link_url ? (
                      <a
                        href={post.link_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] text-[var(--accent)] hover:border-[var(--accent)]"
                      >
                        {post.link_url} <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}

                    {(post.tags || []).length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {post.tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Reddit Pill Action Bar */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 pt-1 text-[12px]">
                      <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)]">
                        <button
                          type="button"
                          onClick={() => toggleVote(post, 1)}
                          aria-label="Upvote"
                          className={`rounded-l-full p-1.5 transition ${
                            upvoted ? "text-[#FF4500]" : "text-[var(--text-muted)] hover:text-[#FF4500]"
                          }`}
                        >
                          <ArrowBigUp className="h-4 w-4" />
                        </button>
                        <span className="px-1 font-mono text-[11px] font-semibold">
                          {post.upvotes_count}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleVote(post, -1)}
                          aria-label="Downvote"
                          className="rounded-r-full p-1.5 text-[var(--text-muted)] transition hover:text-[#5E6AD2]"
                        >
                          <ArrowBigDown className="h-4 w-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsPostId(isCommentsOpen ? null : post.id)
                        }
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        {postComments.length} Comments
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(window.location.href);
                          setCopiedPostId(post.id);
                          setTimeout(() => setCopiedPostId(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)]"
                      >
                        {copiedPostId === post.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#27A644]" /> Copied
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3 w-3" /> Share
                          </>
                        )}
                      </button>

                      {author && author.id !== me?.id && (
                        <Link
                          href={`/${currentRole}/messages`}
                          className="ml-auto inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[11px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                        >
                          {currentRole === "recruiter"
                            ? "Scout / Message"
                            : currentRole === "expert"
                            ? "Endorse / Message"
                            : "Message"}
                        </Link>
                      )}
                    </div>

                    {/* Nested Comments */}
                    {isCommentsOpen && (
                      <div className="mt-3 space-y-2.5 border-t border-[var(--border)] pt-3">
                        {postComments.map((c) => (
                          <div
                            key={c.id}
                            className="border-l-2 border-[var(--border-strong)] bg-[var(--bg)] py-2 pl-3 pr-2.5 text-[12px]"
                          >
                            <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                              <span className="font-medium text-[var(--text)]">
                                u/{c.profiles?.username || "user"}
                              </span>
                              <span className="font-mono text-[10px]">
                                {c.profiles ? roleLabel(c.profiles.role) : ""}
                              </span>
                              <span>• {timeAgo(c.created_at)}</span>
                            </div>
                            <p className="mt-1 text-[var(--text-secondary)]">{c.body}</p>
                          </div>
                        ))}

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            placeholder="Add a comment..."
                            className="h-8 flex-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none focus:border-[var(--accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddComment(post.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                          >
                            <Send className="h-3 w-3" /> Comment
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Rail: About Community + Live Leaderboard */}
        <aside className="space-y-4 self-start">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              About Community
            </p>
            <h2 className="mt-1 text-[14px] font-semibold">
              {activeCommunity ? activeCommunity.name : "All SkillSync Channels"}
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-[var(--text-muted)]">
              {activeCommunity
                ? activeCommunity.description
                : "Share project builds (+5 Credits), ask debugging questions, and connect directly with Expert Validators & Recruiters."}
            </p>
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-3 inline-flex h-8 w-full items-center justify-center rounded-full bg-[var(--btn-primary-bg)] text-[12px] font-medium text-[var(--btn-primary-fg)]"
            >
              Create Post
            </button>
          </div>

          <div className="space-y-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#F0BF00]" />
                <h2 className="text-[14px] font-semibold">Live Rankings</h2>
              </div>
              <span
                title={RANK_FORMULA_TOOLTIP}
                className="inline-flex cursor-help items-center text-[var(--text-faint)] hover:text-[var(--text)]"
              >
                <HelpCircle className="h-3.5 w-3.5" />
              </span>
            </div>

            {currentRole === "candidate" && myRankIdx >= 0 && (
              <div className="rounded-[8px] border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3 text-[12px]">
                <p className="font-medium">
                  Your Rank: <span className="font-mono font-semibold">#{myRankIdx + 1}</span>
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  {leaderboard[myRankIdx].rankScore} pts · {leaderboard[myRankIdx].credits} cr ·{" "}
                  {leaderboard[myRankIdx].streak_days}d streak
                </p>
              </div>
            )}

            <div className="divide-y divide-[var(--border)]">
              {leaderboard.slice(0, 12).map((entry, idx) => {
                const tier = getGlobalRankTier(entry.rankScore, entry.badgesCount);
                return (
                  <Link
                    key={entry.id}
                    href={`/u/${entry.username}`}
                    target="_blank"
                    className="flex items-center justify-between gap-2 py-2.5 transition hover:opacity-80"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="w-5 shrink-0 font-mono text-[12px] font-semibold text-[var(--text-muted)]">
                        #{idx + 1}
                      </span>
                      <UserAvatar
                        avatarId={entry.avatar_id}
                        name={entry.full_name}
                        username={entry.username}
                        sizeClass="h-7 w-7"
                        textClass="text-[10px]"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{entry.full_name}</p>
                        <p className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                          <span className={tier.color}>{tier.label}</span>
                          <span className="inline-flex items-center gap-0.5 text-[#27A644]">
                            <Award className="h-2.5 w-2.5" /> {entry.badgesCount}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[#F97316]">
                            <Flame className="h-2.5 w-2.5" /> {entry.streak_days}d
                          </span>
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[12px] font-semibold text-[#10B981]">
                      {entry.rankScore}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* Create Post Modal */}
      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-lg rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <h2 className="text-[16px] font-semibold">
                Create Community Post{" "}
                {currentRole === "candidate" && (
                  <span className="ml-1 font-mono text-[11px] text-[#10B981]">(+5 Credits)</span>
                )}
              </h2>
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Channel</label>
                  <select
                    value={postCommunityId}
                    onChange={(e) => setPostCommunityId(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                  >
                    {communities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Flair</label>
                  <select
                    value={postType}
                    onChange={(e) =>
                      setPostType(
                        e.target.value as "showcase" | "discussion" | "question" | "hiring_spotlight"
                      )
                    }
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                  >
                    <option value="showcase">Project Showcase</option>
                    <option value="discussion">Discussion</option>
                    <option value="question">Question / Help</option>
                    <option value="hiring_spotlight">Hiring / Spotlight</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Title</label>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder="e.g. Shipped my Figma Auto-Layout SaaS Kit — feedback welcome!"
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Body</label>
                <textarea
                  rows={3}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  placeholder="Share context, architecture notes, or questions..."
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">
                  Image Upload or Link (GitHub / Figma / Live URL)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={postLink.startsWith("data:image/") ? "Uploaded image attached" : postLink}
                    onChange={(e) => setPostLink(e.target.value)}
                    placeholder="https://... or upload an image"
                    className="h-9 min-w-0 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                  />
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]">
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== "string") return;
                          const img = new Image();
                          img.onload = () => {
                            const maxW = 1080;
                            const scale = Math.min(1, maxW / img.width);
                            const canvas = document.createElement("canvas");
                            canvas.width = Math.round(img.width * scale);
                            canvas.height = Math.round(img.height * scale);
                            const ctx = canvas.getContext("2d");
                            if (ctx) {
                              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                              setPostLink(canvas.toDataURL("image/jpeg", 0.82));
                            }
                          };
                          img.src = reader.result;
                        };
                        reader.readAsDataURL(f);
                      }}
                    />
                  </label>
                </div>
                {postLink.startsWith("data:image/") && (
                  <div className="mt-2 flex items-center gap-2 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={postLink} alt="Preview" className="h-14 w-20 rounded object-cover" />
                    <span className="flex-1 text-[11px] text-[#27A644]">Image ready to post</span>
                    <button
                      type="button"
                      onClick={() => setPostLink("")}
                      className="text-[11px] text-[#EB5757] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Tags</label>
                <TagPicker selected={postTags} onChange={setPostTags} />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-8 rounded-full border border-[var(--border)] px-3.5 text-[12px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="h-8 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {posting ? "Posting..." : "Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
