"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";
import { UserAvatar } from "@/components/user-avatar";
import { getGlobalRankTier } from "@/lib/ranks";
import {
  CandidateMatchInput,
  extractSkillsFromJD,
  scoreCandidateAgainstJD,
} from "@/lib/jd-matcher";

interface JobOption {
  id: string;
  title: string;
  company: string;
  description: string;
  required_tags: string[];
  hidden_tags?: string[];
  shortlist_limit?: number;
}

interface CandidateRow extends CandidateMatchInput {
  avatar_id: string;
}

export default function RecruiterJdMatcherPage() {
  const [jobs, setJobs] = useState<JobOption[]>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [jdText, setJdText] = useState("");
  const [manualSkills, setManualSkills] = useState<string[]>([]);
  const [shortlistCap, setShortlistCap] = useState(50);
  const [minMatchPct, setMinMatchPct] = useState(0);
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [{ data: jobRows }, { data: profs }, { data: badges }, { data: subs }, { data: opSubs }] =
        await Promise.all([
          supabase
            .from("jobs")
            .select("id, title, company, description, required_tags, hidden_tags, shortlist_limit")
            .eq("status", "open")
            .order("created_at", { ascending: false }),
          supabase
            .from("profiles")
            .select("id, full_name, username, bio, avatar_id, target_track, domain_tags, credits, streak_days")
            .eq("role", "candidate"),
          supabase.from("verified_badges").select("user_id, badge_name"),
          supabase.from("submissions").select("user_id, tags, explanation, status").eq("status", "approved"),
          supabase.from("open_project_submissions").select("user_id, tags, explanation"),
        ]);

      const badgeMap = new Map<string, string[]>();
      for (const b of (badges as { user_id: string; badge_name: string }[]) || []) {
        const arr = badgeMap.get(b.user_id) || [];
        arr.push(b.badge_name);
        badgeMap.set(b.user_id, arr);
      }

      const tagMap = new Map<string, string[]>();
      const textMap = new Map<string, string[]>();
      for (const s of [...((subs as { user_id: string; tags: string[]; explanation: string }[]) || []), ...((opSubs as { user_id: string; tags: string[]; explanation: string }[]) || [])]) {
        const tArr = tagMap.get(s.user_id) || [];
        tagMap.set(s.user_id, [...tArr, ...(s.tags || [])]);
        const xArr = textMap.get(s.user_id) || [];
        if (s.explanation) xArr.push(s.explanation);
        textMap.set(s.user_id, xArr);
      }

      const list: CandidateRow[] = ((profs as Record<string, unknown>[]) || []).map((p) => {
        const id = String(p.id);
        return {
          id,
          full_name: String(p.full_name || p.username || "Candidate"),
          username: String(p.username || "user"),
          bio: String(p.bio || ""),
          avatar_id: String(p.avatar_id || "avatar-1"),
          target_track: (p.target_track as string | null) || null,
          domain_tags: (p.domain_tags as string[]) || [],
          credits: Number(p.credits || 0),
          streak_days: Number(p.streak_days || 0),
          badges: badgeMap.get(id) || [],
          submissionTags: tagMap.get(id) || [],
          submissionTexts: textMap.get(id) || [],
        };
      });

      const jobList = (jobRows as JobOption[]) || [];
      setJobs(jobList);
      setCandidates(list);
      if (jobList[0]) {
        setSelectedJobId(jobList[0].id);
        setJdText(jobList[0].description);
        setManualSkills(
          Array.from(
            new Set([...(jobList[0].hidden_tags || []), ...(jobList[0].required_tags || [])])
          ).slice(0, 15)
        );
        setShortlistCap(jobList[0].shortlist_limit || 50);
      }
      setLoading(false);
    };
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const loadFromJob = (jobId: string) => {
    setSelectedJobId(jobId);
    const j = jobs.find((x) => x.id === jobId);
    if (!j) return;
    setJdText(j.description);
    setManualSkills(
      Array.from(new Set([...(j.hidden_tags || []), ...(j.required_tags || [])])).slice(0, 15)
    );
    setShortlistCap(j.shortlist_limit || 50);
    setStatusMsg(null);
  };

  const { detectedSkills } = useMemo(
    () => extractSkillsFromJD(jdText, manualSkills),
    [jdText, manualSkills]
  );

  const rankedCandidates = useMemo(() => {
    const targets = Array.from(new Set([...manualSkills, ...detectedSkills]));
    return candidates
      .map((c) => {
        const res = scoreCandidateAgainstJD(c, jdText, targets);
        const rankScore = c.badges.length * 100 + c.credits + c.streak_days * 15;
        const tier = getGlobalRankTier(rankScore, c.badges.length);
        return { candidate: c, ...res, rankScore, tier };
      })
      .filter((r) => r.matchPct >= minMatchPct)
      .sort((a, b) => b.matchPct - a.matchPct || b.rankScore - a.rankScore)
      .slice(0, shortlistCap);
  }, [candidates, jdText, manualSkills, detectedSkills, minMatchPct, shortlistCap]);

  const handleShortlistCandidate = async (candidateId: string, matchPct: number) => {
    if (!selectedJobId) {
      setStatusMsg("Select a target Job above to shortlist directly into its Kanban pipeline.");
      return;
    }
    const supabase = createClient();
    const { data: existing } = await supabase
      .from("applications")
      .select("id")
      .eq("job_id", selectedJobId)
      .eq("candidate_id", candidateId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("applications")
        .update({ stage: "shortlisted", match_score: matchPct })
        .eq("id", existing.id);
    } else {
      await supabase.from("applications").insert({
        job_id: selectedJobId,
        candidate_id: candidateId,
        stage: "shortlisted",
        match_score: matchPct,
      });
    }

    const job = jobs.find((j) => j.id === selectedJobId);
    await supabase.from("notifications").insert({
      user_id: candidateId,
      title: `Shortlisted: ${job?.title || "Open Role"}`,
      body: `Your verified skills matched ${matchPct}% for ${job?.company || "a hiring team"}.`,
      target_url: "/candidate/jobs",
    });

    setShortlistedIds((prev) => new Set(prev).add(candidateId));
    setStatusMsg("Candidate shortlisted into Kanban pipeline and notified!");
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading JD Matcher...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            JD Matcher &amp; Candidate Sorter
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Paste any Job Description and add custom/new tech tags manually (max 15). Our tokenizer ranks candidates by verified badges, project proof, and skill overlap.
          </p>
        </div>
        <Link
          href="/recruiter/pipeline"
          className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
        >
          Open Kanban Pipeline →
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Left: JD Input & Manual Skills */}
        <div className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Load From Open Job (Optional)
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => loadFromJob(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            >
              <option value="">Custom JD (Ad-hoc Search)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} — {j.company}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Job Description (Auto-Tokenized)
            </label>
            <textarea
              rows={7}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste your full job description here (responsibilities, stack, tools, domain)..."
              className="w-full rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[12px] leading-relaxed outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--text-secondary)]">
                <span>Custom Skills (Max 15)</span>
                <span
                  title="Custom skills added here can be viewed only by you and are used by our matching engine to rank candidates."
                  className="inline-flex cursor-help text-[var(--text-faint)] hover:text-[var(--text)]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                </span>
              </label>
              <span className="font-mono text-[10px] text-[var(--text-faint)]">
                {manualSkills.length}/15
              </span>
            </div>
            <TagPicker
              selected={manualSkills}
              onChange={(next) => setManualSkills(next.slice(0, 15))}
              placeholder="Type any new tech & press Enter..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border)] pt-3">
            <div>
              <label className="mb-1 flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)]">
                <SlidersHorizontal className="h-3 w-3" /> Max Candidates Shown
              </label>
              <input
                type="number"
                min={5}
                max={500}
                value={shortlistCap}
                onChange={(e) => setShortlistCap(Math.max(1, Number(e.target.value) || 50))}
                className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-muted)]">
                Min Match %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={minMatchPct}
                onChange={(e) => setMinMatchPct(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
                className="h-8 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 font-mono text-[12px] outline-none"
              />
            </div>
          </div>

          {/* Extracted Tokens Preview */}
          <div className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
            <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--accent)]">
              <Sparkles className="h-3 w-3" /> Extracted Skills ({detectedSkills.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {detectedSkills.length === 0 ? (
                <span className="text-[11px] text-[var(--text-faint)]">
                  Paste a JD or add skills above to extract tokens.
                </span>
              ) : (
                detectedSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-secondary)]"
                  >
                    {s}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right: Sorted Candidates */}
        <div className="space-y-3 lg:col-span-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">
              Ranked Candidates ({rankedCandidates.length} shown · Top {shortlistCap})
            </h2>
            {statusMsg && (
              <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#27A644]">
                <CheckCircle2 className="h-3.5 w-3.5" /> {statusMsg}
              </span>
            )}
          </div>

          {rankedCandidates.length === 0 ? (
            <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
              No candidates meet the current match threshold. Lower Min Match % or broaden the JD.
            </div>
          ) : (
            <div className="space-y-2.5">
              {rankedCandidates.map((r, idx) => {
                const isShortlisted = shortlistedIds.has(r.candidate.id);
                return (
                  <div
                    key={r.candidate.id}
                    className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[12px] font-semibold text-[var(--text-faint)]">
                          #{idx + 1}
                        </span>
                        <UserAvatar
                          avatarId={r.candidate.avatar_id}
                          name={r.candidate.full_name}
                          username={r.candidate.username}
                          sizeClass="h-9 w-9"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-semibold">
                              {r.candidate.full_name}
                            </span>
                            <span
                              style={{ color: r.tier.color, borderColor: `${r.tier.color}55` }}
                              className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                            >
                              {r.tier.label}
                            </span>
                          </div>
                          <p className="font-mono text-[11px] text-[var(--text-muted)]">
                            @{r.candidate.username} · {r.candidate.badges.length} Badges ·{" "}
                            {r.candidate.target_track || "General"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[12px] font-semibold ${
                            r.matchPct >= 70
                              ? "bg-[#27A644]/15 text-[#27A644]"
                              : r.matchPct >= 40
                              ? "bg-[#F0BF00]/15 text-[#F0BF00]"
                              : "bg-[var(--bg)] text-[var(--text-muted)]"
                          }`}
                        >
                          {r.matchPct}% match
                        </span>
                        <Link
                          href={`/u/${r.candidate.username}`}
                          target="_blank"
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[11px] hover:bg-[var(--surface-hover)]"
                        >
                          Profile <ExternalLink className="h-3 w-3" />
                        </Link>
                        {selectedJobId && (
                          <button
                            type="button"
                            disabled={isShortlisted}
                            onClick={() => handleShortlistCandidate(r.candidate.id, r.matchPct)}
                            className={`inline-flex h-8 items-center gap-1 rounded-[6px] px-3 text-[11px] font-medium ${
                              isShortlisted
                                ? "bg-[#27A644]/15 text-[#27A644]"
                                : "bg-[#F59E0B] text-black hover:opacity-90"
                            }`}
                          >
                            <UserCheck className="h-3.5 w-3.5" />
                            {isShortlisted ? "Shortlisted" : "Shortlist"}
                          </button>
                        )}
                      </div>
                    </div>

                    {r.matchedSkills.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1">
                        {r.matchedSkills.map((ms) => (
                          <span
                            key={ms}
                            className="rounded-[5px] border border-[#27A644]/35 bg-[#27A644]/10 px-2 py-0.5 font-mono text-[10px] text-[#27A644]"
                          >
                            ✓ {ms}
                          </span>
                        ))}
                        {r.missingSkills.slice(0, 4).map((miss) => (
                          <span
                            key={miss}
                            className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-faint)]"
                          >
                            {miss}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
