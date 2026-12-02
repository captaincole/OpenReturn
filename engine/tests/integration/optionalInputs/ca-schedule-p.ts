/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^amt\.iso_exercise_spread$/,
    "an answer Cade records only when the user exercised incentive stock options; " +
      "Schedule P (540) and Form 6251 read it (a spread above 0 files Form 6251)",
  ],
  [
    /^ca_amt\.adjustment\./,
    "a Part I adjustment the taxpayer figures and states (lines 4, 6, 8, 9, 11, 12, 13a to 13l); " +
      "absent, the line has no entry (facts/kinds/caAmtAdjustments.ts)",
  ],
  [
    /^ca_amt\.amti_exclusion$/,
    "stated only by an owner of a trade or business who is a qualified taxpayer; " +
      "absent, Part I line 17 has no exclusion",
  ],
  [
    /^ca_household_credits\.qualification$/,
    "the household credit answers (Part III lines 12 to 14, Form 540 lines 43 to 45); " +
      "absent, none of the three credits is claimed",
  ],
  [
    /^ca_renters_credit\.record$/,
    "on a Form 540 return the renter's record is not asked; absent, Schedule P (540) line 15 and " +
      "Form 540 line 46 keep their reason within the income limit (Form 540 2EZ asks it as a missing input)",
  ],
  [
    /^decisions\.scope\.must_file_schedule_p$/,
    "override: Schedule P (540) is attached with more than two credits " +
      "(ca-540-sched-p-inst-2025::sec::b-who-must-file::b01), a count the resolver cannot see " +
      "before the credits are figured; absent, the resolver's own fallbacks decide",
  ],
];
