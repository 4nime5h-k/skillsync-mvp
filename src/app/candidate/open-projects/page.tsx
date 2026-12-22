"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Clock, ExternalLink, Layers, Sparkles, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OpenProject } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { OpenProjectCard } from "@/components/open-project-card";
import { SearchInput } from "@/components/search-input";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";

interface OpenSub {
  id: string;
  project_id: string;
  submission_url: string;
  explanation: string;
  status: string;
  credits_awarded: number;
}

export default function OpenProjectsPage() {
  const [projects, setProjects] = useState<OpenProject[]>([]);
  const [submissions, setSubmissions] = useState<OpenSub[]>([]);
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [originFilter, setOriginFilter] = useState<"all" | "recruiter" | "expert">("all");
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [selectedProject, setSelectedProject] = useState<OpenProject | null>(null);
  const [subUrl, setSubUrl] = useState("");
  const [explanation, setExplanation] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [templateAnswers, setTemplateAnswers] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [myDomain, setMyDomain] = useState<string | null>(null);
  const [myDomainTags, setMyDomainTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: projs }, { data: subs }, { data: prof }] = await Promise.all([
      supabase
        .from("open_projects")
        .select(
          "id, author_id, is_expert_designed, is_recruiter_designed, is_hackathon, hire_reward, shortlist_limit, title, slug, track, level, description, build_guide, submission_template, tags, credits_reward, resource_url"
        )
        .order("title"),
      user
        ? supabase.from("open_project_submissions").select("*").eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
      user
        ? supabase.from("profiles").select("target_track, domain_tags").eq("id", user.id).single()
        : Promise.resolve({ data: null }),
    ]);

    setProjects((projs as OpenProject[]) || []);
    setSubmissions((subs as OpenSub[]) || []);
    setMyDomain((prof?.target_track as string | null) || null);
    setMyDomainTags((prof?.domain_tags as string[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openDrawer = (p: OpenProject) => {
    const existing = submissions.find((s) => s.project_id === p.id);
    setSelectedProject(p);
    setSubUrl(existing?.submission_url || "");
    setExplanation(existing?.explanation || "");
    setTags((p.tags || []).slice(0, 10));
    setTemplateAnswers({});
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSaving(true);
    setFeedback(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    // Blind algorithmic scoring against recruiter hidden tags & project output
    let matchScore = 0;
    let matchedTokens: string[] = [];
    try {
      const scoreRes = await fetch("/api/score-submission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "open_project",
          targetId: selectedProject.id,
          candidateTags: tags.slice(0, 10),
          explanation: explanation.trim(),
          templateAnswers,
        }),
      });
      if (scoreRes.ok) {
        const parsed = (await scoreRes.json()) as {
          matchScore?: number;
          matchedTokens?: string[];
        };
        matchScore = parsed.matchScore || 0;
        matchedTokens = parsed.matchedTokens || [];
      }
    } catch {
      // Fallback to 0 if offline
    }

    const { error } = await supabase.from("open_project_submissions").upsert(
      {
        user_id: user.id,
        project_id: selectedProject.id,
        submission_url: subUrl.trim(),
        explanation: explanation.trim(),
        tags: tags.slice(0, 10),
        template_answers: templateAnswers,
        match_score: matchScore,
        matched_tokens: matchedTokens,
        recruiter_stage: "filtered",
        status: "in_review",
        credits_awarded: 0,
      },
      { onConflict: "user_id,project_id" }
    );

    if (error) {
      setFeedback(error.message);
      setSaving(false);
      return;
    }

    setBannerMsg(
      `"${selectedProject.title}" submitted! Credits (+${selectedProject.credits_reward}) will be awarded after Expert Validator verification.`
    );
    setSaving(false);
    setSelectedProject(null);
    await load();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading open projects...</p>;
  }

  const allTags = Array.from(new Set(projects.flatMap((p) => p.tags || []))).sort();

  const domainLower = (myDomain || "").toLowerCase();
  const domainTagSet = new Set(myDomainTags.map((t) => t.toLowerCase()));
  const projectRelevance = (p: OpenProject) => {
    let score = 0;
    if (domainLower && (p.track || "").toLowerCase().includes(domainLower)) score += 3;
    for (const t of p.tags || []) {
      if (domainTagSet.has(t.toLowerCase())) score += 1;
    }
    return score;
  };

  const visible = projects
    .filter((p) => {
      const normalizedLevel = p.level === "advanced" ? "advanced" : "basic";
      const levelOk = levelFilter === "all" || normalizedLevel === levelFilter;
      const originOk =
        originFilter === "all" ||
        (originFilter === "recruiter" && Boolean(p.is_recruiter_designed)) ||
        (originFilter === "expert" && Boolean(p.is_expert_designed));
      const tagOk = selectedTag === "All" || (p.tags || []).includes(selectedTag);
      const q = searchQuery.trim().toLowerCase();
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.tags || []).some((t) => t.toLowerCase().includes(q));
      return levelOk && originOk && tagOk && searchOk;
    })
    .sort((a, b) => projectRelevance(b) - projectRelevance(a));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
              Open Projects ({projects.length})
            </h1>
            {myDomain && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2.5 py-0.5 font-mono text-[10px] text-[var(--accent)]">
                <Sparkles className="h-2.5 w-2.5" /> Tailored for {myDomain}
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Pick any standalone build challenge on your own, follow the expected build flow, and earn SkillSync Credits after verification.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search projects or tags..."
            inputClassName="h-8 w-52"
          />
          <div className="flex items-center gap-1">
            {(
              [
                ["all", "All Sources"],
                ["recruiter", "Recruiter Published"],
                ["expert", "Expert Designed"],
              ] as const
            ).map(([orig, label]) => (
              <button
                key={orig}
                type="button"
                onClick={() => setOriginFilter(orig)}
                className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                  originFilter === orig
                    ? orig === "recruiter"
                      ? "border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]"
                      : orig === "expert"
                      ? "border-[#D946EF] bg-[#D946EF]/15 text-[#D946EF]"
                      : "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1">
            {[
              ["all", "All Levels"],
              ["basic", "Basic"],
              ["advanced", "Advanced"],
            ].map(([lvl, label]) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                  levelFilter === lvl
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interest Tags Filter Bar */}
      {bannerMsg && (
        <div className="flex items-center justify-between gap-2 rounded-[8px] border border-[#27A644]/35 bg-[#27A644]/10 px-4 py-2.5 text-[12px] text-[#27A644]">
          <span>{bannerMsg}</span>
          <button type="button" onClick={() => setBannerMsg(null)} className="opacity-70 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[11px] text-[var(--text-faint)]">Sort by interest:</span>
        <CollapsibleTagRow
          tags={["All", ...allTags]}
          initialCount={7}
          selectedTag={selectedTag}
          onSelect={setSelectedTag}
        />
      </div>

      <CollapsibleListSection
        items={visible}
        limit={6}
        renderItems={(items) => (
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => {
              const sub = submissions.find((s) => s.project_id === p.id);
              return (
                <OpenProjectCard
                  key={p.id}
                  project={p}
                  footer={
                    <div className="flex items-center justify-between gap-2">
                      {sub ? (
                        sub.status === "approved" ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#27A644]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verified (+{sub.credits_awarded} cr)
                          </span>
                        ) : sub.status === "rejected" ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#EB5757]">
                            Needs Revision
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#F59E0B]">
                            <Clock className="h-3.5 w-3.5" /> Pending Verification
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--text-faint)]">
                          <Layers className="h-3 w-3" /> Self-selected
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => openDrawer(p)}
                        className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                      >
                        {sub ? "Update" : "Build & Claim"}
                      </button>
                    </div>
                  }
                />
              );
            })}
          </div>
        )}
      />

      {/* Submission Slide-Over Drawer */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[480px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="text-[17px] font-semibold">{selectedProject.title}</h2>
                <p className="mt-0.5 font-mono text-[11px] text-[#10B981]">
                  Reward: +{selectedProject.credits_reward} Credits
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {selectedProject.is_hackathon && (
                <div className="rounded-[8px] border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-3 text-[12px] text-[#F59E0B]">
                  <strong>Recruiter Hiring Challenge</strong>
                  {selectedProject.hire_reward ? ` · ${selectedProject.hire_reward}` : ""}
                </div>
              )}

              <p className="text-[13px] text-[var(--text-muted)]">{selectedProject.description}</p>

              {/* Expected Build Flow */}
              <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Expected Build Flow
                  </p>
                  {selectedProject.resource_url && (
                    <a
                      href={selectedProject.resource_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline"
                    >
                      Reference Docs <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {selectedProject.build_guide && selectedProject.build_guide.length > 0 ? (
                  <ol className="mt-2.5 space-y-1.5 text-[12px] text-[var(--text-secondary)]">
                    {selectedProject.build_guide.map((step, i) => (
                      <li key={i} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-[12px] text-[var(--text-muted)]">
                    Build the project cleanly, push your code to GitHub, deploy live if applicable (e.g. Vercel / Supabase), and explain your architecture below.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">
                  Project Repo / Live URL
                </label>
                <div className="relative">
                  <input
                    type="url"
                    required
                    value={subUrl}
                    onChange={(e) => setSubUrl(e.target.value)}
                    placeholder="https://github.com/username/project"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 pr-8 text-[13px] outline-none"
                  />
                  <ExternalLink className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
                </div>
              </div>

              {/* Custom Submission Template Fields (if provided) */}
              {selectedProject.submission_template &&
                selectedProject.submission_template.length > 0 && (
                  <div className="space-y-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4">
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                      Required Submission Template
                    </p>
                    {selectedProject.submission_template.map((promptLabel) => (
                      <div key={promptLabel}>
                        <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                          {promptLabel}
                        </label>
                        <textarea
                          rows={2}
                          required
                          value={templateAnswers[promptLabel] || ""}
                          onChange={(e) =>
                            setTemplateAnswers((prev) => ({
                              ...prev,
                              [promptLabel]: e.target.value,
                            }))
                          }
                          placeholder={`Explain ${promptLabel.toLowerCase()}...`}
                          className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[12px] outline-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

              <div>
                <label className="mb-1 block text-[12px] font-medium">
                  Overall Summary &amp; Architecture Notes
                </label>
                <textarea
                  rows={4}
                  required
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Describe architecture, edge cases handled, and key tradeoffs..."
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-[12px] font-medium">Skills Used (Max 10)</label>
                  <span className="font-mono text-[10px] text-[var(--text-faint)]">
                    {tags.length}/10
                  </span>
                </div>
                <TagPicker
                  selected={tags}
                  onChange={(next) => setTags(next.slice(0, 10))}
                />
              </div>

              {feedback && (
                <p className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-2.5 text-[12px] text-[#EB5757]">
                  {feedback}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Submitting..." : "Submit & Claim Credits"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
