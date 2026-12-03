/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^self_employment\.(spouse\.)?church_employee_income$/,
    "Schedule SE line 5a: absent means no church employee income; only a lay employee of a church that elected out of social security has it, and Cade asks such a person",
  ],
  [
    /^self_employment\.(spouse\.)?form_4361_approved$/,
    "Schedule SE line A: absent means no approved Form 4361; only a minister, religious order member or Christian Science practitioner has one",
  ],
  [
    /^self_employment\.(spouse\.)?(farm|nonfarm)_optional_method$/,
    "Schedule SE Part II: an optional method is the person's election; absent means the regular method, which the form uses unless one is elected (irs-pub-225-2025::sec::methods-for-figuring-net::b02)",
  ],
];
