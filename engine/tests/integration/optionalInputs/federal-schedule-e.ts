/*
 * Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here.
 */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^remic_residual\./,
    "A REMIC residual interest fact is the whole holding, like a rental property fact: absent means the taxpayer holds no residual interest, and whether one exists is Cade's question. A missing answer inside the fact is reported (Schedule E line 38).",
  ],
];
