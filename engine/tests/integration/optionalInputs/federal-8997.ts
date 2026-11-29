/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^qof_investment\.[^.]+$/,
    "each fact is a whole qualified opportunity fund investment (Form 8997); whether one was " +
      "held is Cade's question, and Form 8997 lists the year-end answer it waits for",
  ],
];
