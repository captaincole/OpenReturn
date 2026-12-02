/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^additional_taxes\.(section_453l_interest|section_453a_obligations|fractional_interest_recapture|section_457a|section_72m5_excess_benefits|section_4985_stock_compensation|nonresident_nec_income|childcare_facility_recapture|other_taxes)$/,
    "Schedule 2 lines 14, 15, 17a, 17g, 17i, 17j, 17m, 17o and 17z: each is a tax only a few people owe, stated when it applies; absent means none (facts/kinds/additionalTaxes.ts)",
  ],
  [
    /^self_employment\.(form_4029_approved|exempt_under_social_security_agreement|exempt_community_income|notary_net_profit)$/,
    "Schedule 2 line 4 boxes 2 and 3: an exemption from self-employment tax the person states; absent means none (irs-1040-inst-2025::sec::line-4-3::b01)",
  ],
];
