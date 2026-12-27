import type { EngineEvaluationSummary } from "../../engine/engineClient";
import type { NavSection } from "../App";

export function RequiredForms(props: {
  summary: EngineEvaluationSummary | null;
  onNavigate: (section: NavSection) => void;
  onSelectForm: (formId: string) => void;
}) {
  const { summary, onNavigate, onSelectForm } = props;
  const requiredForms = (summary?.forms ?? []).filter((form) => form.required);
  return (
    <>
      <div className="mb-3.5 flex items-center justify-between">
        <h2
          className="text-[12.5px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          Forms on this return ({requiredForms.length})
        </h2>
        <button onClick={() => onNavigate("forms")} className="desktop-btn">
          Open forms
        </button>
      </div>

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-left text-[14px]">
          <thead>
            <tr
              className="border-b"
              style={{ background: "var(--bg-subtle)", color: "var(--text-secondary)" }}
            >
              <th className="px-4 py-2.5 font-medium">Form</th>
              <th className="px-4 py-2.5 font-medium">Jurisdiction</th>
              <th className="px-4 py-2.5 text-right font-medium">Lines filled</th>
              <th className="px-4 py-2.5 text-right font-medium" />
            </tr>
          </thead>
          <tbody>
            {requiredForms.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-7 text-center text-[14px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  No forms yet. Talk to Cade or add a W-2 to begin.
                </td>
              </tr>
            ) : (
              requiredForms.map((form) => (
                <tr
                  key={form.formId}
                  className="border-b last:border-b-0 hover:bg-[var(--bg-hover)]"
                >
                  <td className="px-4 py-3 font-medium">{form.title}</td>
                  <td
                    className="px-4 py-3 text-[13px] uppercase"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {form.jurisdiction}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{form.populatedFieldCount}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => {
                        onSelectForm(form.formId);
                        onNavigate("forms");
                      }}
                      className="font-medium hover:underline"
                      style={{ color: "var(--accent-fg)" }}
                    >
                      Open →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
