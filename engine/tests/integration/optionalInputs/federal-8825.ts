/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.scope\.must_file_8825$/,
    "Form 8825 is the partnership's or S corporation's form (Form 1065 or 1120-S); only " +
      "this decision files it, and without it the form does not file and no other value changes",
  ],
  [
    /^entity_rental\.property\.[^.]+$/,
    "each fact is a whole rental property of the entity (one Form 8825 column); whether the " +
      "entity has one is Cade's question",
  ],
];
