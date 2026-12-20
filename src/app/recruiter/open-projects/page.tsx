"use client";

import { useEffect, useState } from "react";
import { Coins, Edit3, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OpenProject, TRACK_OPTIONS } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";

export default function RecruiterOpenProjectsPage() {
  const [projects, setProjects] = useState<OpenProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [level, setLevel] = useState<"basic" | "advanced">("advanced");
  const [creditsReward, setCreditsReward] = useState(120);
  const [description, setDescription] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [buildGuideText, setBuildGuideText] = useState(
    "1. Clone starter or initialize Next.js + TypeScript\n2. Build core feature & tests\n3. Deploy live on Vercel & submit GitHub + Live URL"
  );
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

  const openCreate = () => {
    setEditingId(null);
    setTitle("");
    setTrack(TRACK_OPTIONS[0].id);
    setLevel("advanced");
    setCreditsReward(120);
    setDescription("");
    setResourceUrl("");
    setBuildGuideText(
      "1. Clone starter or initialize Next.js + TypeScript\n2. Build core feature & tests\n3. Deploy live on Vercel & submit GitHub + Live URL"
    );
    setTags([]);
    setDrawerOpen(true);
  };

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
    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const cleanSlug =
      title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      Date.now().toString().slice(-4);

    const buildGuide = buildGuideText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingId) {
      await supabase
        .from("open_projects")
        .update({
          title: title.trim(),
          track,
          level,
          credits_reward: Number(creditsReward) || 100,
          description: description.trim(),
          resource_url: resourceUrl.trim(),
          build_guide: buildGuide,
          tags,
          is_recruiter_designed: true,
        })
        .eq("id", editingId);
    } else {
      await supabase.from("open_projects").insert({
        author_id: user.id,
        is_recruiter_designed: true,
        title: title.trim(),
        slug: cleanSlug,
        track,
        level,
        credits_reward: Number(creditsReward) || 100,
        description: description.trim(),
        resource_url: resourceUrl.trim(),
        build_guide: buildGuide,
        tags,
      });
    }

    setSaving(false);
    setDrawerOpen(false);
    await load();
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    await supabase.from("open_projects").delete().eq("id", id);
    await load();
  };

  if (loading) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading hiring challenges...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Open Hiring Challenges ({projects.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Publish real-world take-home challenges. Projects you sponsor are highlighted in Gold across SkillSync.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          <Plus className="h-3.5 w-3.5" /> New Hiring Challenge
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No recruiter-sponsored challenges yet. Click &ldquo;New Hiring Challenge&rdquo; to publish one.
        </div>
      ) : (
        <div className="space-y-2.5">
          {projects.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between gap-3 rounded-[12px] border border-[#F59E0B]/50 bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold">{p.title}</span>
                  <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F59E0B]">
                    Sponsored by Recruiter
                  </span>
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    {p.level === "advanced" ? "Advanced" : "Basic"}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 px-2 py-0.5 font-mono text-[11px] text-[#10B981]">
                    <Coins className="h-3 w-3" /> +{p.credits_reward} Credits
                  </span>
                </div>
                <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                  {p.track} · {(p.tags || []).join(", ")}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(p)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium"
                >
                  <Edit3 className="h-3 w-3" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#EB5757]/30 px-2.5 text-[12px] text-[#EB5757] hover:bg-[#EB5757]/10"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[540px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">
                {editingId ? "Edit Hiring Challenge" : "Create Recruiter Hiring Challenge"}
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-[12px] font-medium">Challenge Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Track</label>
                  <select
                    value={track}
                    onChange={(e) => setTrack(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                  >
                    {TRACK_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as "basic" | "advanced")}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                  >
                    <option value="basic">Basic</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Credits Reward</label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    value={creditsReward}
                    onChange={(e) => setCreditsReward(Number(e.target.value))}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Description</label>
                <textarea
                  rows={2}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">
                  Expected Build Flow (One step per line)
                </label>
                <textarea
                  rows={4}
                  required
                  value={buildGuideText}
                  onChange={(e) => setBuildGuideText(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-[12px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Reference URL (Optional)</label>
                <input
                  type="url"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">Skill Tags</label>
                <TagPicker selected={tags} onChange={setTags} />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Publish Challenge"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
