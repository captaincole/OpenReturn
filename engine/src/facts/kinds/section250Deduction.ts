/*
 * Form 8993: the section 250 deduction for foreign-derived intangible income
 * (FDII) and global intangible low-taxed income (GILTI), Rev. December 2025.
 * "All domestic corporations (and U.S. individual shareholders of controlled
 * foreign corporations (CFCs) making a section 962 election (962 electing
 * individual)) must use Form 8993" (irs-8993-inst-2025::sec::who-must-file::b01).
 * One fact for the whole form. No official document prints these amounts: the
 * taxpayer states each one from the books and the CFC computations, so each is
 * a stated answer. The engine figures the form's lines from them.
 *
 * Every amount is in U.S. dollars, as the form takes it. An absent optional
 * amount is none and prints blank.
 */

type FactRow = { key: string; value: unknown; category: string };

/* Part I, line 2: the exclusions from gross income, "to the extent included on line 1" (irs-8993-inst-2025::sec::line-2::b01). */
export interface Section250Exclusions {
  /* 2a: amounts included under section 951(a)(1), with their section 78 gross-up. */
  section951a1?: number;
  /* 2b: amounts included under section 951A (GILTI), with their section 78 gross-up. */
  section951A?: number;
  /* 2c: financial services income (section 904(d)(2)(D)). */
  financialServices?: number;
  /* 2d: dividends from a CFC of which the filer is a U.S. shareholder. */
  cfcDividends?: number;
  /* 2e: domestic oil and gas extraction income. */
  domesticOilAndGas?: number;
  /* 2f: foreign branch income (section 904(d)(2)(J)). */
  foreignBranch?: number;
  /* 2g: income and gain from a sale of intangible property after June 16, 2025 (line-2::b02). */
  intangiblePropertySales?: number;
  /* 2h: income and gain from a sale of other depreciable, amortizable or depletable property after June 16, 2025. */
  otherPropertySales?: number;
}

/* Part I: deduction eligible income (DEI) and deemed intangible income (DII). */
export interface Section250DeductionEligibleIncome {
  /* Line 1: gross income, "all income from whatever source derived" (irs-8993-inst-2025::sec::line-1::b01). */
  grossIncome: number;
  exclusions?: Section250Exclusions;
  /* Line 5: deductions (including taxes) properly allocable to gross DEI, partnership shares included (line-5::b01). */
  allocableDeductions?: number;
  /* Line 7a: qualified business asset investment (QBAI); the engine takes 10% (line-7::b02). */
  qualifiedBusinessAssetInvestment?: number;
  /* Line 7b: the partner's share of each partnership's QBAI; the engine takes 10% (line-7::b02). */
  partnershipQualifiedBusinessAssetInvestment?: number;
}

/* One row of Part II, by column: general property (A), intangible property (B), services (C). */
export interface Section250Columns {
  generalProperty?: number;
  intangibleProperty?: number;
  services?: number;
}

/* Part II: foreign-derived deduction eligible income (FDDEI). Each row as the line instruction defines it. */
export interface Section250ForeignDerivedIncome {
  /* Line 9a: foreign-derived gross receipts (irs-8993-inst-2025::sec::line-9a::b01). */
  grossReceipts?: Section250Columns;
  /* Line 9b: the partner's share of each partnership's foreign-derived gross receipts (line-9b::b01). */
  partnershipGrossReceipts?: Section250Columns;
  /* Line 10a: cost of goods sold attributable to line 9a (line-10a::b01). */
  costOfGoodsSold?: Section250Columns;
  /* Line 10b: the partner's share of the partnership's cost of goods sold for line 9b (line-10b::b01). */
  partnershipCostOfGoodsSold?: Section250Columns;
  /* Line 12: deductions allocated and apportioned to gross FDDEI, not interest or R&E (line-12::b01). */
  allocableDeductions?: Section250Columns;
  /* Line 13: the partner's share of the partnership's deductions apportioned to gross FDDEI (line-13::b01). */
  partnershipAllocableDeductions?: Section250Columns;
  /* Line 14: interest apportioned to gross FDDEI, partnership interest included (line-14::b02). */
  interestDeductions?: number;
  /* Line 15: research and experimental deductions apportioned to gross FDDEI (line-15::b02). */
  researchDeductions?: number;
  /* Line 16: other apportioned deductions related to gross FDDEI (line-16::b01). */
  otherApportionedDeductions?: number;
  /* Line 17: other apportioned deductions related to gross FDDEI from partnerships (line-17::b01). */
  partnershipOtherApportionedDeductions?: number;
}

export interface Section250DeductionFactValue {
  /*
   * Part I. Absent: the filer has no DEI. A 962 electing individual has none,
   * so on an individual's return a stated Part I or II is unsupported (decision 8993-3).
   */
  deductionEligibleIncome?: Section250DeductionEligibleIncome;
  /* Part II. Absent: no FDDEI, and the foreign-derived ratio is zero. */
  foreignDerivedIncome?: Section250ForeignDerivedIncome;
  /* Line 22: "the amount of GILTI reported on Form 8992, Part II, line 5" (irs-8993-inst-2025::sec::line-22::b01). 0 with none. */
  giltiInclusion: number;
  /* Line 24: taxable income "determined without regard to section 250" (irs-8993-inst-2025::sec::line-24::b01). */
  taxableIncome: number;
  /*
   * Line 29: the amount "treated as a dividend under section 78 which is
   * attributable to GILTI, from Form 1118, Schedule A, column 3(b)"
   * (irs-8993-inst-2025::sec::line-29::b01). Absent: none.
   */
  section78GrossUpOnGilti?: number;
}

export interface Section250DeductionFact {
  key: string;
  value: Section250DeductionFactValue;
}

/* Cade records the fact in this category, under this one key. */
export const SECTION_250_DEDUCTION_CATEGORY = "foreign";
export const SECTION_250_DEDUCTION_FACT_KEY = "section_250.deduction";

/* The section 250 deduction fact, or undefined. The latest row of the key wins (rows are in recorded order). */
export function getSection250DeductionFact(
  facts: ReadonlyArray<FactRow>,
): Section250DeductionFact | undefined {
  const rows = facts.filter(
    (row) =>
      row.category === SECTION_250_DEDUCTION_CATEGORY && row.key === SECTION_250_DEDUCTION_FACT_KEY,
  );
  const row = rows[rows.length - 1];
  return row === undefined
    ? undefined
    : { key: row.key, value: row.value as Section250DeductionFactValue };
}
