/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^electric_vehicle_credit\.passive_carryover\.[^.]+$/,
    "each fact is one whole prior year unallowed qualified electric vehicle credit from last " +
      "year's Form 8582-CR (Form 8834 line 1); whether one exists is Cade's question",
  ],
];
