"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Building2,
  Check,
  Edit3,
  ExternalLink,
  FolderGit2,
  GitBranch,
  Globe,
  Link2,
  MapPin,
  ShieldCheck,
  Star,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow, OpenProject, Profile, UserRole } from "@/lib/types";
import type { JobCardData } from "@/components/job-card";
import { TagPicker } from "./tag-picker";
import { AVATAR_COLORS, UserAvatar } from "./user-avatar";
import { ImageCropModal } from "./image-crop-modal";
import { useUserProfile } from "./user-profile-provider";

interface ExpertStats {
  reviewsCompleted: number;
  badgesIssued: number;
  referralsSent: number;
  trustPct: number;
  flows: Flow[];
  openProjects: OpenProject[];
}

interface RecruiterStats {
  openJobs: number;
  totalApplicants: number;
  hiredCount: number;
  sponsoredCount: number;
  jobs: JobCardData[];
  sponsoredFlows: Flow[];
  sponsoredChallenges: OpenProject[];
}

export function RoleProfileEditor({ role }: { role: Extract<UserRole, "expert" | "recruiter"> }) {
  const { profile: liveProfile, updateProfile } = useUserProfile();
  const [localProfile, setLocalProfile] = useState<Profile | null>(null);
  const profile = liveProfile && localProfile && liveProfile.id === localProfile.id ? liveProfile : localProfile;
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [expertStats, setExpertStats] = useState<ExpertStats | null>(null);
  const [recruiterStats, setRecruiterStats] = useState<RecruiterStats | null>(null);

  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [location, setLocation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [bannerError, setBannerError] = useState(false);
  const [cropJob, setCropJob] = useState<{ file: File; aspect: "banner" | "avatar" } | null>(null);
  const [bio, setBio] = useState("");
  const [avatarId, setAvatarId] = useState(role === "expert" ? "avatar-5" : "avatar-3");
  const [proofUrl, setProofUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [domainTags, setDomainTags] = useState<string[]>([]);
  const [industry, setIndustry] = useState("Software & Cloud");
  const [companySize, setCompanySize] = useState("50–200 employees");
  const [foundedYear, setFoundedYear] = useState("2022");
  const [hiringFocus, setHiringFocus] = useState("Badge-verified product & platform engineers");
  const [copiedLink, setCopiedLink] = useState(false);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    const p = data as Profile | null;
    if (p) {
      setLocalProfile(p);
      setFullName(p.full_name || "");
      setHeadline(p.headline || "");
      setLocation(p.location || "");
      setCompanyName(p.company_name || "");
      setBannerUrl(p.banner_url || "");
      setBio(p.bio || "");
      setAvatarId(p.avatar_id || (role === "expert" ? "avatar-5" : "avatar-3"));
      setProofUrl(p.proof_url || "");
      setLinkedinUrl(p.linkedin_url || "");
      setWebsiteUrl(p.website_url || "");
      setDomainTags(p.domain_tags || []);
      const extra = (p.settings_json || {}) as Record<string, unknown>;
      if (typeof extra.industry === "string") setIndustry(extra.industry);
      if (typeof extra.company_size === "string") setCompanySize(extra.company_size);
      if (typeof extra.founded_year === "string") setFoundedYear(extra.founded_year);
      if (typeof extra.hiring_focus === "string") setHiringFocus(extra.hiring_focus);
    }

    if (role === "expert") {
      const [
        { count: reviewsCompleted },
        { count: badgesIssued },
        { count: referralsSent },
        { data: ratedApps },
        { data: myFlows },
        { data: myProjects },
      ] = await Promise.all([
        supabase
          .from("submissions")
          .select("id", { count: "exact", head: true })
          .eq("reviewer_id", user.id),
        supabase
          .from("verified_badges")
          .select("id", { count: "exact", head: true })
          .eq("issuer_id", user.id),
        supabase
          .from("submissions")
          .select("id", { count: "exact", head: true })
          .eq("reviewer_id", user.id)
          .eq("is_referred", true),
        supabase
          .from("applications")
          .select("validator_trust_rating")
          .not("validator_trust_rating", "is", null),
        supabase.from("flows").select("*").eq("author_id", user.id).order("title").limit(6),
        supabase.from("open_projects").select("*").eq("author_id", user.id).order("title").limit(6),
      ]);
      const ratings = ratedApps || [];
      let trustPct = 100;
      if (ratings.length > 0) {
        const sum = ratings.reduce((acc, r) => {
          if (r.validator_trust_rating === "yes") return acc + 100;
          if (r.validator_trust_rating === "maybe") return acc + 50;
          return acc;
        }, 0);
        trustPct = Math.round(sum / ratings.length);
      }
      setExpertStats({
        reviewsCompleted: reviewsCompleted || 0,
        badgesIssued: badgesIssued || 0,
        referralsSent: referralsSent || 0,
        trustPct,
        flows: (myFlows as Flow[]) || [],
        openProjects: (myProjects as OpenProject[]) || [],
      });
    } else {
      const [{ data: myJobs }, { data: recFlows }, { data: recChallenges }] = await Promise.all([
        supabase.from("jobs").select("*").eq("recruiter_id", user.id).order("created_at", { ascending: false }),
        supabase.from("flows").select("*").eq("is_recruiter_designed", true).order("created_at", { ascending: false }).limit(6),
        supabase
          .from("open_projects")
          .select("*")
          .eq("is_recruiter_designed", true)
          .order("title")
          .limit(6),
      ]);
      const jobsList = (myJobs as JobCardData[]) || [];
      const flowList = (recFlows as Flow[]) || [];
      const challengeList = (recChallenges as OpenProject[]) || [];
      const jobIds = jobsList.map((j) => j.id);
      let totalApplicants = 0;
      let hiredCount = 0;
      if (jobIds.length > 0) {
        const { data: apps } = await supabase
          .from("applications")
          .select("id, stage")
          .in("job_id", jobIds);
        const appList = apps || [];
        totalApplicants = appList.length;
        hiredCount = appList.filter((a) => a.stage === "hired").length;
      }
      setRecruiterStats({
        openJobs: jobsList.filter((j) => j.status === "open").length,
        totalApplicants,
        hiredCount,
        sponsoredCount: flowList.length + challengeList.length,
        jobs: jobsList.slice(0, 6),
        sponsoredFlows: flowList,
        sponsoredChallenges: challengeList,
      });
    }

    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      company_name: companyName.trim(),
      banner_url: bannerUrl.trim(),
      bio: bio.trim(),
      avatar_id: avatarId,
      proof_url: proofUrl.trim(),
      linkedin_url: linkedinUrl.trim(),
      website_url: websiteUrl.trim(),
      domain_tags: domainTags,
      settings_json: {
        ...(profile.settings_json || {
          email_notifications: true,
          public_profile: true,
          show_on_leaderboard: true,
        }),
        industry: industry.trim(),
        company_size: companySize.trim(),
        founded_year: foundedYear.trim(),
        hiring_focus: hiringFocus.trim(),
      } as Profile["settings_json"],
    });

    if (error) {
      setSaving(false);
      setErrorMsg(`Failed to save profile: ${error}`);
      return;
    }

    if (updated) {
      setLocalProfile(updated);
    }

    setSaving(false);
    setEditOpen(false);
    setSavedMsg("Profile saved.");
    await load();
  };

  if (loading || !profile) {
    return <p className="text-[13px] text-[var(--text-muted)]">Loading profile...</p>;
  }

  const isExpert = role === "expert";
  const accentBorder = isExpert ? "border-[#D946EF]/45" : "border-[#F59E0B]/45";
  const accentPill = isExpert
    ? "border-[#D946EF]/40 bg-[#D946EF]/15 text-[#D946EF]"
    : "border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#F59E0B]";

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

      {/* Hero Banner & Identity Card */}
      <section className={`overflow-hidden rounded-[12px] border bg-[var(--surface)] ${accentBorder}`}>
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
              className="h-full w-full"
              style={{
                background:
                  profile.banner_url === "preset:cyber"
                    ? "linear-gradient(135deg, rgba(56,189,248,0.28) 0%, rgba(94,106,210,0.28) 100%)"
                    : profile.banner_url === "preset:emerald"
                    ? "linear-gradient(135deg, rgba(39,166,68,0.28) 0%, rgba(16,185,129,0.22) 100%)"
                    : profile.banner_url === "preset:sunset"
                    ? "linear-gradient(135deg, rgba(217,70,239,0.28) 0%, rgba(245,158,11,0.24) 100%)"
                    : isExpert
                    ? "radial-gradient(circle at top right, rgba(217,70,239,0.24), transparent 60%)"
                    : "radial-gradient(circle at top right, rgba(245,158,11,0.24), transparent 60%)",
              }}
            />
          )}
        </div>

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
              <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${accentPill}`}>
                {isExpert ? "Expert Validator" : "Verified Partner"}
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  setCopiedLink(true);
                  setTimeout(() => setCopiedLink(false), 1600);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[12px] font-medium hover:border-[var(--border-strong)]"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-[#27A644]" /> : <Link2 className="h-3.5 w-3.5" />}
                {copiedLink ? "Copied" : "Share"}
              </button>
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
                (isExpert
                  ? "Domain Expert Validator on SkillSync"
                  : `Technical Recruiter at ${profile.company_name || "SkillSync Partner"}`)}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
              {profile.company_name && (
                <span className="inline-flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5" /> {profile.company_name}
                </span>
              )}
              {profile.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {profile.location}
                </span>
              )}
              <span className="font-mono text-[11px] text-[var(--text-faint)]">@{profile.username}</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {profile.proof_url && (
                <a
                  href={profile.proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <FolderGit2 className="h-3.5 w-3.5 text-[var(--text-muted)]" /> GitHub / Proof{" "}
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
                  <Globe className="h-3.5 w-3.5 text-[#10B981]" /> Website{" "}
                  <ExternalLink className="h-3 w-3 text-[var(--text-faint)]" />
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Role Performance & Impact Metrics */}
      {isExpert && expertStats && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Reviews Completed</span>
              <ShieldCheck className="h-4 w-4 text-[#D946EF]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{expertStats.reviewsCompleted}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Badges Issued</span>
              <Award className="h-4 w-4 text-[#27A644]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{expertStats.badgesIssued}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>★ Referrals Sent</span>
              <Star className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{expertStats.referralsSent}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Recruiter Trust</span>
              <Check className="h-4 w-4 text-[#27A644]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold text-[#27A644]">
              {expertStats.trustPct}%
            </p>
          </div>
        </section>
      )}

      {!isExpert && recruiterStats && (
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Open Roles</span>
              <Briefcase className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{recruiterStats.openJobs}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Badge-Matched Applicants</span>
              <Users className="h-4 w-4 text-[#38BDF8]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{recruiterStats.totalApplicants}</p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Hires Completed</span>
              <Check className="h-4 w-4 text-[#27A644]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold text-[#27A644]">
              {recruiterStats.hiredCount}
            </p>
          </div>
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
              <span>Sponsored Content</span>
              <GitBranch className="h-4 w-4 text-[#F59E0B]" />
            </div>
            <p className="mt-1.5 font-mono text-[22px] font-semibold">{recruiterStats.sponsoredCount}</p>
          </div>
        </section>
      )}

      {/* About & LinkedIn-Style Overview */}
      <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
        <h2 className="text-[15px] font-semibold">
          {isExpert ? "About & Validation Focus" : "About the Company & Hiring Team"}
        </h2>
        <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[var(--text-secondary)]">
          {profile.bio || "Add a short summary about your domain expertise or hiring focus."}
        </p>

        <div className="mt-4 grid gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              Industry
            </p>
            <p className="mt-0.5 text-[13px] font-medium">{industry}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              {isExpert ? "Experience" : "Company Size"}
            </p>
            <p className="mt-0.5 text-[13px] font-medium">{companySize}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              {isExpert ? "Active Since" : "Founded"}
            </p>
            <p className="mt-0.5 font-mono text-[13px] font-medium">{foundedYear}</p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              {isExpert ? "Review Focus" : "Hiring Focus"}
            </p>
            <p className="mt-0.5 truncate text-[13px] font-medium" title={hiringFocus}>
              {hiringFocus}
            </p>
          </div>
        </div>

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

      {/* Authored Flows / Active Jobs Preview */}
      {isExpert && expertStats && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              Authored Flows & Open Projects ({expertStats.flows.length + expertStats.openProjects.length})
            </h2>
            <Link href="/expert/flows" className="text-[12px] font-medium text-[#D946EF] hover:underline">
              Manage Catalog →
            </Link>
          </div>
          {expertStats.flows.length === 0 && expertStats.openProjects.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)]">
              You haven&apos;t authored any flows or open projects yet.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {expertStats.flows.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#D946EF]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{f.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#D946EF]">Flow · {f.status}</span>
                </div>
              ))}
              {expertStats.openProjects.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#D946EF]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{p.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#D946EF]">
                    Project · {p.credits_reward} cr
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {!isExpert && recruiterStats && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              Sponsored Flows &amp; Open Challenges (
              {recruiterStats.sponsoredFlows.length + recruiterStats.sponsoredChallenges.length})
            </h2>
            <Link href="/recruiter/flows" className="text-[12px] font-medium text-[#F59E0B] hover:underline">
              Manage Sponsored →
            </Link>
          </div>
          {recruiterStats.sponsoredFlows.length === 0 &&
          recruiterStats.sponsoredChallenges.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)]">
              No sponsored flows or hiring challenges published yet.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recruiterStats.sponsoredFlows.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#F59E0B]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{f.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#F59E0B]">
                    Flow · {f.status}
                  </span>
                </div>
              ))}
              {recruiterStats.sponsoredChallenges.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#F59E0B]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{c.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#F59E0B]">
                    Challenge · {c.credits_reward} cr
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {!isExpert && recruiterStats && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              Active Company Roles ({recruiterStats.jobs.length})
            </h2>
            <Link href="/recruiter/jobs" className="text-[12px] font-medium text-[#F59E0B] hover:underline">
              Manage Jobs →
            </Link>
          </div>
          {recruiterStats.jobs.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)]">
              No roles posted yet. Create a badge-gated job from Job Board.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recruiterStats.jobs.map((j) => (
                <div
                  key={j.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#F59E0B]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{j.title}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">
                      {j.location} · {j.employment_type}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      j.status === "open"
                        ? "bg-[#27A644]/15 text-[#27A644]"
                        : "bg-[var(--surface)] text-[var(--text-faint)]"
                    }`}
                  >
                    {j.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {!isExpert && recruiterStats && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">
              Sponsored Flows &amp; Open Challenges (
              {recruiterStats.sponsoredFlows.length + recruiterStats.sponsoredChallenges.length})
            </h2>
            <Link href="/recruiter/flows" className="text-[12px] font-medium text-[#F59E0B] hover:underline">
              Manage Sponsored →
            </Link>
          </div>
          {recruiterStats.sponsoredFlows.length === 0 &&
          recruiterStats.sponsoredChallenges.length === 0 ? (
            <p className="text-[12px] text-[var(--text-muted)]">
              No sponsored flows or hiring challenges published yet.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {recruiterStats.sponsoredFlows.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#F59E0B]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{f.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#F59E0B]">
                    Flow · {f.status}
                  </span>
                </div>
              ))}
              {recruiterStats.sponsoredChallenges.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#F59E0B]/30 bg-[var(--bg)] px-3 py-2.5 text-[12px]"
                >
                  <span className="truncate font-medium">{c.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-[#F59E0B]">
                    Challenge · {c.credits_reward} cr
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {editOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
          <div className="h-full w-full max-w-[540px] overflow-y-auto border-l border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-[0_8px_32px_rgba(0,0,0,0.25)]">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
              <h2 className="text-[18px] font-semibold">
                Edit {isExpert ? "Expert Validator" : "Recruiter & Company"} Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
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
                  <label className="mb-1 block text-[12px] font-medium">Company / Studio</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Headline</label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Location</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium">Banner Image (Upload, Preset, or Direct URL)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={bannerUrl}
                    onChange={(e) => {
                      setBannerUrl(e.target.value);
                      setBannerError(false);
                    }}
                    placeholder="https://images.unsplash.com/... or upload"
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
                <label className="mb-1 block text-[12px] font-medium">About</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[13px] outline-none"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Industry</label>
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">
                    {isExpert ? "Experience" : "Company Size"}
                  </label>
                  <input
                    type="text"
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">
                    {isExpert ? "Active Since" : "Founded Year"}
                  </label>
                  <input
                    type="text"
                    value={foundedYear}
                    onChange={(e) => setFoundedYear(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">
                    {isExpert ? "Review Focus" : "Hiring Focus"}
                  </label>
                  <input
                    type="text"
                    value={hiringFocus}
                    onChange={(e) => setHiringFocus(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-3 text-[13px] outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium">GitHub / Proof URL</label>
                  <input
                    type="url"
                    value={proofUrl}
                    onChange={(e) => setProofUrl(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">LinkedIn URL</label>
                  <input
                    type="url"
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium">Website</label>
                  <input
                    type="url"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    className="h-9 w-full rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[12px] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium">Domain Tags</label>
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
