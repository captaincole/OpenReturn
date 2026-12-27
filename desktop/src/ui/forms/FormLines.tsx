import type { SerializedFormSummary } from "../../engine/engineClient";
import { formatValuePreview } from "../format";

export function FormLines(props: {
  form: SerializedFormSummary;
  lineFilter: string;
  onLineFilter: (filter: string) => void;
}) {
  const { form, lineFilter, onLineFilter } = props;
  const filteredFields = form.fields.filter((field) => {
    if (!lineFilter.trim()) return true;
    const needle = lineFilter.toLowerCase();
    return (
      field.fieldId.toLowerCase().includes(needle) ||
      field.label.toLowerCase().includes(needle) ||
      formatValuePreview(field.value).toLowerCase().includes(needle)
    );
  });

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="border-b px-5 py-3">
        <input
          value={lineFilter}
          onChange={(event) => onLineFilter(event.target.value)}
          placeholder={`Filter ${form.populatedFieldCount} populated lines by id, label, or value…`}
          className="desktop-input w-full max-w-md"
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left text-[14px]">
          <thead className="sticky top-0 border-b" style={{ background: "var(--bg-subtle)" }}>
            <tr style={{ color: "var(--text-secondary)" }}>
              <th className="px-5 py-2.5 font-medium">Field ID</th>
              <th className="px-5 py-2.5 font-medium">Label</th>
              <th className="px-5 py-2.5 text-right font-medium">Value</th>
              <th className="px-5 py-2.5 font-medium">Derivation Rationale</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filteredFields.map((field) => (
              <tr key={field.fieldId} className="hover:bg-[var(--bg-hover)]">
                <td
                  className="px-5 py-3 font-mono text-[12.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {field.fieldId}
                </td>
                <td className="px-5 py-3">{field.label}</td>
                <td className="px-5 py-3 text-right font-semibold tabular-nums">
                  {formatValuePreview(field.value)}
                </td>
                <td
                  className="max-w-sm truncate px-5 py-3 text-[13px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {field.rationale ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
