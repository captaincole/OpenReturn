/*
 * An amount of Form 540 line 63 that the taxpayer states, because no document
 * the product reads carries it:
 *
 * - section409AInterest: a number, the interest that California adds to the
 *   additional tax on income under a plan that fails section 409A. "Income
 *   received under IRC Section 409A is subject to an additional 5% tax of the
 *   amount required to be included in income plus interest"
 *   (ca-540-inst-2025::sec::line-63-other-taxes-and-credit-recapture::b01;
 *   ca-rtc-2025::sec::s17508.2::a). The interest is figured on the California
 *   tax of the years the compensation was first deferred
 *   (usc-26-2025::sec::s409a::a-1-B), which the engine does not hold. Dollars
 *   and cents; 0 for none. Asked when W-2 box 12 code Z or Form 1099-MISC box
 *   15 has an amount. The federal amount is additional_taxes.section_409a_interest.
 * - section453LInterest: a number, the interest on the California tax on the
 *   installment payments of a timeshare or residential lot sold under section
 *   453(l)(2)(B): "the tax imposed under Section 17041 or 17048 ... shall be
 *   increased by the amount of interest determined in the manner provided
 *   under Section 453(l)(3)(B)" (ca-rtc-2025::sec::s17560::d), entered on Form
 *   540 line 63 or Form 540NR line 73 (ca-3805e-inst-2025::sec::how-to-report-the-interest::b01).
 *   It is figured on the California tax on the year's payments, from the date
 *   of sale, which the engine does not hold. Dollars and cents; 0 for none.
 *   Asked when the federal return states the federal interest
 *   (additional_taxes.section_453l_interest, Schedule 2 line 14) above 0.
 *
 * Form 540NR line 73 takes the same taxes on the income California taxes,
 * which for a nonresident is only "the gross income from sources within this
 * state" (ca-rtc-2025::sec::s17951::a; 540nr/DECISIONS.md row 540nr-2):
 *
 * - section409ACaliforniaIncome: a number, the part of the section 409A
 *   income (W-2 box 12 code Z, Form 1099-MISC box 15) that is in California
 *   income, Schedule CA (540NR) column E. Dollars and cents; 0 for none.
 *   Asked on Form 540NR when there is section 409A income.
 * - section453ACaliforniaObligations: a list of DeferredTaxObligation
 *   (facts/kinds/additionalTaxes.ts), the section 453A obligations whose gain
 *   California taxes on Form 540NR (a sale while a resident, or of California
 *   property), with California's unrecognized gain; [] for none. Asked on
 *   Form 540NR when the federal list (additional_taxes.section_453a_obligations)
 *   has an obligation.
 */

export const CA_OTHER_TAX_KEYS = {
  section409AInterest: "ca_return.section_409a_interest",
  section409ACaliforniaIncome: "ca_return.section_409a_california_income",
  section453ACaliforniaObligations: "ca_return.section_453a_california_obligations",
  section453LInterest: "ca_return.section_453l_interest",
} as const;
