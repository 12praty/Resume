import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

interface WorkspaceSnapshotProps {
  /** Saved resumes count */
  totalSaves: number | null;
  /** Average ATS from saved rows, null if none */
  avgAts: number | null;
  lastBuildRelative: string;
  loading: boolean;
}

/**
 * Editorial “marginal notes” strip — avoids the identical four KPI tiles pattern
 * (interface-design / infinite expression).
 */
export function WorkspaceSnapshot({
  totalSaves,
  avgAts,
  lastBuildRelative,
  loading
}: WorkspaceSnapshotProps) {
  return (
    <aside
      className={cn(
        "mb-8 rounded-[var(--radius-xl)] border border-[var(--border-color)] bg-surface-2/85 px-4 py-4 md:px-6",
        "dark:bg-surface-2/55"
      )}
      aria-label="Workspace snapshot"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="shrink-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">
            At a glance
          </p>
          <p className="mt-1 max-w-[14rem] text-xs leading-relaxed text-fg-muted">
            Pulled from your saved runs — a quick read before you start another pass.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-1 flex-wrap gap-6">
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-8 w-28" />
          </div>
        ) : (
          <dl className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
            <SnapshotDatum
              label="Saves in history"
              value={String(totalSaves ?? 0)}
              hint="versions you can reopen"
            />
            <SnapshotDatum
              label="Avg. ATS (saved)"
              value={avgAts !== null ? `${avgAts}/100` : "—"}
              hint={avgAts !== null ? "Across scored saves only" : "Save a scored run first"}
            />
            <SnapshotDatum
              label="Latest save"
              value={lastBuildRelative}
              hint="most recent timestamp"
              className="col-span-2 sm:col-span-1"
            />
          </dl>
        )}
      </div>
    </aside>
  );
}

function SnapshotDatum({
  label,
  value,
  hint,
  className
}: {
  label: string;
  value: string;
  hint: string;
  className?: string;
}) {
  return (
    <div className={cn("min-w-0", className)}>
      <dt className="text-[11px] font-medium uppercase tracking-[0.05em] text-fg-subtle">
        {label}
      </dt>
      <dd className="mt-1 font-display text-xl font-semibold tabular-nums tracking-tight text-fg md:text-2xl">
        {value}
      </dd>
      <p className="mt-0.5 text-[11px] leading-snug text-fg-muted">{hint}</p>
    </div>
  );
}
