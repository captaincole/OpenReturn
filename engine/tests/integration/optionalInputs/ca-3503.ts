/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^ca_natural_heritage_contribution\.[^.]+$/,
    "each fact is one whole contribution the Wildlife Conservation Board approved (FTB 3503 " +
      "Part I, one certificate); whether the taxpayer made one is Cade's question. FTB 3503 " +
      "lists the fact again while an entry inside it is missing",
  ],
  [
    /^ca_natural_heritage_pass_through\.[^.]+$/,
    "each fact is a whole entity's pass-through natural heritage preservation credit (FTB 3503 " +
      "line 3, one K-1); whether the taxpayer has one is Cade's question. FTB 3503 lists the " +
      "fact again while an answer inside it (name, number, credit) is missing",
  ],
];
