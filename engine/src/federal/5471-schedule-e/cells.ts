/*
 * One amount box of Schedule E as the engine figures it: a whole number, blank
 * (nothing feeds it), a gap the engine cannot fill (unsupported), or waiting
 * for an answer the filer has not stated yet (its fact key is a missing input).
 * A total of boxes takes the first gap, then waits when any box waits.
 */

import { roundDollars, sumOrBlank } from "../../money.js";
import type { Unsupported } from "../../types.js";

export interface Waiting {
  waiting: true;
}

export const WAITING: Waiting = { waiting: true };

export type Cell = number | undefined | Unsupported | Waiting;

export const isGap = (cell: unknown): cell is Unsupported =>
  typeof cell === "object" && cell !== null && (cell as Unsupported).unsupported === true;

export const isWaiting = (cell: unknown): cell is Waiting =>
  typeof cell === "object" && cell !== null && (cell as Waiting).waiting === true;

/* A stated amount in whole units; blank when absent. */
export const statedAmount = (value: number | undefined): Cell => roundDollars(value);

/* "Combine": the sum of the boxes, blank when every box is blank (the printed-zero rule). */
export function combine(...cells: readonly Cell[]): Cell {
  const gap = cells.find(isGap);
  if (gap !== undefined) return gap;
  if (cells.some(isWaiting)) return WAITING;
  return sumOrBlank(...cells);
}

/* A total the form always prints: 0 when nothing feeds it. */
export function total(...cells: readonly Cell[]): Cell {
  const combined = combine(...cells);
  return combined === undefined ? 0 : combined;
}

/* The opposite amount (line 15 of Schedule E-1); no negative zero. */
export function opposite(cell: Cell): Cell {
  if (typeof cell !== "number") return cell;
  return cell === 0 ? 0 : -cell;
}

/* A box as a binding returns it: waiting is blank. */
export const printedCell = (cell: Cell): number | Unsupported | undefined =>
  isWaiting(cell) ? undefined : cell;
