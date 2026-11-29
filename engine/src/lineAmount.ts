/*
 * What a line holds while it is computed: an amount, a blank (undefined: the
 * line waits for an answer or nothing applies), or a case the engine does not
 * compute. A line that adds amounts from several forms names each part and
 * adds them with sumWhenAllKnown (Form 1040 line 16 is the first).
 */

import { sum } from "./money.js";
import type { Unsupported } from "./types.js";

export type LineAmount = number | Unsupported | undefined;

export const isUnsupported = (value: unknown): value is Unsupported =>
  typeof value === "object" && (value as Unsupported | null)?.unsupported === true;

/*
 * The sum of amounts that come from several forms. A part the engine cannot
 * compute is the result (the first one, in the order given); a part that
 * waits for an answer makes the sum blank. A form that does not file is a
 * part of 0.
 */
export function sumWhenAllKnown(...amounts: LineAmount[]): LineAmount {
  const gap = amounts.find(isUnsupported);
  if (gap !== undefined) return gap;

  const oneWaits = amounts.some((amount) => amount === undefined);
  if (oneWaits) return undefined;

  return sum(...amounts);
}
