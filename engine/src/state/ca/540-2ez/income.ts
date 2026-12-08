/*
 * Form 540 2EZ lines 9 to 17: the income from the documents, line 16's total
 * and the tax from the 2EZ Table. Each line reads the qualification first
 * (qualificationLines.ts). Block ids are in ca-540-2ez-booklet-2025::sec::.
 */

import { numberOrBlank, roundDollars, sumOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import type { Form540TwoEZFilingInfo } from "./filingInfo.js";
import type { Form540TwoEZForm, Form540TwoEZLine } from "./form540TwoEZBinding.js";
import { line16TotalIncome, line17Tax, type ClaimableAsDependent } from "./lines.js";
import { qualificationGap } from "./qualificationLines.js";

type Amount = number | undefined | Unsupported;

/*
 * The line's amount once the return qualifies: the gap when it does not, blank
 * while a test waits. Lines 9 to 16 skip the tests that read line 16.
 */
export function whenQualified(
  form: Form540TwoEZForm,
  info: Form540TwoEZFilingInfo,
  amount: () => Amount,
  beforeLine16 = false,
): Amount {
  const gap = qualificationGap(form, info, beforeLine16);
  if (gap === "waiting") return undefined;
  return gap ?? amount();
}

/* Line 9: "Enter the amount from federal Form W-2 ... box 16. If you have more than one federal Form W-2, add all amounts shown in box 16" (line-9-total-wages::b01). */
export const line9Wages: Form540TwoEZLine<"1.line.9_total_wages"> = (form, info) =>
  whenQualified(form, info, () => roundDollars(info.w2StateWages), true);

/* Line 10: "Enter interest income shown on federal Form 1099-INT ... box 1"; box 3 is not included (line-10-total-interest-income::b01). */
export const line10Interest: Form540TwoEZLine<"1.line.10_total_interest_income"> = (form, info) =>
  whenQualified(form, info, () => roundDollars(info.ca2EZ?.interestIncome), true);

/* Line 11: federal Form 1099-DIV box 1a (the face; line-11-total-dividend-income::b01). */
export const line11Dividends: Form540TwoEZLine<"1.line.11_total_dividend_income"> = (form, info) =>
  whenQualified(form, info, () => roundDollars(info.ca2EZ?.dividendIncome), true);

/*
 * Line 12, the first box: "Total pension income", the gross distributions in
 * 1099-R box 1. The booklet gives no rule for this box; see QUESTIONS.md.
 */
export const line12PensionTotal: Form540TwoEZLine<"1.line.12_total_pension_income"> = (
  form,
  info,
) => whenQualified(form, info, () => roundDollars(info.ca2EZ?.pensionGross), true);

/*
 * Line 12, "Taxable amount": "Generally, the amount of pension income taxable
 * by California is the same as the amount taxable under federal law"
 * (line-12-total-pension-income::b01): Form 1040 lines 4b and 5b. A
 * federal/state difference rules the form out (FTB 3805P is in the forms
 * Form 540 2EZ cannot carry, qualification.ts).
 */
export const line12PensionTaxable: Form540TwoEZLine<"1.line.12_taxable_pension_amount"> = (
  form,
  info,
) =>
  whenQualified(
    form,
    info,
    () => {
      const ira = numberOrBlank(form["form-1040.line.4b"]);
      const pension = numberOrBlank(form["form-1040.line.5b"]);
      if (info.iraDistributions !== undefined && ira === undefined) return undefined;
      if (info.pensionDistributions !== undefined && pension === undefined) return undefined;
      return roundDollars(sumOrBlank(ira, pension));
    },
    true,
  );

/* Line 13: 1099-DIV box 2a, when no 1099-DIV has box 2b, 2c or 2d (line-13-total-capital-gain-distributions-from-mutual-funds::b01). */
export const line13CapitalGainDistributions: Form540TwoEZLine<
  "1.line.13_capital_gains_distributions"
> = (form, info) =>
  whenQualified(form, info, () => roundDollars(info.ca2EZ?.capitalGainDistributions), true);

/* Line 16: "Add line 9, line 10, line 11, line 12, and line 13" (the taxable amount of line 12). */
export const line16TotalIncomeLine: Form540TwoEZLine<"1.line.16_total_income"> = (form, info) =>
  whenQualified(
    form,
    info,
    () => {
      const line12 = numberOrBlank(form["1.line.12_taxable_pension_amount"]);
      if (info.ca2EZ?.pensionGross !== undefined && line12 === undefined) return undefined;
      return line16TotalIncome(
        numberOrBlank(form["1.line.9_total_wages"]),
        numberOrBlank(form["1.line.10_total_interest_income"]),
        numberOrBlank(form["1.line.11_total_dividend_income"]),
        line12,
        numberOrBlank(form["1.line.13_capital_gains_distributions"]),
      );
    },
    true,
  );

/* Line 6's answers, each person's: the worksheet's line 2 needs to know who. */
export function claimableOf(info: Form540TwoEZFilingInfo): ClaimableAsDependent {
  return {
    taxpayer: info.ca2EZ?.claimableTaxpayer === true,
    spouse: info.filingStatus === "married_filing_jointly" && info.ca2EZ?.claimableSpouse === true,
  };
}

/*
 * Line 17: the 2EZ Table for the filing status, the line 16 amount and the
 * number of dependents on line 8; with line 6 checked, the Dependent Tax
 * Worksheet (line-17-tax::b01, dependent-tax-worksheet::b01).
 */
export const line17TaxLine: Form540TwoEZLine<"1.line.17_tax_from_2ez_table"> = (form, info) =>
  whenQualified(form, info, () => {
    const line16 = numberOrBlank(form["1.line.16_total_income"]);
    const status = info.filingStatus;
    if (line16 === undefined || status === undefined || status === "married_filing_separately") {
      return undefined;
    }
    const dependents = numberOrBlank(form["1.line.8_dependent_exemption_count"]) ?? 0;
    const tax = line17Tax(line16, status, dependents, claimableOf(info));
    return tax ?? unsupported("The 2EZ Table has no row for this amount and number of dependents.");
  });
