/*
 * The answers of Form 1040 that no document carries and that no other fact
 * kind holds: the boxes at the top of page 1, the Presidential Election
 * Campaign boxes, the choice to treat a nonresident spouse as a resident, the
 * income lines with no information return (1b, 1d), the elections on lines 1i,
 * 4c, 5c and 6c, line 12c, the former spouse's SSN on line 26, the ACTC
 * opt-out on line 28, line 36, the third party designee and the Identity
 * Protection PINs. Block ids are in irs-1040-inst-2025::sec:: unless named.
 * The taxpayer states each one. No fact leaves its box blank, which the form
 * allows, except line 36 and line 1i: each is asked when the return reaches it.
 * The facts shared with Form 540 stay in their own kinds: the foreign address
 * (returnHeader.ts), the paid preparer (returnPreparer.ts), whether someone
 * can claim the filer (caDependentOfAnother.ts) and the refund account
 * (refundDeposit.ts).
 */

export const FEDERAL_RETURN_KEYS = {
  /* A boolean: the return is filed under 26 CFR 301.9100-2 to make a late election (the box at the top of page 1). */
  filedPursuant91002: "federal_return.filed_pursuant_9100_2",
  /* Text: the combat zone the filer served in, for the extension of deadlines (irs-pub-3-2025::sec::serving-in-a-combat-zone::b01). */
  combatZone: "federal_return.combat_zone",
  /* An OtherNotationFactValue: a notation the IRS tells the filer to make at the top of page 1. */
  otherNotation: "federal_return.other_notation",
  /* Booleans: "If you want $3 to go to this fund, check the box" (presidential-election::b01). */
  presidentialCampaignTaxpayer: "federal_return.presidential_campaign.taxpayer",
  presidentialCampaignSpouse: "federal_return.presidential_campaign.spouse",
  /*
   * Text: the name of the nonresident or dual-status spouse when the couple
   * chooses to be treated as U.S. residents for the year (married-filing-jointly::b03).
   */
  residentSpouseChoice: "federal_return.resident_spouse_choice",
  /* A boolean: the filer was a dual-status alien (line-12c::b01). */
  dualStatusAlien: "federal_return.dual_status_alien",
  /* A number: wages as a household employee not reported on a W-2 (line-1b::b01). */
  householdEmployeeWages: "federal_return.household_employee_wages",
  /* A number: taxable Medicaid waiver payments not reported on a W-2 (line-1d::b01). */
  medicaidWaiverPayments: "federal_return.medicaid_waiver_payments",
  /* A boolean: the filer elects to include nontaxable combat pay in earned income for the EIC (line-1i::b01). */
  combatPayElection: "federal_return.combat_pay_election",
  /* Numbers: each person's qualified charitable distributions (attach-form-s-1099-r-to::b03). */
  qcdTaxpayer: "federal_return.qcd.taxpayer",
  qcdSpouse: "federal_return.qcd.spouse",
  /*
   * Numbers: the accident, health or long-term care premiums a retired public
   * safety officer paid from an eligible plan's distributions and elects to
   * exclude (insurance-premiums-for-retired::b01).
   */
  psoPremiumsTaxpayer: "federal_return.pso_premiums.taxpayer",
  psoPremiumsSpouse: "federal_return.pso_premiums.spouse",
  /* A boolean: the filer elects the lump-sum election method for social security benefits (line-6c::b01). */
  lumpSumElection: "federal_return.social_security_lump_sum_election",
  /* Text: the SSN of a former spouse with whom the filer made joint estimated payments for 2025 (line-26::b01). */
  formerSpouseSsn: "federal_return.former_spouse_ssn",
  /*
   * A number: the education credit recaptured for 2025, "Recapture of an
   * education credit ... Check box 3 and enter the amount and “ECR”"
   * (line-16::b01). The taxpayer refigures the earlier year's credit (Pub. 970).
   */
  educationCreditRecapture: "federal_return.education_credit_recapture",
  /* A boolean: "If you do not want to claim the additional child tax credit, check the box on line 28" (line-28::b01). */
  declineAdditionalChildTaxCredit: "federal_return.decline_additional_child_tax_credit",
  /* A number: the part of the overpayment applied to 2026 estimated tax (line-36::b01). Asked when not all is refunded. */
  appliedTo2026EstimatedTax: "federal_return.applied_to_2026_estimated_tax",
  /* A ThirdPartyDesigneeFactValue. */
  thirdPartyDesignee: "federal_return.third_party_designee",
  /* Text, six digits: "If you received an IP PIN from the IRS, enter it" (identity-protection::b01). */
  ipPinTaxpayer: "federal_return.ip_pin.taxpayer",
  ipPinSpouse: "federal_return.ip_pin.spouse",
} as const;

/* The "Other" box at the top of page 1: the notation, and an amount or a detail when the notation has one. */
export interface OtherNotationFactValue {
  notation: string;
  amount?: number;
  detail?: string;
}

/*
 * "check the “Yes” box in the “Third Party Designee” area of your return. Also
 * enter the designee’s name, phone number, and any five digits the designee
 * chooses as their personal identification number (PIN)"
 * (figuring-the-penalty::b02). authorized false: "No".
 */
export interface ThirdPartyDesigneeFactValue {
  authorized: boolean;
  name?: string;
  /* Ten digits. */
  phone?: string;
  /* Five digits. */
  pin?: string;
}
