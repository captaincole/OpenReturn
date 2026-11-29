/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^credit_recapture\.(line|property|emissions_tier)\.[^.]+$/,
    "each Form 4255 fact is a whole Part I line, Part II property or Part III facility; " +
      "whether a recapture happened is Cade's question. Form 4255 lists a line's fact while a " +
      "property or facility on that line waits for it",
  ],
];
