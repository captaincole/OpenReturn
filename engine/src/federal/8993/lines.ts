/*
 * Form 8993 (Rev. December 2025), Parts I and II: the form's own arithmetic on
 * the stated amounts (facts/kinds/section250Deduction.ts). Every line is whole
 * dollars: each stated amount rounds to the nearest dollar, and each line adds
 * or subtracts the rounded lines above it.
 */

import type {
  Section250Columns,
  Section250DeductionEligibleIncome,
  Section250ForeignDerivedIncome,
} from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";

/*
 * Line 7: "multiply QBAI by 10% (0.10) and enter this result on Form 8993, line
 * 7a. Multiply a partner's share of the partnership's QBAI by 10% (0.10) and
 * enter this result on Form 8993, line 7b" (irs-8993-inst-2025::sec::line-7::b02).
 */
export const DEEMED_TANGIBLE_RETURN_RATE = 0.1;

/* Part I: lines 1 to 8. A line the filer states nothing for is blank (undefined). */
export interface Form8993PartI {
  line1: number;
  line2a?: number;
  line2b?: number;
  line2c?: number;
  line2d?: number;
  line2e?: number;
  line2f?: number;
  line2g?: number;
  line2h?: number;
  line3: number;
  line4: number;
  line5?: number;
  line6: number;
  line7a?: number;
  line7b?: number;
  line7c: number;
  line8: number;
}

/*
 * Part I (the form face, irs-8993-face-2025; irs-8993-inst-2025::sec::line-1::b01
 * to ::line-8::b01). Line 3 adds lines 2a to 2h; line 4 is line 1 less line 3;
 * line 6 is line 4 less line 5, "If the result is zero or negative, enter zero
 * on line 6" (::line-6::b01); line 7c adds 7a and 7b; line 8 is line 6 less line
 * 7c, "If the result is zero or negative, enter zero on line 8" (::line-8::b01).
 */
export function form8993PartI(stated: Section250DeductionEligibleIncome): Form8993PartI {
  const exclusions = stated.exclusions ?? {};
  const line2a = roundDollars(exclusions.section951a1);
  const line2b = roundDollars(exclusions.section951A);
  const line2c = roundDollars(exclusions.financialServices);
  const line2d = roundDollars(exclusions.cfcDividends);
  const line2e = roundDollars(exclusions.domesticOilAndGas);
  const line2f = roundDollars(exclusions.foreignBranch);
  const line2g = roundDollars(exclusions.intangiblePropertySales);
  const line2h = roundDollars(exclusions.otherPropertySales);
  const line1 = roundDollars(stated.grossIncome);
  const line3 = sum(line2a, line2b, line2c, line2d, line2e, line2f, line2g, line2h);
  const line4 = line1 - line3;
  const line5 = roundDollars(stated.allocableDeductions);
  const line6 = atLeast(0, line4 - sum(line5));
  const line7a = tenPercentOf(stated.qualifiedBusinessAssetInvestment);
  const line7b = tenPercentOf(stated.partnershipQualifiedBusinessAssetInvestment);
  const line7c = sum(line7a, line7b);
  const line8 = atLeast(0, line6 - line7c);
  return {
    ...{ line1, line2a, line2b, line2c, line2d, line2e, line2f, line2g, line2h },
    ...{ line3, line4, line5, line6, line7a, line7b, line7c, line8 },
  };
}

/* The deemed tangible income return of a stated QBAI, whole dollars; blank with none stated. */
function tenPercentOf(qbai: number | undefined): number | undefined {
  return qbai === undefined ? undefined : roundDollars(qbai * DEEMED_TANGIBLE_RETURN_RATE);
}

/* One row of Part II: columns (A) general property, (B) intangible property, (C) services, (D) total. */
export interface ColumnRow {
  a?: number;
  b?: number;
  c?: number;
  d?: number;
}

/* Part II: lines 9a to 19. Lines 14 to 19 have column (D) only. */
export interface Form8993PartII {
  line9a: ColumnRow;
  line9b: ColumnRow;
  line9c: ColumnRow;
  line10a: ColumnRow;
  line10b: ColumnRow;
  line10c: ColumnRow;
  line11: ColumnRow;
  line12: ColumnRow;
  line13: ColumnRow;
  line14?: number;
  line15?: number;
  line16?: number;
  line17?: number;
  line18: number;
  line19: number;
}

