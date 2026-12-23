/*
 * The line above the deductions conversation: the comparison on each return and
 * the step the conversation is at. The item list opens on request.
 */
import { useState } from "react";
import type { EngineEvaluationSummary } from "../engine/engineClient";
import { formatMoney } from "./format";

type Deductions = EngineEvaluationSummary["deductions"];

const STEP_WORDS: Record<Deductions["next"]["step"], string> = {
  ask_life_questions: "Cade asks about your year",
  ask_anything_else: "Cade asks what else you paid",
  ask_amounts: "Cade asks for amounts",
  wait_for_return: "Waits for your income and filing status",
  get_exact_amounts: "Rough amounts need their documents",
  close: "Ready to decide",
  closed: "Decided",
};

function Comparison(props: {
  place: string;
  data: Deductions["comparison"]["federal"] | undefined;
}) {
  const { place, data } = props;
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-semibold">{place}</span>
      <span className="tabular-nums" style={{ color: "var(--text-secondary)" }}>
        standard {formatMoney(data?.standard)} · itemized {formatMoney(data?.itemized)}
      </span>
      {data?.recommendation && (
        <span
          className="rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold uppercase"
          style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
        >
          {data.recommendation}
        </span>
      )}
    </div>
  );
}

export function DeductionsStrip(props: { deductions: Deductions }) {
  const { deductions } = props;
  const [showItems, setShowItems] = useState(false);
  const withAmount = deductions.items.filter((item) => item.amount != null && item.amount !== 0);

  return (
    <div className="border-b px-6 py-3 text-[13.5px]" style={{ background: "var(--bg-inspector)" }}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <Comparison place="Federal" data={deductions.comparison.federal} />
          <Comparison place="California" data={deductions.comparison.ca} />
        </div>
        <div className="flex items-center gap-3">
          <span style={{ color: "var(--text-secondary)" }}>{STEP_WORDS[deductions.next.step]}</span>
          <button
            onClick={() => setShowItems((shown) => !shown)}
            className="font-medium hover:underline"
            style={{ color: "var(--accent-fg)" }}
          >
            {showItems
              ? "Hide the list"
              : `${withAmount.length} of ${deductions.items.length} deductions have an amount`}
          </button>
        </div>
      </div>

      {showItems && (
        <div className="mt-3 grid max-h-56 grid-cols-2 gap-x-8 overflow-y-auto border-t pt-2.5">
          {deductions.items.map((item) => (
            <div key={item.id} className="flex justify-between gap-3 py-1">
              <span
                className="truncate"
                style={{ color: "var(--text-secondary)" }}
                title={item.title}
              >
                {item.title}
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                {item.amount != null ? formatMoney(item.amount) : "not asked yet"}
                {item.assumed ? " (rough)" : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
