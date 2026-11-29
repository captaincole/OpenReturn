/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_corporation_transfer\.[^.]+$/,
    "each fact is one whole transfer to a foreign corporation (one Form 926); whether the " +
      "taxpayer made one is Cade's question. Form 926 lists the fact again while an answer " +
      "inside it (the transferee, a property row, a Part IV answer) is missing",
  ],
];
