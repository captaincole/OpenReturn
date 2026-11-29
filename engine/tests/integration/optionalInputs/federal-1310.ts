/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^refund_claim\.decedent\.(taxpayer|spouse)$/,
    "the whole claim for a decedent's refund (Form 1310): whether someone other than a " +
      "surviving spouse on a joint return claims it is Cade's question. Form 1310 lists the " +
      "fact again while an answer inside it (the claimant, Part II) is missing",
  ],
];
