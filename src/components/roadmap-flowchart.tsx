import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { RoadmapNode, RoadmapNodeStatus } from "@/lib/types";

const STATUS_STYLE: Record<
  RoadmapNodeStatus,
  { border: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  completed: {
    border: "border-[#27A644]/35 bg-[#27A644]/5 opacity-80",
    badge: "bg-[#27A644]/15 text-[#27A644]",
    icon: CheckCircle2,
  },
  in_review: {
    border: "border-[#F0BF00]/40 bg-[#F0BF00]/5",
    badge: "bg-[#F0BF00]/15 text-[#F0BF00]",
    icon: Clock,
  },
  gap: {
    border: "border-[#EB5757]/40 bg-[#EB5757]/5",
    badge: "bg-[#EB5757]/15 text-[#EB5757]",
    icon: AlertCircle,
  },
  revision: {
    border: "border-[#F0BF00]/40 bg-[#F0BF00]/5",
    badge: "bg-[#F0BF00]/15 text-[#F0BF00]",
    icon: RotateCcw,
  },
  next_up: {
    border: "border-[#5E6AD2]/50 bg-[#5E6AD2]/10",
    badge: "bg-[#5E6AD2]/20 text-[#5E6AD2]",
    icon: Sparkles,
  },
  passed: {
    border: "border-[#27A644]/40 bg-[#27A644]/5",
    badge: "bg-[#27A644]/15 text-[#27A644]",
    icon: CheckCircle2,
  },
};

export function RoadmapFlowchart({ nodes }: { nodes: RoadmapNode[] }) {
  if (!nodes || nodes.length === 0) return null;

  const verifiedCount = nodes.filter((n) => n.status === "completed").length;
  const pct = Math.round((verifiedCount / nodes.length) * 100);

  return (
    <div className="space-y-4">
      {/* Roadmap Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-medium text-[var(--text-secondary)]">Roadmap Progress</span>
          <span className="font-mono text-[var(--text-muted)]">
            {verifiedCount} of {nodes.length} verified ({pct}%)
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--bg)]">
          <div
            className="h-1.5 rounded-full bg-[#27A644] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      <div className="space-y-1">
        {nodes.map((node, idx) => {
          const style = STATUS_STYLE[node.status] || STATUS_STYLE.next_up;
          const Icon = style.icon;
          const isLast = idx === nodes.length - 1;

          return (
            <div key={node.flowId} className="flex flex-col items-stretch">
              <Link
                href={`/candidate/flows/${node.flowId}`}
                className={`group flex flex-col justify-between gap-3 rounded-[12px] border p-4 transition duration-150 hover:border-[var(--border-strong)] sm:flex-row sm:items-center ${style.border}`}
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] font-mono text-[11px] font-semibold text-[var(--text)]">
                    {node.stepNumber}
                  </span>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[var(--text)] group-hover:underline">
                        {node.title}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${style.badge}`}
                      >
                        <Icon className="h-3 w-3" />
                        {node.statusLabel}
                      </span>
                      {node.scorePct !== null && (
                        <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {node.subSkill}: {node.scorePct}%
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-[var(--text-muted)]">{node.reason}</p>
                  </div>
                </div>

                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[12px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text)]">
                  {node.status === "completed" ? "Review Flow" : "Open Flow"}{" "}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>

              {!isLast && (
                <div className="flex justify-center py-1 text-[var(--text-faint)]">
                  <ArrowDown className="h-4 w-4" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
