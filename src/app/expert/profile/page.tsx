"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { TagPicker } from "@/components/tag-picker";

const PRESET_AVATARS = [
  { id: "avatar-1", label: "Indigo" },
  { id: "avatar-2", label: "Emerald" },
  { id: "avatar-3", label: "Amber" },
  { id: "avatar-4", label: "Slate" },
];

export default function ExpertProfilePage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [proofUrl, setProofUrl] = useState("");
  const [bio, setBio] = useState("");
  const [domainTags, setDomainTags] = useState<string[]>([]);
  const [avatarId, setAvatarId] = useState("avatar-2");
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) {
        setFullName(data.full_name || "");
        setCompanyName(data.company_name || "");
        setProofUrl(data.proof_url || "");
        setBio(data.bio || "");
        setDomainTags((data.domain_tags as string[]) || []);
        setAvatarId(data.avatar_id || "avatar-2");
      }
      setLoading(false);
    };
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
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
        company_name: companyName.trim(),
        proof_url: proofUrl.trim(),
        bio: bio.trim(),
        domain_tags: domainTags,
        avatar_id: avatarId,
      })
      .eq("id", user.id);

    setSaved(true);
  };

  const replayTour = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("profiles").update({ tour_completed: false }).eq("id", user.id);
    router.push("/expert");
    router.refresh();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading profile...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Validator Profile</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Your credentials, domain expertise, and public proof link.
          </p>
        </div>
        <button
          type="button"
          onClick={replayTour}
          className="h-8 rounded-[6px] border border-[var(--border)] px-3 text-[12px] font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          Replay Tour
        </button>
      </div>

      <form
        onSubmit={handleSave}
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
            <label className="mb-1.5 block text-[12px] font-medium">Company / Studio</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium">Proof Link (LinkedIn / GitHub)</label>
          <input
            type="url"
            value={proofUrl}
            onChange={(e) => setProofUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 font-mono text-[12px] outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[12px] font-medium">Domain Tags</label>
          <TagPicker selected={domainTags} onChange={setDomainTags} />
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
          <label className="mb-1.5 block text-[12px] font-medium">Experience Summary / Bio</label>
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
    </div>
  );
}
