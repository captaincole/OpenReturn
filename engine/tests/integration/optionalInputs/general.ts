/* Inputs the required-inputs check does not remove, and why: requiredInputs.test.ts reads every file here. */

export const OPTIONAL: Array<[RegExp, string]> = [
  [
    /^decisions\.trade\..+\.form_8949_box$/,
    "override; the dates of the 1099-B facts set the default box, and a sale they cannot date asks for it",
  ],
  [/^identity\.address\.apt$/, "not every address has an apartment"],
  [
    /^capital_gains\.ca_loss_carryover$/,
    "a prior-year answer Cade records when the California carryover differs from the federal " +
      "one; Schedule D (540) files with it, and asks for it when it files and a federal carryover exists",
  ],
  [
    /^gambling\.winnings_not_on_w2g$/,
    "an answer Cade records only when the user reports winnings with no W-2G; " +
      "otherwise line 8b comes from the W-2G facts",
  ],
  [
    /^community_property\.spouses_living_apart_rules$/,
    "an answer Cade records only when the spouses meet the four conditions of Pub. 555 " +
      "(Spouses living apart all year); absent, community property law applies as usual",
  ],
  [
    /^identity\.(spouse\.)?blind$/,
    "KNOWN GAP: Cade asks once and records it; absent counts as not visually impaired " +
      "(CA 540 line 8). Federal 1040 line 12d does not read it yet.",
  ],
  [/^identity\.email$/, "Cade records the login email at doc-gen time"],
  [/^identity\.(spouse\.)?name\.middle_initial$/, "printed when stated; not every name has one"],
  [
    /^mortgage\.origination_date_form_1098$/,
    "the 1098's box 3, read only to pick the $1,000,000 limit for a loan from 2017 or earlier",
  ],
  [
    /^estimated_tax\.prior_year_overpayment_applied$/,
    "recorded only when the 2024 return applied an overpayment to 2025 estimated tax",
  ],
  [
    /^ca_return\.(voter_information|health_coverage_information|organ_donor\.(taxpayer|spouse)|third_party_designee)$/,
    "a yes/no choice on a California return (voter, Covered California, organ donor, designee); " +
      "the form allows the box to stay blank",
  ],
];
