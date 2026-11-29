/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^foreign_disregarded_entity\.[^.]+$/,
    "each fact is a whole foreign disregarded entity or foreign branch (Form 8858, one copy per " +
      "entity); whether the taxpayer owns one is Cade's question",
  ],
];
