/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^education\.savings_bond(_expense)?\.[^.]+$/,
    "each fact is a whole savings bond cashed or a whole line 1 row (Form 8815); whether one " +
      "exists is Cade's question",
  ],
];
