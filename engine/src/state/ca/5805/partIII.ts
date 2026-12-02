/*
 * FTB 5805 Part III, the Annualized Income Installment Method Schedule, as
 * pure arithmetic (ca-5805-face-2025::sec::face-part-iii::b01,
 * face-part-iii-2::b01; ca-5805-inst-2025::sec::part-iii-annualized-income-installment-method-schedule::b01–b02,
 * federal-annualized-income-worksheet::b01–b05). The printed amounts of
 * lines 2, 5 and 15 have no field: they are the constants below.
 *
 * Where it differs from federal Schedule AI (federal/2210/scheduleAI.ts): line
 * 1 is California AGI; the tax is California's table or rate schedule with
 * no capital gain worksheet; exemption credits (line 11) come off before the
 * credits; line 14b is the alternative minimum tax and the behavioral health
 * services tax; the applicable percentages are 27%, 63%, 63% and 90% (90% of
 * the 30/70/70/100 cumulative shares); and line 19 takes 30%, 40%, 0% and 30%
 * of the required annual payment, not 25% in each column.
 */

import { atLeast, roundDollars } from "../../../money.js";
import { INSTALLMENT_SHARES } from "./dates.js";

/* Lines 2 and 5: annualization amounts for columns (a) to (d). */
export const ANNUALIZATION_AMOUNTS = [4, 2.4, 1.5, 1] as const;
/*
 * Line 15: applicable percentage for columns (a) to (d), as printed; R&TC
 * 19136.1(b)(2) substitutes "27" for "22.5", "63" for "45" and "63" for "67.5"
 * in IRC 6654(d)(2)(C)(ii) (ca-rtc-2025::sec::s19136.1::b).
 */
export const APPLICABLE_PERCENTAGES = [0.27, 0.63, 0.63, 0.9] as const;
/* Federal Annualized Income Worksheet lines 7 and 11. */
const LIMIT_LINE_7_RATE = 0.8;
const LIMIT_LINE_11_RATE = 0.06;
/* Line 14b: the behavioral health services tax, 1% of taxable income over $1,000,000 (general-information::b02). */
export const BEHAVIORAL_HEALTH_FLOOR = 1_000_000;
export const BEHAVIORAL_HEALTH_RATE = 0.01;

/* One column's inputs. Columns (a) to (c) are the stated periods; (d) is the return. */
export interface PartIIIColumnInputs {
  californiaAgi: number;
  /* Line 4 when the return itemizes. */
  itemizedDeductions: number;
  /* Column (d) only: the limited itemized deductions (Schedule CA (540) line 29), so line 6 is the return's. */
  itemizedAfterLimit?: number;
  /* Federal Annualized Income Worksheet line 1 and line 2. */
  federalAgi: number;
  deductionsNotLimited: number;
  credits: number;
  /* Columns (a) to (c): the period's alternative minimum tax; line 14b adds the behavioral health tax. */
  alternativeMinimumTax: number;
  /* Column (d) only: line 14b from Form 540 lines 61 and 62. */
  otherTaxes?: number;
}

export interface PartIIIInputs {
  columns: readonly PartIIIColumnInputs[];
  itemizes: boolean;
  /* Line 7: the full standard deduction in every column. */
  standardDeduction: number;
  /* The Federal Annualized Income Worksheet's line 9 for the filing status (line 6 instructions). */
  limitThreshold: number;
  /* Line 10: the tax table or rate schedule; undefined when the table cannot give it. */
  taxOn: (taxableIncome: number) => number | undefined;
  /* Line 10: "Also, include any tax from form FTB 3803". */
  form3803Tax: number;
  /* Line 11: Form 540 line 32 in every column. */
  exemptionCredits: number;
  /* Part II line 6. */
  requiredAnnualPayment: number;
}

export interface PartIIIColumn {
  line1: number;
  line3: number;
  line4: number;
  line6: number;
  line7: number;
  line8: number;
  line9: number;
  line10: number;
  line11: number;
  line12: number;
  line13: number;
  line14a: number;
  line14b: number;
  line14c: number;
  line16: number;
  /* Lines 17 and 20 have no box in column (a). */
  line17?: number;
  line18: number;
  line19: number;
  line20?: number;
  line21: number;
  line22: number;
  line23: number;
}

/*
 * Line 6 with the Federal Annualized Income Worksheet's limit
 * (federal-annualized-income-worksheet::b03): the limit applies when the
 * period's annualized federal AGI is above the threshold.
 */
