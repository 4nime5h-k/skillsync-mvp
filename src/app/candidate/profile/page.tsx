"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Check,
  Coins,
  Edit3,
  ExternalLink,
  Flame,
  FolderGit2,
  Globe,
  Link2,
  Lock,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { awardCreditsAndStreak } from "@/lib/credits";
import {
  CustomLinkItem,
  CustomSectionItem,
  ExternalCertItem,
  Profile,
  TRACK_OPTIONS,
} from "@/lib/types";
import { TagPicker } from "@/components/tag-picker";
import { AVATAR_COLORS, UserAvatar } from "@/components/user-avatar";
import { ImageCropModal } from "@/components/image-crop-modal";
import { useUserProfile } from "@/components/user-profile-provider";

interface BadgeRow {
  id: string;
  badge_name: string;
  awarded_at: string;
  flows?: { title?: string } | null;
}

interface SubRow {
  id: string;
  submission_url: string;
  explanation: string;
  status: string;
  flows?: { title?: string } | null;
}

interface OpenSubRow {
  id: string;
  submission_url: string;
  credits_awarded: number;
  open_projects?: { title?: string } | null;
}

interface AppRow {
  id: string;
  stage: string;
  updated_at: string;
  jobs?: { title?: string; company?: string; location?: string } | null;
}

