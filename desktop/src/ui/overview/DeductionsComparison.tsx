import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { NavSection } from "../../viewModels/sections";
import { formatMoney } from "../format";

export function DeductionsComparison(props: {
  summary: EngineEvaluationSummary | null;
  onNavigate: (section: NavSection) => void;
}) {
  const { summary, onNavigate } = props;
  const fedDed = summary?.deductions.comparison.federal;
  const caDed = summary?.deductions.comparison.ca;
  return (
    <div className="mt-7">
      <div className="mb-3.5 flex items-center justify-between">
        <h2
          className="text-[12.5px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Deductions: standard or itemized
        </h2>
        <button onClick={() => onNavigate("deductions")} className="desktop-btn">
          Open deductions
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {[
          { label: "Federal", data: fedDed },
          { label: "California", data: caDed },
        ].map(({ label, data }) => (
          <div
            key={label}
            className="rounded-xl border p-4"
            style={{ background: "var(--bg-panel)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold">{label}</span>
              <span
                className="rounded-md px-2 py-0.5 text-[11.5px] font-semibold uppercase"
                style={{ background: "var(--bg-active)", color: "var(--accent-fg)" }}
              >
                {data?.recommendation ?? "not decided"}
              </span>
            </div>
            <div className="mt-3 space-y-1.5 text-[14px]">
              <div className="flex justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Standard Deduction</span>
                <span className="font-semibold tabular-nums">{formatMoney(data?.standard)}</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: "var(--text-secondary)" }}>Itemized Total</span>
                <span className="font-semibold tabular-nums">{formatMoney(data?.itemized)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
