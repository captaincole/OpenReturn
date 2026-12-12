/*
 * Every line of Form 6781 from its facts: Part I from the line 1 rows, line 4
 * and the box D answer; Part II from the straddle positions; Part III from the
 * year-end positions. A line is an amount, blank (undefined) or a gap.
 */

import {
  SECTION_1256_CARRYBACK_KEY,
  STRADDLE_ELECTIONS_KEY,
  type Form6781AdjustmentFactValue,
  type KeyedFact,
  type Section1256CarrybackFactValue,
  type StraddleElectionsFactValue,
  type StraddlePositionFactValue,
  type YearEndPositionFactValue,
} from "../../facts/index.js";
import {
  isUnsupported,
  sumWhenAllKnown,
  type LineAmount,
  type PartAmount,
} from "../../lineAmount.js";
import { roundDollars, sum, sumOrBlank } from "../../money.js";
import { unsupported, type Unsupported } from "../../types.js";
import type { FilingStatus } from "../../values.js";
import { line6Of, partI, type Line1Row, type PartIResult } from "./lines.js";
import {
  incompleteYearEndKeys,
  partII,
  partIII,
  type PartIIResult,
  type YearEndRow,
} from "./straddles.js";

export interface Form6781Inputs {
  rows: Line1Row[];
  adjustments: KeyedFact<Form6781AdjustmentFactValue>[];
  positions: KeyedFact<StraddlePositionFactValue>[];
  yearEnd: KeyedFact<YearEndPositionFactValue>[];
  elections?: StraddleElectionsFactValue;
  carryback?: Section1256CarrybackFactValue;
  filingStatus?: FilingStatus;
}

/* Lines 5 to 9 and box D. */
interface PartILines {
  boxD: boolean | Unsupported | undefined;
  line5: LineAmount;
  line6: LineAmount;
  line7: LineAmount;
  line8: LineAmount;
  line9: LineAmount;
}

/* Lines 11a to 13b. */
interface PartIILines {
  line11a: LineAmount;
  line11b: LineAmount;
  line13a: LineAmount;
  line13b: LineAmount;
}

export interface Form6781Plan extends PartILines, PartIILines {
  rows: Line1Row[];
  boxA?: boolean;
  boxB?: boolean;
  boxC?: boolean;
  /* Lines 2 and 3, while Part I has a line 1 row or a line 4 amount. */
  partIBase?: Pick<PartIResult, "line2Loss" | "line2Gain" | "line3">;
  line4: LineAmount;
  partII: PartIIResult;
  yearEndRows: YearEndRow[];
  /* What Schedule D lines 4 and 11 take: line 8 − 11a + 13a, and line 9 − 11b + 13b; "none" when the form sends the line nothing. */
  scheduleDLine4: PartAmount;
  scheduleDLine11: PartAmount;
  /*
   * The same with Part I left out: what lines 4 and 11 take when lines 8 and 9
   * go on Form 8949 instead, for section 1256 gain deferred into a QOF
   * (irs-6781-form-2025::sec::line-8::b01, line-9::b01; schedule-d/form6781Rows.ts).
   */
  partIIOnlyLine4: PartAmount;
  partIIOnlyLine11: PartAmount;
  /*
   * The "Form 6781, Part I" row's box: B (Part II: E) "if you received a Form
   * 1099-B or substitute statement for every transaction included on line 1",
   * else C (F) (line-8::b01). Undefined with no line 1 row.
   */
  form8949BoxB?: boolean;
  /*
   * "If you checked 'Yes' on line 17 of Schedule D (Form 1040), include the
   * collectibles gain or (loss) from Part II on line 3 of the 28% Rate Gain
   * Worksheet" (irs-6781-form-2025::sec::line-13b::b02); Schedule D figures
   * that worksheet (schedule-d/partIII.ts). Undefined with none, or while a row waits.
   */
  partIICollectibles?: number;
  /* The answers the form waits for. */
  missing: string[];
}

