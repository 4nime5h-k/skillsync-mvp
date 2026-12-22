import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Workflow,
} from "lucide-react";
import { RoadmapNode, RoadmapNodeStatus } from "@/lib/types";

const STATUS_STYLE: Record<
  RoadmapNodeStatus,
  { border: string; badge: string; dot: string; icon: React.ComponentType<{ className?: string }> }
> = {
  completed: {
    border: "border-[#27A644]/45 bg-[var(--surface)]",
    badge: "bg-[#27A644]/15 text-[#27A644]",
    dot: "#27A644",
    icon: CheckCircle2,
  },
  in_review: {
    border: "border-[#F0BF00]/45 bg-[var(--surface)]",
    badge: "bg-[#F0BF00]/15 text-[#F0BF00]",
    dot: "#F0BF00",
    icon: Clock,
  },
  gap: {
    border: "border-[#EB5757]/50 bg-[var(--surface)]",
    badge: "bg-[#EB5757]/15 text-[#EB5757]",
    dot: "#EB5757",
    icon: AlertCircle,
  },
  revision: {
    border: "border-[#F0BF00]/45 bg-[var(--surface)]",
    badge: "bg-[#F0BF00]/15 text-[#F0BF00]",
    dot: "#F0BF00",
    icon: RotateCcw,
  },
  next_up: {
    border: "border-[#5E6AD2]/50 bg-[var(--surface)]",
    badge: "bg-[#5E6AD2]/20 text-[#5E6AD2]",
    dot: "#5E6AD2",
    icon: Sparkles,
  },
  passed: {
    border: "border-[#27A644]/45 bg-[var(--surface)]",
    badge: "bg-[#27A644]/15 text-[#27A644]",
    dot: "#27A644",
    icon: CheckCircle2,
  },
};

export function RoadmapFlowchart({ nodes }: { nodes: RoadmapNode[] }) {
  if (!nodes || nodes.length === 0) return null;

  const verifiedCount = nodes.filter((n) => n.status === "completed").length;
  const pct = Math.round((verifiedCount / nodes.length) * 100);

  return (
    <div className="space-y-4">
      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
            <Workflow className="h-3.5 w-3.5 text-[var(--accent)]" /> Execution Path
          </span>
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

      {/* n8n-Style Dot-Grid Node & Wire Canvas */}
      <div
        className="relative overflow-hidden rounded-[12px] border border-[var(--border)] p-4 sm:p-5"
        style={{
          backgroundColor: "var(--bg)",
          backgroundImage:
            "radial-gradient(var(--border-strong) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        <div className="flex flex-col items-stretch">
          {nodes.map((node, idx) => {
            const style = STATUS_STYLE[node.status] || STATUS_STYLE.next_up;
            const Icon = style.icon;
            const isLast = idx === nodes.length - 1;

            return (
              <div key={node.flowId} className="flex flex-col items-center">
                {/* n8n Node Card with Input/Output Connector Ports */}
                <Link
                  href={`/candidate/flows/${node.flowId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group relative flex w-full flex-col justify-between gap-3 rounded-[12px] border p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center ${style.border} ${
                    node.status === "next_up" ? "ring-1 ring-[#5E6AD2]/35" : ""
                  }`}
                >
                  {/* Top Input Port */}
                  {idx > 0 && (
                    <span
                      className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[var(--bg)]"
                      style={{ backgroundColor: style.dot }}
                    />
                  )}
                  {/* Bottom Output Port */}
                  {!isLast && (
                    <span
                      className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-[var(--bg)]"
                      style={{ backgroundColor: style.dot }}
                    />
                  )}

                  <div className="flex items-start gap-3">
                    <span
                      className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border font-mono text-[12px] font-semibold"
                      style={{
                        borderColor: `${style.dot}55`,
                        backgroundColor: `${style.dot}18`,
                        color: style.dot,
                      }}
                    >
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

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)] group-hover:border-[var(--border-strong)] group-hover:text-[var(--text)]">
                    {node.status === "completed" ? "Review Flow" : "Execute Node"}{" "}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </Link>

                {/* n8n Curved SVG Wire Connector */}
                {!isLast && (
                  <div className="flex h-7 items-center justify-center">
                    <svg width="24" height="28" viewBox="0 0 24 28" fill="none">
                      <path
                        d="M12 0 C12 10, 12 18, 12 28"
                        stroke={style.dot}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                        opacity="0.7"
                      />
                      <circle cx="12" cy="14" r="2.5" fill={style.dot} />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
