/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_1118$/,
    "Form 1118 is a corporation's form, or a section 962 elector's; only this decision files " +
      "it, and without it the form does not file and no other value changes",
  ],
  [
    /^corporate_ftc\.category\.[^.]+$/,
    "each fact is a whole separate category (one copy of Form 1118); whether the filer has " +
      "one is Cade's question",
  ],
  [
    /^corporate_ftc\.schedule_h$/,
    "Schedule H apportions the deductions that Schedule A cannot allocate; a filer with none " +
      "has no Schedule H, and its absence leaves Schedule A column 14 blank",
  ],
];
