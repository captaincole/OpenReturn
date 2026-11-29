/*
 * Part II, Sections A and B: the tests for a covered expatriate and the balance
 * sheet, for every person who expatriated in 2025
 * (irs-8854-inst-2025::sec::part-ii-initial-expatriation-statement::b01).
 */

import type { BalanceSheetAssetLine, ExpatriationTestsValue } from "../../facts/index.js";
import type { BalanceSheetLines } from "./lines.js";
import { initialLine, noBox, yesBox, type Bindings } from "./printed.js";

/* Section A line 1: the year's liability, the 1st year before expatriation first (line-1-2::b01). */
const liability = (index: number) => initialLine((initial) => initial.liabilities?.[index]);

/* A Section A question, Yes or No. */
function answer(pick: (tests: ExpatriationTestsValue) => boolean | undefined) {
  return {
    yes: initialLine((initial) => (initial.tests ? yesBox(pick(initial.tests)) : undefined)),
    no: initialLine((initial) => (initial.tests ? noBox(pick(initial.tests)) : undefined)),
  };
}

const line3 = answer((tests) => tests.significantAssetChanges);
const line4 = answer((tests) => tests.dualCitizenAtBirth);
/* Line 5 is asked only "If you answered 'Yes' to question 4" (the face). */
const line5 = answer((tests) =>
  tests.dualCitizenAtBirth ? tests.residentNotMoreThan10Of15Years : undefined,
);
const line6 = answer((tests) => tests.minorWithTenYearsOrLess);
const line7 = answer((tests) => tests.certifiesCompliance);

const sectionABindings: Bindings = {
  "0.part2_seca.1_tax_liability_year_1": liability(0),
  "0.part2_seca.1_tax_liability_year_2": liability(1),
  "0.part2_seca.1_tax_liability_year_3": liability(2),
  "0.part2_seca.1_tax_liability_year_4": liability(3),
  "0.part2_seca.1_tax_liability_year_5": liability(4),
  // Line 2: "You can use the Part II, Section B, balance sheet to determine your net worth" (line-2-2::b01): line 25.
  "0.part2_seca.2_net_worth": initialLine((initial) => initial.balanceSheet?.line25),
  "0.part2_seca.3_asset_changes_yes": line3.yes,
  "0.part2_seca.3_asset_changes_no": line3.no,
  "0.part2_seca.4_dual_citizen_at_birth_yes": line4.yes,
  "0.part2_seca.4_dual_citizen_at_birth_no": line4.no,
  "0.part2_seca.5_us_resident_10_of_15_yes": line5.yes,
  "0.part2_seca.5_us_resident_10_of_15_no": line5.no,
  "0.part2_seca.6_under_18_half_yes": line6.yes,
  "0.part2_seca.6_under_18_half_no": line6.no,
  "0.part2_seca.7_certify_tax_compliance_yes": line7.yes,
  "0.part2_seca.7_certify_tax_compliance_no": line7.no,
};

const sheetLine = (pick: (sheet: BalanceSheetLines) => number | undefined) =>
  initialLine((initial) => (initial.balanceSheet ? pick(initial.balanceSheet) : undefined));

/* An asset line's column (a) FMV and column (b) U.S. adjusted basis (section-b-balance-sheet::b01). */
const fmv = (line: BalanceSheetAssetLine) => sheetLine((sheet) => sheet.assets[line]?.fmv);
const basis = (line: BalanceSheetAssetLine) => sheetLine((sheet) => sheet.assets[line]?.basis);