export default function CandidateProfilePage() {
  const router = useRouter();
  const { profile: liveProfile, updateProfile, refreshProfile } = useUserProfile();
  const [localProfile, setLocalProfile] = useState<Profile | null>(null);
  const profile = liveProfile && localProfile && liveProfile.id === localProfile.id ? liveProfile : localProfile;
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [submissions, setSubmissions] = useState<SubRow[]>([]);
  const [openSubs, setOpenSubs] = useState<OpenSubRow[]>([]);
  const [applications, setApplications] = useState<AppRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState(false);
  const [cropJob, setCropJob] = useState<{ file: File; aspect: "banner" | "avatar" } | null>(null);

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable fields
  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bio, setBio] = useState("");
  const [targetTrack, setTargetTrack] = useState("");
  const [avatarId, setAvatarId] = useState("avatar-1");
  const [proofUrl, setProofUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [domainTags, setDomainTags] = useState<string[]>([]);
  const [customLinks, setCustomLinks] = useState<CustomLinkItem[]>([]);
  const [externalCerts, setExternalCerts] = useState<ExternalCertItem[]>([]);
  const [customSections, setCustomSections] = useState<CustomSectionItem[]>([]);
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [savingContact, setSavingContact] = useState(false);
  const [contactSavedMsg, setContactSavedMsg] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const [{ data: p }, { data: b }, { data: s }, { data: os }, { data: apps }, { data: priv }] =
      await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).single(),
        supabase
          .from("verified_badges")
          .select("id, badge_name, awarded_at, flows(title)")
          .eq("user_id", user.id)
          .order("awarded_at", { ascending: false }),
        supabase
          .from("submissions")
          .select("id, submission_url, explanation, status, flows(title)")
          .eq("user_id", user.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("open_project_submissions")
          .select("id, submission_url, credits_awarded, open_projects(title)")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("applications")
          .select("id, stage, updated_at, jobs(title, company, location)")
          .eq("candidate_id", user.id)
          .order("updated_at", { ascending: false }),
        supabase
          .from("candidate_contact_info")
          .select("contact_email, contact_phone")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

    if (priv) {
      setContactEmail(priv.contact_email || "");
      setContactPhone(priv.contact_phone || "");
    }

    const prof = p as Profile | null;
    if (prof) {
      setLocalProfile(prof);
      setFullName(prof.full_name || "");
      setHeadline(prof.headline || "");
      setLocation(prof.location || "");
      setBannerUrl(prof.banner_url || "");
      setBio(prof.bio || "");
      setTargetTrack(prof.target_track || "");
      setAvatarId(prof.avatar_id || "avatar-1");
      setProofUrl(prof.proof_url || "");
      setLinkedinUrl(prof.linkedin_url || "");
      setWebsiteUrl(prof.website_url || "");
      setDomainTags(prof.domain_tags || []);
      setCustomLinks(Array.isArray(prof.custom_links) ? prof.custom_links : []);
      setExternalCerts(Array.isArray(prof.external_certs) ? prof.external_certs : []);
      setCustomSections(Array.isArray(prof.custom_sections) ? prof.custom_sections : []);
    }

    setBadges((b as BadgeRow[]) || []);
    setSubmissions((s as SubRow[]) || []);
    setOpenSubs((os as OpenSubRow[]) || []);
    setApplications((apps as AppRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
      if (typeof window !== "undefined" && new URLSearchParams(window.location.search).get("action") === "complete") {
        setEditOpen(true);
      }
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);

    const { error, data: updated } = await updateProfile({
      full_name: fullName.trim(),
      headline: headline.trim(),
      location: location.trim(),
      banner_url: bannerUrl.trim(),
      bio: bio.trim(),
      target_track: targetTrack || null,
      avatar_id: avatarId,
      proof_url: proofUrl.trim(),
      linkedin_url: linkedinUrl.trim(),
      website_url: websiteUrl.trim(),
      domain_tags: domainTags,
      custom_links: customLinks.filter((l) => l.label.trim() && l.url.trim()),
      external_certs: externalCerts.filter((c) => c.title.trim()),
      custom_sections: customSections.filter((s) => s.title.trim() && s.content.trim()),
    });

    if (error) {
      setSaving(false);
      setErrorMsg(`Failed to save profile: ${error}`);
      return;
    }

    if (updated) {
      setLocalProfile(updated);
    }

    const supabase = createClient();
    let msg = "Profile updated.";
    const isProfileComplete =
      Boolean(bio.trim()) &&
      Boolean(proofUrl.trim()) &&
      Boolean(linkedinUrl.trim()) &&
      Boolean(websiteUrl.trim());

    if (isProfileComplete) {
      const { count } = await supabase
        .from("credit_transactions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", profile.id)
        .eq("category", "profile_complete");

      if (!count || count === 0) {
        await awardCreditsAndStreak(
          supabase,
          profile.id,
          30,
          "Completed full profile (GitHub, LinkedIn, Portfolio & Bio)",
          "profile_complete"
        );
        msg = "Profile completed! +30 Credits awarded.";
        await refreshProfile();
        router.refresh();
      }
    }

    setSaving(false);
    setEditOpen(false);
    setSavedMsg(msg);
    await load();
  };

  if (loading || !profile) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading LinkedIn-style profile...</p>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {errorMsg && (
        <div className="flex items-center gap-2 rounded-[8px] border border-[#EB5757]/30 bg-[#EB5757]/10 px-4 py-2.5 text-[12px] text-[#EB5757]">
          <X className="h-3.5 w-3.5" /> {errorMsg}
        </div>
      )}
      {savedMsg && (
        <div className="flex items-center gap-2 rounded-[8px] border border-[#27A644]/30 bg-[#27A644]/10 px-4 py-2.5 text-[12px] text-[#27A644]">
          <Check className="h-3.5 w-3.5" /> {savedMsg}
        </div>
      )}

      {/* 1. LinkedIn-Style Hero Card (Banner + Avatar + Headline + Credits/Streak + Links) */}
      <section className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
        {/* Banner */}
        <div className="relative h-36 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-elevated)]">
          {profile.banner_url && !bannerError && !profile.banner_url.startsWith("preset:") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.banner_url}
              alt="Profile banner"
              onError={() => setBannerError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-end px-6"
              style={{
                background:
                  profile.banner_url === "preset:cyber"
                    ? "linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(94,106,210,0.28) 100%)"
                    : profile.banner_url === "preset:emerald"
                    ? "linear-gradient(135deg, rgba(39,166,68,0.28) 0%, rgba(16,185,129,0.22) 100%)"
                    : profile.banner_url === "preset:sunset"
                    ? "linear-gradient(135deg, rgba(217,70,239,0.28) 0%, rgba(245,158,11,0.24) 100%)"
                    : "radial-gradient(circle at top right, rgba(94,106,210,0.26), transparent 65%)",
              }}
            >
              <span className="font-mono text-[11px] text-[var(--text-faint)]">
                skillsync.app/u/{profile.username}
              </span>
            </div>
          )}
        </div>

        {/* Avatar + Header Info */}
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="relative z-10 shadow-sm">
              <UserAvatar
                avatarId={profile.avatar_id}
                name={profile.full_name}
                username={profile.username}
                sizeClass="h-20 w-20"
                textClass="text-[22px]"
                borderClass="border-4 border-[var(--surface)]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] text-[#10B981]">
                <Coins className="h-3.5 w-3.5" /> {profile.credits ?? 0} Credits
              </span>
              <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] text-[#F97316]">
                <Flame className="h-3.5 w-3.5" /> {profile.streak_days ?? 0}d Streak
              </span>
              <Link
                href={`/u/${profile.username}`}
                target="_blank"
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
              >
                Public View <ExternalLink className="h-3 w-3" />
              </Link>
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Profile
              </button>
            </div>
          </div>

          <div className="mt-4">
            <h1 className="text-[22px] font-semibold tracking-[-0.015em]">
              {profile.full_name || profile.username}
            </h1>
            <p className="mt-0.5 text-[14px] text-[var(--text-secondary)]">
              {profile.headline ||
                (profile.target_track
                  ? `${profile.target_track} Builder on SkillSync`
                  : "CS & Tech Builder on SkillSync")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
              <span className="rounded-full border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--accent)]">
                Domain: {profile.target_track || "All Domains"}
              </span>
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {profile.location}
                </span>
              )}
              <span className="font-mono text-[11px] text-[var(--text-faint)]">
                @{profile.username}
              </span>
            </div>

            {/* Social & Custom Links */}
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.proof_url && (
                <a
                  href={profile.proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <FolderGit2 className="h-3.5 w-3.5 text-[var(--text-muted)]" /> GitHub{" "}
                  <ExternalLink className="h-3 w-3 text-[var(--text-faint)]" />
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <Link2 className="h-3.5 w-3.5 text-[#38BDF8]" /> LinkedIn{" "}
                  <ExternalLink className="h-3 w-3 text-[var(--text-faint)]" />
                </a>
              )}
              {profile.website_url && (
                <a
                  href={profile.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <Globe className="h-3.5 w-3.5 text-[#10B981]" /> Portfolio{" "}
                  <ExternalLink className="h-3 w-3 text-[var(--text-faint)]" />
                </a>
              )}
              {(profile.custom_links || []).map((cl, idx) => (
                <a
                  key={idx}
                  href={cl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <Link2 className="h-3.5 w-3.5 text-[var(--text-muted)]" /> {cl.label}{" "}
                  <ExternalLink className="h-3 w-3 text-[var(--text-faint)]" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. About / Description + Skills */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-[15px] font-semibold">About</h2>
        <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {profile.bio || "Add a short summary about what you are learning and building."}
        </p>
        {(profile.domain_tags || []).length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {profile.domain_tags.map((t) => (
              <span
                key={t}
                className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
              >
                {t}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 3. Credentials (SkillSync Verified Badges + External Certificates & Images) */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">
            Credentials &amp; Licenses ({badges.length + (profile.external_certs || []).length})
          </h2>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Add External Certificate
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {badges.map((b) => (
            <div
              key={b.id}
              className="flex items-start gap-3 rounded-[8px] border border-[#27A644]/35 bg-[#27A644]/10 p-4"
            >
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#27A644]" />
              <div>
                <p className="text-[13px] font-semibold text-[#27A644]">{b.badge_name}</p>
                <p className="text-[12px] text-[var(--text-secondary)]">
                  SkillSync Verified · {b.flows?.title}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                  Issued {new Date(b.awarded_at).toLocaleDateString()}
                </p>
              </div>
            </div>
          ))}

          {(profile.external_certs || []).map((cert, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4"
            >
              <div className="flex items-start gap-3">
                <Award className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent)]" />
                <div>
                  <p className="text-[13px] font-semibold">{cert.title}</p>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    {cert.issuer} {cert.date ? `· ${cert.date}` : ""}
                  </p>
                  {cert.url && (
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline"
                    >
                      Verify Credential <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
              {cert.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={cert.image_url}
                  alt={cert.title}
                  className="h-28 w-full rounded-[6px] border border-[var(--border)] object-cover"
                />
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4. Projects & Open Projects */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">
            Projects ({submissions.length + openSubs.length})
          </h2>
          <Link href="/candidate/open-projects" className="text-[12px] text-[var(--accent)] hover:underline">
            Explore Open Projects →
          </Link>
        </div>

        {submissions.length === 0 && openSubs.length === 0 ? (
          <p className="mt-3 text-[13px] text-[var(--text-muted)]">
            No submitted projects yet. Complete a Flow or build an Open Project to showcase your work here.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {submissions.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div>
                  <p className="text-[13px] font-semibold">{s.flows?.title || "Flow Project"}</p>
                  <p className="mt-1 text-[12px] text-[var(--text-muted)]">{s.explanation}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                    {s.status.replace("_", " ")}
                  </span>
                  <a
                    href={s.submission_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            ))}

            {openSubs.map((os) => (
              <div
                key={os.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div>
                  <p className="text-[13px] font-semibold">
                    {os.open_projects?.title || "Open Project"}
                  </p>
                  <p className="font-mono text-[11px] text-[#10B981]">
                    Open Project · +{os.credits_awarded} Credits
                  </p>
                </div>
                <a
                  href={os.submission_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
                >
                  View Build <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5. Jobs Applied To */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Jobs Applied To ({applications.length})</h2>
          <Link href="/candidate/jobs" className="text-[12px] text-[var(--accent)] hover:underline">
            Browse Jobs →
          </Link>
        </div>

        {applications.length === 0 ? (
          <p className="mt-3 text-[13px] text-[var(--text-muted)]">
            You haven&apos;t applied to any jobs yet.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {applications.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2.5">
                  <Briefcase className="h-4 w-4 text-[var(--text-muted)]" />
                  <div>
                    <p className="text-[13px] font-medium">{a.jobs?.title}</p>
                    <p className="text-[12px] text-[var(--text-muted)]">
                      {a.jobs?.company} · {a.jobs?.location}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                  {a.stage}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 5B. Private Recruiter Contact Info (Strict RLS) */}
      <section className="rounded-[12px] border border-[#F59E0B]/40 bg-[var(--surface)] p-6">
        <div className="flex items-start gap-2.5">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <div>
            <h2 className="text-[15px] font-semibold">Private Recruiter Contact Info</h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Only verified Recruiters can view your mobile number and contact email. Hidden from public profiles and Expert Validators.
            </p>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-medium">Direct Email for Recruiters</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="you@domain.com"
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-medium">Mobile / WhatsApp Number</label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
            />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            disabled={savingContact}
            onClick={async () => {
              if (!profile) return;
              setSavingContact(true);
              setContactSavedMsg(false);
              const supabase = createClient();
              await supabase.from("candidate_contact_info").upsert(
                {
                  user_id: profile.id,
                  contact_email: contactEmail.trim(),
                  contact_phone: contactPhone.trim(),
                },
                { onConflict: "user_id" }
              );
              setSavingContact(false);
              setContactSavedMsg(true);
            }}
            className="h-8 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
          >
            {savingContact ? "Saving..." : "Save Private Contact"}
          </button>
          {contactSavedMsg && (
            <span className="inline-flex items-center gap-1 text-[12px] text-[#27A644]">
              <Check className="h-3.5 w-3.5" /> Saved securely
            </span>
          )}
        </div>
      </section>

      {/* 6. Custom Sections (Education, Hackathons, Awards, etc.) */}
      {(profile.custom_sections || []).map((sec, idx) => (
        <section
          key={idx}
          className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
        >
          <h2 className="text-[15px] font-semibold">{sec.title}</h2>
          <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">
            {sec.content}
          </p>
        </section>
      ))}

      {/* Edit Profile Slide-Over Drawer */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[560px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">Edit LinkedIn-Style Profile</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Full Name</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, India"
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Primary Domain (Tailors Browse Feed)</label>
                <select
                  value={targetTrack}
                  onChange={(e) => setTargetTrack(e.target.value)}
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                >
                  <option value="">All Domains</option>
                  {TRACK_OPTIONS.map((t) => (
                    <option key={t.id} value={t.title}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Headline</label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="e.g. BTech CS Student · Full-Stack & UI/UX Builder"
                  className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Banner Image (Upload, Preset, or Direct Image URL)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={bannerUrl}
                    onChange={(e) => {
                      setBannerUrl(e.target.value);
                      setBannerError(false);
                    }}
                    placeholder="https://images.unsplash.com/... or upload below"
                    className="h-9 min-w-0 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                  <label className="inline-flex h-9 cursor-pointer items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]">
                    Upload &amp; Crop
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setCropJob({ file: f, aspect: "banner" });
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[
                    ["preset:aurora", "Aurora"],
                    ["preset:cyber", "Cyber Grid"],
                    ["preset:emerald", "Emerald"],
                    ["preset:sunset", "Sunset"],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setBannerUrl(val);
                        setBannerError(false);
                      }}
                      className={`rounded-[5px] border px-2 py-0.5 text-[11px] ${
                        bannerUrl === val
                          ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">Profile Picture (Upload &amp; Crop or Color)</label>
                <div className="flex flex-wrap items-center gap-2.5">
                  <UserAvatar
                    avatarId={avatarId}
                    name={fullName}
                    username={profile.username}
                    sizeClass="h-10 w-10"
                    textClass="text-[12px]"
                  />
                  <label className="inline-flex h-8 cursor-pointer items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]">
                    Upload PFP
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setCropJob({ file: f, aspect: "avatar" });
                        e.target.value = "";
                      }}
                    />
                  </label>
                  <div className="flex gap-1.5">
                    {Object.keys(AVATAR_COLORS).map((id) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setAvatarId(id)}
                        className={`h-7 w-7 rounded-full border-2 ${AVATAR_COLORS[id]} ${
                          avatarId === id ? "border-[var(--text)] scale-110" : "border-transparent opacity-70"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">About / Description</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">GitHub URL</label>
                  <input
                    type="url"
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">LinkedIn URL</label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Website / Portfolio</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
              </div>

              {/* Custom Links */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Other Links</span>
                  <button
                    type="button"
                    onClick={() => setCustomLinks((p) => [...p, { label: "", url: "" }])}
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add Link
                  </button>
                </div>
                {customLinks.map((cl, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Label (e.g. Figma)"
                      value={cl.label}
                      onChange={(e) =>
                        setCustomLinks((p) =>
                          p.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                        )
                      }
                      className="h-8 w-1/3 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                    />
                    <input
                      type="url"
                      placeholder="https://..."
                      value={cl.url}
                      onChange={(e) =>
                        setCustomLinks((p) =>
                          p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x))
                        )
                      }
                      className="h-8 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => setCustomLinks((p) => p.filter((_, i) => i !== idx))}
                      className="text-[var(--text-faint)] hover:text-[#EB5757]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* External Certificates + Images */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">External Certificates &amp; Images</span>
                  <button
                    type="button"
                    onClick={() =>
                      setExternalCerts((p) => [
                        ...p,
                        { title: "", issuer: "", date: "", url: "", image_url: "" },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add Certificate
                  </button>
                </div>
                {externalCerts.map((cert, idx) => (
                  <div key={idx} className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] text-[var(--text-faint)]">
                        Certificate {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExternalCerts((p) => p.filter((_, i) => i !== idx))}
                        className="text-[var(--text-faint)] hover:text-[#EB5757]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Certificate Title"
                        value={cert.title}
                        onChange={(e) =>
                          setExternalCerts((p) =>
                            p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                      <input
                        type="text"
                        placeholder="Issuer (e.g. AWS, Coursera)"
                        value={cert.issuer}
                        onChange={(e) =>
                          setExternalCerts((p) =>
                            p.map((x, i) => (i === idx ? { ...x, issuer: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="Date (e.g. Dec 2026)"
                        value={cert.date}
                        onChange={(e) =>
                          setExternalCerts((p) =>
                            p.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                      <input
                        type="url"
                        placeholder="Credential URL"
                        value={cert.url}
                        onChange={(e) =>
                          setExternalCerts((p) =>
                            p.map((x, i) => (i === idx ? { ...x, url: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                      <input
                        type="url"
                        placeholder="Certificate Image URL"
                        value={cert.image_url}
                        onChange={(e) =>
                          setExternalCerts((p) =>
                            p.map((x, i) => (i === idx ? { ...x, image_url: e.target.value } : x))
                          )
                        }
                        className="h-8 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Custom Sections */}
              <div className="space-y-2 border-t border-[var(--border)] pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-semibold">Custom Sections (Education, Awards, etc.)</span>
                  <button
                    type="button"
                    onClick={() => setCustomSections((p) => [...p, { title: "", content: "" }])}
                    className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)]"
                  >
                    <Plus className="h-3 w-3" /> Add Section
                  </button>
                </div>
                {customSections.map((sec, idx) => (
                  <div key={idx} className="space-y-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Section Title (e.g. Education / Hackathons)"
                        value={sec.title}
                        onChange={(e) =>
                          setCustomSections((p) =>
                            p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x))
                          )
                        }
                        className="h-8 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => setCustomSections((p) => p.filter((_, i) => i !== idx))}
                        className="text-[var(--text-faint)] hover:text-[#EB5757]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Details..."
                      value={sec.content}
                      onChange={(e) =>
                        setCustomSections((p) =>
                          p.map((x, i) => (i === idx ? { ...x, content: e.target.value } : x))
                        )
                      }
                      className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-2 text-[12px]"
                    />
                  </div>
                ))}
              </div>

              {/* Domain Skills */}
              <div className="border-t border-[var(--border)] pt-4">
                <label className="mb-1.5 block text-[12px] font-medium">Skills &amp; Tags</label>
                <TagPicker selected={domainTags} onChange={setDomainTags} />
              </div>

              <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="h-9 rounded-[6px] border border-[var(--border)] px-3.5 text-[13px] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 rounded-[6px] bg-[var(--btn-primary-bg)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Profile"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ImageCropModal
        file={cropJob?.file || null}
        aspect={cropJob?.aspect || "banner"}
        onCancel={() => setCropJob(null)}
        onApply={(dataUrl) => {
          if (cropJob?.aspect === "banner") {
            setBannerUrl(dataUrl);
            setBannerError(false);
          } else if (cropJob?.aspect === "avatar") {
            setAvatarId(dataUrl);
          }
          setCropJob(null);
        }}
      />
    </div>
  );
}
