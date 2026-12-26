/* One file on the shelf: what it is, what a model read in it, and its buttons. */
import { useState } from "react";
import { readingTitle, type ShelfDocument, type ShelfReading } from "../../core/documentShelf";
import { filedReturnIn } from "../../core/filedReturn";
import { modelErrorText } from "../format";

function sizeText(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function statusOf(
  document: ShelfDocument,
  readings: ShelfReading[],
): { text: string; color: string } {
  if (document.status === "reading") return { text: "Analyzing…", color: "var(--accent-fg)" };
  if (document.status === "failed") return { text: "Could not analyze", color: "var(--danger-fg)" };
  if (document.status === "new") return { text: "Not analyzed yet", color: "var(--text-tertiary)" };
  const problems = readings.filter((reading) => reading.problem !== null).length;
  if (problems === 0) return { text: "Read", color: "var(--positive-fg)" };
  if (problems === readings.length) return { text: "Not used", color: "var(--warning-fg)" };
  return { text: "Read in part", color: "var(--warning-fg)" };
}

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

/** The values of one reading, as the model gave them. */
function ReadingValues({ reading }: { reading: ShelfReading }) {
  return (
    <div className="mt-3">
      <div className="text-[12.5px] font-semibold" style={{ color: "var(--text-secondary)" }}>
        {readingTitle(reading)}
        {reading.taxYear !== null ? ` · ${reading.taxYear}` : ""}
      </div>
      <pre
        className="mt-1 max-h-72 overflow-auto rounded-lg border p-3 font-mono text-[12px] leading-relaxed"
        style={{ background: "var(--bg-canvas)" }}
      >
        {JSON.stringify(reading.input, null, 2)}
      </pre>
    </div>
  );
}

export function DocumentRow(props: {
  document: ShelfDocument;
  readings: ShelfReading[];
  /** The facts, in all returns, that came from this document. */
  factCount: number;
  canAnalyze: boolean;
  onAnalyze: () => void;
  onRemove: () => void;
}) {
  const { document, readings } = props;
  const [open, setOpen] = useState(false);
  const status = statusOf(document, readings);
  const busy = document.status === "reading";

  return (
    <div className="border-b px-4 py-3 last:border-b-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-medium">
            {readings.length > 0 ? readings.map(readingTitle).join(", ") : document.filename}
          </div>
          <div className="mt-0.5 truncate text-[12.5px]" style={{ color: "var(--text-tertiary)" }}>
            {readings.length > 0 ? `${document.filename} · ` : ""}
            {sizeText(document.sizeBytes)} ·{" "}
            <span style={{ color: status.color }}>{status.text}</span>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {readings.length > 0 && (
            <button
              onClick={() => setOpen((previous) => !previous)}
              className="desktop-btn h-8 px-2.5 text-[12.5px]"
            >
              {open ? "Hide the reading" : "Show the reading"}
            </button>
          )}
          <button
            onClick={props.onAnalyze}
            disabled={!props.canAnalyze || busy}
            title={
              !props.canAnalyze
                ? "Connect a model to analyze documents."
                : props.factCount > 0
                  ? `A new reading replaces this one and the ${factsText(props.factCount)} it added to a return.`
                  : undefined
            }
            className="desktop-btn h-8 px-2.5 text-[12.5px]"
          >
            {document.status === "new" ? "Analyze" : "Analyze again"}
          </button>
          <RemoveButton factCount={props.factCount} disabled={busy} onRemove={props.onRemove} />
        </div>
      </div>

      {document.status === "failed" && document.error && (
        <div className="mt-2 text-[13px]" style={{ color: "var(--danger-fg)" }}>
          {modelErrorText(document.error)}
        </div>
      )}
      {readings
        .filter((reading) => reading.problem !== null)
        .map((reading) => (
          <div key={reading.id} className="mt-2 text-[13px]" style={{ color: "var(--warning-fg)" }}>
            {readingTitle(reading)}: {reading.problem}
          </div>
        ))}

      {readings
        .flatMap((reading) => filedReturnIn(reading.input)?.warnings ?? [])
        .map((warning) => (
          <div key={warning} className="mt-2 text-[13px]" style={{ color: "var(--warning-fg)" }}>
            {warning}
          </div>
        ))}

      {open &&
        readings
          .filter((reading) => reading.input !== null)
          .map((reading) => <ReadingValues key={reading.id} reading={reading} />)}
    </div>
  );
}
