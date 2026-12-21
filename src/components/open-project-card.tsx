"use client";

import { Coins, Layers } from "lucide-react";
import { OpenProject } from "@/lib/types";
import { ExpandableText } from "./expandable-text";

interface OpenProjectCardProps {
  project: OpenProject;
  footer: React.ReactNode;
}

export function OpenProjectCard({ project, footer }: OpenProjectCardProps) {
  const borderCls = project.is_expert_designed
    ? "border-[#D946EF]/50"
    : project.is_recruiter_designed
    ? "border-[#F59E0B]/50"
    : "border-[var(--border)]";

  return (
    <div
      className={`flex flex-col justify-between rounded-[12px] border bg-[var(--surface)] p-5 transition hover:border-[var(--border-strong)] ${borderCls}`}
    >
      <div>
        {/* Top Row: Level + Credit Reward */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
              project.level === "advanced"
                ? "border-[#D946EF]/40 bg-[#D946EF]/10 text-[#D946EF]"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text-muted)]"
            }`}
          >
            {project.level === "advanced" ? "Advanced" : "Basic"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
            <Coins className="h-3 w-3" /> +{project.credits_reward} Credits
          </span>
        </div>

        {/* Author Highlight Badges */}
        {(project.is_expert_designed || project.is_recruiter_designed) && (
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {project.is_expert_designed && (
              <span className="rounded-full border border-[#D946EF]/40 bg-[#D946EF]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#D946EF]">
                Designed by Expert Validator
              </span>
            )}
            {project.is_recruiter_designed && (
              <span className="rounded-full border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#F59E0B]">
                Sponsored by Recruiter
              </span>
            )}
          </div>
        )}

        {/* Title + Clamped Description */}
        <h2 className="mt-3 text-[16px] font-semibold leading-snug">{project.title}</h2>
        <ExpandableText text={project.description} lines={2} className="mt-1.5" />

        {/* Meta + Tags */}
        <div className="mt-3 flex items-center gap-2 font-mono text-[11px] text-[var(--text-faint)]">
          <Layers className="h-3 w-3" />
          <span className="truncate">{project.track}</span>
        </div>

        <div className="mt-3 flex flex-wrap gap-1">
          {(project.tags || []).slice(0, 6).map((t) => (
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
