/*
 * A line that reads a gap is a gap. The form accessor gives a binding
 * `undefined` for a line that is not ok, for a blank and for a gap alike, so
 * `sum(form["a"], form["b"])` would count a gap on line a as 0. The engine
 * therefore checks the lines a binding read: when one of them is a gap and
 * the binding did not return a gap itself, the binding's value or blank
 * becomes a gap that names the line it read.
 *
 * Two kinds of gap do not pass on. A gap made with assumedNone() is a line
 * the engine has no input for, and readers count it as nothing (types.ts).
 * A line read with readPastGap() is one whose gap does not change this
 * result (defineForm.ts). A line of a form that does not file has no result,
 * so it is never a gap.
 */

import { unsupported, type DerivationBlocked, type DerivationResult } from "./types.js";

interface GapRoot {
  fieldId: string;
  reason: string;
}

/* The first gap of a chain, so a gap read through other lines still names where it starts. */
const rootOfGap = new WeakMap<object, GapRoot>();

export interface ReadLines {
  readIds: readonly string[];
  readPastGap: ReadonlySet<string>;
}

function passesOn(result: DerivationResult<unknown> | undefined): result is DerivationBlocked {
  return (
    result !== undefined && !result.ok && result.unsupported === true && result.assumedNone !== true
  );
}

function gapReason(sourceId: string, root: GapRoot): string {
  if (root.fieldId === sourceId) return `Reads ${sourceId}, which is not computed: ${root.reason}`;
  return `Reads ${sourceId}, which is not computed because ${root.fieldId} is not: ${root.reason}`;
}

export function withGapsOnRead(
  fieldId: string,
  result: DerivationResult<unknown>,
  reads: ReadLines,
  fieldResult: (id: string) => DerivationResult<unknown> | undefined,
): DerivationResult<unknown> {
  if (!result.ok && result.unsupported) return result;
  const sourceId = reads.readIds.find(
    (id) => id !== fieldId && !reads.readPastGap.has(id) && passesOn(fieldResult(id)),
  );
  if (sourceId === undefined) return result;
  const source = fieldResult(sourceId) as DerivationBlocked;
  const root = rootOfGap.get(source) ?? { fieldId: sourceId, reason: source.reason };
  const gap = unsupported(gapReason(sourceId, root));
  rootOfGap.set(gap, root);
  return gap;
}
