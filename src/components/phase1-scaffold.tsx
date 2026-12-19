"use client";

import { useState } from "react";
import { TagPicker } from "./tag-picker";

interface KpiCard {
  label: string;
  value: string;
  delta: string;
}

export function Phase1Dashboard({
  title,
  subtitle,
  kpis,
  nextPhaseNote,
}: {
  title: string;
  subtitle: string;
  kpis: KpiCard[];
  nextPhaseNote: string;
}) {
  const [demoTags, setDemoTags] = useState<string[]>(["Figma", "HTML/CSS"]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.015em] text-[var(--text)]">
          {title}
        </h1>
        <p className="mt-1 text-[13px] text-[var(--text-muted)]">{subtitle}</p>
      </div>

      {/* Max 4 quiet KPI cards in one row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.slice(0, 4).map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">{kpi.label}</p>
            <p className="mt-2 font-mono text-[24px] font-semibold tracking-tight text-[var(--text)]">
              {kpi.value}
            </p>
            <p className="mt-1 text-[12px] text-[var(--text-faint)]">{kpi.delta}</p>
          </div>
        ))}
      </div>

      {/* Primary Work View + Tag Picker Verification */}
      <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <div>
          <h2 className="text-[15px] font-medium text-[var(--text)]">
            Phase 1 Shell &amp; Shared Components Ready
          </h2>
          <p className="mt-1 text-[13px] text-[var(--text-muted)]">{nextPhaseNote}</p>
        </div>

        <div className="border-t border-[var(--border)] pt-4">
          <p className="mb-2 text-[12px] font-medium text-[var(--text-secondary)]">
            Unified Expandable Tag Picker (collapsed by default — click to test):
          </p>
          <TagPicker selected={demoTags} onChange={setDemoTags} />
        </div>
      </div>
    </div>
  );
}