export function annualizedItemized(
  line4: number,
  factor: number,
  column: Pick<PartIIIColumnInputs, "federalAgi" | "deductionsNotLimited">,
  threshold: number,
): number {
  const line5 = roundDollars(line4 * factor);
  const federalAnnualized = roundDollars(column.federalAgi * factor);
  if (federalAnnualized <= threshold) return line5;
  const line3 = line4 - roundDollars(column.deductionsNotLimited);
  if (line3 <= 0) return line5;
  const line6 = roundDollars(line3 * factor);
  const line7 = roundDollars(line6 * LIMIT_LINE_7_RATE);
  const line10 = federalAnnualized - threshold;
  const line11 = roundDollars(line10 * LIMIT_LINE_11_RATE);
  return line5 - Math.min(line7, line11);
}

export function behavioralHealthTax(taxableIncome: number): number {
  return taxableIncome > BEHAVIORAL_HEALTH_FLOOR
    ? roundDollars((taxableIncome - BEHAVIORAL_HEALTH_FLOOR) * BEHAVIORAL_HEALTH_RATE)
    : 0;
}

/* Lines 1 to 16 of one column; undefined when the tax table cannot give line 10. */
function annualizedTax(column: PartIIIColumnInputs, index: number, inputs: PartIIIInputs) {
  const factor = ANNUALIZATION_AMOUNTS[index];
  const line1 = roundDollars(column.californiaAgi);
  const line3 = roundDollars(line1 * factor);
  /* "If you do not itemize deductions, enter -0- here and on line 6." */
  const line4 = inputs.itemizes ? roundDollars(column.itemizedDeductions) : 0;
  const line6 = inputs.itemizes
    ? (column.itemizedAfterLimit ??
      annualizedItemized(line4, factor, column, inputs.limitThreshold))
    : 0;
  const line7 = inputs.standardDeduction;
  const line8 = Math.max(line6, line7);
  const line9 = line3 - line8;
  const tax = inputs.taxOn(line9);
  if (tax === undefined) return undefined;
  const line10 = tax + inputs.form3803Tax;
  const line11 = inputs.exemptionCredits;
  const line12 = line10 - line11;
  return { line1, line3, line4, line6, line7, line8, line9, line10, line11, line12 };
}

/*
 * Every column. Lines 17 to 23 run one column at a time ("Complete line 17
 * through line 23 of each column before you go to the next column"); line 23,
 * the smaller of line 18 or line 21, is Worksheet II line 1.
 */
export function partIIILines(inputs: PartIIIInputs): PartIIIColumn[] | undefined {
  const out: PartIIIColumn[] = [];
  for (const [index, column] of inputs.columns.entries()) {
    const top = annualizedTax(column, index, inputs);
    if (top === undefined) return undefined;
    const bottom = installmentLines(top, column, index, inputs, out);
    out.push({ ...top, ...bottom });
  }
  return out;
}

type TopLines = NonNullable<ReturnType<typeof annualizedTax>>;

function installmentLines(
  top: TopLines,
  column: PartIIIColumnInputs,
  index: number,
  inputs: PartIIIInputs,
  earlier: readonly PartIIIColumn[],
) {
  const line13 = roundDollars(column.credits);
  const line14a = atLeast(0, top.line12 - line13);
  const line14b =
    column.otherTaxes ??
    roundDollars(column.alternativeMinimumTax) + behavioralHealthTax(top.line9);
  const line14c = line14a + line14b;
  const line16 = roundDollars(line14c * APPLICABLE_PERCENTAGES[index]);
  const previous = earlier[index - 1];
  const line17 = previous ? sumOfLine23(earlier) : undefined;
  const line18 = atLeast(0, line16 - (line17 ?? 0));
  const line19 = roundDollars(inputs.requiredAnnualPayment * INSTALLMENT_SHARES[index]);
  const line20 = previous ? previous.line22 : undefined;
  const line21 = line19 + (line20 ?? 0);
  const line22 = atLeast(0, line21 - line18);
  const line23 = Math.min(line18, line21);
  return {
    ...{ line13, line14a, line14b, line14c, line16, line17, line18 },
    ...{ line19, line20, line21, line22, line23 },
  };
}

function sumOfLine23(columns: readonly PartIIIColumn[]): number {
  let total = 0;
  for (const column of columns) total += column.line23;
  return total;
}
