/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^clean_hydrogen\.facility\.[^.]+$/,
    "each fact is one whole Form 7210 facility; whether the taxpayer owns a clean hydrogen " +
      "production facility is Cade's question, and Form 7210 lists the fact again while its " +
      "section 45Q, section 48(a)(15) or line 5 answers, or the alteration-or-repair answer of a " +
      "facility begun before January 29, 2023, are missing",
  ],
];
