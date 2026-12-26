/*
 * A line that reads a gap does not print a number that leaves the gap out.
 * The form accessor gives a binding `undefined` for a line that is not ok, for
 * a blank and for a gap alike, so `sum(form["a"], form["b"])` would count a gap
 * on line a as 0. The engine therefore checks the lines a binding read: when
 * one of them is a gap, or is blank behind one, and the binding did not return
 * a gap itself, the binding's result is blank behind that gap. The blank
 * carries the gap's root (`behindGap`), so the next line that reads it is
 * blank behind the same root. The gap is named once, at its root: a line
 * behind it is not a gap of its own and asks nothing.
 *
 * Three reads do not pass a gap on. A gap made with assumedNone() is a line
 * the engine has no input for, and readers count it as nothing (types.ts).
 * A line read with readPastGap() or valueOrGap() is one whose gap the binding
 * handles itself (defineForm.ts). A line of a form that does not file has no
 * result, so it is never a gap.
 */

import { blocked, type DerivationResult, type GapRoot } from "./types.js";

export interface ReadLines {
  readIds: readonly string[];
  readPastGap: ReadonlySet<string>;
}

/* The gap a read line passes on: its own (not assumedNone), or the one it is behind. */
export function gapOf(
  result: DerivationResult<unknown> | undefined,
  fieldId: string,
): GapRoot | undefined {
  if (result === undefined || result.ok) return undefined;
  if (result.behindGap) return result.behindGap;
  if (result.unsupported === true && result.assumedNone !== true) {
    return { fieldId, reason: result.reason };
  }
  return undefined;
}

function behindReason(sourceId: string, root: GapRoot): string {
  const source =
    root.fieldId === sourceId
      ? `reads ${sourceId}, which is not computed`
      : `reads ${sourceId}, which is blank behind ${root.fieldId}`;
  return `Behind a gap: ${source}: ${root.reason}`;
}

export function withGapsOnRead(
  fieldId: string,
  result: DerivationResult<unknown>,
  reads: ReadLines,
  fieldResult: (id: string) => DerivationResult<unknown> | undefined,
): DerivationResult<unknown> {
  if (!result.ok && result.unsupported) return result;
  const sourceId = reads.readIds.find(
    (id) =>
      id !== fieldId && !reads.readPastGap.has(id) && gapOf(fieldResult(id), id) !== undefined,
  );
  if (sourceId === undefined) return result;
  const root = gapOf(fieldResult(sourceId), sourceId) as GapRoot;
  return { ...blocked(behindReason(sourceId, root)), behindGap: root };
}
