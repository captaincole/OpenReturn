/* One file on the shelf: what it is, what a model read in it, and its buttons. */
import { useState } from "react";
import type { DocumentResult, DocumentRowState } from "../../viewModels/documentGroups";

function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const RESULTS: Record<DocumentResult, { text: string; color: string }> = {
  new: { text: "Not analyzed yet", color: "var(--text-tertiary)" },
  reading: { text: "Analyzing…", color: "var(--accent-fg)" },
  failed: { text: "Could not analyze", color: "var(--danger-fg)" },
  read: { text: "Read", color: "var(--positive-fg)" },
  "read in part": { text: "Read in part", color: "var(--warning-fg)" },
  "not used": { text: "Not used", color: "var(--warning-fg)" },
};

function factsText(count: number): string {
  return count === 1 ? "1 fact" : `${count} facts`;
}

/** Removes the file after a second click, because its facts go with it. */
function RemoveButton(props: { factCount: number; disabled: boolean; onRemove: () => void }) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  return confirmRemove ? (
    <>
      <button
        onClick={props.onRemove}
        className="desktop-btn h-8 px-2.5 text-[12.5px]"
        style={{ color: "var(--danger-fg)" }}
      >
        {props.factCount > 0
          ? `Remove the file and its ${factsText(props.factCount)}`
          : "Remove the file"}
      </button>
      <button
        onClick={() => setConfirmRemove(false)}
        className="desktop-btn h-8 px-2.5 text-[12.5px]"
      >
        Keep
      </button>
    </>
  ) : (
    <button
      onClick={() => setConfirmRemove(true)}
      disabled={props.disabled}
      className="desktop-btn h-8 px-2.5 text-[12.5px]"
    >
      Remove
    </button>
  );
}

/** The values of one form in the file, as the model gave them. */
function ReadingValues({ values }: { values: DocumentRowState["values"][number] }) {
  return (
    <div className="mt-3">
      <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
        {values.title}
        {values.taxYear !== null ? ` · ${values.taxYear}` : ""}
      </div>
      <pre
        className="mt-1 max-h-72 overflow-auto rounded-lg border p-3 font-mono text-[12px] leading-relaxed"
        style={{ background: "var(--bg-canvas)" }}
      >
        {values.json}
      </pre>
    </div>
  );
}

export function DocumentRow(props: {
  row: DocumentRowState;
  canAnalyze: boolean;
  onAnalyze: () => void;
  onRemove: () => void;
}) {
  const { row, canAnalyze } = props;
  const [open, setOpen] = useState(false);
  const { text, color } = RESULTS[row.result];
  const busy = row.result === "reading";
  const replaces =
    row.factCount > 0
      ? `A new reading replaces this one and the ${factsText(row.factCount)} it added to a return.`
      : undefined;

  return (
    <div className="border-b px-4 py-3 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-medium">{row.forms || row.filename}</div>
          <div className="mt-0.5 truncate text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            {row.forms ? `${row.filename} · ` : ""}
            {sizeText(row.sizeBytes)} · <span style={{ color }}>{text}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {row.forms && (
            <button
              onClick={() => setOpen((previous) => !previous)}
              className="desktop-btn h-8 px-2.5 text-[12.5px]"
            >
              {open ? "Hide the reading" : "Show the reading"}
            </button>
          )}
          <button
            onClick={props.onAnalyze}
            disabled={!canAnalyze || busy}
            title={canAnalyze ? replaces : "Connect a model to analyze documents."}
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            {row.result === "new" ? "Analyze" : "Analyze again"}
          </button>
          <RemoveButton factCount={row.factCount} disabled={busy} onRemove={props.onRemove} />
        </div>
      </div>

      {row.error && (
        <div className="mt-2 text-[13px]" style={{ color: "var(--danger-fg)" }}>
          {row.error}
        </div>
      )}
      {row.warnings.map((warning) => (
        <div key={warning} className="mt-2 text-[13px]" style={{ color: "var(--warning-fg)" }}>
          {warning}
        </div>
      ))}

      {open && row.values.map((values) => <ReadingValues key={values.id} values={values} />)}
    </div>
  );
}
