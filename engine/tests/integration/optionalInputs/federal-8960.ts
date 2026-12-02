/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^investment_income\.niit_additional_modifications$/,
    "Form 8960 line 10, recorded only when the user states additional modifications; blank otherwise",
  ],
  [
    /^investment_income\.niit_partnership_disposition_adjustment$/,
    "Form 8960 line 5c, recorded only when the user states the worksheet line 3(d) for a sale of a partnership interest or S corporation stock; no fact marks such a sale",
  ],
  [
    /^investment_income\.niit_other_modifications$/,
    "Form 8960 line 7, the other modifications (a section 1411 NOL, a deduction recovery, self-charged interest), recorded only when the user states them; blank otherwise",
  ],
  [
    /^investment_income\.niit_allowed_misc_investment_expenses$/,
    "Form 8960 line 9c, recorded only when the user states miscellaneous investment expenses that are still allowed; most are not",
  ],
  [
    /^foreign\.niit_cfc_section_1411_10g_election$/,
    "Form 8960 section 1.1411-10(g) box: absent means no election, the default under the regulations",
  ],
  [
    /^filing_status\.nonresident_spouse_joint_election$/,
    "Form 8960 section 6013(g) or (h) box and the Form 1040 nonresident alien spouse box: stated only by a couple with a nonresident alien spouse who elect to file jointly; absent means no such election",
  ],
];
