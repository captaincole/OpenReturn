/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^k1\.property_distribution\.[^.]+$/,
    "each fact is one date's whole statement of property a partnership distributed (Form 7217); " +
      "the K-1's box 19 code C shows one exists, and without the fact that K-1 stays unsupported. " +
      "Form 7217 lists the fact again while it is malformed",
  ],
];
