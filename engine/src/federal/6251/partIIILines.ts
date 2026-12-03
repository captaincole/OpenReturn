/*
 * Form 6251 Part III, lines 12 to 40 (irs-6251-face-2025::sec::face-part-iii), as
 * one function of line 6 and the regular tax worksheets. Each Part III binding
 * prints its own line from it, and line 7 takes line 40 from it, so a reader that
 * replaces line 6 (filesWhenItsLines.ts, statement 4) gets the same arithmetic.
 * A line is blank while a line it reads is blank or a gap.
 */

import { lookupPreferentialBrackets } from "../../data/preferentialBrackets.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import type { Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import type { AmtInfo } from "./adjustments.js";
import { completesPartIII, partIIIGap, regularWorksheet } from "./partIII.js";
import { amtTaxAtRates } from "./rates.js";

type Accessor = { readonly [fieldId: string]: unknown };
type Amount = number | undefined;
type Line = number | Unsupported | undefined;

const LINE_6 = "form-6251.0.line.6_amti_less_exemption";
const SCHEDULE_D_LINE_19 = "schedule-d.1.line.19_unrecaptured_sec1250_gain";
const TAX_YEAR = 2025;
// MANUAL EDIT: Part III lines 31, 34 and 37.
const FIFTEEN_PERCENT = 0.15;
const TWENTY_PERCENT = 0.2;
const TWENTY_FIVE_PERCENT = 0.25;

/* Lines 12 to 15, 19, 20, 25 and 27: what line 6, Schedule D and the worksheets give. */
export interface PartIIIInputs {
  line12: Amount;
  line13: Line;
  line14: Line;
  line15: Line;
  line19: Amount;
  line20: Amount;
  line25: Amount;
  line27: Amount;
}

/* Every line of Part III. */
export interface PartIIILines extends PartIIIInputs {
  line16: Amount;
  line17: Amount;
  line18: Amount;
  line21: Amount;
  line22: Amount;
  line23: Amount;
  line24: Amount;
  line26: Amount;
  line28: Amount;
  line29: Amount;
  line30: Amount;
  line31: Amount;
  line32: Amount;
  line33: Amount;
  line34: Amount;
  line35: Amount;
  line36: Amount;
  line37: Amount;
  line38: Amount;
  line39: Amount;
  line40: Amount;
}

/* An adjustment line prints only when there is an amount to adjust. */
const nonZeroOrBlank = (value: number | undefined): number | undefined =>
  value === undefined || value === 0 ? undefined : value;

/*
 * Part III is blank unless line 7 sends the filer to it. Line 13 is QDCG
 * worksheet line 4 or Schedule D Tax Worksheet line 13; line 14 is Schedule D
 * line 19 (the AMT amount matches it unless partIIIGap); lines 19 and 25 are the
 * 0% and 15% thresholds; lines 20 and 27 are the worksheet lines the regular tax
 * used (partIII.ts).
 */
function inputsOf(form: Accessor, info: AmtInfo): PartIIIInputs {
  const status = info.filingStatus;
  const completes = completesPartIII(form);
  const gap = partIIIGap(form, info);
  const worksheet = regularWorksheet(form, status);
  const brackets =
    completes && status !== undefined ? lookupPreferentialBrackets(TAX_YEAR, status) : undefined;
  return {
    line12: completes ? numberOrBlank(form[LINE_6]) : undefined,
    line13: gap ?? worksheet?.line13,
    line14: completes
      ? (gap ?? nonZeroOrBlank(numberOrBlank(form[SCHEDULE_D_LINE_19])))
      : undefined,
    line15: gap ?? worksheet?.line15,
    line19: brackets?.zeroRateCeiling,
    line20: worksheet?.line20,
    line25: brackets?.fifteenRateCeiling,
    line27: worksheet?.line27,
  };
}

