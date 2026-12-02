/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^home_energy\.clean_energy_property\.[^.]+$/,
    "each fact is one whole piece of residential clean energy property (Form 5695 Part I); " +
      "whether the taxpayer has one is Cade's question. Form 5695 lists the fact again while " +
      "an answer inside it (a battery's capacity, a fuel cell's main home or capacity) is missing",
  ],
  [
    /^home_energy\.clean_energy_carryforward_from_2024$/,
    "Form 5695 line 12 comes only from a 2024 Form 5695 line 16; absent means no carryforward",
  ],
];
