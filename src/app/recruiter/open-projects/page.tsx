"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OpenProject, TRACK_OPTIONS } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { OpenProjectCard } from "@/components/open-project-card";
import { SearchInput } from "@/components/search-input";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";

export default function RecruiterOpenProjectsPage() {
  const [projects, setProjects] = useState<OpenProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [level, setLevel] = useState<"basic" | "advanced">("advanced");
  const [creditsReward, setCreditsReward] = useState(120);
  const [description, setDescription] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [buildGuideText, setBuildGuideText] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("open_projects")
      .select("*")
      .eq("is_recruiter_designed", true)
      .order("title");
    setProjects((data as OpenProject[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const openEdit = (p: OpenProject) => {
    setEditingId(p.id);
    setTitle(p.title);
    setTrack(p.track);
    setLevel(p.level === "advanced" ? "advanced" : "basic");
    setCreditsReward(p.credits_reward);
    setDescription(p.description);
    setResourceUrl(p.resource_url || "");
    setBuildGuideText((p.build_guide || []).join("\n"));
    setTags(p.tags || []);
    setDrawerOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setSaving(true);
    const supabase = createClient();
    const buildGuide = buildGuideText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    await supabase
      .from("open_projects")
      .update({
        title: title.trim(),
        track,
        level,
        credits_reward: Number(creditsReward) || 100,
        description: description.trim(),
        resource_url: resourceUrl.trim() || null,
        build_guide: buildGuide,
        tags,
      })
      .eq("id", editingId);

    setSaving(false);
    setDrawerOpen(false);
    await load();
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    await supabase.from("open_projects").delete().eq("id", id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading open challenges...</p>;
  }

  const allTags = Array.from(new Set(projects.flatMap((p) => p.tags || []))).sort();
  const visibleProjects = projects.filter((p) => {
    if (levelFilter !== "all" && p.level !== levelFilter) return false;
    if (selectedTag && !(p.tags || []).includes(selectedTag)) return false;
    const q = searchQuery.trim().toLowerCase();
    if (
      q &&
      !p.title.toLowerCase().includes(q) &&
      !p.description.toLowerCase().includes(q) &&
      !(p.tags || []).some((t) => t.toLowerCase().includes(q))
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Recruiter Open Challenges ({visibleProjects.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Hiring challenges you publish are highlighted in{" "}
            <span className="font-medium text-[#F59E0B]">Recruiter Gold</span> for candidates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search challenges or tags..."
            inputClassName="h-8 w-48"
          />
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px] outline-none"
          >
            <option value="all">All Levels</option>
            <option value="basic">Basic</option>
            <option value="advanced">Advanced</option>
          </select>
          <Link
            href="/recruiter/open-projects/new"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> New Hiring Challenge
          </Link>
        </div>
      </div>

      <CollapsibleTagRow
        tags={allTags}
        initialCount={7}
        selectedTag={selectedTag ?? undefined}
        onSelect={(t) => setSelectedTag((prev) => (prev === t ? null : t))}
      />

      {visibleProjects.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-[14px] font-medium">
            {projects.length === 0 ? "No hiring challenges yet" : "No matching hiring challenges"}
          </p>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            {projects.length === 0
              ? "Create your first open challenge to scout candidates by real shipped builds."
              : "Try clearing filters or create a new hiring challenge."}
          </p>
        </div>
      ) : (
        <CollapsibleListSection
          items={visibleProjects}
          limit={6}
          renderItems={(items) => (
            <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((p) => (
                <OpenProjectCard
                  key={p.id}
                  project={p}
                  footer={
                    <div className="flex w-full flex-wrap items-center justify-between gap-2">
                      <Link
                        href={`/recruiter/open-projects/${p.id}`}
                        className="inline-flex h-7 items-center gap-1 rounded-[6px] bg-[#F59E0B] px-2.5 text-[11px] font-semibold text-black hover:opacity-90"
                      >
                        Hiring Funnel →
                      </Link>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
                        >
                          <Edit3 className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          className="inline-flex h-7 items-center gap-1 rounded-[6px] border border-[#EF4444]/30 px-2.5 text-[12px] text-[#EF4444] hover:bg-[#EF4444]/10"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  }
                />
              ))}
            </div>
          )}
        />
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border)] bg-[var(--bg)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h2 className="text-[16px] font-semibold">Edit Hiring Challenge</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-5">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Track
                  </label>
                  <select
                    value={track}
                    onChange={(e) => setTrack(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-[12px]"
                  >
                    {TRACK_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Level
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as "basic" | "advanced")}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 text-[12px]"
                  >
                    <option value="basic">Basic</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                    Credits
                  </label>
                  <input
                    type="number"
                    value={creditsReward}
                    onChange={(e) => setCreditsReward(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Description
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Build Guide (one per line)
                </label>
                <textarea
                  rows={4}
                  value={buildGuideText}
                  onChange={(e) => setBuildGuideText(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Reference URL
                </label>
                <input
                  type="url"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                  Tags
                </label>
                <TagPicker selected={tags} onChange={setTags} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                >
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
