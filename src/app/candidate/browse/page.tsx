"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Lock, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import { FlowCard } from "@/components/flow-card";

export default function BrowseFlowsPage() {
  const [flows, setFlows] = useState<Flow[]>([]);
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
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

    const [{ data: fls }, { data: enrs }] = await Promise.all([
      supabase.from("flows").select("*").eq("status", "published").order("created_at"),
      user
        ? supabase
            .from("enrollments")
            .select("flow_id")
            .eq("user_id", user.id)
            .eq("status", "active")
        : Promise.resolve({ data: [] }),
    ]);

    setFlows((fls as Flow[]) || []);
    setActiveIds(new Set((enrs || []).map((e: { flow_id: string }) => e.flow_id)));
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const enroll = async (flowId: string) => {
    setError(null);
    if (activeIds.size >= 3 && !activeIds.has(flowId)) {
      setError("You already have 3 active flows. Archive or remove one in My Flows first.");
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { error: enrErr } = await supabase.from("enrollments").upsert(
      {
        user_id: user.id,
        flow_id: flowId,
        status: "active",
      },
      { onConflict: "user_id,flow_id" }
    );

    if (enrErr) {
      setError(enrErr.message);
      return;
    }

    setActiveIds((prev) => new Set([...prev, flowId]));
    window.open(`/candidate/flows/${flowId}`, "_blank", "noopener,noreferrer");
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
            Active slots: <span className="font-mono">{activeIds.size}/3</span>. Every path opens in a dedicated tab with 5 modules, an 80% final exam, and a project brief.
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

      <div className="flex flex-wrap gap-1.5">
        {tracks.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTrackFilter(t)}
            className={`rounded-[6px] border px-2.5 py-1 text-[12px] font-medium transition ${
              trackFilter === t
                ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleFlows.map((flow) => {
          const enrolled = activeIds.has(flow.id);
          const atLimit = activeIds.size >= 3 && !enrolled;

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
                ) : (
                  <button
                    type="button"
                    disabled={atLimit}
                    onClick={() => enroll(flow.id)}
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
    </div>
  );
}
