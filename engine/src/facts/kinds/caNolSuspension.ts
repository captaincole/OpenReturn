/*
 * California's NOL suspensions of earlier years: no NOL deduction in 2002 and
 * 2003 (R&TC 17276.3, ca-rtc-2025::sec::s17276.3::a), in 2008 to 2011
 * (17276.21, ::s17276.21::a), in 2020 and 2021 (17276.23, ::s17276.23::a) and
 * from 2024 (17276.24, ::s17276.24::a), each for taxpayers above its income
 * test. "For any net operating loss or carryover of a net operating loss for
 * which a deduction is denied by subdivision (a), the carryover period ...
 * shall be extended" (::s17276.21::b, ::s17276.23::b, ::s17276.24::b; 2002 and
 * 2003: ::s17276.3::b). Only a loss whose deduction a suspension denied gets
 * the longer period. A loss left unused because the income was too small
 * keeps its own period.
 *
 * A form asks this answer only when a loss carryover is older than its own
 * period (FTB 3807 and FTB 3809: a zone NOL from before 2008, 15 years).
 */

export const CA_NOL_SUSPENSION_KEYS = {
  /*
   * A boolean. True: on an earlier California return an NOL suspension (2002
   * or 2003, 2008 to 2011, 2020 or 2021, or 2024) denied the deduction of an
   * NOL carryover that the income could otherwise have taken, so that loss's
   * carryover period is longer. False: every NOL carryover left unused on an
   * earlier return was limited only by the income, so each keeps its own
   * period.
   */
  deniedOnEarlierReturn: "prior_year.ca_nol_suspension_denied",
} as const;
