/*
 * Last year's return as four charts and two short paragraphs: the same picture the web
 * app's home shows, from the same code (web/lib/taxPicture.ts), in this app's colors.
 */
import type { ReactNode } from "react";
import {
  formatCompactDollars,
  formatPlusMinusDollars,
  formatWholeDollars,
} from "../../../web/lib/format";
import type {
  ChartTone,
  IncomeSegment,
  JurisdictionPayment,
  TaxPictureData,
  TaxRateBar,
} from "../../../web/lib/taxPicture";

const TONE: Record<ChartTone, string> = {
  accent: "var(--accent)",
  ok: "var(--positive-fg)",
  warn: "var(--warning-fg)",
  muted: "var(--text-tertiary)",
};

const SMALL_CAPS = "text-[11px] font-semibold uppercase tracking-[0.14em]";

function Card(props: {
  title: string;
  subtitle: string;
  value: string;
  valueLabel: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-2xl border p-5" style={{ background: "var(--bg-panel)" }}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className={SMALL_CAPS} style={{ color: "var(--text-tertiary)" }}>
            {props.title}
          </div>
          <div className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
            {props.subtitle}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[24px] font-semibold tracking-tight tabular-nums">{props.value}</div>
          <div
            className="mt-0.5 text-[11.5px] tabular-nums"
            style={{ color: "var(--text-tertiary)" }}
          >
            {props.valueLabel}
          </div>
        </div>
      </div>
      <div className="mt-5">{props.children}</div>
    </div>
  );
}

function Empty(props: { text: string }) {
  return (
    <p className="text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
      {props.text}
    </p>
  );
}

/** One horizontal bar on a track; `share` is 0 to 1. */
function Bar(props: { share: number; color: string }) {
  const width = `${Math.max(props.share * 100, 1.5)}%`;
  return (
    <div
      className="h-3 w-full overflow-hidden rounded-full"
      style={{ background: "var(--bg-subtle)" }}
    >
      <div className="h-full rounded-full" style={{ width, background: props.color }} />
    </div>
  );
}

