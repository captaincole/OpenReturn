/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_repealed_credit\.carryover\.[^.]+$/,
    "each fact is one repealed California credit's carryover from last year's FTB 3540 or " +
      "Schedule P (540) (FTB 3540 Part I column (c)); whether the taxpayer carries one is " +
      "Cade's question. FTB 3540 lists the fact again while its amount is not stated",
  ],
  [
    /^ca_credit_recapture\.(farmworker_housing|environmental)$/,
    "each fact is a whole recapture event of FTB 3540 Part II (the farmworker housing credit, " +
      "the environmental tax credit); whether one happened is Cade's question. FTB 3540 lists " +
      "the fact again while an answer inside it is missing",
  ],
];
