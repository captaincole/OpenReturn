/*
 * The spouse/RDP of a taxpayer who files a separate California return
 * (married/RDP filing separately): two answers about the spouse that no
 * document of the taxpayer carries. The taxpayer states each one.
 *
 * - spouseItemizes: a boolean, true when the spouse/RDP itemizes deductions on
 *   their separate California return. "If married/or an RDP and filing
 *   separate tax returns, you and your spouse/RDP must either both itemize your
 *   deductions (even if the itemized deductions of one spouse/RDP are less than
 *   the standard deduction) or both take the standard deduction"
 *   (ca-540-inst-2025::sec::line-18-california-itemized-deductions-or-california-standard-deduction::b01;
 *   ca-rtc-2025::sec::s17073.5::c, which applies IRC section 63(c)(6)).
 *   Asked on every separate California return (Form 540 line 18).
 * - spouseNoGrossIncome: a boolean, true when the spouse/RDP had no gross income
 *   in 2025. "A credit for personal exemption ... for the spouse of the taxpayer
 *   if a separate return is made by the taxpayer, and if the spouse is blind
 *   and ... has no gross income and is not the dependent of another taxpayer"
 *   (ca-rtc-2025::sec::s17054::f). Asked on a separate return when the spouse
 *   is blind (identity.spouse.blind), for Form 540 line 8.
 */

export const CA_SEPARATE_RETURN_SPOUSE_KEYS = {
  spouseItemizes: "ca_return.spouse_itemizes",
  spouseNoGrossIncome: "ca_return.spouse_no_gross_income",
} as const;
