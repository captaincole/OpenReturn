/*
 * FTB 5805 rules, written by hand from ca-5805-inst-2025 and the form face
 * (no answer key: QUESTIONS.md). Every line comes from one outcome
 * (outcome.ts → form.ts). Part I prints whenever the form files; Part II
 * stops at line 4 under $500; the short method fills lines 7 to 12, and
 * otherwise line 13 is Worksheet II's line 14; Part III prints only with the
 * annualized income installment method. A gap makes the lines it reaches unsupported.
 */

import { defineForm, type BindingFn } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { isUnsupported } from "../../../lineAmount.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import type { Form5805Result, PartIAnswers } from "./form.js";
import { form5805Outcome, type Form5805Info } from "./outcome.js";
import type { PartIILines, ShortMethodLines } from "./partII.js";
import type { PartIIIColumn } from "./partIII.js";
import type { Form5805 } from "./types.js";

type Value = number | string;
type Binding = (form: unknown, info: Form5805Info) => Value | Unsupported | undefined;
type Bindings = Partial<{ [K in keyof Form5805]: BindingFn<Form5805, Form5805Info, K> }>;

const COLUMNS = ["a", "b", "c", "d"] as const;

/* ca-5805-inst-2025::sec::c-waiver-of-the-penalty::b02: "If you need additional space, attach a statement." */
const LONG_EXPLANATION =
  "The waiver explanation is longer than the two rows of Part I line 1; the instructions ask for an attached statement, which the engine does not print.";

/* The result when the form is figured; the gap's reason otherwise; undefined while it waits. */
function resultOf(form: unknown, info: Form5805Info): Form5805Result | Unsupported | undefined {
  const outcome = form5805Outcome(form as never, info);
  if (outcome.kind === "gap") return unsupported(outcome.reason);
  return outcome.kind === "figured" ? outcome.result : undefined;
}

function fromResult(pick: (result: Form5805Result) => Value | Unsupported | undefined): Binding {
  return (form, info) => {
    const result = resultOf(form, info);
    return result === undefined || isUnsupported(result) ? result : pick(result);
  };
}

const partI = (pick: (answers: PartIAnswers) => Value | undefined) =>
  fromResult((result) => pick(result.partI));

/* Lines 5 and 6 stop with line 4: "stop here. You do not owe the penalty." */
const partII = (pick: (lines: PartIILines) => number | undefined, afterLine4 = false) =>
  fromResult((result) =>
    afterLine4 && result.partII.stopsAtLine4 ? undefined : pick(result.partII),
  );

/* Lines 7 to 12: the short method only ("If you answered 'Yes' to Question 2 ... skip this part"). */
const shortMethod = (pick: (lines: ShortMethodLines) => number | undefined) =>
  fromResult((result) => (result.shortMethod ? pick(result.shortMethod) : undefined));

const partIII = (index: number, pick: (column: PartIIIColumn) => number | undefined) =>
  fromResult((result) => (result.partIII ? pick(result.partIII[index]) : undefined));

/* One binding per column: `${page}.part3.line_${line}_col_${letter}`. */
function byColumn(
  page: number,
  line: string,
  pick: (column: PartIIIColumn) => number | undefined,
  letters: readonly string[] = COLUMNS,
): Record<string, Binding> {
  return Object.fromEntries(
    letters.map((letter) => [
      `${page}.part3.line_${line}_col_${letter}`,
      partIII(COLUMNS.indexOf(letter as "a"), pick),
    ]),
  );
}

const LATER = ["b", "c", "d"];

// Part III (ca-5805-face-2025::sec::face-part-iii::b01, face-part-iii-2::b01).
const PART_III: Record<string, Binding> = {
  ...byColumn(2, "1", (col) => col.line1),
  ...byColumn(2, "3", (col) => col.line3),
  ...byColumn(2, "4", (col) => col.line4),
  ...byColumn(2, "6", (col) => col.line6),
  ...byColumn(2, "7", (col) => col.line7),
  ...byColumn(2, "8", (col) => col.line8),
  ...byColumn(2, "9", (col) => col.line9),
  ...byColumn(2, "10", (col) => col.line10),
  ...byColumn(2, "11", (col) => col.line11),
  ...byColumn(2, "12", (col) => col.line12),
  ...byColumn(2, "13", (col) => col.line13),
  ...byColumn(3, "14a", (col) => col.line14a),
  ...byColumn(3, "14b", (col) => col.line14b),
  ...byColumn(3, "14c", (col) => col.line14c),
  ...byColumn(3, "16", (col) => col.line16),
  ...byColumn(3, "17", (col) => col.line17, LATER),
  ...byColumn(3, "18", (col) => col.line18),
  ...byColumn(3, "19", (col) => col.line19),
  ...byColumn(3, "20", (col) => col.line20, LATER),
  ...byColumn(3, "21", (col) => col.line21),
  ...byColumn(3, "22", (col) => col.line22),
  ...byColumn(3, "23", (col) => col.line23),
};

