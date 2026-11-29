/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^language_preference\.(taxpayer|spouse)$/,
    "each fact is one person's whole request for IRS letters in another language (Schedule " +
      "LEP); the form is not mandatory, so whether one exists is Cade's question. Schedule LEP " +
      "lists the fact again while its choice is not on the form's list",
  ],
];
