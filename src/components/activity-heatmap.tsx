interface ActivityHeatmapProps {
  /** Map of YYYY-MM-DD -> activity count */
  countsByDate?: Record<string, number>;
  weeks?: number;
  sampleMode?: boolean;
}

const SAMPLE_LEVELS = [
  0, 1, 2, 0, 1, 3, 2,
  1, 0, 2, 3, 1, 0, 1,
  0, 2, 4, 2, 1, 1, 0,
  1, 1, 0, 2, 3, 4, 2,
  2, 3, 1, 0, 1, 2, 1,
  0, 1, 2, 3, 2, 1, 0,
  1, 2, 1, 4, 3, 2, 1,
  2, 0, 1, 2, 3, 4, 2,
  0, 1, 3, 2, 1, 0, 2,
  1, 2, 2, 4, 3, 1, 1,
  0, 2, 1, 2, 4, 3, 2,
  1, 3, 2, 1, 2, 3, 4,
];

function levelClass(count: number) {
  if (count <= 0) return "bg-[var(--surface-muted)] border border-[var(--border)]";
  if (count === 1) return "bg-emerald-900/60 dark:bg-emerald-900/70 border border-emerald-700/40";
  if (count === 2) return "bg-emerald-700/80 border border-emerald-500/40";
  if (count === 3) return "bg-emerald-500 border border-emerald-400/50";
  return "bg-emerald-400 border border-emerald-300/60";
}

export function ActivityHeatmap({
  countsByDate = {},
  weeks = 12,
  sampleMode = false,
}: ActivityHeatmapProps) {
  const totalDays = weeks * 7;
  const cells: { key: string; count: number }[] = [];

  if (sampleMode) {
    for (let i = 0; i < totalDays; i++) {
      cells.push({
        key: `sample-${i}`,
        count: SAMPLE_LEVELS[i % SAMPLE_LEVELS.length],
      });
    }
  } else {
    const today = new Date();
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      cells.push({
        key: iso,
        count: countsByDate[iso] || 0,
      });
    }
  }

  return (
    <div className="space-y-2">
      <div
        className="grid gap-1"
        style={{
          gridTemplateRows: "repeat(7, minmax(0, 1fr))",
          gridAutoFlow: "column",
        }}
      >
        {cells.map((cell) => (
          <div
            key={cell.key}
            title={sampleMode ? "Sample activity" : `${cell.key}: ${cell.count} completed`}
            className={`h-3 w-3 rounded-[2px] ${levelClass(cell.count)}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
        <span>{weeks} weeks</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className={`h-2.5 w-2.5 rounded-[2px] ${levelClass(0)}`} />
          <span className={`h-2.5 w-2.5 rounded-[2px] ${levelClass(1)}`} />
          <span className={`h-2.5 w-2.5 rounded-[2px] ${levelClass(2)}`} />
          <span className={`h-2.5 w-2.5 rounded-[2px] ${levelClass(3)}`} />
          <span className={`h-2.5 w-2.5 rounded-[2px] ${levelClass(4)}`} />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
