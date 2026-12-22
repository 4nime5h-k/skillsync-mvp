"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Archive, ArrowRight, Bookmark, Eye, RotateCcw, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import { FlowCard } from "@/components/flow-card";
import { SearchInput } from "@/components/search-input";
import { FlowViewInsideModal } from "@/components/flow-view-inside-modal";

interface EnrollmentRow {
  id: string;
  flow_id: string;
  status: string;
  mcq_passed: boolean;
  mcq_score_pct: number | null;
  flows: Flow | null;
}

const MAX_ACTIVE_FLOWS = 6;

export default function MyFlowPage() {
  const [rows, setRows] = useState<EnrollmentRow[]>([]);
  const [savedFlows, setSavedFlows] = useState<Flow[]>([]);
  const [allFlowsMap, setAllFlowsMap] = useState<Record<string, Flow>>({});
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [tab, setTab] = useState<"enrolled" | "saved">("enrolled");
  const [previewFlow, setPreviewFlow] = useState<Flow | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    let localSaved: string[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem("skillsync-saved-flows") || "[]");
      if (Array.isArray(parsed)) localSaved = parsed;
    } catch (err) {
      console.warn("Unable to read saved flows from localStorage:", err);
    }
    setSavedIds(localSaved);

    const [{ data: enrData }, { data: allFlows }] = await Promise.all([
      supabase
        .from("enrollments")
        .select("id, flow_id, status, mcq_passed, mcq_score_pct, flows(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase.from("flows").select("*").eq("status", "published"),
    ]);

    const fMap: Record<string, Flow> = {};
    for (const f of (allFlows as Flow[]) || []) {
      fMap[f.id] = f;
    }
    setAllFlowsMap(fMap);
    setRows((enrData as unknown as EnrollmentRow[]) || []);
    setSavedFlows(((allFlows as Flow[]) || []).filter((f) => localSaved.includes(f.id)));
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
    if (next === "active" && activeCount >= MAX_ACTIVE_FLOWS) {
      setError(`Max ${MAX_ACTIVE_FLOWS} active flows allowed. Archive another flow first.`);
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

  const removeSaved = (flowId: string) => {
    const next = savedIds.filter((id) => id !== flowId);
    setSavedIds(next);
    setSavedFlows((prev) => prev.filter((f) => f.id !== flowId));
    try {
      localStorage.setItem("skillsync-saved-flows", JSON.stringify(next));
    } catch (err) {
      console.warn("Unable to save flows to localStorage:", err);
    }
  };

  const enrollFromSaved = async (flow: Flow) => {
    setError(null);
    if (activeCount >= MAX_ACTIVE_FLOWS) {
      setError(`Max ${MAX_ACTIVE_FLOWS} active flows allowed. Archive another flow first.`);
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("enrollments").upsert(
      { user_id: user.id, flow_id: flow.id, status: "active" },
      { onConflict: "user_id,flow_id" }
    );
    removeSaved(flow.id);
    setTab("enrolled");
    await load();
  };

  if (loading) return <p className="text-[13px] text-[var(--text-muted)]">Loading flows...</p>;

  const q = searchQuery.trim().toLowerCase();
  const filteredEnrolled = rows.filter((r) => {
    if (!r.flows) return false;
    if (!q) return true;
    return (
      r.flows.title.toLowerCase().includes(q) ||
      r.flows.description.toLowerCase().includes(q) ||
      (r.flows.required_tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  const filteredSaved = savedFlows.filter((f) => {
    if (!q) return true;
    return (
      f.title.toLowerCase().includes(q) ||
      f.description.toLowerCase().includes(q) ||
      (f.required_tags || []).some((t) => t.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.015em]">My Flow</h1>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">
            Active slots: <span className="font-mono">{activeCount}/{MAX_ACTIVE_FLOWS}</span>. Search enrolled flows or revisit your Saved for Later bucket.
          </p>
        </div>
        <Link
          href="/candidate/browse"
          className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
        >
          Browse Flows <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Search + Enrolled / Saved for Later Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-1">
          <button
            type="button"
            onClick={() => setTab("enrolled")}
            className={`rounded-[6px] px-3 py-1 text-[12px] font-medium transition ${
              tab === "enrolled"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            Enrolled ({rows.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("saved")}
            className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1 text-[12px] font-medium transition ${
              tab === "saved"
                ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                : "text-[var(--text-muted)] hover:text-[var(--text)]"
            }`}
          >
            <Bookmark className="h-3 w-3" /> Save for later ({savedFlows.length})
          </button>
        </div>

        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search My Flow..."
          inputClassName="h-8 w-56"
        />
      </div>

      {error && (
        <div className="rounded-[6px] border border-[#EB5757]/30 bg-[#EB5757]/10 p-3 text-[12px] text-[#EB5757]">
          {error}
        </div>
      )}

      {tab === "enrolled" ? (
        filteredEnrolled.length === 0 ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
            {rows.length === 0 ? "No enrolled flows yet." : "No matching enrolled flows."}
          </div>
        ) : (
          <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEnrolled.map((r) => {
              if (!r.flows) return null;
              const prereqId = r.flows.prerequisite_flow_ids?.[0];
              const prereqName = prereqId ? allFlowsMap[prereqId]?.title : undefined;
              return (
                <FlowCard
                  key={r.id}
                  flow={r.flows}
                  prerequisiteName={prereqName}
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
                          onClick={() => setPreviewFlow(r.flows)}
                          title="View Inside"
                          className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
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
        )
      ) : filteredSaved.length === 0 ? (
        <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-8 text-center text-[13px] text-[var(--text-muted)]">
          No flows saved for later. Click &ldquo;View Inside&rdquo; on any flow in Browse Flows and hit &ldquo;Save for later&rdquo;.
        </div>
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSaved.map((flow) => {
            const prereqId = flow.prerequisite_flow_ids?.[0];
            const prereqName = prereqId ? allFlowsMap[prereqId]?.title : undefined;
            return (
              <FlowCard
                key={flow.id}
                flow={flow}
                prerequisiteName={prereqName}
                footer={
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => enrollFromSaved(flow)}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)]"
                    >
                      Enroll Now <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewFlow(flow)}
                      title="View Inside"
                      className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] text-[var(--text-muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--text)]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSaved(flow.id)}
                      title="Remove from saved"
                      className="inline-flex h-8 items-center rounded-[6px] border border-[var(--border)] px-2.5 text-[12px] text-[var(--text-muted)] hover:text-[#EB5757]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                }
              />
            );
          })}
        </div>
      )}
      <FlowViewInsideModal
        flow={previewFlow}
        isEnrolled={Boolean(previewFlow && rows.some((r) => r.flow_id === previewFlow.id))}
        isSaved={Boolean(previewFlow && savedIds.includes(previewFlow.id))}
        onClose={() => setPreviewFlow(null)}
        onToggleSave={(id) => {
          if (savedIds.includes(id)) removeSaved(id);
        }}
        onEnroll={(flow) => {
          setPreviewFlow(null);
          if (rows.some((r) => r.flow_id === flow.id)) {
            window.open(`/candidate/flows/${flow.id}`, "_blank", "noopener,noreferrer");
          } else {
            void enrollFromSaved(flow);
          }
        }}
      />
    </div>
  );
}
