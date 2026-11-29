/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^distilled_spirits\.[^.]+$/,
    "each fact is one business's whole record of the distilled spirits it bought or stored " +
      "(Form 8906 line 1); whether a business is an eligible wholesaler, distiller or importer " +
      "is Cade's question. Form 8906 lists the fact again while it is malformed",
  ],
];
