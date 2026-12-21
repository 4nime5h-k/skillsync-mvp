"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Coins, Lock, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import { FlowCard } from "@/components/flow-card";
import { CollapsibleListSection, CollapsibleTagRow } from "@/components/collapsible-list";

export default function BrowseFlowsPage() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
  const [myCredits, setMyCredits] = useState<number>(0);
  const [trackFilter, setTrackFilter] = useState<string>("All");
  const [tierFilter, setTierFilter] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const [{ data: fls }, { data: enrs }, { data: prof }] = await Promise.all([
      supabase.from("flows").select("*").eq("status", "published").order("created_at"),
      user
        ? supabase
            .from("enrollments")
            .select("flow_id")
            .eq("user_id", user.id)
            .eq("status", "active")
        : Promise.resolve({ data: [] }),
      user
        ? supabase.from("profiles").select("credits").eq("id", user.id).single()
        : Promise.resolve({ data: null }),
    ]);

    setFlows((fls as Flow[]) || []);
    setActiveIds(new Set((enrs || []).map((e: { flow_id: string }) => e.flow_id)));
    setMyCredits(prof?.credits ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const enroll = async (flow: Flow, useCredits = false) => {
    setError(null);
    if (activeIds.size >= 3 && !activeIds.has(flow.id)) {
      setError("You already have 3 active flows. Archive or remove one in My Flows first.");
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    if (useCredits && flow.is_paid) {
      const creditCost = Math.min(myCredits, (flow.price_usd ?? 19) * 10);
      if (creditCost > 0) {
        await supabase
          .from("profiles")
          .update({ credits: Math.max(0, myCredits - creditCost) })
          .eq("id", user.id);
        await supabase.from("credit_transactions").insert({
          user_id: user.id,
          amount: -creditCost,
          reason: `Redeemed credits for ${flow.title}`,
          category: "redemption",
        });
        setMyCredits((c) => Math.max(0, c - creditCost));
      }
    }

    const { error: enrErr } = await supabase.from("enrollments").upsert(
      {
        user_id: user.id,
        flow_id: flow.id,
        status: "active",
      },
      { onConflict: "user_id,flow_id" }
    );

    if (enrErr) {
      setError(enrErr.message);
      return;
    }

    setActiveIds((prev) => new Set([...prev, flow.id]));
    window.open(`/candidate/flows/${flow.id}`, "_blank", "noopener,noreferrer");
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flows...</p>;

  const tracks = ["All", ...Array.from(new Set(flows.map((f) => f.track || "General")))];
  const q = searchQuery.trim().toLowerCase();
  const visibleFlows = flows.filter((f) => {
    const trackOk = trackFilter === "All" || (f.track || "General") === trackFilter;
    const tierOk = tierFilter === 0 || (f.level_tier ?? 1) === tierFilter;
    const searchOk =
      !q ||
      f.title.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      (f.required_tags || []).some((t) => t.toLowerCase().includes(q));
    return trackOk && tierOk && searchOk;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
            Google Skills-Style Catalog
          </p>
          <h1 className="mt-1 text-[24px] font-semibold tracking-[-0.015em]">
            Browse Learning Paths ({visibleFlows.length})
          </h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Active slots: <span className="font-mono">{activeIds.size}/3</span> · Your Credits:{" "}
            <span className="font-mono text-[#10B981]">{myCredits}</span> (10 Credits = $1 off paid paths).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-faint)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search paths or skills..."
              className="h-8 w-52 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[12px] outline-none"
            />
          </div>
          <div className="flex items-center gap-1">
            {[
              [0, "All Tiers"],
              [1, "Beginner"],
              [2, "Intermediate"],
              [3, "Advanced"],
            ].map(([tVal, label]) => (
              <button
                key={String(tVal)}
                type="button"
                onClick={() => setTierFilter(Number(tVal))}
                className={`rounded-[6px] border px-2.5 py-1 font-mono text-[11px] transition ${
                  tierFilter === Number(tVal)
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Collapsible Domain Tag Strip */}
      <CollapsibleTagRow
        tags={tracks}
        initialCount={6}
        selectedTag={trackFilter}
        onSelect={setTrackFilter}
      />

      {error && (
        <div className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
          {error}
        </div>
      )}

      <CollapsibleListSection
        items={visibleFlows}
        limit={9}
        renderItems={(items) => (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((flow) => {
              const enrolled = activeIds.has(flow.id);
              const atLimit = activeIds.size >= 3 && !enrolled;
              const price = flow.price_usd ?? 19;
              const maxDiscountDollars = Math.min(price, Math.floor(myCredits / 10));
              const finalPrice = Math.max(0, price - maxDiscountDollars);

              return (
                <FlowCard
                  key={flow.id}
                  flow={flow}
                  footer={
                    enrolled ? (
                      <Link
                        href={`/candidate/flows/${flow.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] border border-[#27A644]/40 bg-[#27A644]/10 px-3 text-[12px] font-medium text-[#27A644] hover:bg-[#27A644]/15"
                      >
                        <Check className="h-3.5 w-3.5" /> Resume Flow (New Tab)
                      </Link>
                    ) : flow.is_paid && maxDiscountDollars > 0 ? (
                      <button
                        type="button"
                        disabled={atLimit}
                        onClick={() => enroll(flow, true)}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#10B981] px-3.5 text-[12px] font-medium text-white disabled:opacity-50"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        {finalPrice === 0
                          ? `Unlock Free (${price * 10} Cr)`
                          : `Redeem $${maxDiscountDollars} off → $${finalPrice}`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={atLimit}
                        onClick={() => enroll(flow, false)}
                        className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {atLimit ? (
                          <>
                            <Lock className="h-3.5 w-3.5" /> 3/3 Limit Reached
                          </>
                        ) : (
                          <>
                            Start Flow <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    )
                  }
                />
              );
            })}
          </div>
        )}
      />
    </div>
  );
}
