"use client";

import { BookOpen, CheckCircle2, ExternalLink } from "lucide-react";

export interface ModuleResourceItem {
  label: string;
  url: string;
  kind?: string;
}

interface ModuleCardProps {
  stepOrder: number;
  level: string;
  title: string;
  description: string;
  completed?: boolean;
  primaryResource: { label: string; url: string };
  extraResources?: ModuleResourceItem[];
  renderResourceIcon?: (kind: string) => React.ReactNode;
  children?: React.ReactNode;
}

export function ModuleCard({
  stepOrder,
  level,
  title,
  description,
  completed = false,
  primaryResource,
  extraResources = [],
  renderResourceIcon,
  children,
}: ModuleCardProps) {
  return (
    <div className="space-y-5 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 transition-colors">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Module {stepOrder} · {level}
          </span>
          {completed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#27A644]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#27A644]">
              <CheckCircle2 className="h-3.5 w-3.5" /> Module Completed (+10 Credits)
            </span>
          )}
        </div>
        <h2 className="mt-2.5 text-[18px] font-semibold tracking-[-0.01em]">{title}</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-muted)]">
          {description}
        </p>
      </div>

      <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
          Where to Learn Free (YouTube · Docs · GitHub · Community)
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <a
            href={primaryResource.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-3 py-2.5 text-[12px] font-medium transition hover:-translate-y-0.5 hover:border-[var(--accent)]"
          >
            <span className="flex items-center gap-2 truncate">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="truncate">Primary: {primaryResource.label}</span>
            </span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>

          {extraResources.map((res, rIdx) => (
            <a
              key={rIdx}
              href={res.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5 text-[12px] transition hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
            >
              <span className="flex items-center gap-2 truncate">
                {renderResourceIcon ? renderResourceIcon(res.kind || "") : <BookOpen className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />}
                <span className="truncate">{res.label}</span>
              </span>
              <ExternalLink className="h-3 w-3 shrink-0 text-[var(--text-faint)]" />
            </a>
          ))}
        </div>
      </div>

      {children}
    </div>
  );
}
