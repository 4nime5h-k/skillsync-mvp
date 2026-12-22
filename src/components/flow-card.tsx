"use client";

import { Clock, Coins, Layers, Star } from "lucide-react";
import { Flow } from "@/lib/types";
import { getFlowRatingSummary } from "@/lib/ratings";
import { BadgeEmblem } from "./badge-emblem";
import { ExpandableText } from "./expandable-text";
import { CollapsibleTagRow } from "./collapsible-list";

interface FlowCardProps {
  flow: Flow;
  moduleCount?: number;
  prerequisiteName?: string;
  footer: React.ReactNode;
}

function pathTypeLabel(tier?: number): { label: string; cls: string } {
  if ((tier ?? 1) >= 2) {
    return {
      label: "Build Path",
      cls: "border-[#38BDF8]/40 bg-[#38BDF8]/10 text-[#38BDF8]",
    };
  }
  return {
    label: "Learn Path",
    cls: "border-[#27A644]/40 bg-[#27A644]/10 text-[#27A644]",
  };
}

function getHeaderAccent(flow: Flow): string {
  if (flow.is_expert_designed) return "#D946EF";
  if (flow.is_recruiter_designed) return "#F59E0B";
  const t = (flow.track || "").toLowerCase();
  if (t.includes("cyber")) return "#F43F5E";
  if (t.includes("ai") || t.includes("data")) return "#A855F7";
  if (t.includes("devops") || t.includes("cloud")) return "#38BDF8";
  if (t.includes("ui")) return "#D946EF";
  return "#27A644";
}

export function FlowCard({ flow, moduleCount = 5, prerequisiteName, footer }: FlowCardProps) {
  const borderCls = flow.is_expert_designed
    ? "border-[#D946EF]/50"
    : flow.is_recruiter_designed
    ? "border-[#F59E0B]/50"
    : "border-[var(--border)]";
  const accent = getHeaderAccent(flow);
  const pathBadge = pathTypeLabel(flow.level_tier);
  const rating = getFlowRatingSummary(flow);

  return (
    <div
      className={`group flex flex-col justify-between overflow-hidden rounded-[12px] border bg-[var(--surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.16)] ${borderCls}`}
    >
      <div>
        {/* Bespoke Geometric Vector Header */}
        <div
          className="relative h-12 w-full overflow-hidden border-b border-[var(--border)]"
          style={{
            background: `linear-gradient(135deg, ${accent}1F 0%, transparent 72%)`,
          }}
        >
          <svg
            className="absolute inset-0 h-full w-full opacity-35"
            viewBox="0 0 320 48"
            preserveAspectRatio="none"
            fill="none"
          >
            <path d="M0 36 H90 L108 18 H210 L226 32 H320" stroke={accent} strokeWidth="1" />
            <circle cx="108" cy="18" r="2.5" fill={accent} />
            <circle cx="226" cy="32" r="2.5" fill={accent} />
            <path d="M260 0 L320 48 M280 0 L320 32" stroke={accent} strokeWidth="0.7" opacity="0.5" />
          </svg>
          <div className="relative z-10 flex h-full items-center justify-between gap-2 px-4">
            <BadgeEmblem badgeName={flow.badge_name} flowTitle={flow.title} compact />
            <span
              title={
                pathBadge.label === "Build Path"
                  ? "Build Path: deeper hands-on + real useful project"
                  : "Learn Path: theory + light hands-on"
              }
              className={`shrink-0 rounded-[5px] border px-2 py-0.5 font-mono text-[10px] font-medium ${pathBadge.cls}`}
            >
              {pathBadge.label}
            </span>
          </div>
        </div>

        <div className="p-5 pt-4">
          {/* Author Highlight + Rating + Credit Pill */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {flow.is_expert_designed && (
                <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#D946EF]">
                  Designed by Expert
                </span>
              )}
              {flow.is_recruiter_designed && (
                <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                  Sponsored
                </span>
              )}
              <span
                title={`Play Store weighted rating (${rating.weightedScore})`}
                className="inline-flex items-center gap-1 rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[#F59E0B]"
              >
                <Star className="h-2.5 w-2.5 fill-current" /> {rating.average} ({rating.reviewCount})
              </span>
            </div>
            <span
              title="Free flows award 1 credit per completed module (0 for overall completion)"
              className="inline-flex items-center gap-1 rounded-[5px] bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#10B981]"
            >
              <Coins className="h-3 w-3" /> +{moduleCount} Cr
            </span>
          </div>

          {/* Title & Clamped Description with "View more" */}
          <h2 className="mt-2.5 text-[16px] font-semibold leading-snug">{flow.title}</h2>
          <ExpandableText text={flow.description} lines={2} className="mt-1.5" />

          {/* Prerequisite Line */}
          {prerequisiteName && (
            <p className="mt-2 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
              Suggested after completing{" "}
              <strong className="font-medium text-[var(--text-secondary)]">{prerequisiteName}</strong>
            </p>
          )}

          {/* Meta + Validity + Tags */}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-faint)]">
            <span className="inline-flex items-center gap-1 font-mono">
              <Layers className="h-3 w-3" /> {moduleCount} Modules
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-mono">
              <Clock className="h-3 w-3" /> {flow.is_paid ? "Cert: 2y" : "Mod: 180d"}
            </span>
            <span>·</span>
            <span className="font-mono font-medium text-[var(--text-secondary)]">
              {flow.is_paid ? `$${flow.price_usd ?? 19}` : "Free"}
            </span>
          </div>

          <div className="mt-3">
            <CollapsibleTagRow tags={flow.required_tags || []} initialCount={4} />
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border)] px-5 py-3.5">{footer}</div>
    </div>
  );
}