const sectionBBindings: Bindings = {
  "1.part2_secb.1_cash_col_a": fmv("cash"),
  "1.part2_secb.1_cash_col_b": basis("cash"),
  "1.part2_secb.2_us_marketable_stock_col_a": fmv("usMarketableStock"),
  "1.part2_secb.2_us_marketable_stock_col_b": basis("usMarketableStock"),
  "1.part2_secb.3_foreign_marketable_stock_col_a": fmv("foreignMarketableStock"),
  "1.part2_secb.3_foreign_marketable_stock_col_b": basis("foreignMarketableStock"),
  "1.part2_secb.4_us_nonmarketable_stock_col_a": fmv("usNonmarketableStock"),
  "1.part2_secb.4_us_nonmarketable_stock_col_b": basis("usNonmarketableStock"),
  "1.part2_secb.5_foreign_nonmarketable_stock_col_a": fmv("foreignNonmarketableStock"),
  "1.part2_secb.5_foreign_nonmarketable_stock_col_b": basis("foreignNonmarketableStock"),
  // Line 5a (line-5a::b01): a part of line 5, left out of line 20.
  "1.part2_secb.5a_separately_stated_cfc_stock_col_a": sheetLine((sheet) => sheet.line5a?.fmv),
  "1.part2_secb.5a_separately_stated_cfc_stock_col_b": sheetLine((sheet) => sheet.line5a?.basis),
  "1.part2_secb.5b_company_name_address": initialLine(
    (initial) => initial.balanceSheetFact?.controlledForeignCompany?.nameAndAddress,
  ),
  "1.part2_secb.5b_company_ein": initialLine(
    (initial) => initial.balanceSheetFact?.controlledForeignCompany?.ein,
  ),
  // Lines 6 and 7: the present value (line-6-3::b01, line-7-3::b01), as stated.
  "1.part2_secb.6_pensions_col_a": fmv("pensions"),
  "1.part2_secb.6_pensions_col_b": basis("pensions"),
  "1.part2_secb.7_deferred_compensation_col_a": fmv("deferredCompensation"),
  "1.part2_secb.7_deferred_compensation_col_b": basis("deferredCompensation"),
  "1.part2_secb.8_partnership_interests_col_a": fmv("partnershipInterests"),
  "1.part2_secb.8_partnership_interests_col_b": basis("partnershipInterests"),
  "1.part2_secb.9_assets_held_in_trust_col_a": fmv("assetsHeldInTrust"),
  "1.part2_secb.9_assets_held_in_trust_col_b": basis("assetsHeldInTrust"),
  // Line 10 has column (a) only (the face).
  "1.part2_secb.10_trust_beneficial_interests_col_a": fmv("trustBeneficialInterests"),
  "1.part2_secb.11_us_intangibles_col_a": fmv("usIntangibles"),
  "1.part2_secb.11_us_intangibles_col_b": basis("usIntangibles"),
  "1.part2_secb.12_foreign_intangibles_col_a": fmv("foreignIntangibles"),
  "1.part2_secb.12_foreign_intangibles_col_b": basis("foreignIntangibles"),
  "1.part2_secb.13_loans_to_us_persons_col_a": fmv("loansToUsPersons"),
  "1.part2_secb.13_loans_to_us_persons_col_b": basis("loansToUsPersons"),
  "1.part2_secb.14_loans_to_foreign_persons_col_a": fmv("loansToForeignPersons"),
  "1.part2_secb.14_loans_to_foreign_persons_col_b": basis("loansToForeignPersons"),
  "1.part2_secb.15_us_real_property_col_a": fmv("usRealProperty"),
  "1.part2_secb.15_us_real_property_col_b": basis("usRealProperty"),
  "1.part2_secb.16_foreign_real_property_col_a": fmv("foreignRealProperty"),
  "1.part2_secb.16_foreign_real_property_col_b": basis("foreignRealProperty"),
  "1.part2_secb.17_us_business_property_col_a": fmv("usBusinessProperty"),
  "1.part2_secb.17_us_business_property_col_b": basis("usBusinessProperty"),
  "1.part2_secb.18_foreign_business_property_col_a": fmv("foreignBusinessProperty"),
  "1.part2_secb.18_foreign_business_property_col_b": basis("foreignBusinessProperty"),
  "1.part2_secb.19_other_assets_col_a": fmv("otherAssets"),
  "1.part2_secb.19_other_assets_col_b": basis("otherAssets"),
  // Line 20 (line-20::b01), line 24 (lines 21–23) and line 25 (line 20 column (a) − line 24): lines.ts.
  "1.part2_secb.20_total_assets_col_a": sheetLine((sheet) => sheet.line20Fmv),
  "1.part2_secb.20_total_assets_col_b": sheetLine((sheet) => sheet.line20Basis),
  "1.part2_secb.21_installment_obligations": sheetLine((sheet) => sheet.line21),
  "1.part2_secb.22_mortgages": sheetLine((sheet) => sheet.line22),
  "1.part2_secb.23_other_liabilities": sheetLine((sheet) => sheet.line23),
  "1.part2_secb.24_total_liabilities": sheetLine((sheet) => sheet.line24),
  "1.part2_secb.25_net_worth": sheetLine((sheet) => sheet.line25),
};

export const partIIBindings: Bindings = { ...sectionABindings, ...sectionBBindings };
