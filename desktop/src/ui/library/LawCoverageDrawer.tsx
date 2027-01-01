/*
 * Expandable per-subdivision formal verification drawer for the Desktop LawReader:
 * verified StatuteNumber pills, plain-English clause headlines, inline value-annotated
 * Dafny code, clickable "Used in" caller chips, out-of-scope reasons, and conflict cards.
 */
import type { BlockCoverageEntry, ClauseRef, ConflictRef } from "../../core/statuteCoverage";

const shortFile = (path: string): string => path.split("/").at(-1) ?? path;

const formatNumberValue = (value: number): string => value.toLocaleString("en-US");

function humanizeClauseName(name: string): string {
  const tail = name.replace(/^Clause_[^_]+_/, "").replace(/^[a-z0-9]+_/i, "");
  return tail.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ");
}

function ConflictCard({ conflict }: { conflict: ConflictRef }) {
  return (
    <div
      className="rounded-lg border p-3 text-[12.5px]"
      style={{ background: "var(--bg-canvas)", borderLeft: "3px solid #f59e0b" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{conflict.id}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[11px]"
          style={{ background: "rgba(245, 158, 11, 0.16)" }}
        >
          {conflict.kind}
        </span>
      </div>
      <div className="mt-1">
        <strong>Follows:</strong> {conflict.chosenLabel}{" "}
        <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
          ({conflict.chosenSource})
        </span>
      </div>
      <div style={{ color: "var(--text-secondary)" }}>
        <strong>Not:</strong> {conflict.rejectedLabel}{" "}
        <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
          ({conflict.rejectedSource})
        </span>
      </div>
      {conflict.whenScope && (
        <div className="mt-1" style={{ color: "var(--text-secondary)" }}>
          <strong>When:</strong> {conflict.whenScope}
        </div>
      )}
      <div className="mt-1" style={{ color: "var(--text-secondary)" }}>
        {conflict.reason}
      </div>
      {conflict.evidenceUrls.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-2 text-[11.5px]">
          {conflict.evidenceUrls.map((url) => (
            <a
              key={url}
              href={url}
              target="_blank"
              rel="noreferrer"
              className="underline hover:opacity-80"
              style={{ color: "var(--text-secondary)" }}
            >
              {url}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function AnnotatedCode({ clause }: { clause: ClauseRef }) {
  const constants = clause.constants;
  if (!constants || Object.keys(constants).length === 0) {
    return (
      <pre
        className="mt-2 overflow-x-auto rounded-md p-2.5 text-[12px] leading-relaxed"
        style={{ background: "var(--bg-panel)" }}
      >
        {clause.code}
      </pre>
    );
  }
  const names = Object.keys(constants)
    .sort((left, right) => right.length - left.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const pattern = new RegExp(`\\b(${names.join("|")})(?:\\.value)?\\b`, "g");
  const parts: Array<{ text: string; constName?: string }> = [];
  let cursor = 0;
  for (const match of clause.code.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > cursor) parts.push({ text: clause.code.slice(cursor, start) });
    parts.push({ text: match[0], constName: match[1] });
    cursor = start + match[0].length;
  }
  if (cursor < clause.code.length) parts.push({ text: clause.code.slice(cursor) });

  return (
    <pre
      className="mt-2 overflow-x-auto rounded-md p-2.5 text-[12px] leading-relaxed"
      style={{ background: "var(--bg-panel)" }}
    >
      {parts.map((part, index) => {
        const info = part.constName ? constants[part.constName] : undefined;
        if (!info) return <span key={index}>{part.text}</span>;
        return (
          <span key={index} title={`Quote: "${info.printed}"`}>
            <span>{part.text}</span>
            <span
              className="mx-0.5 inline-block rounded px-1 py-0 text-[10.5px] font-semibold"
              style={{ background: "rgba(250, 204, 21, 0.35)", color: "inherit" }}
            >
              = {formatNumberValue(info.value)}
            </span>
          </span>
        );
      })}
    </pre>
  );
}

function ClauseCard(props: { clause: ClauseRef; onJumpBlock?: (blockId: string) => void }) {
  const { clause, onJumpBlock } = props;
  const headline = clause.summary ?? humanizeClauseName(clause.name);
  return (
    <div className="rounded-lg border p-3" style={{ background: "var(--bg-canvas)" }}>
      <div className="text-[13.5px] leading-snug font-semibold">{headline}</div>
      <div
        className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2 text-[11px]"
        style={{ color: "var(--text-tertiary)" }}
      >
        <code>{clause.name}</code>
        <span title={`${clause.file}:${clause.line}`}>
          {shortFile(clause.file)}:{clause.line}
        </span>
      </div>
      <AnnotatedCode clause={clause} />
      {clause.usedBy && clause.usedBy.length > 0 && (
        <div
          className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px]"
          style={{ color: "var(--text-secondary)" }}
        >
          <span style={{ color: "var(--text-tertiary)" }}>Used in:</span>
          {clause.usedBy.map((caller) => {
            const label = caller.summary ?? humanizeClauseName(caller.name);
            return caller.blockId && onJumpBlock ? (
              <button
                key={caller.name}
                type="button"
                onClick={() => onJumpBlock(caller.blockId!)}
                title={`Jump to ${caller.name}`}
                className="rounded-full border px-2 py-0.5 text-left hover:bg-[var(--bg-hover)]"
                style={{ background: "var(--bg-subtle)" }}
              >
                {label} →
              </button>
            ) : (
              <span
                key={caller.name}
                className="rounded-full border px-2 py-0.5"
                style={{ background: "var(--bg-subtle)" }}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function BlockCoverageDrawer(props: {
  coverage: BlockCoverageEntry;
  onJumpBlock?: (blockId: string) => void;
}) {
  const { coverage, onJumpBlock } = props;
  return (
    <div
      className="mt-2.5 space-y-2.5 rounded-lg border p-3 text-[12.5px]"
      style={{ background: "var(--bg-subtle)" }}
    >
      {coverage.numbers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {coverage.numbers.map((item) => (
            <span
              key={`${item.moduleName}:${item.name}`}
              title={`${item.file}:${item.line}`}
              className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px]"
              style={{ background: "var(--bg-canvas)" }}
            >
              <span
                className="rounded px-1 font-semibold"
                style={{ background: "rgba(250, 204, 21, 0.35)" }}
              >
                {formatNumberValue(item.value)}
              </span>
              <code>{item.name}</code>
              <span style={{ color: "var(--text-tertiary)" }}>· “{item.printed}”</span>
            </span>
          ))}
        </div>
      )}

      {coverage.conflicts.map((conflict) => (
        <ConflictCard key={conflict.id} conflict={conflict} />
      ))}

      {coverage.outOfScope.length > 0 && (
        <div className="space-y-1">
          {coverage.outOfScope.map((item) => (
            <div
              key={item.moduleName}
              className="rounded border px-2.5 py-1.5"
              style={{ background: "var(--bg-canvas)" }}
            >
              <strong>Out of scope ({item.moduleName}):</strong> {item.reason}
            </div>
          ))}
        </div>
      )}

      {coverage.clauses.map((clause) => (
        <ClauseCard
          key={`${clause.moduleName}:${clause.name}`}
          clause={clause}
          onJumpBlock={onJumpBlock}
        />
      ))}
    </div>
  );
}