/* A row of stated amounts: each column rounded; column (D) "add columns (A) through (C)" (the form face). */
function statedRow(columns: Section250Columns | undefined): ColumnRow {
  const general = roundDollars(columns?.generalProperty);
  const intangible = roundDollars(columns?.intangibleProperty);
  const services = roundDollars(columns?.services);
  return { a: general, b: intangible, c: services, d: sumOrBlank(general, intangible, services) };
}

/* Lines 9c and 10c: "add lines 9a and 9b", "add lines 10a and 10b", column by column. */
function addRows(first: ColumnRow, second: ColumnRow): ColumnRow {
  return {
    a: sumOrBlank(first.a, second.a),
    b: sumOrBlank(first.b, second.b),
    c: sumOrBlank(first.c, second.c),
    d: sumOrBlank(first.d, second.d),
  };
}

/* One column of line 11: blank when neither line holds an amount. */
function difference(minuend: number | undefined, subtrahend: number | undefined) {
  return minuend === undefined && subtrahend === undefined
    ? undefined
    : sum(minuend) - sum(subtrahend);
}

/*
 * Line 11, "Gross FDDEI (subtract line 10c from line 9c)", column by column. A
 * column can be below zero: a partner's share of a partnership's gross loss on
 * FDDEI sales "is included in DC's gross DEI and gross FDDEI"
 * (cfr-26-2025::sec::s1.250(b)-1::e-3-ii-C).
 */
function subtractRows(receipts: ColumnRow, costs: ColumnRow): ColumnRow {
  return {
    a: difference(receipts.a, costs.a),
    b: difference(receipts.b, costs.b),
    c: difference(receipts.c, costs.c),
    d: difference(receipts.d, costs.d),
  };
}

/*
 * Part II (the form face; irs-8993-inst-2025::sec::part-ii::b01 to ::line-17::b01).
 * Line 18 adds lines 12 through 17 (column (D) of lines 12 and 13).
 *
 * DECISION (2026-11-29, by the author, 8993-2): line 19 is line 11 less line 18,
 * not below zero. The form face says only "FDDEI (subtract line 18 from line 11)"
 * (irs-8993-face-2025::sec::face-part-ii::b01), and the instructions have no
 * line 19 entry. The regulation defines FDDEI as "the excess (if any) of the
 * corporation's gross FDDEI for the year, over the deductions properly allocable
 * to gross FDDEI" (cfr-26-2025::sec::s1.250(b)-1::c-12), and "If a domestic
 * corporation has no FDDEI ... the corporation's foreign-derived ratio is zero"
 * (::c-13). The engine follows the regulation, because the instructions apply
 * the same "excess (if any) ... enter zero" rule to DEI and DII on lines 6 and 8
 * (irs-8993-inst-2025::sec::line-6::b01, ::line-8::b01), and a negative FDII
 * would raise the GILTI deduction through lines 25 to 27.
 */
export function form8993PartII(stated: Section250ForeignDerivedIncome): Form8993PartII {
  const line9a = statedRow(stated.grossReceipts);
  const line9b = statedRow(stated.partnershipGrossReceipts);
  const line10a = statedRow(stated.costOfGoodsSold);
  const line10b = statedRow(stated.partnershipCostOfGoodsSold);
  const line9c = addRows(line9a, line9b);
  const line10c = addRows(line10a, line10b);
  const line11 = subtractRows(line9c, line10c);
  const line12 = statedRow(stated.allocableDeductions);
  const line13 = statedRow(stated.partnershipAllocableDeductions);
  const line14 = roundDollars(stated.interestDeductions);
  const line15 = roundDollars(stated.researchDeductions);
  const line16 = roundDollars(stated.otherApportionedDeductions);
  const line17 = roundDollars(stated.partnershipOtherApportionedDeductions);
  const line18 = sum(line12.d, line13.d, line14, line15, line16, line17);
  const line19 = atLeast(0, sum(line11.d) - line18);
  return {
    ...{ line9a, line9b, line9c, line10a, line10b, line10c, line11, line12, line13 },
    ...{ line14, line15, line16, line17, line18, line19 },
  };
}