const ELECTION_GAP = unsupported(
  'A Part II row takes the general rule for a straddle with no election (a section 1256 part reduced by the unrecognized gain, or a 60/40 loss), but box A, B or C is checked: the general rule applies only "If you don\'t make any of the elections described in box A, B, or C" (irs-6781-form-2025::sec::general-rule-for-straddles::b01), and the engine cannot tell which straddle an election covers.',
);
const CARRIED_1256_GAP = unsupported(
  "A section 1256 part of a straddle also carries a 2024 loss, which its line 1 amount does not include; record the carried loss as its own Part II row with the 60/40 character (irs-pub-550-2025::sec::coordination-of-loss-deferral-rules-and::b06).",
);
const CARRIED_ON_GAIN_GAP = unsupported(
  'A straddle position closed at a gain also states a loss carried from 2024; line 12 has no column for it, and line 10 column (f) takes "any loss not allowed in the prior year" (irs-6781-form-2025::sec::line-10-column-a::b01), so record the carried loss as its own Part II row.',
);
const SIXTY_FORTY_GAIN_GAP = unsupported(
  "A Part II gain row has the 60/40 character; the form splits only losses that way, in Part I (irs-6781-form-2025::sec::line-4::b02), so the gain needs its short-term or long-term part.",
);

interface Line4 {
  amount: LineAmount;
  waits: boolean;
}

/* Line 4: the statement's items and Part II's part (the deferred section 1256 loss, the 60/40 losses). */
function line4Of(inputs: Form6781Inputs, straddles: PartIIResult): Line4 {
  const stated = sumOrBlank(...inputs.adjustments.map(({ value }) => roundDollars(value.amount)));
  if (!straddles.generalRuleRows) return { amount: stated, waits: false };
  if (straddles.carriedSection1256Loss) return { amount: CARRIED_1256_GAP, waits: false };
  if (straddles.carriedLossOnGain) return { amount: CARRIED_ON_GAIN_GAP, waits: false };
  if (inputs.elections === undefined || straddles.incompleteKeys.length > 0) {
    return { amount: undefined, waits: true };
  }
  const { mixedStraddle, straddleByStraddle, mixedStraddleAccount } = inputs.elections;
  if (mixedStraddle || straddleByStraddle || mixedStraddleAccount) {
    return { amount: ELECTION_GAP, waits: false };
  }
  return { amount: sum(stated) + sum(straddles.line4Part), waits: false };
}

const allLines = (amount: LineAmount): Omit<PartILines, "boxD"> => ({
  line5: amount,
  line6: amount,
  line7: amount,
  line8: amount,
  line9: amount,
});

/* Lines 5 to 9 and box D from lines 3 and 4 and the box D answer. */
function partILines(inputs: Form6781Inputs, line3: number, line4: Line4): PartILines {
  if (isUnsupported(line4.amount)) return { boxD: line4.amount, ...allLines(line4.amount) };
  if (line4.waits) return { boxD: undefined, ...allLines(undefined) };
  const line5 = line3 + sum(line4.amount);
  const line6 = line6Of(line5, inputs.filingStatus, inputs.carryback);
  if (line6.kind === "waits") return { boxD: undefined, ...allLines(undefined), line5 };
  if (line6.kind === "gap") return { boxD: true, ...allLines(unsupported(line6.reason)), line5 };
  const lines = partI(
    inputs.rows.map((row) => row.amount),
    line4.amount,
  );
  return {
    boxD: false,
    line5: lines.line5,
    line6: lines.line6,
    line7: lines.line7,
    line8: lines.line8,
    line9: lines.line9,
  };
}

/* A Part II line: blank while a row waits, else its gap or its amount. */
const partIILine = (amount: number | undefined, gap: Unsupported | undefined, waits: boolean) =>
  waits ? undefined : (gap ?? amount);

function partIILines(straddles: PartIIResult): PartIILines {
  const waits = straddles.incompleteKeys.length > 0;
  const rowGap = straddles.carriedLossOnGain ? CARRIED_ON_GAIN_GAP : undefined;
  const gainGap = rowGap ?? (straddles.sixtyFortyGain ? SIXTY_FORTY_GAIN_GAP : undefined);
  return {
    line11a: partIILine(straddles.line11a, rowGap, waits),
    line11b: partIILine(straddles.line11b, rowGap, waits),
    line13a: partIILine(straddles.line13a, gainGap, waits),
    line13b: partIILine(straddles.line13b, gainGap, waits),
  };
}

/* A Part II part of a Schedule D line: 0 with no position, negated for a loss line. */
function scheduleDPart(hasPositions: boolean, line: LineAmount, waits: boolean, sign: 1 | -1) {
  if (!hasPositions) return 0;
  if (waits) return undefined;
  if (isUnsupported(line)) return line;
  return sign * sum(line) || 0;
}

