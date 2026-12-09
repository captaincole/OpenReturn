/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^hsa\.archer_msa\.distributions_rolled_over$/,
    "Form 8853 line 6b, recorded only when the user rolled an Archer MSA distribution over or " +
      "took out an excess contribution by the due date; blank otherwise",
  ],
  [
    /^medical\.ltc\.periods$/,
    "Form 8853 Section C, recorded only when the insured has multiple LTC periods; absent, " +
      "scalar medical.ltc.period_days / qualified_services_costs / reimbursements apply",
  ],
  [
    /^medical\.ltc\.multiple_periods$/,
    "Form 8853 Section C flag, recorded only when the insured had multiple LTC periods without " +
      "separate per-period figures",
  ],
  [
    /^medical\.ltc\.pre_certification_adb$/,
    "Form 8853 line 19, required when a 1099-LTC shows terminally ill with a 2025 certification " +
      "date after January 1, 2025; optional otherwise",
  ],
];
