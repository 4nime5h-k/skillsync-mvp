import Link from "next/link";
import { Award, CheckCircle2, ExternalLink } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { createClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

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

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
        <PublicNavbar />
        <main className="mx-auto max-w-3xl flex-1 px-4 py-24 text-center">
          <p className="font-mono text-[12px] text-[var(--text-muted)]">404</p>
          <h1 className="mt-2 text-[24px] font-semibold">@{username} not found</h1>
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
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[24px] font-semibold tracking-[-0.015em]">
              {profile.full_name || profile.username}
            </h1>
            <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              @{profile.username}
            </span>
          </div>
          {profile.bio && (
            <p className="mt-2 max-w-2xl text-[14px] text-[var(--text-muted)]">{profile.bio}</p>
          )}
        </div>

        {/* Verified Badges */}
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verified Badges ({badges?.length || 0})
          </h2>
          {badges && badges.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
      </main>
      <PublicFooter />
    </div>
  );
}
