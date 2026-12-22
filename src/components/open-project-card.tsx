"use client";

import { Coins, Layers } from "lucide-react";
import { OpenProject } from "@/lib/types";
import { ExpandableText } from "./expandable-text";
import { CollapsibleTagRow } from "./collapsible-list";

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

  const accent = project.is_expert_designed
    ? "#D946EF"
    : project.is_recruiter_designed
    ? "#F59E0B"
    : project.level === "advanced"
    ? "#38BDF8"
    : "#10B981";

  return (
    <div
      className={`group flex flex-col justify-between overflow-hidden rounded-[12px] border bg-[var(--surface)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.16)] ${borderCls}`}
    >
      <div>
        {/* Vector Header Strip — Credits on left, Level on right-hand side */}
        <div
          className="relative flex h-11 items-center justify-between overflow-hidden border-b border-[var(--border)] px-4"
          style={{
            background: `linear-gradient(135deg, ${accent}1C 0%, transparent 72%)`,
          }}
        >
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
            viewBox="0 0 320 44"
            preserveAspectRatio="none"
            fill="none"
          >
            <polygon points="270,0 320,0 320,44 295,44" fill={`${accent}25`} />
            <path d="M0 34 H130 L146 20 H255" stroke={accent} strokeWidth="0.9" />
          </svg>
          <span className="relative z-10 inline-flex items-center gap-1 rounded-[5px] bg-[#10B981]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
            <Coins className="h-3 w-3" /> +{project.credits_reward} Credits
          </span>
          <span
            className={`relative z-10 ml-auto rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase ${
              project.level === "advanced"
                ? "border-[#D946EF]/40 bg-[#D946EF]/10 text-[#D946EF]"
                : "border-[var(--border)] bg-[var(--bg)]/85 text-[var(--text-muted)]"
            }`}
          >
            {project.level === "advanced" ? "Advanced" : "Basic"}
          </span>
        </div>

        <div className="p-5 pt-4">
          {/* Author Highlight Badges */}
          {(project.is_expert_designed || project.is_recruiter_designed || project.is_hackathon) && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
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
              {project.is_hackathon && (
                <span className="rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-medium text-[#38BDF8]">
                  Hackathon{project.hire_reward ? ` · ${project.hire_reward}` : ""}
                </span>
              )}
            </div>
          )}

          {/* Title + Clamped Description */}
          <h2 className="text-[16px] font-semibold leading-snug">{project.title}</h2>
          <ExpandableText text={project.description} lines={2} className="mt-1.5" />

          {/* Meta + 1-line Collapsible Tags */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[var(--text-faint)]">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Layers className="h-3 w-3 shrink-0" />
              <span className="truncate">{project.track}</span>
            </span>
            {project.build_guide && project.build_guide.length > 0 && (
              <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                {project.build_guide.length} build steps
              </span>
            )}
          </div>

          <div className="mt-3">
            <CollapsibleTagRow tags={project.tags || []} initialCount={3} />
          </div>
        </div>
      </div>

      <div className="border-t border-[var(--border)] px-5 py-3.5">{footer}</div>
    </div>
  );
}
