"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArrowRight, RotateCcw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import { FlowCard } from "@/components/flow-card";

interface EnrollmentRow {
  id: string;
  flow_id: string;
  status: string;
  mcq_passed: boolean;
  mcq_score_pct: number | null;
  flows: Flow | null;
}

export default function MyFlowsPage() {
  const [rows, setRows] = useState<EnrollmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("enrollments")
      .select("id, flow_id, status, mcq_passed, mcq_score_pct, flows(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setRows((data as unknown as EnrollmentRow[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void load();
    });
  }, []);

  const activeCount = rows.filter((r) => r.status === "active").length;

  const toggleArchive = async (row: EnrollmentRow) => {
    setError(null);
    const next = row.status === "active" ? "archived" : "active";
    if (next === "active" && activeCount >= 3) {
      setError("Max 3 active flows allowed. Archive another flow first.");
      return;
    }
    const supabase = createClient();
    await supabase.from("enrollments").update({ status: next }).eq("id", row.id);
    await load();
  };

  const removeEnrollment = async (row: EnrollmentRow) => {
    setError(null);
    const supabase = createClient();
    await supabase.from("enrollments").delete().eq("id", row.id);
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flows...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">My Flows</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Active slots: <span className="font-mono">{activeCount}/3</span>. Clicking Resume opens the dedicated flow workspace in a new tab.
          </p>
        </div>
        <Link
          href="/candidate/browse"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
        >
          Browse Flows <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {error && (
        <div className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
          {error}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No enrolled flows yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => {
            if (!r.flows) return null;
            return (
              <FlowCard
                key={r.id}
                flow={r.flows}
                footer={
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="rounded-full border border-[var(--border)] px-2 py-0.5 uppercase text-[var(--text-muted)]">
                        {r.status}
                      </span>
                      {r.mcq_passed && (
                        <span className="rounded-full bg-[#27A644]/15 px-2 py-0.5 text-[#27A644]">
                          Final Gate {r.mcq_score_pct}% ✓
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/candidate/flows/${r.flow_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                      >
                        Resume <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleArchive(r)}
                        title={r.status === "active" ? "Archive flow" : "Reactivate flow"}
                        className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                      >
                        {r.status === "active" ? (
                          <Archive className="h-3.5 w-3.5" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeEnrollment(r)}
                        title="Remove flow"
                        className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[#EB5757]/30 px-2.5 text-[12px] text-[#EB5757] hover:bg-[#EB5757]/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
