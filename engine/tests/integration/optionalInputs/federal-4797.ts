/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^business_property_sale\.(?!(ca_)?nonrecaptured_section_1231_losses$)[^.]+$/,
    "a Form 4797 sale fact is the whole sale (as a rental property fact is the whole property); " +
      "whether one exists is Cade's question",
  ],
  [
    /^section_179_recapture\.[^.]+$/,
    "a Form 4797 Part IV fact is the whole recapture of one property; whether business use " +
      "dropped to 50% or less is Cade's question",
  ],
];
