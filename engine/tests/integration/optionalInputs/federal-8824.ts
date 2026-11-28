/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^(like_kind_exchange|conflict_of_interest_sale)\.[^.]+$/,
    "each fact is a whole like-kind exchange or section 1043 sale (Form 8824); whether one " +
      "happened is Cade's question. Form 8824 lists an exchange again while its lines 9 and 10 " +
      "are not answered",
  ],
];
