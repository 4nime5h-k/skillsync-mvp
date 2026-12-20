"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";

export default function BrowseFlowsPage() {
  const router = useRouter();
  const [flows, setFlows] = useState<Flow[]>([]);
  const [activeIds, setActiveIds] = useState<Set<string>>(new Set());
  const [trackFilter, setTrackFilter] = useState<string>("All");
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
      setError("You already have 3 active flows. Archive one in My Flows first.");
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

    router.push(`/candidate/flows/${flowId}`);
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flows...</p>;

  const tracks = ["All", ...Array.from(new Set(flows.map((f) => f.track || "General")))];
  const visibleFlows =
    trackFilter === "All" ? flows : flows.filter((f) => (f.track || "General") === trackFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em]">Browse Flows ({flows.length})</h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">
          Active slots: <span className="font-mono">{activeIds.size}/3</span>. Each flow has free curated resources, an 80% practical MCQ gate, and a tag-filtered project submission.
        </p>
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

      <div className="grid gap-4 sm:grid-cols-2">
        {visibleFlows.map((flow) => {
          const enrolled = activeIds.has(flow.id);
          const atLimit = activeIds.size >= 3 && !enrolled;

          return (
            <div
              key={flow.id}
              className={`flex flex-col justify-between rounded-[12px] border bg-[var(--surface)] p-5 ${
                flow.is_expert_designed
                  ? "border-[#D946EF]/45"
                  : flow.is_recruiter_designed
                  ? "border-[#F59E0B]/45"
                  : "border-[var(--border)]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-[#27A644]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#27A644]">
                      {flow.badge_name}
                    </span>
                    {flow.is_expert_designed && (
                      <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2 py-0.5 text-[11px] font-medium text-[#D946EF]">
                        Designed by Expert Validator
                      </span>
                    )}
                    {flow.is_recruiter_designed && (
                      <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2 py-0.5 text-[11px] font-medium text-[#F59E0B]">
                        Sponsored by Recruiter
                      </span>
                    )}
                    {(flow.level_tier ?? 1) > 1 && (
                      <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                        Level {flow.level_tier}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                      {flow.is_paid ? `$${flow.price_usd ?? 19}` : "Free"}
                    </span>
                    <span className="font-mono text-[11px] uppercase text-[var(--text-faint)]">
                      {flow.submission_link_type}
                    </span>
                  </div>
                </div>
                <h2 className="mt-3 text-[16px] font-semibold">{flow.title}</h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
                  {flow.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(flow.required_tags || []).map((t) => (
                    <span
                      key={t}
                      className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                {enrolled ? (
                  <button
                    type="button"
                    onClick={() => router.push(`/candidate/flows/${flow.id}`)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#27A644]/40 bg-[#27A644]/10 px-3 text-[12px] font-medium text-[#27A644]"
                  >
                    <Check className="h-3.5 w-3.5" /> Enrolled — Open Flow
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={atLimit}
                    onClick={() => enroll(flow.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {atLimit ? (
                      <>
                        <Lock className="h-3.5 w-3.5" /> 3/3 Limit Reached
                      </>
                    ) : (
                      <>
                        Enroll &amp; Start <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
