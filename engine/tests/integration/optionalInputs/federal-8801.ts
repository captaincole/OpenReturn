/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^prior_year\.unallowed_qualified_electric_vehicle_credit$/,
    "Form 8801 line 20, recorded only when a 2024 qualified electric vehicle credit was not " +
      "allowed because of the old section 30(b)(3)(B) limit; absent means none",
  ],
  [
    /^prior_year\.form_1040nr_real_property_gain$/,
    "Form 8801 line 10's floor, recorded only when the 2024 return was a Form 1040-NR with a " +
      "net gain on U.S. real property interests; absent means none",
  ],
];
