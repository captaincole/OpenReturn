/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_repealed_credit\.carryover\.[^.]+$/,
    "each fact is one repealed California credit's carryover from last year's FTB 3540 or " +
      "Schedule P (540) (FTB 3540 Part I column (c)); whether the taxpayer carries one is " +
      "Cade's question. FTB 3540 lists the fact again while its amount is not stated",
  ],
  [
    /^ca_repealed_credit\.disregarded_entity\.[^.]+$/,
    "recorded only when a repealed California credit carryover on FTB 3540 came from a " +
      "disregarded single member LLC (R&TC 17039(g)(2); " +
      "ca-3540-inst-2025::sec::single-member-llc-smllc::b01); absent, the carryover did not " +
      "come from a disregarded entity",
  ],
  [
    /^ca_repealed_credit\.carryover_origin\.[^.]+$/,
    "recorded only to state the origination year or extended final carryover year of a " +
      "finite-carryover repealed California credit on FTB 3540 " +
      "(ca-3540-inst-2025::sec::d-limitations::b02); absent, the engine applies the code's " +
      "statutory carryover period. FTB 3540 lists the fact when a credit is past that period " +
      "and the taxpayer says a business credit limitation denied credit",
  ],
  [
    /^ca_credit_recapture\.(farmworker_housing|environmental)$/,
    "each fact is a whole recapture event of FTB 3540 Part II (the farmworker housing credit, " +
      "the environmental tax credit); whether one happened is Cade's question. FTB 3540 lists " +
      "the fact again while an answer inside it is missing",
  ],
];
