/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^other_state_tax\.[^.]+$/,
    "each fact is a whole return filed with another state (Schedule S, one copy per state); " +
      "whether one was filed is Cade's question. Schedule S lists the fact again while an " +
      "answer inside it (items, tax, the other state's AGI, the kind of tax for DC, NH or TN, " +
      "a joint other-state return on a separate California return) is missing",
  ],
];
