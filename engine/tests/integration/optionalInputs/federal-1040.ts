/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^estimated_tax\.payment\.[^.]+$/,
    "each fact is one 2025 estimated tax payment (Form 1040 line 26, Form 2210 line 11); " +
      "whether one was made is Cade's question",
  ],
  [
    /^federal_return\.(filed_pursuant_9100_2|combat_zone|other_notation|presidential_campaign\.(taxpayer|spouse)|third_party_designee|ip_pin\.(taxpayer|spouse))$/,
    "a Form 1040 header or signing answer that only some filers have (the boxes at the top of page 1, the $3 fund, the resident spouse choice, the designee, an IP PIN); no fact leaves the box blank, which the form allows (federal/1040/answers.ts)",
  ],
  [
    /^federal_return\.(household_employee_wages|medicaid_waiver_payments|qcd\.(taxpayer|spouse)|pso_premiums\.(taxpayer|spouse)|education_credit_recapture)$/,
    "an amount Cade records only when the filer has it (lines 1b and 1d, a QCD, a retired public safety officer's premiums, an education credit recapture, which is also asked when a Form 1098-T shows box 4); none means none",
  ],
  [
    /^federal_return\.(social_security_lump_sum_election|dual_status_alien|former_spouse_ssn|decline_additional_child_tax_credit)$/,
    "an election or a status only some filers have (line 6c, line 12c, line 26's former spouse, line 28's opt-out); no fact means the filer does not make it (federal/1040/QUESTIONS.md)",
  ],
  [
    /^retirement\.plan_rollover\.[^.]+\.[^.]+$/,
    "the part of an employer plan's 1099-R rolled over within 60 days (line 5b, federal/1040/pensionRows.ts); Cade records it only when the filer rolled money over, and none means none",
  ],
  [
    /^identity\.(spouse\.)?ssn_not_valid_for_employment$/,
    "a filer's SSN not valid for employment or issued after the due date (line 27a, the earned income credit); with no answer the SSN counts as valid, as before the answer existed (facts/kinds/workValidSsn.ts, facts-2)",
  ],
];
