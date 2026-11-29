/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8993$/,
    "Form 8993 files for an individual only with a section 962 election, and the engine has no " +
      "fact for one: only this decision files it, and without it the form does not file and no " +
      "other value changes (nothing reaches Form 1040)",
  ],
];
