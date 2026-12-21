import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BadgeEmblem } from "@/components/badge-emblem";

export default async function CandidateCredentialsPage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const { data: badges } = await supabase
    .from("verified_badges")
    .select("id, flow_id, badge_name, awarded_at, flows(title, is_paid), profiles:issuer_id(full_name, username)")
    .eq("user_id", profile.id)
    .order("awarded_at", { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Credentials</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Verified Badges issued by Expert Validators. Click any credential to inspect or print your certificate.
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
        <div className="grid items-start gap-3 sm:grid-cols-2">
          {badges.map((b: Record<string, unknown>) => {
            const flw = b.flows as { title?: string; is_paid?: boolean } | null;
            const issuer = b.profiles as { full_name?: string; username?: string } | null;
            return (
              <BadgeEmblem
                key={String(b.id)}
                badgeName={String(b.badge_name)}
                flowTitle={flw?.title}
                issuerName={issuer?.full_name || issuer?.username || "Expert Validator"}
                awardedAt={String(b.awarded_at)}
                recipientName={profile.full_name || profile.username}
                username={profile.username}
                certId={String(b.id)}
                isPaid={Boolean(flw?.is_paid)}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
