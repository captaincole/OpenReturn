/*
 * The document shelf: add files or a whole folder, see what each file is, and
 * put the readings of a tax year into a return. A file is analyzed once; the
 * reading stays here for every return and estimate that needs it.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeDocument, recordReadingsInFiling } from "../core/documentAnalysis";
import {
  isReadableFile,
  READABLE_EXTENSIONS,
  readingsToUse,
  readingTitle,
  yearsOf,
  type DocumentShelf,
  type ShelfDocument,
  type ShelfProfile,
  type ShelfReading,
  type ShelfUse,
} from "../core/documentShelf";
import { filedReturnIn } from "../core/filedReturn";
import type { FilingRecord, FilingStore } from "../core/filingStore";
import type { ModelConfig } from "../core/llm";
import type { DesktopKernel } from "../kernel/types";
import { modelErrorText } from "./format";

const HEADING = "text-[12px] font-semibold uppercase tracking-wider";

/* A dropped folder arrives as a tree of entries; this walks it to its files. */
interface DroppedEntry {
  isFile: boolean;
  isDirectory: boolean;
  file?: (done: (file: File) => void, failed: (err: unknown) => void) => void;
  createReader?: () => {
    readEntries: (done: (entries: DroppedEntry[]) => void, failed: (err: unknown) => void) => void;
  };
}

async function filesUnder(entry: DroppedEntry): Promise<File[]> {
  if (entry.isFile && entry.file) {
    const read = entry.file.bind(entry);
    return [await new Promise<File>((done, failed) => read(done, failed))];
  }
  if (!entry.isDirectory || !entry.createReader) return [];
  const reader = entry.createReader();
  const found: File[] = [];
  /* A folder reader gives its entries in batches; an empty batch ends it. */
  for (;;) {
    const batch = await new Promise<DroppedEntry[]>((done, failed) =>
      reader.readEntries(done, failed),
    );
    if (batch.length === 0) return found;
    for (const child of batch) found.push(...(await filesUnder(child)));
  }
}

async function droppedFiles(transfer: DataTransfer): Promise<File[]> {
  const entries = Array.from(transfer.items)
    .map((item) => item.webkitGetAsEntry() as unknown as DroppedEntry | null)
    .filter((entry): entry is DroppedEntry => entry !== null);
  if (entries.length === 0) return Array.from(transfer.files);
  const groups = await Promise.all(entries.map(filesUnder));
  return groups.flat();
}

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

function DocumentRow(props: {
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
  const [confirmRemove, setConfirmRemove] = useState(false);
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
          {confirmRemove ? (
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
              disabled={busy}
              className="desktop-btn h-8 px-2.5 text-[12.5px]"
            >
              Remove
            </button>
          )}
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
          .map((reading) => (
            <div key={reading.id} className="mt-3">
              <div
                className="text-[12.5px] font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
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
          ))}
    </div>
  );
}

