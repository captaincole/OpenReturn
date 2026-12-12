/*
 * Form 4797 for the whole return: lines 1a–18b and 30–35, from the placed
 * properties (properties.ts), the amounts of Form 6252 (lines 4, 10 and 15) and
 * Form 8824 (lines 5 and 16). Each money line is whole dollars. Lines 3, 14 and
 * 18a come from Form 4684 Section B (4684/receivers.ts).
 */

import { section179RecaptureAmount, type Section179RecaptureFactValue } from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import {
  recaptureOf,
  type PartIIIColumn,
  type PlacedProperty,
  type SaleRow,
} from "./properties.js";

/* One column of Part IV (lines 33–35): section 179 (a) or section 280F(b)(2) (b). */
export interface PartIVColumn {
  line33: number;
  line34: number;
  line35: number;
}

export interface Form4797Lines {
  line1a?: number;
  line1b?: number;
  line1c?: number;
  partIRows: SaleRow[];
  /* Form 4684 line 39, the net long-term casualty gain. */
  line3?: number;
  /* Form 6252 lines 26 and 37 of trade or business property held more than 1 year. */
  line4?: number;
  /* Section 1231 gain or (loss) from like-kind exchanges, Form 8824. */
  line5?: number;
  line6?: number;
  line7?: number;
  line8?: number;
  line9?: number;
  partIIRows: SaleRow[];
  line11?: number;
  line12?: number;
  line13?: number;
  /* Form 4684 lines 31 and 38a. */
  line14?: number;
  /* Form 6252 lines 25 and 36. */
  line15?: number;
  /* Ordinary gain or (loss) from like-kind exchanges, Form 8824. */
  line16?: number;
  line17?: number;
  /* The part of line 11's loss from Form 4684 line 35 column (b)(ii), a positive amount. */
  line18a?: number;
  line18b?: number;
  partIIIColumns: PartIIIColumn[];
  line30?: number;
  line31?: number;
  line32?: number;
  partIV: { section179?: PartIVColumn; section280f?: PartIVColumn };
  /* The long-term capital gain for Schedule D: line 7 with no line 8, or line 9 (line-7::b01, line-9::b01). */
  scheduleDGain?: number;
  /*
   * Line 7 is a gain and the line 8 answer is not recorded: lines 8–12, 17 and
   * 18b wait. Also set while a Form 6252 amount waits for its answers: line 7
   * is then blank too.
   */
  waitsForLine8: boolean;
}

/* What Form 6252 sends (6252/totals.ts): whole dollars, one amount per sale. */
export interface InstallmentAmounts {
  line4: number[];
  /* Line 10 rows "From Form 6252" (irs-6252-form-2025::sec::line-26::b01). */
  line10: number[];
  line15: number[];
  /*
   * A Form 6252 amount waits for an answer: lines 4, 7–12, 15, 17 and 18b are
   * blank, and line 10 has no Form 6252 row. Lines 5, 6, 13 and 16 do not take
   * Form 6252 and still print.
   */
  waits: boolean;
}

/* The line 10 row of a Form 6252 amount: column (a) and column (g) only. */
export const FROM_FORM_6252 = "From Form 6252";
const installmentRow = (amount: number): SaleRow => ({
  description: FROM_FORM_6252,
  dateAcquired: "",
  dateSold: "",
  grossSalesPrice: 0,
  costPlusExpense: 0,
  gainOrLoss: amount,
  fromForm6252: true,
});

export interface Form4797Inputs {
  properties: PlacedProperty[];
  installment?: InstallmentAmounts;
  /* Box 2 of each Form 1099-S the sales name, each form once. */
  reportedProceeds: number[];
  /* The answer for line 8; undefined when not recorded. */
  nonrecapturedLosses?: number;
  recaptures: Section179RecaptureFactValue[];
  /*
   * Form 8824's amounts: line 5 takes its section 1231 gain or (loss) and line 16
   * its ordinary gain or (loss) (lines 21 and 22; irs-8824-inst-2025::sec::line-22::b01).
   */
  likeKindExchanges?: { line5?: number; line16?: number };
  /*
   * Form 4684 Section B (4684/receivers.ts): line 3 takes line 39, line 14 lines
   * 31 and 38a, and line 18a reads line 35 column (b)(ii). While its Part II
   * waits, lines 3, 7–12, 14, 17 and 18b wait too.
   */
  casualty?: CasualtyAmounts;
  /*
   * Form 6198 waits on a business's amounts at risk (atRiskLimit.ts): lines 4,
   * 7–12, 15, 17 and 18b wait, as for a Form 6252 amount.
   */
  atRiskWaits?: boolean;
}

