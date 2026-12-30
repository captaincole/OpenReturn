import type { TaxFactRow } from "../../../../engine/src/facts/rows";
import { formatValuePreview } from "../format";

export function FactsTable(props: { facts: TaxFactRow[]; onDelete: (factId: string) => void }) {
  const { facts, onDelete } = props;
  return (
    <table className="w-full text-left text-[14px]">
      <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
        <tr style={{ color: "var(--text-secondary)" }}>
          <th className="px-5 py-2.5 font-medium">Category</th>
          <th className="px-5 py-2.5 font-medium">Key</th>
          <th className="px-5 py-2.5 font-medium">Value</th>
          <th className="px-5 py-2.5 font-medium">Source Citation</th>
          <th className="px-5 py-2.5 text-right font-medium" />
        </tr>
      </thead>
      <tbody className="divide-y">
        {facts.map((fact) => (
          <tr key={fact.id} className="hover:bg-[var(--bg-hover)]">
            <td className="px-5 py-3" style={{ color: "var(--text-secondary)" }}>
              {fact.category}
            </td>
            <td className="px-5 py-3 font-mono text-[13px] font-medium">{fact.key}</td>
            <td className="max-w-xs truncate px-5 py-3 tabular-nums">
              {formatValuePreview(fact.value)}
            </td>
            <td
              className="max-w-sm truncate px-5 py-3 text-[13px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {fact.sourceNote}
            </td>
            <td className="px-5 py-3 text-right">
              <button
                onClick={() => onDelete(fact.id)}
                className="text-[13px] font-medium hover:underline"
                style={{ color: "var(--danger-fg)" }}
              >
                Delete
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
