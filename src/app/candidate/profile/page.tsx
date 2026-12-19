"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";

interface CustomProjectRow {
  id: string;
  title: string;
  project_url: string;
  description: string;
  tags: string[];
}

const PRESET_AVATARS = [
  { id: "avatar-1", label: "Indigo" },
  { id: "avatar-2", label: "Emerald" },
  { id: "avatar-3", label: "Amber" },
  { id: "avatar-4", label: "Slate" },
];

export default function CandidateProfilePage() {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarId, setAvatarId] = useState("avatar-1");
  const [saved, setSaved] = useState(false);

  const [projects, setProjects] = useState<CustomProjectRow[]>([]);
  const [projTitle, setProjTitle] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projDesc, setProjDesc] = useState("");
  const [projTags, setProjTags] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: prof }, { data: projs }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase
        .from("custom_projects")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);

    if (prof) {
      setFullName(prof.full_name || "");
      setUsername(prof.username || "");
      setBio(prof.bio || "");
      setAvatarId(prof.avatar_id || "avatar-1");
    }
    setProjects((projs as CustomProjectRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        avatar_id: avatarId,
      })
      .eq("id", user.id);

    setSaved(true);
  };

  const addCustomProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("custom_projects").insert({
      user_id: user.id,
      title: projTitle.trim(),
      project_url: projUrl.trim(),
      description: projDesc.trim(),
      tags: projTags,
    });

    setProjTitle("");
    setProjUrl("");
    setProjDesc("");
    setProjTags([]);
    await load();
  };

  const deleteCustomProject = async (id: string) => {
    const supabase = createClient();
    await supabase.from("custom_projects").delete().eq("id", id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading profile...</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Profile &amp; Showcase</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Customize your bio, preset avatar, and personal projects shown on /u/{username}.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/candidate/screening" className="text-[12px] text-[var(--accent)] hover:underline">
            Retake 25-Q Screening
          </Link>
          <Link
            href={`/u/${username}`}
            target="_blank"
            className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-3 text-[12px] hover:bg-[var(--surface-hover)]"
          >
            View Public Profile <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={saveProfile}
        className="space-y-4 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Full Name</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[12px] font-medium">Public Username</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[13px] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium">Preset Avatar</label>
          <div className="flex flex-wrap gap-2">
            {PRESET_AVATARS.map((av) => (
              <button
                key={av.id}
                type="button"
                onClick={() => setAvatarId(av.id)}
                className={`rounded-[6px] border px-3 py-1.5 text-[12px] font-medium ${
                  avatarId === av.id
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                }`}
              >
                {av.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-3 text-[13px] outline-none"
          />
        </div>

        {saved && <p className="text-[12px] text-[#27A644]">Profile saved.</p>}

        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)]"
        >
          Save Profile
        </button>
      </form>

      {/* Custom Personal Projects */}
      <div className="space-y-4">
        <h2 className="text-[16px] font-semibold">Custom Personal Projects</h2>

        <form
          onSubmit={addCustomProject}
          className="space-y-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={projTitle}
              onChange={(e) => setProjTitle(e.target.value)}
              placeholder="Project title"
              className="h-9 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            />
            <input
              type="url"
              required
              value={projUrl}
              onChange={(e) => setProjUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="h-9 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none"
            />
          </div>
          <textarea
            rows={2}
            value={projDesc}
            onChange={(e) => setProjDesc(e.target.value)}
            placeholder="Short description of what you built..."
            className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
          />
          <TagPicker selected={projTags} onChange={setProjTags} />
          <button
            type="submit"
            className="inline-flex h-8 items-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Personal Project
          </button>
        </form>

        <div className="grid gap-3 sm:grid-cols-2">
          {projects.map((p) => (
            <div
              key={p.id}
              className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[14px] font-semibold">{p.title}</h3>
                  <a
                    href={p.project_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] text-[var(--accent)] hover:underline"
                  >
                    {p.project_url}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCustomProject(p.id)}
                  className="text-[var(--text-muted)] hover:text-[#EB5757]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {p.description && (
                <p className="mt-2 text-[12px] text-[var(--text-muted)]">{p.description}</p>
              )}
              {p.tags?.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="rounded-[5px] border border-[var(--border)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-faint)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
