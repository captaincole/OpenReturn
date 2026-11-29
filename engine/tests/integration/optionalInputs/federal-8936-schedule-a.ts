/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^clean_vehicle\.[^.]+$/,
    "each fact is a whole clean vehicle placed in service (Schedule A (Form 8936)); whether one " +
      "was bought is Cade's question",
  ],
];
