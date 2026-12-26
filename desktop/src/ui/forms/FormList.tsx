import type { SerializedFormSummary } from "../../engine/engineClient";

/** Inner form source list */
export function FormList(props: {
  forms: SerializedFormSummary[];
  visibleForms: SerializedFormSummary[];
  activeForm: SerializedFormSummary | undefined;
  showAllForms: boolean;
  onToggleAllForms: () => void;
  onSelectForm: (formId: string) => void;
}) {
  const { forms, visibleForms, activeForm, showAllForms, onToggleAllForms, onSelectForm } = props;
  return (
    <div
      className="flex w-72 shrink-0 flex-col border-r"
      style={{ background: "var(--bg-inspector)" }}
    >
      <div className="flex items-center justify-between border-b px-4 py-3">
        <span
          className="text-[12px] font-semibold tracking-wider uppercase"
          style={{ color: "var(--text-tertiary)" }}
        >
          {showAllForms ? `All Forms (${forms.length})` : `Required (${visibleForms.length})`}
        </span>
        <button
          onClick={onToggleAllForms}
          className="text-[12.5px] font-medium hover:underline"
          style={{ color: "var(--accent-fg)" }}
        >
          {showAllForms ? "Required only" : "Show all"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {visibleForms.map((form) => {
          const selected = activeForm?.formId === form.formId;
          return (
            <button
              key={form.formId}
              onClick={() => onSelectForm(form.formId)}
              className="mb-1 flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left hover:bg-[var(--bg-hover)]"
              style={{
                background: selected ? "var(--bg-active)" : undefined,
                color: selected ? "var(--accent-fg)" : "var(--text-primary)",
              }}
            >
              <div className="min-w-0">
                <div className="truncate text-[14px] font-medium">{form.title}</div>
                <div
                  className="mt-0.5 text-[12px] uppercase"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {form.jurisdiction} · {form.populatedFieldCount} lines
                </div>
              </div>
              {form.required && (
                <span
                  className="ml-2 h-2 w-2 shrink-0 rounded-full"
                  style={{ background: "var(--accent)" }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