interface Parts {
  hasPartI: boolean;
  hasPositions: boolean;
  waits: boolean;
}

/* Schedule D line 4 or 11: Part I's line 8 or 9, less the Part II loss, plus the Part II gain. */
function scheduleDLine(
  parts: Parts,
  partI: LineAmount,
  loss: LineAmount,
  gain: LineAmount,
): PartAmount {
  if (!parts.hasPartI && !parts.hasPositions) return "none";
  // Part II alone with no row of this term sends the line nothing: blank, not 0.
  const nothing = !parts.hasPartI && !parts.waits && loss === undefined && gain === undefined;
  if (nothing) return "none";
  return sumWhenAllKnown(
    parts.hasPartI ? partI : 0,
    scheduleDPart(parts.hasPositions, loss, parts.waits, -1),
    scheduleDPart(parts.hasPositions, gain, parts.waits, 1),
  );
}

/* Box D waits for its answer: a net section 1256 contracts loss with no answer, or an amount missing. */
function asksCarryback(inputs: Form6781Inputs, line3: number, line4: Line4): boolean {
  if (line4.waits || isUnsupported(line4.amount)) return false;
  const line6 = line6Of(line3 + sum(line4.amount), inputs.filingStatus, inputs.carryback);
  return line6.kind === "waits" && line6.asks;
}

/* Boxes A, B and C: the stated elections; with a straddle position they wait for the answer. */
function electionBoxes(inputs: Form6781Inputs) {
  const none = inputs.positions.length > 0 ? undefined : false;
  return {
    boxA: inputs.elections?.mixedStraddle ?? none,
    boxB: inputs.elections?.straddleByStraddle ?? none,
    boxC: inputs.elections?.mixedStraddleAccount ?? none,
  };
}

export function form6781Plan(inputs: Form6781Inputs): Form6781Plan {
  const straddles = partII(inputs.positions);
  const line4 = line4Of(inputs, straddles);
  const parts: Parts = {
    hasPartI: inputs.rows.length > 0 || inputs.adjustments.length > 0 || straddles.generalRuleRows,
    hasPositions: inputs.positions.length > 0,
    waits: straddles.incompleteKeys.length > 0,
  };
  const base = partI(inputs.rows.map((row) => row.amount));
  const partIOf = parts.hasPartI
    ? partILines(inputs, base.line3, line4)
    : { boxD: false, ...allLines(undefined) };
  const partIIOf = partIILines(straddles);
  const hasRecognizedLoss =
    inputs.rows.some((row) => roundDollars(row.amount) < 0) ||
    straddles.lossRows.some((row) => row.recognizedLoss > 0);
  const asksElections = parts.hasPositions && inputs.elections === undefined;
  const asksBoxD = parts.hasPartI && asksCarryback(inputs, base.line3, line4);
  const partIIOnly = { ...parts, hasPartI: false };
  return {
    rows: inputs.rows,
    ...electionBoxes(inputs),
    partIBase: parts.hasPartI
      ? { line2Loss: base.line2Loss, line2Gain: base.line2Gain, line3: base.line3 }
      : undefined,
    line4: line4.amount,
    ...partIOf,
    partII: straddles,
    ...partIIOf,
    yearEndRows: partIII(inputs.yearEnd, hasRecognizedLoss),
    scheduleDLine4: scheduleDLine(parts, partIOf.line8, partIIOf.line11a, partIIOf.line13a),
    scheduleDLine11: scheduleDLine(parts, partIOf.line9, partIIOf.line11b, partIIOf.line13b),
    partIIOnlyLine4: scheduleDLine(partIIOnly, undefined, partIIOf.line11a, partIIOf.line13a),
    partIIOnlyLine11: scheduleDLine(partIIOnly, undefined, partIIOf.line11b, partIIOf.line13b),
    form8949BoxB:
      inputs.rows.length === 0 ? undefined : inputs.rows.every((row) => row.fromForm1099B === true),
    partIICollectibles: parts.waits ? undefined : straddles.collectibles,
    missing: [
      ...(asksElections ? [STRADDLE_ELECTIONS_KEY] : []),
      ...(asksBoxD ? [SECTION_1256_CARRYBACK_KEY] : []),
      ...straddles.incompleteKeys,
      ...(hasRecognizedLoss ? incompleteYearEndKeys(inputs.yearEnd) : []),
    ],
  };
}
