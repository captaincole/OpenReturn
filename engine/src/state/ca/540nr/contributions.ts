/*
 * Form 540NR Side 4: the voluntary contributions, codes 400 to 449, and line
 * 120. "Make voluntary contributions of $1 or more in whole dollar amounts to
 * the funds listed below"
 * (ca-540nr-booklet-2025::sec::nonrefundable-renter-s-credit-qualification-record::b03).
 * Each amount is the taxpayer's stated choice (facts/kinds/caContributions.ts),
 * by Form 540's rule (540/contributions.ts); code 400 has the Form 540NR
 * worksheet's limit.
 */

import type { CaContributionCode } from "../../../facts/index.js";
import { numberOrBlank, roundDollars, sumOrBlank } from "../../../money.js";
import { contribution as form540Contribution } from "../540/contributions.js";
import type { Form540NRForm, Form540NRLine } from "./form540NRBinding.js";
import { fromForm540 } from "./fromForm540.js";
import { seniorsFundLimit } from "./lines.js";
import { exemptionCreditPercentage } from "./tax.js";

/* Codes 401 to 449: the stated amount for that fund, as on Form 540 (every code line holds a number). */
export const contribution = (code: CaContributionCode) =>
  fromForm540<"3.line.contrib_401_alzheimers_fund", "line.contrib_401_alzheimers_fund">(
    form540Contribution(code),
  );

/*
 * Code 400, the California Seniors Special Fund: "If you and/or your
 * spouse/RDP are 65 years of age or older and claim the Senior Exemption
 * Credit on line 9 ... You may contribute any amount up to the amount on line
 * 3" of the worksheet, $153 for each person times line 38
 * (ca-540nr-booklet-2025::sec::code-400::b01; lines.ts). The stated amount, up
 * to that limit; blank with no senior exemption on line 9.
 */
export const contribution400: Form540NRLine<"3.line.contrib_400_ca_seniors_special_fund"> = (
  form,
  info,
) => {
  const stated = roundDollars(info.form540NRAnswers?.contributions[400]);
  if (stated === undefined || stated <= 0) return undefined;
  const seniors = numberOrBlank(form["0.line.9_senior_exemption_count"]) ?? 0;
  const line38 = exemptionCreditPercentage(form);
  if (line38 === undefined) return undefined;
  const limit = seniorsFundLimit(seniors, line38);
  const amount = stated < limit ? stated : limit;
  return amount > 0 ? amount : undefined;
};

const CONTRIBUTION_FIELDS = [
  "3.line.contrib_400_ca_seniors_special_fund",
  "3.line.contrib_401_alzheimers_fund",
  "3.line.contrib_403_rare_endangered_species_fund",
  "3.line.contrib_405_breast_cancer_research_fund",
  "3.line.contrib_406_firefighters_memorial_fund",
  "3.line.contrib_407_emergency_food_for_families_fund",
  "3.line.contrib_408_peace_officer_memorial_fund",
  "3.line.contrib_413_ca_cancer_research_fund",
  "3.line.contrib_422_school_supplies_homeless_children_fund",
  "3.line.contrib_423_state_parks_protection_fund",
  "3.line.contrib_424_protect_our_coast_and_oceans_fund",
  "3.line.contrib_431_prevention_animal_homelessness_fund",
  "3.line.contrib_438_senior_citizen_advocacy_fund",
  "3.line.contrib_439_native_ca_wildlife_rehabilitation_fund",
  "3.line.contrib_445_mental_health_crisis_prevention_fund",
  "3.line.contrib_447_ca_als_research_network_fund",
  "3.line.contrib_448_ca_pediatric_cancer_research_fund",
  "3.line.contrib_449_parkinsons_disease_research_fund",
] as const;

/* Line 120: "Add amounts in code 400 through code 449" (::code-400::b02); blank with none. */
export const line120TotalContributions: Form540NRLine<"3.line.120_total_contributions"> = (
  form: Form540NRForm,
) => sumOrBlank(...CONTRIBUTION_FIELDS.map((field) => form[field]));
