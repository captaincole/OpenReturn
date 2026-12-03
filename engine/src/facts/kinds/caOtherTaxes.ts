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
 */

export const CA_OTHER_TAX_KEYS = {
  section409AInterest: "ca_return.section_409a_interest",
} as const;
