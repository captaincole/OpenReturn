/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^hsa\.archer_msa\.distributions_rolled_over$/,
    "Form 8853 line 6b, recorded only when the user rolled an Archer MSA distribution over or " +
      "took out an excess contribution by the due date; blank otherwise",
  ],
];
