import Link from "next/link";
import { Award, CheckCircle2, Coins, Flame, Layers, Sparkles, Trophy } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function rankTier(score: number) {
  if (score >= 1000) return { label: "Platinum", color: "text-[#D946EF]" };
  if (score >= 500) return { label: "Gold", color: "text-[#F0BF00]" };
  if (score >= 200) return { label: "Silver", color: "text-[var(--text)]" };
  return { label: "Builder", color: "text-[#10B981]" };
}

export default async function CandidateCreditsPage() {
  const { profile } = await requireRole(["candidate"]);
  const supabase = await createClient();

  const [{ data: transactions }, { data: badges }] = await Promise.all([
    supabase
      .from("credit_transactions")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("verified_badges").select("id").eq("user_id", profile.id),
  ]);

  const credits = profile.credits ?? 0;
  const streak = profile.streak_days ?? 0;
  const badgeCount = badges?.length ?? 0;
  const rankScore = badgeCount * 100 + credits + streak * 15;
  const tier = rankTier(rankScore);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Credits &amp; Streaks</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Every step check, flow gate, open project, verified badge, and community contribution increases your Credit Score and Leaderboard Rank.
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
            <span>Rank Tier</span>
            <Trophy className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className={`mt-2 text-[22px] font-semibold ${tier.color}`}>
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

      {/* Rank Tier Progress Bar */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[14px] font-semibold">
              Rank Progression — <span className={tier.color}>{tier.label}</span>
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
              Rank Score = (Verified Badges × 100) + Credits + (Streak Days × 15)
            </p>
          </div>
          <span className="font-mono text-[12px] text-[var(--text-secondary)]">
            {rankScore} / 1000 pts
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
          <div
            className="h-2 rounded-full bg-[#10B981] transition-all"
            style={{ width: `${Math.min(100, Math.round((rankScore / 1000) * 100))}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between font-mono text-[10px] text-[var(--text-faint)]">
          <span>Builder (0)</span>
          <span>Silver (200)</span>
          <span>Gold (500)</span>
          <span>Platinum (1000+)</span>
        </div>
      </div>

      {/* How Credits Work */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          <h2 className="text-[15px] font-medium">How Credits Are Earned</h2>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            ["Step 5-MCQ Check", "+10 Credits", "Pass any step quiz in a Flow"],
            ["80% Final Gate", "+25 Credits", "Unlock project submission"],
            ["Expert Verification", "+100 Credits", "Project approved + badge issued"],
            ["Open Projects", "+60 to +150", "Ship standalone challenges"],
            ["Community Post", "+5 Credits", "Share builds or help peers"],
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
            No credit transactions recorded yet. Pass a step quiz, submit an Open Project, or get verified by an Expert Validator to start earning.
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
                  +{tx.amount}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
