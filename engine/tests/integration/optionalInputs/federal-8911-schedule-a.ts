/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^refueling_property\.[^.]+$/,
    "each fact is a whole item of refueling property placed in service (Schedule A (Form 8911)); " +
      "whether one was installed is Cade's question. Form 8911 lists the fact again while line 13 " +
      "or line 17 inside it has no answer",
  ],
];
