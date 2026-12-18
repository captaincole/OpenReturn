import { formatCompactDollars, formatPlusMinusDollars, formatWholeDollars } from "@/lib/format";
import type {
  ChartTone,
  IncomeSegment,
  JurisdictionPayment,
  TaxPictureData,
  TaxRateBar,
} from "@/lib/taxPicture";
import { PictureChartCard } from "./PictureChartCard";
import { Section } from "./Section";

const TONE_FILL: Record<ChartTone, string> = {
  accent: "fill-accent",
  ok: "fill-ok",
  warn: "fill-warn",
  muted: "fill-ink-muted",
};

const TONE_BG: Record<ChartTone, string> = {
  accent: "bg-accent",
  ok: "bg-ok",
  warn: "bg-warn",
  muted: "bg-ink-muted",
};

export function TaxPictureLive({ data }: { data: TaxPictureData }) {
  const subtitleYear = `${data.year} return${data.filingStatusLabel ? ` · ${data.filingStatusLabel}` : ""}`;
  const headlineRate =
    data.combinedEffectiveRate !== null
      ? `${data.combinedEffectiveRate.toFixed(1)}%`
      : data.rates[0]
        ? `${data.rates[0].ratePct.toFixed(1)}%`
        : "—";

  return (
    <Section title={`Your ${data.year} tax & financial picture`}>
      <div className="space-y-4">
        <SummaryBanner data={data} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PictureChartCard
            title="Income mix"
            subtitle={`Adjusted gross income · ${subtitleYear}`}
            value={formatWholeDollars(data.agi)}
            valueLabel={
              data.totalIncome && data.totalIncome !== data.agi
                ? `Total income ${formatCompactDollars(data.totalIncome)}`
                : `${data.year} AGI`
            }
          >
            <IncomeMixChart segments={data.incomeSegments} capitalLossNote={data.capitalLossNote} />
          </PictureChartCard>

          <PictureChartCard
            title="Effective tax rate"
            subtitle="Total income tax as % of AGI"
            value={headlineRate}
            valueLabel={
              data.afterTaxIncome !== null
                ? `${formatCompactDollars(data.afterTaxIncome)} after tax`
                : `${data.year} effective`
            }
          >
            <RateBarsChart rates={data.rates} />
          </PictureChartCard>

          <PictureChartCard
            title="Tax vs. payments"
            subtitle="Total tax compared to withholding & estimated paid"
            value={formatWholeDollars(data.combinedTax)}
            valueLabel={data.payments.length > 1 ? "Combined Fed + CA tax" : "Federal total tax"}
          >
            <PaymentsComparisonChart payments={data.payments} />
          </PictureChartCard>

          <PictureChartCard
            title="Deductions & settlement"
            subtitle={
              data.itemized === true
                ? "Itemized deductions (Schedule A)"
                : data.itemized === false
                  ? "Standard deduction"
                  : "Deductions & year-end balance"
            }
            value={formatWholeDollars(data.deductionAmount)}
            valueLabel={
              data.taxableIncome !== null
                ? `Taxable income ${formatCompactDollars(data.taxableIncome)}`
                : `${data.year} deduction`
            }
          >
            <DeductionsAndSettlement data={data} />
          </PictureChartCard>
        </div>
      </div>
    </Section>
  );
}

