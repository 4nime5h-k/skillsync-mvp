"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OpenProject, TRACK_OPTIONS } from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { OpenProjectCard } from "@/components/open-project-card";

export default function RecruiterNewOpenProjectPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [track, setTrack] = useState(TRACK_OPTIONS[0].id);
  const [level, setLevel] = useState<"basic" | "advanced">("advanced");
  const [creditsReward, setCreditsReward] = useState(120);
  const [description, setDescription] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [buildGuideText, setBuildGuideText] = useState(
    "1. Clone starter or initialize Next.js + TypeScript\n2. Build core feature & automated tests\n3. Deploy live on Vercel & submit GitHub + Live URL"
  );
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError("Please fill in challenge title and description.");
      return;
    }
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("You must be signed in.");
      setSaving(false);
      return;
    }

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

    const { error: insErr } = await supabase.from("open_projects").insert({
      author_id: user.id,
      is_recruiter_designed: true,
      slug: cleanSlug,
      title: title.trim(),
      track,
      level,
      credits_reward: Number(creditsReward) || 100,
      description: description.trim(),
      resource_url: resourceUrl.trim() || null,
      build_guide: buildGuide,
      tags,
    });

    if (insErr) {
      setError(insErr.message);
      setSaving(false);
      return;
    }

    router.push("/recruiter/open-projects");
  };

  const previewProject: OpenProject = {
    id: "preview",
    slug: "preview",
    author_id: "preview",
    is_recruiter_designed: true,
    title: title || "Your Hiring Challenge Title",
    track,
    level,
    description:
      description ||
      "A real-world engineering take-home challenge that lets candidates prove they can ship on your stack.",
    build_guide: buildGuideText
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    tags,
    credits_reward: creditsReward,
    resource_url: resourceUrl || "",
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <button
          type="button"
          onClick={() => router.push("/recruiter/open-projects")}
          className="mb-2 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Open Challenges
        </button>
        <div className="flex items-center gap-2">
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
            Create Hiring Challenge
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#F59E0B]">
            <Briefcase className="h-3 w-3" /> Recruiter Gold
          </span>
        </div>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Highlighted in Gold across Candidate Open Projects so candidates know your hiring team is actively scouting submissions.
        </p>
      </div>

      {error && (
        <div className="rounded-[8px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2.5 text-[13px] text-[#EF4444]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Challenge Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Multi-Tenant Billing Webhook Processor"
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Domain Track
              </label>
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
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Level
              </label>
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
              <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
                Credits Reward
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={creditsReward}
                onChange={(e) => setCreditsReward(Number(e.target.value))}
                className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Challenge Brief
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none focus:border-[#F59E0B]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Expected Build Steps (one per line)
            </label>
            <textarea
              rows={4}
              value={buildGuideText}
              onChange={(e) => setBuildGuideText(e.target.value)}
              className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[12px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Starter Repo / Docs URL (optional)
            </label>
            <input
              type="url"
              value={resourceUrl}
              onChange={(e) => setResourceUrl(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-medium text-[var(--text-muted)]">
              Skill Tags
            </label>
            <TagPicker selected={tags} onChange={setTags} />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {saving ? "Publishing..." : "Publish Hiring Challenge"}
            </button>
          </div>
        </form>

        <div className="space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-faint)]">
            Live Candidate Card Preview
          </p>
          <OpenProjectCard
            project={previewProject}
            footer={
              <span className="text-[11px] text-[var(--text-muted)]">
                Appears in Candidate Open Projects (Recruiter Gold)
              </span>
            }
          />
        </div>
      </div>
    </div>
  );
}
