/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^capital_gains\.section_1256\.[^.]+$/,
    "each fact is one whole section 1256 contract with no 1099-B (Form 6781 line 1, one row); " +
      "whether the taxpayer has one is Cade's question",
  ],
  [
    /^capital_gains\.straddle_position\.[^.]+$/,
    "each fact is one whole straddle position (Form 6781 Part II, one row); whether the " +
      "taxpayer has one is Cade's question. Form 6781 lists the fact again while an entry " +
      "inside it is missing",
  ],
  [
    /^capital_gains\.straddle_year_end_position\.[^.]+$/,
    "each fact is one whole position held at the end of the year with an unrecognized gain " +
      "(Form 6781 Part III, a memo row that changes no amount); whether the taxpayer has one is " +
      "Cade's question",
  ],
  [
    /^capital_gains\.form_6781_adjustment\.[^.]+$/,
    "each fact is one whole item of the Form 6781 line 4 statement (a hedge, an elected mixed " +
      "straddle's section 1256 part); whether a 1099-B holds one is Cade's question",
  ],
];