function IncomeMix(props: { segments: IncomeSegment[]; capitalLossNote: number | null }) {
  if (props.segments.length === 0) return <Empty text="No income lines were read." />;
  return (
    <div className="space-y-4">
      <div
        className="flex h-3.5 w-full gap-0.5 overflow-hidden rounded-full"
        style={{ background: "var(--bg-subtle)" }}
      >
        {props.segments.map((segment) => (
          <div
            key={segment.label}
            title={`${segment.label}: ${formatWholeDollars(segment.amount)}`}
            style={{ width: `${Math.max(segment.sharePct, 2)}%`, background: TONE[segment.tone] }}
          />
        ))}
      </div>
      <div className="space-y-2 text-[12.5px]">
        {props.segments.map((segment) => (
          <div key={segment.label} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2" style={{ color: "var(--text-secondary)" }}>
              <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TONE[segment.tone] }} />
              {segment.label}
            </span>
            <span className="font-medium tabular-nums">
              {formatWholeDollars(segment.amount)}{" "}
              <span className="font-normal" style={{ color: "var(--text-tertiary)" }}>
                ({segment.sharePct.toFixed(0)}%)
              </span>
            </span>
          </div>
        ))}
        {props.capitalLossNote !== null && (
          <div
            className="flex items-center justify-between gap-3"
            style={{ color: "var(--text-secondary)" }}
          >
            <span>Capital loss</span>
            <span className="font-medium tabular-nums" style={{ color: "var(--danger-fg)" }}>
              {formatWholeDollars(props.capitalLossNote)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function RateBars(props: { rates: TaxRateBar[] }) {
  if (props.rates.length === 0) return <Empty text="No tax line was read, so there is no rate." />;
  const largest = Math.max(...props.rates.map((rate) => rate.ratePct), 10) * 1.15;
  return (
    <div className="space-y-3.5">
      {props.rates.map((rate) => (
        <div key={rate.label}>
          <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
            <span style={{ color: "var(--text-secondary)" }}>{rate.label}</span>
            <span className="font-medium tabular-nums">
              {rate.ratePct.toFixed(1)}%{" "}
              <span className="font-normal" style={{ color: "var(--text-tertiary)" }}>
                ({formatCompactDollars(rate.taxAmount)})
              </span>
            </span>
          </div>
          <Bar share={rate.ratePct / largest} color={TONE[rate.tone]} />
        </div>
      ))}
    </div>
  );
}

function TaxAndPayments(props: { payments: JurisdictionPayment[] }) {
  if (props.payments.length === 0) return <Empty text="No payment line was read." />;
  const largest = Math.max(...props.payments.flatMap((row) => [row.tax, row.paid]), 1) * 1.05;
  return (
    <div className="space-y-5">
      {props.payments.map((row) => (
        <div key={row.label} className="space-y-2 text-[12.5px]">
          <div className="font-medium">{row.label}</div>
          {[
            { label: "Total tax", amount: row.tax, color: TONE.accent },
            { label: "Paid in the year", amount: row.paid, color: TONE.ok },
          ].map((line) => (
            <div key={line.label}>
              <div className="mb-1 flex items-baseline justify-between">
                <span style={{ color: "var(--text-secondary)" }}>{line.label}</span>
                <span className="font-medium tabular-nums">{formatWholeDollars(line.amount)}</span>
              </div>
              <Bar share={line.amount / largest} color={line.color} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function settlementRows(data: TaxPictureData): { label: string; value: string; color?: string }[] {
  const rows: { label: string; value: string; color?: string }[] = [];
  if (data.charitableTotal !== null && data.charitableTotal > 0) {
    rows.push({ label: "Gifts to charity", value: formatWholeDollars(data.charitableTotal) });
  }
  for (const pay of data.payments) {
    if (pay.refund && pay.refund > 0) {
      rows.push({
        label: `${pay.label} refund`,
        value: formatPlusMinusDollars(pay.refund),
        color: "var(--positive-fg)",
      });
    }
    if (pay.owed && pay.owed > 0) {
      rows.push({
        label: `${pay.label} balance due`,
        value: formatPlusMinusDollars(-pay.owed),
        color: "var(--danger-fg)",
      });
    }
    if (pay.appliedNextYear && pay.appliedNextYear > 0) {
      rows.push({
        label: `${pay.label} overpayment applied to ${data.year + 1}`,
        value: formatWholeDollars(pay.appliedNextYear),
        color: "var(--positive-fg)",
      });
    }
  }
  if (data.taxableIncome !== null) {
    rows.push({ label: "Federal taxable income", value: formatWholeDollars(data.taxableIncome) });
  }
  return rows;
}

function Settlement(props: { data: TaxPictureData }) {
  const rows = settlementRows(props.data);
  if (rows.length === 0) return <Empty text="No refund or balance line was read." />;
  return (
    <div className="space-y-2.5 text-[12.5px]">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-3">
          <span style={{ color: "var(--text-secondary)" }}>{row.label}</span>
          <span className="font-medium tabular-nums" style={{ color: row.color }}>
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}

function Summary(props: { data: TaxPictureData }) {
  const { data } = props;
  return (
    <div className="rounded-2xl border p-5" style={{ background: "var(--bg-panel)" }}>
      <div className="grid grid-cols-2 gap-6">
        {[
          { title: "Money", text: data.financialSummary },
          { title: "Tax", text: data.taxSummary },
        ].map((part) => (
          <div key={part.title}>
            <div className={SMALL_CAPS} style={{ color: "var(--text-tertiary)" }}>
              {part.title}
            </div>
            <p
              className="mt-2 text-[13.5px] leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {part.text}
            </p>
          </div>
        ))}
      </div>
      {data.signals.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t pt-3.5">
          {data.signals.map((signal) => (
            <span
              key={signal}
              className="rounded-md px-2.5 py-0.5 text-[11.5px]"
              style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
            >
              {signal}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function deductionSubtitle(itemized: boolean | null): string {
  if (itemized === true) return "Itemized deductions";
  if (itemized === false) return "Standard deduction";
  return "Deductions and the year's result";
}

export function TaxPictureView(props: { data: TaxPictureData }) {
  const { data } = props;
  const status = data.filingStatusLabel ? ` · ${data.filingStatusLabel}` : "";
  const rate = data.combinedEffectiveRate ?? data.rates[0]?.ratePct ?? null;
  const twoJurisdictions = data.payments.length > 1;

  return (
    <div className="space-y-4">
      <Summary data={data} />
      <div className="grid grid-cols-2 gap-4">
        <Card
          title="Where the income came from"
          subtitle={`Adjusted gross income · ${data.year} return${status}`}
          value={formatWholeDollars(data.agi)}
          valueLabel={
            data.totalIncome !== null && data.totalIncome !== data.agi
              ? `Total income ${formatCompactDollars(data.totalIncome)}`
              : `${data.year} AGI`
          }
        >
          <IncomeMix segments={data.incomeSegments} capitalLossNote={data.capitalLossNote} />
        </Card>
        <Card
          title="Effective tax rate"
          subtitle="Total income tax as a share of AGI"
          value={rate === null ? "—" : `${rate.toFixed(1)}%`}
          valueLabel={
            data.afterTaxIncome !== null
              ? `${formatCompactDollars(data.afterTaxIncome)} after tax`
              : `${data.year}`
          }
        >
          <RateBars rates={data.rates} />
        </Card>
        <Card
          title="Tax and payments"
          subtitle="Total tax next to withholding and estimated payments"
          value={formatWholeDollars(data.combinedTax)}
          valueLabel={twoJurisdictions ? "Federal and California tax" : "Federal total tax"}
        >
          <TaxAndPayments payments={data.payments} />
        </Card>
        <Card
          title="Deductions and result"
          subtitle={deductionSubtitle(data.itemized)}
          value={formatWholeDollars(data.deductionAmount)}
          valueLabel={`${data.year} deduction`}
        >
          <Settlement data={data} />
        </Card>
      </div>
    </div>
  );
}
