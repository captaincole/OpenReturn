/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^community_property\.item\.[^.]+$/,
    "each fact is one whole item of Form 8958 (community or separate, the taxpayer's or the " +
      "spouse's); whether one exists is Cade's question. Form 8958 lists the item again while an " +
      "answer inside it (basis, owner, the community part) is missing",
  ],
];