export interface CasualtyAmounts {
  line3?: number;
  line14?: number;
  line35IncomeProducing?: number;
  waits: boolean;
}

const rowsIn = (properties: PlacedProperty[], part: "part_i" | "part_ii"): SaleRow[] =>
  properties.flatMap((each) => (each.part === part ? [each.row] : []));

const columnsOf = (properties: PlacedProperty[]): PartIIIColumn[] =>
  properties.flatMap((each) => (each.part === "part_iii" ? [each.column] : []));

const positiveOrBlank = (amount: number | undefined): number | undefined =>
  amount !== undefined && amount > 0 ? amount : undefined;

/*
 * Lines 1b and 1c: the gain on lines 2, 10 and 24, and the loss on lines 2 and
 * 10, from partial dispositions of MACRS assets (irs-4797-inst-2025::sec::line-1b::b01,
 * line-1c::b01). The loss prints as a positive amount, as the line asks for "the
 * total amount of loss".
 */
function partialDispositions(properties: PlacedProperty[]): { gain: number[]; loss: number[] } {
  const partial = properties.filter((each) => each.partial !== undefined);
  const amounts = partial.map((each) =>
    each.part === "part_iii" ? each.column.line24 : each.row.gainOrLoss,
  );
  return {
    gain: amounts.filter((amount) => amount > 0),
    loss: amounts.filter((amount) => amount < 0).map((amount) => -amount),
  };
}

/* Lines 30–32 (the Summary of Part III Gains): blank with no Part III property. */
function partIIISummary(columns: PartIIIColumn[]) {
  if (columns.length === 0) return {};
  const line30 = sum(...columns.map((column) => column.line24));
  const line31 = sum(...columns.map(recaptureOf));
  return { line30, line31, line32: line30 - line31 };
}

/*
 * Lines 7–9 and 11–12 (the form's text under line 7; line-8::b01, line-9::b01).
 * Line 7 zero or a loss goes to line 11. A gain with no nonrecaptured section
 * 1231 losses goes to Schedule D, and lines 8, 9, 11 and 12 are skipped. Else
 * line 9 = line 7 − line 8 (at least 0); line 12 is line 7 when line 9 is 0,
 * else line 8, and line 9 goes to Schedule D.
 */
function section1231Netting(line7: number | undefined, nonrecapturedLosses: number | undefined) {
  if (line7 === undefined) return { waitsForLine8: false };
  if (line7 <= 0) return { line11: line7 < 0 ? -line7 : undefined, waitsForLine8: false };
  if (nonrecapturedLosses === undefined) return { waitsForLine8: true };
  const line8 = positiveOrBlank(roundDollars(nonrecapturedLosses));
  if (line8 === undefined) return { scheduleDGain: line7, waitsForLine8: false };
  const line9 = atLeast(0, line7 - line8);
  return {
    line8,
    line9,
    line12: line9 === 0 ? line7 : line8,
    scheduleDGain: positiveOrBlank(line9),
    waitsForLine8: false,
  };
}

/*
 * Part IV, one column (line-33::b01, line-34::b01, line-35::b01): the totals of
 * the properties in the column. Each property's recapture is figured on its own
 * (part-iv::b01, "figure the recapture amounts separately for each property"),
 * at least 0, and line 35 adds them.
 */
export function partIVColumn(
  recaptures: ReadonlyArray<Section179RecaptureFactValue>,
): PartIVColumn | undefined {
  if (recaptures.length === 0) return undefined;
  return {
    line33: roundDollars(sum(...recaptures.map((each) => each.priorDeductions))),
    line34: roundDollars(sum(...recaptures.map((each) => each.recomputedDepreciation))),
    line35: sum(...recaptures.map(section179RecaptureAmount)),
  };
}

