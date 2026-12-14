export function PictureChartCard({
  title,
  subtitle,
  value,
  valueLabel,
  children,
}: {
  title: string;
  subtitle: string;
  value: string;
  valueLabel: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[11px] tracking-[0.18em] text-ink-muted uppercase">{title}</div>
          <div className="mt-1 text-[13px] text-ink-secondary">{subtitle}</div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-2xl font-semibold tracking-tight text-ink-primary tabular-nums">
            {value}
          </div>
          <div className="mt-0.5 text-[11px] text-ink-muted tabular-nums">{valueLabel}</div>
        </div>
      </div>
      <div className="mt-5">{children}</div>
    </div>
  );
}
