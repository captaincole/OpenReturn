/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_partnership\.[^.]+\.schedule_h$/,
    "each fact is a whole Schedule H (Form 8865), one per partnership: whether an event of the " +
      "gain deferral method happened this year is Cade's question, as a business or a rental is",
  ],
];
