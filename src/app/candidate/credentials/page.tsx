import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, ExternalLink, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function CandidateCredentialsPage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const { data: badges } = await supabase
    .from("verified_badges")
    .select("id, flow_id, badge_name, awarded_at, flows(title, next_flow_ids), profiles:issuer_id(full_name, username)")
    .eq("user_id", profile.id)
    .order("awarded_at", { ascending: false });

  const earnedFlowIds = new Set((badges || []).map((b) => String(b.flow_id)));
  const recommendedNextIds = Array.from(
    new Set(
      (badges || []).flatMap((b: Record<string, unknown>) => {
        const flw = b.flows as { next_flow_ids?: string[] } | null;
        return flw?.next_flow_ids || [];
      })
    )
  ).filter((id) => !earnedFlowIds.has(id));

  const { data: nextFlows } =
    recommendedNextIds.length > 0
      ? await supabase
          .from("flows")
          .select("id, title, badge_name, level_tier, is_expert_designed")
          .in("id", recommendedNextIds)
          .eq("status", "published")
      : { data: [] };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Credentials</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Verified Badges issued by Expert Validators after reviewing your build &amp; explanation.
          </p>
        </div>
        <Link
          href={`/u/${profile.username}`}
          target="_blank"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
        >
          Public Showcase (/u/{profile.username}) <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      {!badges || badges.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No Verified Badges yet. Complete a flow and pass Expert Validation to earn your first badge.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {badges.map((b: Record<string, unknown>) => {
            const flw = b.flows as { title?: string } | null;
            const issuer = b.profiles as { full_name?: string; username?: string } | null;
            return (
              <div
                key={String(b.id)}
                className="flex items-start gap-3 rounded-[12px] border border-[#27A644]/30 bg-[#27A644]/10 p-5"
              >
                <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#27A644]" />
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#27A644]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {String(b.badge_name)}
                  </p>
                  <p className="mt-0.5 text-[12px] text-[var(--text-secondary)]">{flw?.title}</p>
                  <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
                    Issued by {issuer?.full_name || issuer?.username || "Expert Validator"} ·{" "}
                    {new Date(String(b.awarded_at)).toLocaleDateString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {nextFlows && nextFlows.length > 0 && (
        <section className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-[15px] font-medium">What to Learn Next</h2>
          </div>
          <p className="mt-1 text-[12px] text-[var(--text-muted)]">
            Level 2 &amp; follow-up flows unlocked by your verified credentials.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {nextFlows.map((nf) => (
              <Link
                key={nf.id}
                href={`/candidate/flows/${nf.id}`}
                className={`flex items-center justify-between rounded-[8px] border bg-[var(--bg)] p-4 transition hover:border-[var(--border-strong)] ${
                  nf.is_expert_designed ? "border-[#D946EF]/45" : "border-[var(--border)]"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[13px] font-medium">{nf.title}</span>
                    {nf.is_expert_designed && (
                      <span className="rounded-full bg-[#D946EF]/15 px-2 py-0.5 text-[10px] font-medium text-[#D946EF]">
                        Expert Designed
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                    Level {nf.level_tier ?? 1} · {nf.badge_name}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