export function DocumentsView(props: {
  kernel: DesktopKernel;
  shelf: DocumentShelf;
  store: FilingStore;
  profile: ShelfProfile;
  filings: FilingRecord[];
  model: ModelConfig;
  modelReady: boolean;
  onOpenSettings: () => void;
  /** After the shelf or a return changed: the app refreshes its counts and figures. */
  onChanged: (filingId?: string) => void;
}) {
  const { kernel, shelf, store, profile, filings, model, modelReady } = props;
  const [documents, setDocuments] = useState<ShelfDocument[]>([]);
  const [readings, setReadings] = useState<ShelfReading[]>([]);
  const [usesByFiling, setUsesByFiling] = useState<Record<string, ShelfUse[]>>({});
  const [factCounts, setFactCounts] = useState<Map<string, number>>(new Map());
  const [notice, setNotice] = useState<string | null>(null);
  const [working, setWorking] = useState<string | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const [docs, reads] = await Promise.all([
      shelf.listDocuments(profile),
      shelf.listReadings(profile),
    ]);
    const usePairs = await Promise.all(
      filings.map(async (filing) => [filing.id, await shelf.listUses(filing.id)] as const),
    );
    setDocuments(docs);
    setReadings(reads);
    setUsesByFiling(Object.fromEntries(usePairs));
    setFactCounts(await shelf.factCounts());
  }, [shelf, profile, filings]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  /* Seconds since the current analysis began, so a long model call does not look stuck. */
  useEffect(() => {
    if (startedAt === null) {
      setElapsed(0);
      return;
    }
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [startedAt]);

  /* A folder picker is a file input with this attribute; React has no prop for it. */
  useEffect(() => {
    folderInput.current?.setAttribute("webkitdirectory", "");
  }, []);

  async function analyzeAll(targets: ShelfDocument[]) {
    for (const [index, document] of targets.entries()) {
      setWorking(`Analyzing ${index + 1} of ${targets.length}: ${document.filename}`);
      setSteps([]);
      setStartedAt(Date.now());
      await analyzeDocument({
        kernel,
        shelf,
        model,
        document,
        onStage: (stage) => {
          setSteps((prev) => [...prev, stage]);
          /* The first step clears the row's earlier result. */
          void refresh();
        },
      });
      await refresh();
    }
    setWorking(null);
    setSteps([]);
    setStartedAt(null);
    props.onChanged();
  }

  /*
   * The computer's own file dialog, where the kernel has one. A file input needs the web
   * view to open the dialog, and the e2e test plugin takes that handler away.
   */
  async function pick(folder: boolean) {
    const pickFiles = kernel.blobs.pickFiles;
    if (!pickFiles) {
      (folder ? folderInput : fileInput).current?.click();
      return;
    }
    try {
      const picked = await pickFiles({ folder, extensions: READABLE_EXTENSIONS });
      if (picked === null) return;
      const files = picked.files.map((file) => new File([file.bytes as BlobPart], file.name));
      await addFiles(files, picked.skipped);
    } catch (err) {
      setWorking(null);
      setNotice(`The files were not added: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async function addFiles(files: File[], alreadySkipped = 0) {
    const readable = files.filter((file) => isReadableFile(file.name));
    const skipped = alreadySkipped + files.length - readable.length;
    const added: ShelfDocument[] = [];
    let duplicates = 0;
    for (const [index, file] of readable.entries()) {
      setWorking(`Adding ${index + 1} of ${readable.length}: ${file.name}`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      const result = await shelf.addFile({ profile, filename: file.name, bytes });
      if (result.duplicate) duplicates += 1;
      else added.push(result.document);
    }
    setWorking(null);
    const parts = [`${added.length} added`];
    if (duplicates > 0) parts.push(`${duplicates} already here`);
    if (skipped > 0) parts.push(`${skipped} skipped (not a PDF or a picture)`);
    setNotice(parts.join(" · "));
    await refresh();
    props.onChanged();
    if (modelReady && added.length > 0) await analyzeAll(added);
  }

  async function takeIntoReturn(filing: FilingRecord, toUse: ShelfReading[]) {
    setWorking(`Adding ${toUse.length} readings to ${filing.title}…`);
    const result = await recordReadingsInFiling({
      shelf,
      store,
      filing,
      readings: toUse,
      filenameOf: (documentId) =>
        documents.find((document) => document.id === documentId)?.filename ?? "a stored file",
    });
    setWorking(null);
    const failures = result.failed.map(
      (failure) => `${readingTitle(failure.reading)}: ${failure.problem}`,
    );
    setNotice(
      [`${result.recorded.length} readings added to ${filing.title}.`, ...failures].join(" "),
    );
    await refresh();
    props.onChanged(filing.id);
  }

  const readingsByDocument = new Map<string, ShelfReading[]>();
  for (const reading of readings) {
    readingsByDocument.set(reading.documentId, [
      ...(readingsByDocument.get(reading.documentId) ?? []),
      reading,
    ]);
  }

  /* A document sits under the newest tax year its readings name. */
  const groups = new Map<number | null, ShelfDocument[]>();
  for (const document of documents) {
    const year = yearsOf(readingsByDocument.get(document.id) ?? [])[0] ?? null;
    groups.set(year, [...(groups.get(year) ?? []), document]);
  }
  const knownYears = [...groups.keys()]
    .filter((year): year is number => year !== null)
    .sort((left, right) => right - left);
  const groupOrder: Array<number | null> = groups.has(null) ? [...knownYears, null] : knownYears;

  const notAnalyzed = documents.filter(
    (document) => document.status === "new" || document.status === "failed",
  );
  const offers = filings
    .map((filing) => ({
      filing,
      toUse: readingsToUse(readings, usesByFiling[filing.id] ?? [], filing.taxYear),
    }))
    .filter((offer) => offer.toUse.length > 0);

  return (
    <div
      className="h-full overflow-y-auto px-8 py-6"
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        void droppedFiles(event.dataTransfer).then(addFiles);
      }}
    >
      <div className="mx-auto max-w-[820px] space-y-5">
        <div
          className="rounded-xl border border-dashed p-5"
          style={{
            background: dragOver ? "var(--bg-active)" : "var(--bg-panel)",
            borderColor: dragOver ? "var(--accent)" : undefined,
          }}
        >
          <div className="text-[16px] font-semibold">Add your tax documents</div>
          <p
            className="mt-1 text-[14px] leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Add files, or the whole folder where you keep them: W-2s, 1099s, 1098s, statements. The
            app keeps a copy on this computer, reads each file once, and each return takes the
            readings of its tax year.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            <button onClick={() => void pick(true)} className="desktop-btn desktop-btn-primary">
              Add a folder
            </button>
            <button onClick={() => void pick(false)} className="desktop-btn">
              Add files
            </button>
            <span className="text-[13px]" style={{ color: "var(--text-tertiary)" }}>
              or drop them here
            </span>
          </div>
          <input
            ref={fileInput}
            type="file"
            multiple
            accept=".pdf,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              void addFiles(picked);
            }}
          />
          <input
            ref={folderInput}
            type="file"
            multiple
            className="hidden"
            onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              void addFiles(picked);
            }}
          />
        </div>

        {working && (
          <div
            className="rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--bg-active)" }}
          >
            <div
              className="flex items-center justify-between gap-3"
              style={{ color: "var(--accent-fg)" }}
            >
              <span className="font-medium">{working}</span>
              {startedAt !== null && <span className="text-[13px] tabular-nums">{elapsed} s</span>}
            </div>
            {steps.length > 0 && (
              <ol className="mt-2 space-y-1 text-[13px]">
                {steps.map((step, index) => {
                  const current = index === steps.length - 1;
                  return (
                    <li
                      key={`${index}-${step}`}
                      style={{ color: current ? "var(--text-primary)" : "var(--text-tertiary)" }}
                    >
                      {current ? "→" : "✓"} {step}
                      {current ? "…" : ""}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        )}
        {notice && !working && (
          <div
            className="flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--bg-panel)" }}
          >
            <span>{notice}</span>
            <button
              onClick={() => setNotice(null)}
              className="shrink-0 hover:underline"
              style={{ color: "var(--text-tertiary)" }}
            >
              Close
            </button>
          </div>
        )}

        {!modelReady && documents.length > 0 && (
          <div
            className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--warning-bg)", color: "var(--warning-fg)" }}
          >
            <span>Your files are stored. The app needs a model to read what is in them.</span>
            <button onClick={props.onOpenSettings} className="desktop-btn shrink-0">
              Connect a model
            </button>
          </div>
        )}

        {modelReady && notAnalyzed.length > 0 && !working && (
          <div
            className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--bg-panel)" }}
          >
            <span>
              {notAnalyzed.length} {notAnalyzed.length === 1 ? "document is" : "documents are"} not
              analyzed yet.
            </span>
            <button
              onClick={() => void analyzeAll(notAnalyzed)}
              className="desktop-btn desktop-btn-primary shrink-0"
            >
              Analyze {notAnalyzed.length === 1 ? "it" : "them"}
            </button>
          </div>
        )}

        {offers.map(({ filing, toUse }) => (
          <div
            key={filing.id}
            className="flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-[14px]"
            style={{ background: "var(--bg-panel)" }}
          >
            <span>
              <span className="font-semibold">{filing.title}</span> has not used {toUse.length}{" "}
              {toUse.length === 1 ? "reading" : "readings"} for {filing.taxYear}:{" "}
              <span style={{ color: "var(--text-secondary)" }}>
                {toUse.map(readingTitle).join(", ")}
              </span>
            </span>
            <button
              onClick={() => void takeIntoReturn(filing, toUse)}
              disabled={working !== null}
              className="desktop-btn desktop-btn-primary shrink-0"
            >
              Add to this return
            </button>
          </div>
        ))}

        {groupOrder.map((year) => (
          <section key={year ?? "unknown"}>
            <div className={`mb-2 ${HEADING}`} style={{ color: "var(--text-tertiary)" }}>
              {year ?? "Tax year not known"}
            </div>
            <div
              className="overflow-hidden rounded-xl border"
              style={{ background: "var(--bg-panel)" }}
            >
              {(groups.get(year) ?? []).map((document) => (
                <DocumentRow
                  key={document.id}
                  document={document}
                  readings={readingsByDocument.get(document.id) ?? []}
                  factCount={factCounts.get(document.id) ?? 0}
                  canAnalyze={modelReady && working === null}
                  onAnalyze={() => void analyzeAll([document])}
                  onRemove={() =>
                    void shelf
                      .remove(document)
                      .then(refresh)
                      .then(() => props.onChanged())
                  }
                />
              ))}
            </div>
          </section>
        ))}

        {documents.length === 0 && (
          <div className="text-[14px]" style={{ color: "var(--text-tertiary)" }}>
            No documents yet.
          </div>
        )}
      </div>
    </div>
  );
}
