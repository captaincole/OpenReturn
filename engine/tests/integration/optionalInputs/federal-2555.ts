/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_earned_income\.(taxpayer|spouse)$/,
    "each fact is a whole person's Form 2555 (Parts I to IX); whether the person claims the " +
      "exclusion is Cade's question. Form 2555 lists the fact again while an answer inside it " +
      "(the test, line 44's self-employment answer) is missing",
  ],
];
