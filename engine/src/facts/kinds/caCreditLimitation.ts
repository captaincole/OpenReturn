/*
 * California's business credit limitations of earlier years. In 2008 and 2009
 * business credits could reduce net tax by only 50% when net business income
 * was $500,000 or more (R&TC 17039.2, ca-rtc-2025::sec::s17039.2::a, ::g); in
 * 2020 and 2021, and again from 2024, by no more than $5,000,000 (R&TC
 * 17039.3, 17039.4; ca-rtc-2025::sec::s17039.3::a, ::s17039.4::a). "The
 * carryover period for any credit that is not allowed due to the application
 * of this section shall be increased by the number of taxable years the credit
 * or any portion thereof was not allowed" (ca-rtc-2025::sec::s17039.2::e,
 * ::s17039.3::f, ::s17039.4::i; ca-3540-inst-2025::sec::part-i-credit-carryover::b02).
 * Only a credit that a limitation did not allow gets the longer period. A
 * credit left unused because the tax was too small keeps its own period.
 *
 * A credit form asks this answer only when a carryover is older than its own
 * period (FTB 3531, FTB 3540).
 */

export const CA_CREDIT_LIMITATION_KEYS = {
  /*
   * A boolean. True: on an earlier California return a business credit
   * limitation (the 50% limit of 2008 or 2009, or the $5,000,000 limit of
   * 2020, 2021 or 2024) did not allow part of a business credit that the tax
   * could otherwise have taken, so that credit's carryover period is longer.
   * False: every business credit left unused on an earlier return was limited
   * only by the tax, so each carryover keeps its credit's own period.
   */
  deniedOnEarlierReturn: "prior_year.ca_business_credit_limitation_denied",
} as const;