/*
 * Line 18a: with a gain on line 3, a loss on line 11 and a loss on Form 4684
 * line 35 column (b)(ii), "the smaller of the loss on Form 4797, line 11, or the
 * loss on Form 4684, line 35, column (b)(ii)" (irs-4797-inst-2025::sec::line-18a::b01).
 */
function line18aOf(line3?: number, line11?: number, line35IncomeProducing?: number) {
  if ((line3 ?? 0) <= 0 || (line11 ?? 0) <= 0 || (line35IncomeProducing ?? 0) <= 0) {
    return undefined;
  }
  return Math.min(line11 ?? 0, line35IncomeProducing ?? 0);
}

interface OtherOrdinary {
  line13?: number;
  line14?: number;
  line15?: number;
  line16?: number;
}

/*
 * Line 17 combines lines 10 through 16 (line 11 subtracts: it holds a loss in
 * parentheses); line 18b is line 17 without the line 18a loss ("Redetermine the
 * gain or (loss) on line 17 excluding the loss, if any, on line 18a").
 */
function partIITotals(
  rows: SaleRow[],
  netting: ReturnType<typeof section1231Netting>,
  other: OtherOrdinary,
  line18a?: number,
) {
  if (netting.waitsForLine8) return {};
  const line17 = sumOrBlank(
    ...rows.map((row) => row.gainOrLoss),
    netting.line11 === undefined ? undefined : -netting.line11,
    netting.line12,
    other.line13,
    other.line14,
    other.line15,
    other.line16,
  );
  const line18b = line18a === undefined || line17 === undefined ? line17 : line17 + line18a;
  return { line17, line18a, line18b };
}

/* Lines 3 and 14 from Form 4684, blank while its Part II waits. */
function casualtyLines(casualty: CasualtyAmounts | undefined) {
  if (casualty === undefined) return { waits: false };
  if (casualty.waits) return { waits: true };
  return { line3: casualty.line3, line14: casualty.line14, waits: false };
}

const totalOrBlank = (amounts: number[] | undefined): number | undefined =>
  amounts === undefined || amounts.length === 0 ? undefined : sum(...amounts);

export function form4797Lines(inputs: Form4797Inputs): Form4797Lines {
  const installment = inputs.installment;
  const partIRows = rowsIn(inputs.properties, "part_i");
  const partIIRows = [
    ...rowsIn(inputs.properties, "part_ii"),
    ...(installment?.waits ? [] : (installment?.line10 ?? []).map(installmentRow)),
  ];
  const partIIIColumns = columnsOf(inputs.properties);
  const summary = partIIISummary(partIIIColumns);
  const line6 = positiveOrBlank(summary.line32);
  const casualty = casualtyLines(inputs.casualty);
  const waits = installment?.waits === true || casualty.waits || inputs.atRiskWaits === true;
  const line4 = waits ? undefined : totalOrBlank(installment?.line4);
  const { line5, line16 } = inputs.likeKindExchanges ?? {};
  const { line3, line14 } = casualty;
  const line7 = waits
    ? undefined
    : sumOrBlank(...partIRows.map((row) => row.gainOrLoss), line3, line4, line5, line6);
  const netting = waits
    ? { waitsForLine8: true }
    : section1231Netting(line7, inputs.nonrecapturedLosses);
  const line13 = positiveOrBlank(summary.line31);
  const line15 = waits ? undefined : totalOrBlank(installment?.line15);
  const partial = partialDispositions(inputs.properties);
  const line18a = line18aOf(line3, netting.line11, inputs.casualty?.line35IncomeProducing);
  const ordinary = { line13, line14, line15, line16 };
  return {
    line1a:
      inputs.reportedProceeds.length > 0
        ? roundDollars(sum(...inputs.reportedProceeds))
        : undefined,
    line1b: partial.gain.length > 0 ? sum(...partial.gain) : undefined,
    line1c: partial.loss.length > 0 ? sum(...partial.loss) : undefined,
    partIRows,
    line3,
    line4,
    line5,
    line6,
    line7,
    ...netting,
    partIIRows,
    ...ordinary,
    ...partIITotals(partIIRows, netting, ordinary, line18a),
    partIIIColumns,
    ...summary,
    partIV: {
      section179: partIVColumn(inputs.recaptures.filter((each) => each.column === "section_179")),
      section280f: partIVColumn(inputs.recaptures.filter((each) => each.column === "section_280f")),
    },
  };
}
