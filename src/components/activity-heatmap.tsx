interface ActivityHeatmapProps {
  countsByDate?: Record<string, number>;
  weeks?: number;
}

function levelClass(count: number) {
  if (count <= 0) return "bg-[var(--bg)] border border-[var(--border)]";
  if (count === 1) return "bg-[#27A644]/30 border border-[#27A644]/40";
  if (count === 2) return "bg-[#27A644]/55 border border-[#27A644]/60";
  if (count === 3) return "bg-[#27A644]/80 border border-[#27A644]/80";
  return "bg-[#27A644] border border-[#27A644]";
}

export function ActivityHeatmap({
  countsByDate = {},
  weeks = 14,
}: ActivityHeatmapProps) {
  const totalDays = weeks * 7;
  const today = new Date();
  const cells: { key: string; count: number }[] = [];

  for (let i = totalDays - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    cells.push({ key: iso, count: countsByDate[iso] || 0 });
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
            title={`${cell.key}: ${cell.count} activity`}
            className={`h-3 w-3 rounded-[2px] ${levelClass(cell.count)}`}
          />
        ))}
      </div>
      <div className="flex items-center justify-between text-[11px] text-[var(--text-faint)]">
        <span>Last {weeks} weeks</span>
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
