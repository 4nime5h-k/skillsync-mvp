import Link from "next/link";
import { Award, ExternalLink, FolderGit2, Globe } from "lucide-react";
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
          <h1 className="text-xl font-semibold">Supabase not configured</h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            Add your Supabase keys to <code className="font-mono">.env.local</code> to load public profiles.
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
          <p className="font-mono text-xs text-[var(--text-muted)]">404</p>
          <h1 className="mt-2 text-2xl font-semibold">Profile @{username} not found</h1>
          <Link href="/" className="mt-6 inline-block text-sm text-[var(--accent)] hover:underline">
            Back to SkillSync
          </Link>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const [{ data: credentials }, { data: approvedProjects }] = await Promise.all([
    supabase
      .from("credentials")
      .select("id, awarded_at, domains(name), flows(title)")
      .eq("user_id", profile.id)
      .order("awarded_at", { ascending: false }),
    supabase
      .from("project_submissions")
      .select("id, github_url, demo_url, explanation, updated_at, flows(title), flow_end_projects(title)")
      .eq("user_id", profile.id)
      .eq("status", "approved")
      .order("updated_at", { ascending: false }),
  ]);

  const shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
    `https://skillsync.app/u/${profile.username}`
  )}`;

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-semibold">{profile.full_name || profile.username}</h1>
              <span className="rounded border border-[var(--border)] bg-[var(--surface-muted)] px-2 py-0.5 font-mono text-xs text-[var(--text-muted)]">
                @{profile.username}
              </span>
            </div>
            {profile.bio && <p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">{profile.bio}</p>}
            {profile.github_url && (
              <a
                href={profile.github_url}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 font-mono text-xs text-[var(--accent)] hover:underline"
              >
                <FolderGit2 className="h-3.5 w-3.5" /> {profile.github_url}
              </a>
            )}
          </div>

          <a
            href={shareUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-muted)] px-3.5 text-xs font-medium hover:bg-[var(--bg)]"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Share on LinkedIn
          </a>
        </div>

        {/* Verified Credentials */}
        <section className="mt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verified Credentials ({credentials?.length || 0})
          </h2>
          {credentials && credentials.length > 0 ? (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {credentials.map((cred: Record<string, unknown>) => {
                const dom = cred.domains as { name?: string } | null;
                const flw = cred.flows as { title?: string } | null;
                return (
                  <div
                    key={String(cred.id)}
                    className="flex items-start gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4"
                  >
                    <Award className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                    <div>
                      <p className="text-sm font-semibold">{dom?.name || "Verified Domain"}</p>
                      <p className="text-xs text-[var(--text-muted)]">{flw?.title}</p>
                      <p className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
                        Issued {new Date(String(cred.awarded_at)).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--text-muted)]">No verified credentials yet.</p>
          )}
        </section>

        {/* Approved Projects */}
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Verified Projects &amp; Explanations ({approvedProjects?.length || 0})
          </h2>
          {approvedProjects && approvedProjects.length > 0 ? (
            <div className="mt-3 space-y-4">
              {approvedProjects.map((sub: Record<string, unknown>) => {
                const flw = sub.flows as { title?: string } | null;
                const ep = sub.flow_end_projects as { title?: string } | null;
                return (
                  <div
                    key={String(sub.id)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold">{ep?.title || flw?.title || "End Project"}</h3>
                        <p className="text-xs text-[var(--text-muted)]">{flw?.title}</p>
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={String(sub.github_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--surface-muted)]"
                        >
                          <FolderGit2 className="h-3.5 w-3.5" /> GitHub
                        </a>
                        {Boolean(sub.demo_url) && (
                          <a
                            href={String(sub.demo_url)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-[var(--border)] px-2.5 py-1 text-xs hover:bg-[var(--surface-muted)]"
                          >
                            <Globe className="h-3.5 w-3.5" /> Live Demo
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--text-muted)]">
                      {String(sub.explanation)}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-3 text-sm text-[var(--text-muted)]">No approved project submissions yet.</p>
          )}
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
