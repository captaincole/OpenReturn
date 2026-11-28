/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^farm_rental\.[^.]+$/,
    "each fact is a whole farm rented for crop or livestock shares (Form 4835); whether one " +
      "exists is Cade's question. Form 4835 lists the fact again while an answer inside it " +
      "(line A, the CCC loan election, line 34's at-risk box, material participation) is missing",
  ],
];
