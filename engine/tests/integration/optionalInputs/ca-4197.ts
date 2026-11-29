/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_(tax_expenditure_exclusion|cannabis_activity|cannabis_pass_through)\.[^.]+$/,
    "an FTB 4197 item: each fact is one whole excluded amount, cannabis business or cannabis " +
      "pass-through entity, and whether one exists is Cade's question; the form changes no tax",
  ],
];
