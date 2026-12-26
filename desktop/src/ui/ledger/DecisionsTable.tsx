import type { StoredDecisionRow } from "../../core/filingStore";
import { formatValuePreview, verdictMeta } from "../format";

export function DecisionsTable(props: {
  decisions: StoredDecisionRow[];
  needle: string;
  selectedDecisionId: string | null;
  onSelectDecision: (id: string | null) => void;
}) {
  const { decisions, needle, selectedDecisionId, onSelectDecision } = props;
  return (
    <table className="w-full text-left text-[14px]">
      <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
        <tr style={{ color: "var(--text-secondary)" }}>
          <th className="px-5 py-2.5 font-medium">Decision Key</th>
          <th className="px-5 py-2.5 font-medium">Decision</th>
          <th className="px-5 py-2.5 font-medium">Rationale</th>
          <th className="px-5 py-2.5 font-medium">Canon Verdict</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {decisions
          .filter(
            (decision) =>
              !needle ||
              decision.decisionKey.toLowerCase().includes(needle) ||
              decision.rationale.toLowerCase().includes(needle),
          )
          .map((dec) => {
            const badge = verdictMeta(dec.verdict);
            const selected = selectedDecisionId === dec.id;
            return (
              <tr
                key={dec.id}
                onClick={() => onSelectDecision(dec.id)}
                className="cursor-pointer hover:bg-[var(--bg-hover)]"
                style={{ background: selected ? "var(--bg-active)" : undefined }}
              >
                <td className="px-5 py-3 font-mono text-[13px] font-medium">{dec.decisionKey}</td>
                <td className="px-5 py-3 font-medium">{formatValuePreview(dec.decision)}</td>
                <td
                  className="max-w-md truncate px-5 py-3 text-[13.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {dec.rationale}
                </td>
                <td className="px-5 py-3">
                  <span
                    className="rounded-md px-2 py-0.5 text-[12px] font-medium"
                    style={{ background: badge.bg, color: badge.fg }}
                  >
                    {badge.label}
                  </span>
                </td>
              </tr>
            );
          })}
      </tbody>
    </table>
  );
}
