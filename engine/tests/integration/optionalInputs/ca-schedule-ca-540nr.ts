/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_540nr\.california_amount\.c14$/,
    "Section C line 14 column E after a move out of California is 0 unless the new job pays California-source compensation; the taxpayer states the limited amount only then (figuredColumnE.ts)",
  ],
];
