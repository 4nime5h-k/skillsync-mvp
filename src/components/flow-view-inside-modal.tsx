"use client";

import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Layers,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Flow } from "@/lib/types";
import { getFlowRatingSummary } from "@/lib/ratings";
import { getAuthenticFlowModules } from "@/lib/flow-curricula";
import { BadgeEmblem } from "./badge-emblem";

interface StepRow {
  id: string;
  step_order: number;
  level: string;
  title: string;
  description: string;
}

interface FlowViewInsideModalProps {
  flow: Flow | null;
  prerequisiteName?: string;
  isEnrolled?: boolean;
  isSaved?: boolean;
  onClose: () => void;
  onEnroll?: (flow: Flow) => void;
  onToggleSave?: (flowId: string) => void;
}

export function FlowViewInsideModal({
  flow,
  prerequisiteName,
  isEnrolled = false,
  isSaved = false,
  onClose,
  onEnroll,
  onToggleSave,
}: FlowViewInsideModalProps) {
  const [steps, setSteps] = useState<StepRow[]>([]);
  const [loadingSteps, setLoadingSteps] = useState(false);

  useEffect(() => {
    if (!flow) return;
    const loadSteps = async () => {
      setLoadingSteps(true);
      const supabase = createClient();
      const { data } = await supabase
        .from("flow_steps")
        .select("id, step_order, level, title, description")
        .eq("flow_id", flow.id)
        .order("step_order");
      setSteps((data as StepRow[]) || []);
      setLoadingSteps(false);
    };
    queueMicrotask(() => {
      void loadSteps();
    });
  }, [flow]);

  if (!flow) return null;

  const rating = getFlowRatingSummary(flow);
  const isBuildPath = (flow.level_tier ?? 1) >= 2;
  const displayModules = getAuthenticFlowModules(flow, steps);

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/65 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[14px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hack The Box-Style Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <BadgeEmblem badgeName={flow.badge_name} flowTitle={flow.title} compact />
              <span
                className={`rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-medium ${
                  isBuildPath
                    ? "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]"
                    : "border-[#27A644]/40 bg-[#27A644]/10 text-[#27A644]"
                }`}
              >
                {isBuildPath ? "Build Path" : "Learn Path"}
              </span>
              <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                {flow.is_paid ? `$${flow.price_usd ?? 19} · 2-Yr Cert` : "Free · 1 Cr/Module"}
              </span>
            </div>
            <h2 className="text-[20px] font-semibold leading-snug">{flow.title}</h2>
            {prerequisiteName && (
              <p className="text-[12px] text-[var(--text-muted)]">
                Suggested after completing{" "}
                <strong className="text-[var(--text-secondary)]">{prerequisiteName}</strong>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[6px] p-1 text-[var(--text-muted)] hover:bg-[var(--surface-hover)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Overview */}
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              What You&apos;ll Learn
            </p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
              {flow.description}
            </p>
          </div>

          {/* Exam, Validity & Path Specs */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-faint)]">
                <Layers className="h-3 w-3" /> Modules
              </div>
              <p className="mt-1 text-[13px] font-semibold">
                {displayModules.length} Guided Steps
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                180-day active module validity
              </p>
            </div>
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-faint)]">
                <ShieldCheck className="h-3 w-3" /> Final Exam
              </div>
              <p className="mt-1 text-[13px] font-semibold">
                Max 30 Qs · {flow.pass_threshold}% Gate
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                Timed practical assessment
              </p>
            </div>
            <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-faint)]">
                <Clock className="h-3 w-3" /> Credential Validity
              </div>
              <p className="mt-1 text-[13px] font-semibold">
                {flow.is_paid ? "2 Years (Renewable)" : "Verified Badge"}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                {flow.is_paid ? "Retake exam to renew" : "Expert-validated build"}
              </p>
            </div>
          </div>

          {/* Module Breakdown */}
          <div>
            <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
              Module Breakdown
            </p>
            {loadingSteps ? (
              <p className="text-[12px] text-[var(--text-muted)]">Loading modules...</p>
            ) : (
              <div className="space-y-2">
                {displayModules.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-start justify-between gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-[13px] font-medium">
                        <span className="mr-1.5 font-mono text-[11px] text-[var(--accent)]">
                          0{s.step_order}
                        </span>
                        {s.title}
                      </p>
                      {s.description && (
                        <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                          {s.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="font-mono text-[10px] text-[var(--text-faint)]">
                        {s.duration}
                      </span>
                      <span className="rounded border border-[var(--border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-faint)]">
                        {s.level}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Play Store-Style Weighted Validator Rating */}
          <div className="rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-faint)]">
                  Validator &amp; Learner Rating (Weighted)
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-[28px] font-semibold">{rating.average}</span>
                  <span className="inline-flex items-center gap-0.5 text-[#F59E0B]">
                    <Star className="h-4 w-4 fill-current" />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {rating.reviewCount} reviews · Score {rating.weightedScore}
                  </span>
                </div>
              </div>
              <div className="w-full max-w-[220px] space-y-1">
                {[5, 4, 3, 2, 1].map((star, idx) => (
                  <div key={star} className="flex items-center gap-2 text-[10px]">
                    <span className="w-3 font-mono text-[var(--text-muted)]">{star}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface)]">
                      <div
                        className="h-full rounded-full bg-[#27A644]"
                        style={{ width: `${rating.distribution[idx]}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions: Enroll + Save for Later (or Close Preview) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] bg-[var(--surface)] px-6 py-3.5">
          {onToggleSave ? (
            <button
              type="button"
              onClick={() => onToggleSave(flow.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[6px] border px-3.5 text-[12px] font-medium transition ${
                isSaved
                  ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
              {isSaved ? "Saved for Later" : "Save for later"}
            </button>
          ) : (
            <span className="font-mono text-[11px] text-[var(--text-faint)]">
              Syllabus &amp; Gate Preview
            </span>
          )}

          {onEnroll ? (
            <button
              type="button"
              onClick={() => onEnroll(flow)}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] bg-[var(--btn-primary-bg)] px-5 text-[12px] font-medium text-[var(--btn-primary-fg)]"
            >
              {isEnrolled ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Open Flow
                </>
              ) : (
                <>
                  Enroll Now <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[var(--border-strong)] bg-[var(--bg)] px-4 text-[12px] font-medium hover:bg-[var(--surface-hover)]"
            >
              Close Preview
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