/* Lines 16 to 24: the part taxed at the AMT rates and the part at 0%. */
function upperLines(inputs: PartIIIInputs, status: FilingStatus | undefined) {
  const { line12, line19, line20 } = inputs;
  const line13 = numberOrBlank(inputs.line13);
  const line15 = numberOrBlank(inputs.line15);
  const line16 =
    line12 === undefined || line15 === undefined ? undefined : Math.min(line12, line15);
  const line17 = line12 === undefined || line16 === undefined ? undefined : line12 - line16;
  const line18 =
    line17 === undefined || status === undefined ? undefined : amtTaxAtRates(line17, status);
  const line21 =
    line19 === undefined || line20 === undefined ? undefined : atLeast(0, line19 - line20);
  const line22 =
    line12 === undefined || line13 === undefined ? undefined : Math.min(line12, line13);
  const line23 =
    line21 === undefined || line22 === undefined ? undefined : Math.min(line21, line22);
  const line24 = line22 === undefined || line23 === undefined ? undefined : line22 - line23;
  return { line16, line17, line18, line21, line22, line23, line24 };
}

/* Lines 26 to 33: the part at 15%; lines 33 to 37 are skipped when line 32 equals line 12. */
function middleLines(inputs: PartIIIInputs, upper: ReturnType<typeof upperLines>) {
  const { line12, line25, line27 } = inputs;
  const { line21, line22, line23, line24 } = upper;
  const line26 = line21;
  const line28 = line26 === undefined || line27 === undefined ? undefined : line26 + line27;
  const line29 =
    line25 === undefined || line28 === undefined ? undefined : atLeast(0, line25 - line28);
  const line30 =
    line24 === undefined || line29 === undefined ? undefined : Math.min(line24, line29);
  const line31 = line30 === undefined ? undefined : roundDollars(line30 * FIFTEEN_PERCENT);
  const line32 = line23 === undefined || line30 === undefined ? undefined : line23 + line30;
  const skipsLines33To37 = line32 === line12;
  const line33 =
    line22 === undefined || line32 === undefined || skipsLines33To37 ? undefined : line22 - line32;
  return {
    lines: { line26, line28, line29, line30, line31, line32, line33 },
    skipsLines33To37,
  };
}

/* Lines 34 to 40: the parts at 20% and 25%, and the smaller of the two taxes. */
function lowerLines(
  inputs: PartIIIInputs,
  status: FilingStatus | undefined,
  upper: ReturnType<typeof upperLines>,
  middle: ReturnType<typeof middleLines>,
) {
  const { line12 } = inputs;
  const { line17, line18 } = upper;
  const { line31, line32, line33 } = middle.lines;
  const skipsLines35To37 = middle.skipsLines33To37 || (numberOrBlank(inputs.line14) ?? 0) <= 0;
  const line34 = line33 === undefined ? undefined : roundDollars(line33 * TWENTY_PERCENT);
  const line35 =
    line17 === undefined || line32 === undefined || line33 === undefined || skipsLines35To37
      ? undefined
      : line17 + line32 + line33;
  const line36 = line12 === undefined || line35 === undefined ? undefined : line12 - line35;
  const line37 = line36 === undefined ? undefined : roundDollars(line36 * TWENTY_FIVE_PERCENT);
  // MANUAL EDIT: lines 34 and 37 count as 0 when the form skips them.
  const line38 =
    line18 === undefined || line31 === undefined ? undefined : sum(line18, line31, line34, line37);
  const line39 =
    line12 === undefined || status === undefined ? undefined : amtTaxAtRates(line12, status);
  const line40 =
    line38 === undefined || line39 === undefined ? undefined : Math.min(line38, line39);
  return { line34, line35, line36, line37, line38, line39, line40 };
}

/* Every Part III line of the return the accessor reads. */
export function partIII(form: Accessor, info: AmtInfo): PartIIILines {
  const inputs = inputsOf(form, info);
  const upper = upperLines(inputs, info.filingStatus);
  const middle = middleLines(inputs, upper);
  const lower = lowerLines(inputs, info.filingStatus, upper, middle);
  return { ...inputs, ...upper, ...middle.lines, ...lower };
}
