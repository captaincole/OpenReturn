/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_historic_rehab\.allocation$/,
    "the whole CTCAC allocation or K-1 credit behind FTB 3835 (its header and line 1 or 2); " +
      "whether the taxpayer has one is Cade's question. FTB 3835 lists the fact while an answer " +
      "inside it is missing, and when a carryover or a recapture event needs it",
  ],
  [
    /^ca_historic_rehab\.recapture$/,
    "recorded only when a recapture event happened in 2025 (FTB 3835 line 7); absent, there is " +
      "none. FTB 3835 lists the fact again while an answer inside it is missing",
  ],
];
