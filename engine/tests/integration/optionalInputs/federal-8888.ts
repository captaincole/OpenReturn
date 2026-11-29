/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^refund_deposit\.account_[123]$/,
    "each fact is a whole account for the refund (Form 8888 lines 1–3); whether to split the " +
      "refund is Cade's question. Form 8888 asks for two accounts when it files without them",
  ],
];
