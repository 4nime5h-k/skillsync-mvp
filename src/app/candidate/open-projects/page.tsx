"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Coins, ExternalLink, Layers, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import { OpenProject } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";

interface OpenSub {
  id: string;
  project_id: string;
  submission_url: string;
  explanation: string;
  status: string;
  credits_awarded: number;
}

export default function OpenProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<OpenProject[]>([]);
  const [submissions, setSubmissions] = useState<OpenSub[]>([]);
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [selectedProject, setSelectedProject] = useState<OpenProject | null>(null);
  const [subUrl, setSubUrl] = useState("");
  const [explanation, setExplanation] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: projs }, { data: subs }] = await Promise.all([
      supabase.from("open_projects").select("*").order("title"),
      user
        ? supabase.from("open_project_submissions").select("*").eq("user_id", user.id)
        : Promise.resolve({ data: [] }),
    ]);

    setProjects((projs as OpenProject[]) || []);
    setSubmissions((subs as OpenSub[]) || []);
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
    setTags(p.tags || []);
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

    const alreadySubmitted = submissions.some((s) => s.project_id === selectedProject.id);

    const { error } = await supabase.from("open_project_submissions").upsert(
      {
        user_id: user.id,
        project_id: selectedProject.id,
        submission_url: subUrl.trim(),
        explanation: explanation.trim(),
        tags,
        status: "submitted",
        credits_awarded: selectedProject.credits_reward,
      },
      { onConflict: "user_id,project_id" }
    );

    if (error) {
      setFeedback(error.message);
      setSaving(false);
      return;
    }

    if (!alreadySubmitted) {
      await awardCreditsAndStreak(
        supabase,
        user.id,
        selectedProject.credits_reward,
        `Completed Open Project: ${selectedProject.title}`,
        "open_project"
      );
      router.refresh();
    }

    setSaving(false);
    setSelectedProject(null);
    await load();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading open projects...</p>;
  }

  const allTags = Array.from(new Set(projects.flatMap((p) => p.tags || []))).sort();

  const visible = projects.filter((p) => {
    const normalizedLevel = p.level === "advanced" ? "advanced" : "basic";
    const levelOk = levelFilter === "all" || normalizedLevel === levelFilter;
    const tagOk = selectedTag === "All" || (p.tags || []).includes(selectedTag);
    return levelOk && tagOk;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Open Projects ({projects.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Pick any standalone build challenge on your own, follow the expected build flow (e.g. Next.js + Supabase + Vercel), and earn SkillSync Credits.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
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

      {/* Interest Tags Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 font-mono text-[11px] text-[var(--text-faint)]">Sort by interest:</span>
        {["All", ...allTags].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setSelectedTag(t)}
            className={`rounded-[5px] border px-2 py-0.5 font-mono text-[11px] transition ${
              selectedTag === t
                ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => {
          const sub = submissions.find((s) => s.project_id === p.id);
          return (
            <div
              key={p.id}
              className={`flex flex-col justify-between rounded-[12px] border bg-[var(--surface)] p-5 ${
                p.is_expert_designed
                  ? "border-[#D946EF]/50"
                  : p.is_recruiter_designed
                  ? "border-[#F59E0B]/50"
                  : "border-[var(--border)]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                        p.level === "advanced"
                          ? "border-[#D946EF]/40 bg-[#D946EF]/10 text-[#D946EF]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                      }`}
                    >
                      {p.level === "advanced" ? "Advanced" : "Basic"}
                    </span>
                    {p.is_expert_designed && (
                      <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2 py-0.5 text-[10px] font-medium text-[#D946EF]">
                        Designed by Expert Validator
                      </span>
                    )}
                    {p.is_recruiter_designed && (
                      <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                        Sponsored by Recruiter
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
                    <Coins className="h-3 w-3" /> +{p.credits_reward} Credits
                  </span>
                </div>
                <h2 className="mt-3 text-[15px] font-semibold">{p.title}</h2>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--text-muted)]">
                  {p.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {(p.tags || []).map((t) => (
                    <span
                      key={t}
                      className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                {sub ? (
                  <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#27A644]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Submitted (+{sub.credits_awarded} cr)
                  </span>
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
            </div>
          );
        })}
      </div>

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

              <div>
                <label className="mb-1 block text-[12px] font-medium">
                  What did you build &amp; how does it work?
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
                <label className="mb-1.5 block text-[12px] font-medium">Skills Used</label>
                <TagPicker selected={tags} onChange={setTags} />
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
