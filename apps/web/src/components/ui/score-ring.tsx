export function ScoreRing({
  score,
  tone
}: {
  score: number;
  tone: "success" | "warning" | "error";
}) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * (Math.max(0, Math.min(100, score)) / 100);
  const color =
    tone === "success"
      ? "var(--success)"
      : tone === "warning"
        ? "var(--warning)"
        : "var(--error)";
  return (
    <div className="relative flex size-14 items-center justify-center">
      <svg width={56} height={56} viewBox="0 0 56 56" className="-rotate-90">
        <circle
          cx={28}
          cy={28}
          r={radius}
          stroke="var(--border-color)"
          strokeWidth={3.5}
          fill="none"
        />
        <circle
          cx={28}
          cy={28}
          r={radius}
          stroke={color}
          strokeWidth={3.5}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ transition: "stroke-dasharray 0.5s ease-out" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="font-display text-sm font-semibold leading-none tabular-nums">
          {score}
        </div>
        <div className="text-[9px] uppercase tracking-[0.08em] text-fg-subtle">
          score
        </div>
      </div>
    </div>
  );
}