const AMOUNT_DATES = ["apr_15", "jun_15", "sep_15", "jan_15"] as const;

// Part I (ca-5805-face-2025::sec::face-part-i::b01; ca-5805-inst-2025::sec::c-waiver-of-the-penalty::b02).
const PART_I: Record<string, Binding> = {
  "0.part1.line_1_waiver_requested": partI((answers) => answers.line1),
  "0.part1.line_1_explanation_1": partI((answers) => answers.explanation[0]),
  "0.part1.line_1_explanation_2": fromResult((result) => {
    const rows = result.partI.explanation;
    return rows.length > 2 ? unsupported(LONG_EXPLANATION) : rows[1];
  }),
  "0.part1.line_2_annualized_income_method": partI((answers) => answers.line2),
  "0.part1.line_3_uneven_withholding": partI((answers) => answers.line3),
  ...Object.fromEntries(
    AMOUNT_DATES.map((date, index) => [
      `0.part1.line_3_withholding_${date}`,
      partI((answers) => answers.line3Amounts?.[index]),
    ]),
  ),
  /*
   * Question 4 is "For estates and trusts: Was the date of death less than two
   * years from the end of the taxable year?" (ca-5805-face-2025::sec::face-part-i::b01;
   * General Information E, ca-5805-inst-2025::sec::e-estates-and-trusts::b01).
   * The engine files FTB 5805 for an individual only: blank by rule.
   */
  "0.part1.line_4_death_within_two_years": () => undefined,
};

// Part II (ca-5805-face-2025::sec::face-part-ii::b01, b02).
const PART_II: Record<string, Binding> = {
  "1.part2.line_1": partII((lines) => lines.line1),
  "1.part2.line_2": partII((lines) => lines.line2),
  "1.part2.line_3": partII((lines) => lines.line3),
  "1.part2.line_4": partII((lines) => lines.line4),
  "1.part2.line_5": partII((lines) => lines.line5, true),
  "1.part2.line_6": partII((lines) => lines.line6, true),
  "1.part2.line_7": shortMethod((lines) => lines.line7),
  "1.part2.line_8": shortMethod((lines) => lines.line8),
  "1.part2.line_9": shortMethod((lines) => lines.line9),
  "1.part2.line_10": shortMethod((lines) => lines.line10),
  "1.part2.line_11": shortMethod((lines) => lines.line11),
  "1.part2.line_12": shortMethod((lines) => lines.line12),
  /* Line 13: the short method's, or Worksheet II line 14 ("Enter the total here, on form FTB 5805, Side 2, Part II, line 13"). */
  "1.part2.line_13": fromResult((result) => result.line13),
};

/*
 * The form leaves the return when it owes no penalty and every Part I answer
 * is No: "Do not complete or file this form if" the payments met the required
 * annual payment (ca-5805-face-2025::sec::face-header::b02), and line 4: "If
 * less than $500 ... stop here. You do not owe the penalty. Do not file form
 * FTB 5805" (face-part-ii::b01). Form 540 line 113's box is checked exactly
 * when the form has a penalty on line 13 or a Part I answer is Yes
 * (ca-540-inst-2025::sec::line-113-underpayment-of-estimated-tax::b03). Part I
 * line 1 stays blank while the form waits and is a gap with it, so a form
 * that waits or has a gap stays on the return with its missing inputs.
 */
const FILES_WITH = [
  "form-5805.0.part1.line_1_waiver_requested",
  "form-540.line.112_ftb_5805_attached",
];

export function register(): void {
  defineForm<Form5805, Form5805Info>("form-5805", {
    filesOnlyWithAmountOn: FILES_WITH,
    bindings: withRdpPartnerGaps<Bindings>("form-5805", {
      "0.header.name": (_, info) => namesOnCaliforniaReturn(info),
      "0.header.ssn": (_, info) => info.taxpayerSSN,
      ...(PART_I as Bindings),
      ...(PART_II as Bindings),
      ...(PART_III as Bindings),
    }),
  });
}
