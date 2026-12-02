/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^hsa\.(spouse\.)?distributions_rolled_over$/,
    "Form 8889 line 14b, recorded only when the user rolled a distribution over or took out " +
      "an excess contribution by the due date; blank otherwise",
  ],
  [
    /^hsa\.(spouse\.)?family_coverage_months$/,
    "Form 8889 line 3, recorded only when the coverage type changed during 2025; absent, " +
      "every coverage month had the line 1 coverage",
  ],
  [
    /^hsa\.(spouse\.)?eligible_on_december_1$/,
    "Form 8889 line 3, the last-month rule; absent, the limit is figured month by month " +
      "(the smaller amount, never an overstatement)",
  ],
  [
    /^hsa\.(spouse\.)?qualified_medical_expenses_paid$/,
    "Form 8889 line 15 when not every distribution paid medical expenses; absent, none did " +
      "and all of line 14c is taxable",
  ],
  [
    /^hsa\.(spouse\.)?qualified_funding_distribution$/,
    "Form 8889 line 10, recorded only when an IRA paid a qualified HSA funding distribution in 2025",
  ],
  [
    /^hsa\.(spouse\.)?last_month_rule_failure$/,
    "Form 8889 line 18, recorded only when the person used the last-month rule for 2024 and " +
      "stopped being an eligible individual in 2025",
  ],
  [
    /^hsa\.(spouse\.)?funding_distribution_failure$/,
    "Form 8889 line 19, recorded only when the person failed a funding distribution's testing period in 2025",
  ],
  [
    /^hsa\.family_limit_share$/,
    "Form 8889 line 6 on a joint return: absent, the spouses split the family limit equally " +
      "(irs-8889-inst-2025::sec::line-6::b01); a separate return with family coverage lists it as missing",
  ],
];
