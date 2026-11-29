/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_prison_inmate_labor_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through prison inmate labor credit (FTB 3507 line 3, " +
      "one K-1); whether the taxpayer has one is Cade's question. FTB 3507 lists the fact again " +
      "while an answer inside it (name, number, credit) is missing",
  ],
];
