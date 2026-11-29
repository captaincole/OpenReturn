/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^community_property\.item\.[^.]+$/,
    "each fact is one whole item of Form 8958 (community or separate, the taxpayer's or the " +
      "spouse's); whether one exists is Cade's question. Form 8958 lists the item again while an " +
      "answer inside it (basis, owner, the community part) is missing",
  ],
  [
    /^community_property\.married_during_year$/,
    "an answer Cade records only for a single or head of household filer who was married " +
      "during the year; absent, the other person on Form 8958 is a registered domestic partner",
  ],
];
