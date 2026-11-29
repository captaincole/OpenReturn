/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^business_property_sale\.ca_nonrecaptured_section_1231_losses$/,
    "Schedule D-1 line 8, recorded only when the California amount differs from the federal " +
      "answer; absent, Schedule D-1 takes the federal one (and asks for it when both are missing)",
  ],
];
