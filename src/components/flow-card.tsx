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

export function FlowCard({ flow, moduleCount = 5, footer }: FlowCardProps) {
  const borderCls = flow.is_expert_designed
    ? "border-[#D946EF]/50"
    : flow.is_recruiter_designed
    ? "border-[#F59E0B]/50"
    : "border-[var(--border)]";
  const accent = getHeaderAccent(flow);

  return (
    <div
      className={`group flex flex-col justify-between overflow-hidden rounded-[12px] border bg-[var(--surface)] transition hover:border-[var(--border-strong)] ${borderCls}`}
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
          <div className="relative z-10 flex h-full items-center justify-between px-4">
            <BadgeEmblem badgeName={flow.badge_name} flowTitle={flow.title} compact />
            <span
              title="Difficulty Tier (Level 1 Beginner, Level 2 Intermediate, Level 3 Advanced)"
              className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)]/80 px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)] backdrop-blur-sm"
            >
              {tierLabel(flow.level_tier)}
            </span>
          </div>
        </div>

        <div className="p-5 pt-4">
          {/* Author Highlight + Credit Pill */}
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex flex-wrap gap-1.5">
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
            <span
              title="Earnable credits upon Expert verification"
              className="inline-flex items-center gap-1 rounded-[5px] bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] font-medium text-[#10B981]"
            >
              <Coins className="h-3 w-3" /> +{moduleCount * 10 + 125}
            </span>
          </div>

          {/* Title & Clamped Description with "View more" */}
          <h2 className="mt-2.5 text-[16px] font-semibold leading-snug">{flow.title}</h2>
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
      </div>

      <div className="border-t border-[var(--border)] px-5 py-3.5">{footer}</div>
    </div>
  );
}
