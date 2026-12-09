/*
 * FTB 3461's figures: Part I as amounts (partI.ts reads each line from
 * Schedule CA (540)), Part II sorted into business and not business as
 * federal Form 461 does (federal/461/classify.ts), and Part III.
 */

import { nonbusinessColumns } from "../../../federal/461/figures.js";
import type { Form461Figures } from "../../../federal/461/filingInfo.js";
import { sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { isUnsupportedResult } from "../3801/context.js";
import {
  capitalSplit,
  line17,
  line9,
  partIII,
  type CaPartIAmounts,
  type CaPartIIIAmounts,
} from "./lines.js";
import { line5Columns, partIReads, type Amount, type Info, type Read } from "./partI.js";

export { partIReads, type Info, type Read } from "./partI.js";

const LINE_5_SPLIT_GAP =
  "Schedule CA line 5 has a California adjustment (column B or C) and Schedule E holds a property or K-1 amount not from a trade or business: the engine does not split the adjustment between FTB 3461 line 5's business part and lines 10 and 11.";

/* Part I as amounts; the first gap, or undefined while a line waits. */
export function partIAmounts(form: Read, info: Info): CaPartIAmounts | Unsupported | undefined {
  const reads = partIReads(form, info);
  const values = Object.values(reads);
  const gap = values.find(isUnsupportedResult);
  if (gap) return gap;
  if (values.includes(undefined)) return undefined;
  const blankless = (value: Amount) => (typeof value === "number" ? value : undefined);
  return {
    line2: blankless(reads.line2),
    line3: blankless(reads.line3),
    line4: blankless(reads.line4),
    line5: blankless(reads.line5),
    line6: blankless(reads.line6),
    line8: blankless(reads.line8),
  };
}

/* Whether Schedule CA line 5 has a column B or C amount. */
function line5Adjusted(form: Read, info: Info): boolean {
  const columns = line5Columns(form, info) ?? [undefined, undefined];
  return columns.some((column) => typeof column === "number" && column !== 0);
}

/*
 * Whether Schedule E holds an amount not from a trade or business: a Part I
 * property that is not a business (even one whose federal amounts are 0, a
 * rental whose loss Form 8582 holds back all), or a K-1 item.
 */
function hasNonbusiness(figures: Form461Figures): boolean {
  const k1 = figures.k1Nonbusiness;
  return (
    (figures.nonbusinessColumns?.length ?? 0) > 0 || (k1 !== undefined && k1.income + k1.losses > 0)
  );
}

/*
 * Lines 10 and 11 as positive amounts: line 3's part not from a business
 * (lines.ts, capitalSplit, with California's business capital net), and the
 * Schedule E columns and K-1 items not from a trade or business, at their
 * federal amounts (federal/461/classify.ts). Their California amounts are the
 * federal ones while Schedule CA line 5 has no column B or C amount; with
 * one, the line is a gap (QUESTIONS.md item 8).
 */
export function partIIAmounts(
  form: Read,
  info: Info,
  partI: CaPartIAmounts,
): { line10: number; line11: number } | Unsupported | undefined {
  const figures = info.form3461?.federal;
  const businessCapital = info.form3461?.businessCapitalGain;
  if (figures === undefined || figures.k1Nonbusiness === undefined) return undefined;
  if (businessCapital === undefined) return undefined;
  const columns = nonbusinessColumns(form, figures, info);
  if (columns === undefined) return undefined;
  if (hasNonbusiness(figures) && line5Adjusted(form, info)) return unsupported(LINE_5_SPLIT_GAP);
  const k1 = figures.k1Nonbusiness;
  const capital = capitalSplit(partI.line3, businessCapital);
  return {
    line10: sum(capital.nonbusinessGain, columns.income, k1.income),
    line11: sum(capital.nonbusinessLoss, columns.losses, k1.losses),
  };
}

/* Every line of the form, figured. Lines 14b on wait for the carryover answer (carryoverKnown). */
export interface Form3461Lines extends CaPartIIIAmounts {
  partI: CaPartIAmounts;
  line9: number;
  line10: number;
  line11: number;
  carryoverKnown: boolean;
  line17?: number;
  /* Line 17 waits for the prior adjustments. */
  line17Waits: boolean;
}

/* The whole form; the gap, or undefined while a line or an answer waits. */
export function form3461Lines(form: Read, info: Info): Form3461Lines | Unsupported | undefined {
  const figures = info.form3461;
  const partI = partIAmounts(form, info);
  if (figures === undefined || partI === undefined) return undefined;
  if (isUnsupportedResult(partI)) return partI;
  const partII = partIIAmounts(form, info, partI);
  if (partII === undefined || isUnsupportedResult(partII)) return partII;
  const carryover = figures.carryover ?? 0;
  const lines = partIII(line9(partI), partII.line10, partII.line11, carryover, figures.threshold);
  const line17Waits = carryover > 0 && figures.priorAdjustments === undefined;
  return {
    ...lines,
    ...partII,
    partI,
    line9: line9(partI),
    carryoverKnown: figures.carryover !== undefined,
    line17: line17Waits
      ? undefined
      : line17(lines.line16, carryover, figures.priorAdjustments ?? 0),
    line17Waits,
  };
}