function SummaryBanner({ data }: { data: TaxPictureData }) {
  return (
    <div className="card p-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <div className="text-[11px] tracking-[0.18em] text-ink-muted uppercase">
            Financial picture
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{data.financialSummary}</p>
        </div>
        <div>
          <div className="text-[11px] tracking-[0.18em] text-ink-muted uppercase">Tax picture</div>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">{data.taxSummary}</p>
        </div>
      </div>
      {data.signals.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border-subtle pt-3.5">
          {data.signals.map((signal) => (
            <span
              key={signal}
              className="rounded-md bg-bg-elevated px-2.5 py-0.5 text-[11px] text-ink-secondary"
            >
              {signal}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function IncomeMixChart({
  segments,
  capitalLossNote,
}: {
  segments: IncomeSegment[];
  capitalLossNote: number | null;
}) {
  if (segments.length === 0) {
    return <p className="text-xs text-ink-muted">No positive income lines recorded.</p>;
  }
  return (
    <div className="space-y-4">
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-bg-elevated">
        {segments.map((seg) => (
          <div
            key={seg.label}
            className={TONE_BG[seg.tone]}
            style={{ width: `${Math.max(seg.sharePct, 2)}%` }}
            title={`${seg.label}: ${formatWholeDollars(seg.amount)} (${seg.sharePct.toFixed(1)}%)`}
          />
        ))}
      </div>
      <div className="space-y-2 text-xs">
        {segments.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 text-ink-secondary">
              <span className={`h-2.5 w-2.5 rounded-sm ${TONE_BG[seg.tone]}`} />
              {seg.label}
            </span>
            <span className="font-medium text-ink-primary tabular-nums">
              {formatWholeDollars(seg.amount)}{" "}
              <span className="font-normal text-ink-muted">({seg.sharePct.toFixed(0)}%)</span>
            </span>
          </div>
        ))}
        {capitalLossNote !== null && (
          <div className="flex items-center justify-between gap-3 text-ink-secondary">
            <span>Capital loss offset (Line 7)</span>
            <span className="font-medium text-danger tabular-nums">
              {formatWholeDollars(capitalLossNote)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function RateBarsChart({ rates }: { rates: TaxRateBar[] }) {
  if (rates.length === 0) {
    return <p className="text-xs text-ink-muted">No tax lines available to compute rates.</p>;
  }
  const maxRate = Math.max(...rates.map((item) => item.ratePct), 10) * 1.15;
  const barW = 220;
  const rowH = 38;
  const height = rates.length * rowH + 8;

  return (
    <svg viewBox={`0 0 400 ${height}`} className="w-full">
      {rates.map((item, idx) => {
        const yPos = idx * rowH + 10;
        const width = Math.max((item.ratePct / maxRate) * barW, 4);
        return (
          <g key={item.label}>
            <text x={0} y={yPos + 13} className="fill-ink-secondary text-[11px]">
              {item.label}
            </text>
            <rect
              x={84}
              y={yPos + 2}
              width={barW}
              height={14}
              rx={4}
              className="fill-bg-elevated"
            />
            <rect
              x={84}
              y={yPos + 2}
              width={width}
              height={14}
              rx={4}
              className={TONE_FILL[item.tone]}
            />
            <text
              x={396}
              y={yPos + 13}
              textAnchor="end"
              className="fill-ink-primary text-[11px] font-medium"
              style={{ fontVariantNumeric: "tabular-nums" }}
            >
              {item.ratePct.toFixed(1)}% ({formatCompactDollars(item.taxAmount)})
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function PaymentsComparisonChart({ payments }: { payments: JurisdictionPayment[] }) {
  if (payments.length === 0) {
    return <p className="text-xs text-ink-muted">No payment lines available.</p>;
  }
  const maxVal = Math.max(...payments.flatMap((row) => [row.tax, row.paid]), 1) * 1.15;
  const barW = 210;

  return (
    <div className="space-y-4">
      {payments.map((row) => {
        const taxW = Math.max((row.tax / maxVal) * barW, 4);
        const paidW = Math.max((row.paid / maxVal) * barW, 4);
        return (
          <div key={row.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-ink-primary">{row.label}</span>
              <span className="text-ink-muted tabular-nums">
                Tax {formatCompactDollars(row.tax)} · Paid {formatCompactDollars(row.paid)}
              </span>
            </div>
            <svg viewBox="0 0 400 36" className="w-full">
              <text x={0} y={12} className="fill-ink-muted text-[10px]">
                Total tax
              </text>
              <rect x={68} y={3} width={taxW} height={11} rx={3} className="fill-accent" />
              <text
                x={68 + taxW + 6}
                y={12}
                className="fill-ink-secondary text-[10px]"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatWholeDollars(row.tax)}
              </text>

              <text x={0} y={30} className="fill-ink-muted text-[10px]">
                Withheld
              </text>
              <rect x={68} y={21} width={paidW} height={11} rx={3} className="fill-ok" />
              <text
                x={68 + paidW + 6}
                y={30}
                className="fill-ink-secondary text-[10px]"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatWholeDollars(row.paid)}
              </text>
            </svg>
          </div>
        );
      })}
    </div>
  );
}

function DeductionsAndSettlement({ data }: { data: TaxPictureData }) {
  const rows: Array<{ label: string; value: string; tone?: "ok" | "danger" }> = [];
  if (data.charitableTotal !== null && data.charitableTotal > 0) {
    rows.push({
      label: "Charitable giving (Schedule A)",
      value: formatWholeDollars(data.charitableTotal),
    });
  }
  for (const pay of data.payments) {
    if (pay.refund && pay.refund > 0) {
      rows.push({
        label: `${pay.label} refund`,
        value: formatPlusMinusDollars(pay.refund),
        tone: "ok",
      });
    }
    if (pay.owed && pay.owed > 0) {
      rows.push({
        label: `${pay.label} balance due`,
        value: formatPlusMinusDollars(-pay.owed),
        tone: "danger",
      });
    }
    if (pay.appliedNextYear && pay.appliedNextYear > 0) {
      rows.push({
        label: `${pay.label} applied to ${data.year + 1}`,
        value: formatWholeDollars(pay.appliedNextYear),
        tone: "ok",
      });
    }
  }
  if (data.taxableIncome !== null) {
    rows.push({ label: "Federal taxable income", value: formatWholeDollars(data.taxableIncome) });
  }

  return (
    <div className="space-y-2.5 text-xs">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3">
          <span className="text-ink-secondary">{row.label}</span>
          <span
            className={
              row.tone === "ok"
                ? "font-medium text-ok tabular-nums"
                : row.tone === "danger"
                  ? "font-medium text-danger tabular-nums"
                  : "font-medium text-ink-primary tabular-nums"
            }
          >
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
