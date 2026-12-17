import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function CandidateCredentialsPage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const { data: credentials } = await supabase
    .from("credentials")
    .select("id, awarded_at, domains(name), flows(title)")
    .eq("user_id", profile.id)
    .order("awarded_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Verified Credentials</h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Earned when an Expert Validator approves your end project and written defense.
          </p>
        </div>
        <Link
          href={`/u/${profile.username}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
        >
          Public Showcase (/u/{profile.username}) <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!credentials || credentials.length === 0 ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
          No verified badges yet. Complete a flow and submit your end project to earn one.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {credentials.map((cred: Record<string, unknown>) => {
            const dom = cred.domains as { name?: string } | null;
            const flw = cred.flows as { title?: string } | null;
            return (
              <div
                key={String(cred.id)}
                className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-5"
              >
                <Award className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold">{dom?.name || "Verified Skill"}</p>
                  <p className="mt-0.5 text-xs text-[var(--text-muted)]">{flw?.title}</p>
                  <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
                    Awarded {new Date(String(cred.awarded_at)).toLocaleDateString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
