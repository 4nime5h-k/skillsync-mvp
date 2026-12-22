import Link from "next/link";
import { Award, CheckCircle2, Coins, ExternalLink, Flame, Globe, Link2, MapPin } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { UserAvatar } from "@/components/user-avatar";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { CustomLinkItem, CustomSectionItem, ExternalCertItem } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  if (!isSupabaseServerConfigured()) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
        <PublicNavbar />
        <main className="mx-auto max-w-3xl flex-1 px-4 py-20 text-center">
          <h1 className="text-[20px] font-semibold">Supabase not configured</h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            Add your Supabase environment variables to load public profiles.
          </p>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .maybeSingle();

  if (!profile || profile.role === "recruiter") {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
        <PublicNavbar />
        <main className="mx-auto max-w-3xl flex-1 px-4 py-24 text-center">
          <p className="font-mono text-[12px] text-[var(--text-muted)]">
            {profile?.role === "recruiter" ? "PRIVATE" : "404"}
          </p>
          <h1 className="mt-2 text-[24px] font-semibold">
            {profile?.role === "recruiter"
              ? "Recruiter profiles are private"
              : `@${username} not found`}
          </h1>
          <p className="mt-2 text-[13px] text-[var(--text-muted)]">
            {profile?.role === "recruiter"
              ? "Recruiter contact details and personal profiles are hidden from public, candidate, and validator views."
              : "This profile does not exist."}
          </p>
          <Link href="/" className="mt-6 inline-block text-[13px] text-[var(--accent)] hover:underline">
            Back to SkillSync
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const [{ data: badges }, { data: approvedSubs }, { data: customProjects }] = await Promise.all([
    supabase
      .from("verified_badges")
      .select("id, badge_name, awarded_at, flows(title)")
      .eq("user_id", profile.id)
      .order("awarded_at", { ascending: false }),
    supabase
      .from("submissions")
      .select("id, submission_url, explanation, tags, updated_at, flows(title)")
      .eq("user_id", profile.id)
      .eq("status", "approved")
      .order("updated_at", { ascending: false }),
    supabase
      .from("custom_projects")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 py-12 sm:px-6">
        <div className="overflow-hidden rounded-[12px] border border-[var(--border)] bg-[var(--surface)]">
          <div className="h-32 w-full border-b border-[var(--border)] bg-[var(--surface-elevated)]">
            {profile.banner_url && !profile.banner_url.startsWith("preset:") ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.banner_url}
                alt="Profile banner"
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
                      : "radial-gradient(circle at top right, rgba(94,106,210,0.22), transparent 60%)",
                }}
              />
            )}
          </div>
          <div className="px-6 pb-6">
            <div className="-mt-10 mb-3 flex items-end justify-between">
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
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
                  {profile.full_name || profile.username}
                </h1>
                <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                  @{profile.username}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] text-[#10B981]">
                  <Coins className="h-3.5 w-3.5" /> {profile.credits ?? 0} Credits
                </span>
                <span className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] text-[#F97316]">
                  <Flame className="h-3.5 w-3.5" /> {profile.streak_days ?? 0}d
                </span>
              </div>
            </div>
            {profile.headline && (
              <p className="mt-1 text-[14px] font-medium text-[var(--text-secondary)]">
                {profile.headline}
              </p>
            )}
            {profile.location && (
              <p className="mt-1 inline-flex items-center gap-1 text-[12px] text-[var(--text-muted)]">
                <MapPin className="h-3.5 w-3.5" /> {profile.location}
              </p>
            )}
            {profile.bio && (
              <p className="mt-3 max-w-2xl text-[14px] text-[var(--text-muted)]">{profile.bio}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              {profile.proof_url && (
                <a
                  href={profile.proof_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  GitHub <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <Link2 className="h-3 w-3 text-[#38BDF8]" /> LinkedIn <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {profile.website_url && (
                <a
                  href={profile.website_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  <Globe className="h-3 w-3 text-[#10B981]" /> Portfolio <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {((profile.custom_links as CustomLinkItem[]) || []).map((cl, idx) => (
                <a
                  key={idx}
                  href={cl.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[12px] hover:border-[var(--border-strong)]"
                >
                  {cl.label} <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Verified Badges */}
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verified Badges ({badges?.length || 0})
          </h2>
          {badges && badges.length > 0 ? (
            <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">
              {badges.map((b: Record<string, unknown>) => {
                const flw = b.flows as { title?: string } | null;
                return (
                  <div
                    key={String(b.id)}
                    className="flex items-start gap-3 rounded-[12px] border border-[#27A644]/30 bg-[#27A644]/10 p-4"
                  >
                    <Award className="mt-0.5 h-4 w-4 shrink-0 text-[#27A644]" />
                    <div>
                      <p className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#27A644]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {String(b.badge_name)}
                      </p>
                      <p className="text-[12px] text-[var(--text-muted)]">{flw?.title}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--text-muted)]">No verified badges yet.</p>
          )}
        </section>

        {/* Approved Flow Projects */}
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verified Flow Work ({approvedSubs?.length || 0})
          </h2>
          {approvedSubs && approvedSubs.length > 0 ? (
            <div className="mt-3 space-y-3">
              {approvedSubs.map((sub: Record<string, unknown>) => {
                const flw = sub.flows as { title?: string } | null;
                return (
                  <div
                    key={String(sub.id)}
                    className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[15px] font-medium">{flw?.title || "Verified Project"}</h3>
                      <a
                        href={String(sub.submission_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent)] hover:underline"
                      >
                        View Submission <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                    <p className="mt-2 text-[13px] text-[var(--text-muted)]">{String(sub.explanation)}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--text-muted)]">No approved submissions yet.</p>
          )}
        </section>

        {/* Custom Personal Projects */}
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Personal Projects ({customProjects?.length || 0})
          </h2>
          {customProjects && customProjects.length > 0 ? (
            <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">
              {customProjects.map((p: Record<string, unknown>) => (
                <div
                  key={String(p.id)}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-medium">{String(p.title)}</h3>
                    <a
                      href={String(p.project_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
                    >
                      Open <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {Boolean(p.description) && (
                    <p className="mt-2 text-[13px] text-[var(--text-muted)]">{String(p.description)}</p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--text-muted)]">No custom personal projects added yet.</p>
          )}
        </section>

        {Array.isArray(profile.external_certs) && profile.external_certs.length > 0 && (
          <section className="mt-8">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              External Certificates ({profile.external_certs.length})
            </h2>
            <div className="mt-3 grid items-start gap-3 sm:grid-cols-2">
              {(profile.external_certs as ExternalCertItem[]).map((cert, idx) => (
                <div
                  key={idx}
                  className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5"
                >
                  <p className="text-[14px] font-semibold">{cert.title}</p>
                  <p className="text-[12px] text-[var(--text-muted)]">
                    {cert.issuer} {cert.date ? `· ${cert.date}` : ""}
                  </p>
                  {cert.url && (
                    <a
                      href={cert.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[12px] text-[var(--accent)] hover:underline"
                    >
                      Verify Credential <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {cert.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cert.image_url}
                      alt={cert.title}
                      className="mt-3 h-28 w-full rounded-[6px] border border-[var(--border)] object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {Array.isArray(profile.custom_sections) &&
          (profile.custom_sections as CustomSectionItem[]).map((sec, idx) => (
            <section
              key={idx}
              className="mt-8 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6"
            >
              <h2 className="text-[15px] font-semibold">{sec.title}</h2>
              <p className="mt-2 whitespace-pre-line text-[13px] text-[var(--text-muted)]">
                {sec.content}
              </p>
            </section>
          ))}
      </main>
      <PublicFooter />
    </div>
  );
}
