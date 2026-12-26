import type { SerializedFormSummary } from "../../engine/engineClient";

export function FormInspector({ form }: { form: SerializedFormSummary | undefined }) {
  return (
    <>
      <div
        className="mb-4 text-[12px] font-semibold tracking-wider uppercase"
        style={{ color: "var(--text-tertiary)" }}
      >
        Form Inspector
      </div>
      {form ? (
        <div className="space-y-4 text-[14px]">
          <div>
            <div className="text-[15px] font-semibold">{form.title}</div>
            <div
              className="mt-0.5 font-mono text-[12.5px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {form.formId} · {form.relativeDir}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
              <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                Populated
              </div>
              <div className="mt-0.5 text-[22px] font-bold tabular-nums">
                {form.populatedFieldCount}
              </div>
            </div>
            <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
              <div className="text-[12px]" style={{ color: "var(--text-tertiary)" }}>
                Blocked
              </div>
              <div className="mt-0.5 text-[22px] font-bold tabular-nums">
                {form.blockedFieldCount}
              </div>
            </div>
          </div>
          {form.mustFileReason && (
            <div className="rounded-xl border p-3.5" style={{ background: "var(--bg-canvas)" }}>
              <div
                className="text-[11.5px] font-semibold uppercase"
                style={{ color: "var(--text-tertiary)" }}
              >
                Filing Rule
              </div>
              <div
                className="mt-1 text-[13.5px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {form.mustFileReason}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
          Select a form to inspect.
        </div>
      )}
    </>
  );
}
