/*
 * Light, calm Dafny syntax coloring and inline StatuteNumber value annotations
 * shared by the continuous Dafny editor sheet and the sticky reading margin.
 */
import type { ReactNode } from "react";
import type { ClauseConstantRef } from "../../core/statuteCoverage";

const TOKEN_RE =
  /("(?:[^"\\]|\\.)*"|\b(?:datatype|const|function|predicate|var|if|then|else|match|case|returns|ensures|requires)\b|\bClause_[A-Za-z0-9_]+\b|\b[A-Z][A-Z0-9_]{2,}(?:\.value)?\b)/g;

const KEYWORDS = new Set([
  "datatype",
  "const",
  "function",
  "predicate",
  "var",
  "if",
  "then",
  "else",
  "match",
  "case",
  "returns",
  "ensures",
  "requires",
]);

function renderCodeSegment(
  codePart: string,
  constants: Partial<Record<string, ClauseConstantRef>> | undefined,
  isConstDecl: boolean,
): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let key = 0;
  for (const match of codePart.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > cursor) nodes.push(codePart.slice(cursor, start));
    const token = match[0];
    const baseName = token.endsWith(".value") ? token.slice(0, -6) : token;
    const constInfo = !isConstDecl ? constants?.[baseName] : undefined;

    if (token.startsWith('"')) {
      nodes.push(
        <span key={key++} style={{ color: "#047857" }}>
          {token}
        </span>,
      );
    } else if (KEYWORDS.has(token)) {
      nodes.push(
        <span key={key++} className="font-semibold" style={{ color: "var(--accent, #4f46e5)" }}>
          {token}
        </span>,
      );
    } else if (token.startsWith("Clause_")) {
      nodes.push(
        <span key={key++} className="font-semibold">
          {token}
        </span>,
      );
    } else if (constInfo) {
      nodes.push(
        <span key={key++} title={`Quote: "${constInfo.printed}"`}>
          <span>{token}</span>
          <span
            className="mx-0.5 inline-block rounded px-1 py-0 text-[10.5px] font-semibold"
            style={{ background: "rgba(250, 204, 21, 0.32)", color: "inherit" }}
          >
            = {constInfo.value.toLocaleString("en-US")}
          </span>
        </span>,
      );
    } else {
      nodes.push(token);
    }
    cursor = start + token.length;
  }
  if (cursor < codePart.length) nodes.push(codePart.slice(cursor));
  return nodes;
}

/** Renders one Dafny source line with quiet syntax tones and optional inline constant values. */
export function DafnyLine(props: {
  line: string;
  constants?: Partial<Record<string, ClauseConstantRef>>;
}) {
  const { line, constants } = props;
  const trimmed = line.trim();
  if (trimmed.startsWith("//")) {
    return (
      <span className="italic" style={{ color: "var(--text-tertiary)" }}>
        {line}
      </span>
    );
  }
  const commentIdx = line.indexOf("//");
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : "";
  const isConstDecl = trimmed.startsWith("const ");
  return (
    <>
      {renderCodeSegment(codePart, constants, isConstDecl)}
      {commentPart && (
        <span className="italic" style={{ color: "var(--text-tertiary)" }}>
          {commentPart}
        </span>
      )}
    </>
  );
}

/** Renders a multi-line Dafny snippet with quiet soft-wrapping and syntax coloring. */
export function DafnyCodeBlock(props: {
  code: string;
  constants?: Partial<Record<string, ClauseConstantRef>>;
}) {
  const lines = props.code.split("\n");
  return (
    <pre
      className="m-0 rounded-lg border p-3 font-mono text-[12px] leading-[1.65] break-words whitespace-pre-wrap"
      style={{ background: "var(--bg-subtle)" }}
    >
      {lines.map((line, index) => (
        <div key={index}>
          <DafnyLine line={line} constants={props.constants} />
        </div>
      ))}
    </pre>
  );
}
