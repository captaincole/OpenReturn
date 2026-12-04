/*
 * Schedule A line 5a answers: state and local income tax paid in 2025 that no
 * information return shows (irs-1040sa-inst-2025::sec::state-and-local-income-taxes::b01).
 * Each is a number in dollars, category state_local_tax; 0 when none. Tax
 * withheld comes from the Forms W-2, W-2G and 1099 (federal/schedule-a/stateIncomeTax.ts).
 */

export const STATE_INCOME_TAX_KEYS = {
  /*
   * Estimated income tax payments made during 2025 to any state or locality,
   * whatever year they were for (a January 2025 payment toward 2024 is one; a
   * payment made in January 2026 is not), and any other state's or locality's
   * prior-year refund credited to 2025. California's 2024 overpayment credited
   * to 2025 is its own answer (CA_PAYMENT_KEYS.priorYearOverpaymentApplied),
   * so this one leaves it out.
   */
  estimatedPayments: "state_local_tax.estimated_payments",
  /*
   * State and local income tax paid in 2025 for an earlier year that is not an
   * estimated payment: the balance due paid with the 2024 return, or tax paid
   * after an amended return or an assessment. Without penalties or interest.
   */
  priorYearBalancePaid: "state_local_tax.prior_year_balance_paid",
} as const;
