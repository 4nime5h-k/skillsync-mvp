"use client";

import { Coins, Layers } from "lucide-react";
import { Flow } from "@/lib/types";
import { BadgeEmblem } from "./badge-emblem";
import { ExpandableText } from "./expandable-text";

interface FlowCardProps {
  flow: Flow;
  moduleCount?: number;
  footer: React.ReactNode;
}

function tierLabel(tier?: number): string {
  if (tier === 3) return "Advanced";
  if (tier === 2) return "Intermediate";
  return "Beginner";
}

export function FlowCard({ flow, moduleCount = 5, footer }: FlowCardProps) {
  const borderCls = flow.is_expert_designed
    ? "border-[#D946EF]/50"
    : flow.is_recruiter_designed
    ? "border-[#F59E0B]/50"
    : "border-[var(--border)]";

  return (
    <div
      className={`flex flex-col justify-between rounded-[12px] border bg-[var(--surface)] p-5 transition hover:border-[var(--border-strong)] ${borderCls}`}
    >
      <div>
        {/* Top Row: Shield Badge Emblem + Level Tier + Credit Reward */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BadgeEmblem badgeName={flow.badge_name} flowTitle={flow.title} compact />
          <div className="flex items-center gap-1.5">
            <span
              title="Difficulty Tier (Level 1 Beginner, Level 2 Intermediate, Level 3 Advanced)"
              className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
            >
              {tierLabel(flow.level_tier)}
            </span>
            <span
              title="Earnable credits from modules + final test + verification"
              className="inline-flex items-center gap-1 rounded-[5px] bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#10B981]"
            >
              <Coins className="h-3 w-3" /> +{moduleCount * 10 + 125}
            </span>
          </div>
        </div>

        {/* Author Highlight Badges */}
        {(flow.is_expert_designed || flow.is_recruiter_designed) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {flow.is_expert_designed && (
              <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#D946EF]">
                Designed by Expert Validator
              </span>
            )}
            {flow.is_recruiter_designed && (
              <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                Sponsored by Recruiter
              </span>
            )}
          </div>
        )}

        {/* Title & Clamped Description with "View more" */}
        <h2 className="mt-3 text-[16px] font-semibold leading-snug">{flow.title}</h2>
        <ExpandableText text={flow.description} lines={2} className="mt-1.5" />

        {/* Meta + Tags */}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-faint)]">
          <span className="inline-flex items-center gap-1 font-mono">
            <Layers className="h-3 w-3" /> {moduleCount} Modules
          </span>
          <span>·</span>
          <span className="font-mono uppercase">{flow.submission_link_type}</span>
          <span>·</span>
          <span className="font-mono">{flow.is_paid ? `$${flow.price_usd ?? 19}` : "Free"}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {(flow.required_tags || []).slice(0, 5).map((t) => (
            <span
              key={t}
              className="rounded-[4px] border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]"
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-[var(--border)] pt-3.5">{footer}</div>
    </div>
  );
}
