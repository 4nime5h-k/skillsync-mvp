"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowBigUp,
  Award,
  Coins,
  ExternalLink,
  Flame,
  Hash,
  MessageSquare,
  Plus,
  Search,
  Send,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { Profile, UserRole, roleLabel } from "@/lib/types";
import { TagPicker } from "./tag-picker";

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

export function CommunityHub({ currentRole }: { currentRole: UserRole }) {
  const router = useRouter();
  const [me, setMe] = useState<Profile | null>(null);
  const [communities, setCommunities] = useState<CommunityRow[]>([]);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommentRow[]>>({});
  const [myUpvotes, setMyUpvotes] = useState<Set<string>>(new Set());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [feedFilter, setFeedFilter] = useState<"all" | "showcase" | "question" | "top">("all");
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState("");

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
        .select("*, communities(slug, name), profiles:author_id(id, full_name, username, role, credits, streak_days)")
        .order("created_at", { ascending: false })
        .limit(60),
      supabase
        .from("community_comments")
        .select("id, post_id, body, created_at, profiles:author_id(full_name, username, role)")
        .order("created_at", { ascending: true }),
      user
        ? supabase.from("community_upvotes").select("post_id").eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      supabase
        .from("profiles")
        .select("id, full_name, username, credits, streak_days, settings_json")
        .eq("role", "candidate"),
      supabase.from("verified_badges").select("user_id"),
    ]);

    setMe((myProf as Profile) || null);
    const comms = (commRows as CommunityRow[]) || [];
    setCommunities(comms);
    if (comms.length > 0 && !postCommunityId) {
      setPostCommunityId(comms[0].id);
    }

    setPosts((postRows as PostRow[]) || []);

    const grouped: Record<string, CommentRow[]> = {};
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
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleUpvote = async (post: PostRow) => {
    if (!me) return;
    const supabase = createClient();
    const hasUpvoted = myUpvotes.has(post.id);
    const nextCount = Math.max(0, post.upvotes_count + (hasUpvoted ? -1 : 1));

    if (hasUpvoted) {
      await supabase
        .from("community_upvotes")
        .delete()
        .eq("post_id", post.id)
        .eq("user_id", me.id);
    } else {
      await supabase.from("community_upvotes").insert({ post_id: post.id, user_id: me.id });
    }

    await supabase
      .from("community_posts")
      .update({ upvotes_count: nextCount })
      .eq("id", post.id);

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
    const supabase = createClient();
    await supabase.from("community_comments").insert({
      post_id: postId,
      author_id: me.id,
      body: commentDraft.trim(),
    });
    setCommentDraft("");
    await load();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading community...</p>;
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredCommunities = communities.filter(
    (c) => !q || c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
  );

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
    );

  const roleBannerText =
    currentRole === "candidate"
      ? "Network with peers in domain channels (c/uiux, c/frontend, c/cybersecurity), share builds for +5 Credits, and climb the Leaderboard."
      : currentRole === "expert"
      ? "Spot top builders in domain communities, review their showcases, and message standout candidates directly."
      : "Discover high-ranking, verified builders in real time. Filter top talent by domain channel and message them directly.";

  const myRankIdx = me ? leaderboard.findIndex((l) => l.id === me.id) : -1;

  return (
    <div className="space-y-5">
      {/* Header + Search */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Community</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">{roleBannerText}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search c/communities or posts..."
              className="h-8 w-56 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[12px] outline-none focus:border-[var(--accent)] sm:w-64"
            />
          </div>
          <button
            type="button"
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> Create Post
          </button>
        </div>
      </div>

      {/* 3-Column Reddit Layout */}
      <div className="grid gap-5 lg:grid-cols-[220px_1fr_290px]">
        {/* Left: Communities Directory */}
        <aside className="space-y-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-3 self-start">
          <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
            Channels
          </p>
          <button
            type="button"
            onClick={() => setSelectedSlug("all")}
            className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium transition ${
              selectedSlug === "all"
                ? "bg-[var(--surface-hover)] text-[var(--text)]"
                : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> All Communities
          </button>
          {filteredCommunities.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelectedSlug(c.slug);
                setPostCommunityId(c.id);
              }}
              className={`flex w-full items-center gap-2 rounded-[6px] px-2.5 py-1.5 text-left text-[12px] font-medium transition ${
                selectedSlug === c.slug
                  ? "bg-[var(--surface-hover)] text-[var(--text)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              <Hash className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="truncate">{c.name}</span>
            </button>
          ))}
        </aside>

        {/* Center: Feed */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["all", "All Posts"],
                ["showcase", "Showcases"],
                ["question", "Questions"],
                ["top", "Top Ranked Builders"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFeedFilter(id)}
                className={`rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition ${
                  feedFilter === id
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {visiblePosts.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
              No posts in this channel yet. Be the first to share a build or start a discussion!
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
                    className={`flex gap-3 rounded-[12px] border bg-[var(--surface)] p-4 ${
                      author?.role === "expert"
                        ? "border-[#D946EF]/45"
                        : author?.role === "recruiter"
                        ? "border-[#F59E0B]/45"
                        : "border-[var(--border)]"
                    }`}
                  >
                    {/* Upvote Column */}
                    <div className="flex flex-col items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => toggleUpvote(post)}
                        aria-label="Upvote post"
                        className={`rounded-[6px] p-1 transition ${
                          upvoted
                            ? "bg-[var(--accent)]/15 text-[var(--accent)]"
                            : "text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
                        }`}
                      >
                        <ArrowBigUp className="h-5 w-5" />
                      </button>
                      <span className="font-mono text-[12px] font-semibold">
                        {post.upvotes_count}
                      </span>
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="font-mono font-semibold text-[var(--accent)]">
                          {post.communities?.name || "c/general"}
                        </span>
                        <span>·</span>
                        {author && (
                          <Link
                            href={`/u/${author.username}`}
                            target="_blank"
                            className="font-medium text-[var(--text)] hover:underline"
                          >
                            {author.full_name || author.username}
                          </Link>
                        )}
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
                        <span className="rounded-[4px] border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] uppercase">
                          {post.post_type.replace("_", " ")}
                        </span>
                      </div>

                      <h2 className="mt-1.5 text-[15px] font-semibold">{post.title}</h2>
                      {post.body && (
                        <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">
                          {post.body}
                        </p>
                      )}

                      {post.link_url && (
                        <a
                          href={post.link_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
                        >
                          {post.link_url} <ExternalLink className="h-3 w-3" />
                        </a>
                      )}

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

                      {/* Post Footer Actions */}
                      <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-[var(--border)] pt-2.5 text-[12px] text-[var(--text-muted)]">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCommentsPostId(isCommentsOpen ? null : post.id)
                          }
                          className="inline-flex items-center gap-1 hover:text-[var(--text)]"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {postComments.length} Comments
                        </button>

                        {author && author.id !== me?.id && (
                          <Link
                            href={`/${currentRole}/messages`}
                            className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                          >
                            {currentRole === "recruiter"
                              ? "Scout / Message"
                              : currentRole === "expert"
                              ? "Endorse / Message"
                              : "Network / Message"}
                          </Link>
                        )}
                      </div>

                      {/* Expandable Comments */}
                      {isCommentsOpen && (
                        <div className="mt-3 space-y-2.5 border-t border-[var(--border)] pt-3">
                          {postComments.map((c) => (
                            <div
                              key={c.id}
                              className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[12px]"
                            >
                              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                                <span className="font-medium text-[var(--text)]">
                                  {c.profiles?.full_name || c.profiles?.username}
                                </span>
                                <span className="font-mono text-[10px]">
                                  {c.profiles ? roleLabel(c.profiles.role) : ""}
                                </span>
                              </div>
                              <p className="mt-1 text-[var(--text-secondary)]">{c.body}</p>
                            </div>
                          ))}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={commentDraft}
                              onChange={(e) => setCommentDraft(e.target.value)}
                              placeholder="Write a comment..."
                              className="h-8 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddComment(post.id)}
                              className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                            >
                              <Send className="h-3 w-3" /> Reply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Live Rankings Leaderboard */}
        <aside className="space-y-4 self-start rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#F0BF00]" />
              <h2 className="text-[14px] font-semibold">Live Rankings</h2>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-faint)]">
              Badges + Credits + Streak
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
              const tier = getRankTier(entry.rankScore);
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
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{entry.full_name}</p>
                      <p className="flex items-center gap-2 font-mono text-[10px] text-[var(--text-muted)]">
                        <span className={tier.cls}>{tier.label}</span>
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
                  <label className="mb-1 block text-[12px] font-medium">Post Type</label>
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
                <label className="mb-1 block text-[12px] font-medium">Details</label>
                <textarea
                  rows={3}
                  value={postBody}
                  onChange={(e) => setPostBody(e.target.value)}
                  placeholder="Share context, architecture notes, or questions..."
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Link (GitHub / Figma / Live URL)</label>
                <input
                  type="url"
                  value={postLink}
                  onChange={(e) => setPostLink(e.target.value)}
                  placeholder="https://..."
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Tags</label>
                <TagPicker selected={postTags} onChange={setPostTags} />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting}
                  className="h-8 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {posting ? "Posting..." : "Publish Post"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
