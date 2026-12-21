import Link from "next/link";
import { Award, CheckCircle2, Coins, Flame, HelpCircle, Layers, Sparkles, Trophy } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDomainRankTier, getGlobalRankTier, RANK_FORMULA_TOOLTIP } from "@/lib/ranks";

export default async function CandidateCreditsPage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const [{ data: transactions }, { data: badges }, { data: subs }] = await Promise.all([
    supabase
      .from("credit_transactions")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("verified_badges")
      .select("id, flows(track)")
      .eq("user_id", profile.id),
    supabase
      .from("submissions")
      .select("id, status, flows(track)")
      .eq("user_id", profile.id),
  ]);

  const credits = profile.credits ?? 0;
  const streak = profile.streak_days ?? 0;
  const badgeCount = badges?.length ?? 0;
  const rankScore = badgeCount * 100 + credits + streak * 15;
  const tier = getGlobalRankTier(rankScore, badgeCount);
  const progressPct = Math.min(100, Math.round((rankScore / 2000) * 100));

  // Build domain-specific ranks
  const domainMap: Record<string, { badges: number; submissions: number }> = {};
  for (const b of (badges as Array<{ flows?: { track?: string } | { track?: string }[] | null }>) || []) {
    const fl = Array.isArray(b.flows) ? b.flows[0] : b.flows;
    const tr = fl?.track || "General";
    domainMap[tr] = domainMap[tr] || { badges: 0, submissions: 0 };
    domainMap[tr].badges += 1;
  }
  for (const s of (subs as Array<{ flows?: { track?: string } | { track?: string }[] | null }>) || []) {
    const fl = Array.isArray(s.flows) ? s.flows[0] : s.flows;
    const tr = fl?.track || "General";
    domainMap[tr] = domainMap[tr] || { badges: 0, submissions: 0 };
    domainMap[tr].submissions += 1;
  }
  const domainRanks = Object.entries(domainMap).map(([track, counts]) => ({
    track,
    ...counts,
    ...getDomainRankTier(counts.badges, counts.submissions),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Credits &amp; Ranks</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Earn credits across modules, verified projects, and open challenges — and redeem them to discount or unlock paid flows.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/candidate/open-projects"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
          >
            <Layers className="h-3.5 w-3.5" /> Earn via Open Projects
          </Link>
          <Link
            href="/candidate/community"
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
          >
            <Trophy className="h-3.5 w-3.5" /> View Leaderboard
          </Link>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>Total Credits</span>
            <Coins className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="mt-2 font-mono text-[26px] font-semibold text-[#10B981]">{credits}</p>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>Active Streak</span>
            <Flame className="h-4 w-4 text-[#F97316]" />
          </div>
          <p className="mt-2 font-mono text-[26px] font-semibold text-[#F97316]">{streak} days</p>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>All-Domain Rank</span>
            <Trophy className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className={`mt-2 text-[20px] font-semibold ${tier.color}`}>
            {tier.label}{" "}
            <span className="font-mono text-[12px] font-normal text-[var(--text-muted)]">
              ({rankScore} pts)
            </span>
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
            <span>Verified Badges</span>
            <Award className="h-4 w-4 text-[#27A644]" />
          </div>
          <p className="mt-2 font-mono text-[26px] font-semibold">{badgeCount}</p>
        </div>
      </div>

      {/* Global Rank Tier Progress Bar (Formula behind ? hover tooltip) */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[14px] font-semibold">
              All-Domain Rank — <span className={tier.color}>{tier.label}</span>
            </h2>
            <span
              title={RANK_FORMULA_TOOLTIP}
              className="inline-flex cursor-help items-center text-[var(--text-faint)] hover:text-[var(--text)]"
            >
              <HelpCircle className="h-3.5 w-3.5" />
            </span>
          </div>
          <span className="font-mono text-[12px] text-[var(--text-secondary)]">
            {rankScore} / 2000 pts {tier.nextLabel ? `· Next: ${tier.nextLabel}` : ""}
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
          <div
            className="h-2 rounded-full bg-[#10B981] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10px] text-[var(--text-faint)]">
          <span>Bronze (0)</span>
          <span>Silver (300)</span>
          <span>Gold (900)</span>
          <span>Platinum (2000+ &amp; 3+ Badges)</span>
        </div>
      </div>

      {/* Domain-Specific Ranks */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[15px] font-medium">Domain-Specific Ranks</h2>
        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
          Each track has its own rank progression earned through verified flow projects in that domain.
        </p>
        {domainRanks.length === 0 ? (
          <p className="mt-3 text-[12px] text-[var(--text-faint)]">
            Complete and verify flows in a domain to unlock your first Domain Rank.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {domainRanks.map((d) => (
              <div
                key={d.track}
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-4 py-3"
              >
                <div>
                  <p className="text-[13px] font-semibold">{d.track}</p>
                  <p className="font-mono text-[11px] text-[var(--text-muted)]">
                    {d.badges} verified · {d.submissions} submissions
                  </p>
                </div>
                <span className={`font-mono text-[12px] font-semibold ${d.color}`}>{d.tier}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* How Credits Work */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[15px] font-medium">How Credits Are Earned &amp; Redeemed</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Module Quiz", "+1 Credit", "Pass each module check inside a Flow"],
            ["80% Final Gate", "+25 Credits", "Unlock project submission"],
            ["Expert Verification", "+100 Credits", "Project approved + badge issued"],
            ["Open Projects", "+60 to +150", "Credited once verified by Expert"],
            ["Paid Flow Discount", "10 Cr = $1 off", "Use earned credits on paid flows"],
          ].map(([title, pts, desc]) => (
            <div key={title} className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <p className="font-mono text-[12px] font-semibold text-[#10B981]">{pts}</p>
              <p className="mt-1 text-[13px] font-medium">{title}</p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Credit Ledger */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-[15px] font-medium">Credit History</h2>
        {!transactions || transactions.length === 0 ? (
          <p className="mt-3 text-[13px] text-[var(--text-muted)]">
            No credit transactions recorded yet. Pass a module quiz or get a project verified by an Expert Validator to start earning.
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border)]">
            {transactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <div>
                    <p className="text-[13px] font-medium">{tx.reason}</p>
                    <p className="font-mono text-[11px] text-[var(--text-faint)]">
                      {tx.category} · {new Date(tx.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[13px] font-semibold text-[#10B981]">
                  {tx.amount >= 0 ? `+${tx.amount}` : tx.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
