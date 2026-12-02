/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^capital_gains\.(short|long)_term_loss_carryover$/,
    "a prior-year answer Cade records when last year's return carried a capital loss over " +
      "(last year's return is not read, #79); Schedule D files with it",
  ],
  [
    /^capital_gains\.collectibles_gain_other_forms$/,
    "a stated part of the Form 4684, 6252, 6781 or 8824 amounts that was a collectible; absent " +
      "means none, as a Form 8949 row without code C is not a collectible (28% Rate Gain Worksheet line 3)",
  ],
];
