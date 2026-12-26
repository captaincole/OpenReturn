import type { EngineEvaluationSummary } from "../../engine/engineClient";
import { formatMoney, returnStatus } from "../format";

/** Top financial strip — bold Spotify/Claude-scale KPIs */
export function MoneyStrip(props: {
  summary: EngineEvaluationSummary | null;
  stillNeeded: number;
}) {
  const { summary, stillNeeded } = props;
  const money = summary?.money;

  const fedHeadline =
    money?.federalOwed && money.federalOwed > 0
      ? { label: "Federal Owed", amount: money.federalOwed, tone: "var(--warning-fg)" }
      : {
          label: "Federal Refund",
          amount: money?.federalRefund ?? null,
          tone: "var(--positive-fg)",
        };

  const caHeadline =
    money?.caOwed && money.caOwed > 0
      ? { label: "California Owed", amount: money.caOwed, tone: "var(--warning-fg)" }
      : { label: "California Refund", amount: money?.caRefund ?? null, tone: "var(--positive-fg)" };

  return (
    <div className="grid grid-cols-4 border-b" style={{ background: "var(--bg-inspector)" }}>
      <div className="border-r px-6 py-5">
        <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          Wages
        </div>
        <div className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums">
          {formatMoney(money?.wages)}
        </div>
        <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
          AGI {formatMoney(money?.agi)}
        </div>
      </div>

      <div className="border-r px-6 py-5">
        <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          {fedHeadline.label}
        </div>
        <div
          className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums"
          style={{ color: fedHeadline.amount != null ? fedHeadline.tone : "var(--text-primary)" }}
        >
          {formatMoney(fedHeadline.amount)}
        </div>
        <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
          Tax {formatMoney(money?.federalTax)} · Withheld {formatMoney(money?.federalWithheld)}
        </div>
      </div>

      <div className="border-r px-6 py-5">
        <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          {caHeadline.label}
        </div>
        <div
          className="mt-1.5 text-[28px] leading-tight font-bold tracking-tight tabular-nums"
          style={{ color: caHeadline.amount != null ? caHeadline.tone : "var(--text-primary)" }}
        >
          {formatMoney(caHeadline.amount)}
        </div>
        <div className="mt-1 text-[13px] tabular-nums" style={{ color: "var(--text-secondary)" }}>
          Tax {formatMoney(money?.caTax)} · Withheld {formatMoney(money?.caWithheld)}
        </div>
      </div>

      <div className="px-6 py-5">
        <div className="text-[13px] font-medium" style={{ color: "var(--text-tertiary)" }}>
          Filing Readiness
        </div>
        <div className="mt-2 flex items-center gap-2.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-full"
            style={{
              background: summary?.readyToFile ? "var(--positive-fg)" : "var(--warning-fg)",
            }}
          />
          <span className="text-[17px] font-semibold">{returnStatus(summary)}</span>
        </div>
        <div className="mt-1 text-[13px]" style={{ color: "var(--text-secondary)" }}>
          {!summary
            ? "Calculating…"
            : returnStatus(summary) === "Unfinished"
              ? "No result yet"
              : stillNeeded === 0
                ? "Every answer is in."
                : `${stillNeeded} answers still needed`}
        </div>
      </div>
    </div>
  );
}
