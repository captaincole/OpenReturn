/*
 * Schedule E (Form 8933), the election certification: one for each credit
 * claimant ("Complete a separate Schedule E (Form 8933) for each credit
 * claimant", irs-8933-sche-face-2025::sec::face-part-i::b01). The taxpayer's
 * own elections print with the return's header; a received copy is the
 * electing taxpayer's schedule and prints its header (8933/copyBindings.ts).
 */

import {
  getCarbonOxideElectionFacts,
  type CarbonOxideElectionFact,
  type CarbonOxidePath,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported } from "../../types.js";
import {
  gapCells,
  rateText,
  tonsText,
  usDate,
  withPrefix,
  yesNo,
  type Cells,
  type FormCopy,
} from "../8933/cells.js";
import { HEADER_ID, HEADER_NAME } from "../8933/copyBindings.js";
import { electionFigures, type ElectionFigures } from "../8933/election.js";

const PART_I = "0.part1.";
const PART_I_PAGE_2 = "1.part1.";
const PART_II = "1.part2.";

/* Line 12's box and Part II's tons line for each path. */
const PATH_BOX: Readonly<Record<CarbonOxidePath, string>> = {
  disposal: "12a_disposed_geological_not_eor",
  injection: "12b_disposed_geological_used_eor",
  utilization: "12c_utilized_45q_f_5",
};
const PATH_TONS: Readonly<Record<CarbonOxidePath, string>> = {
  disposal: "1_tons_secure_storage_no_eor",
  injection: "2_tons_secure_storage_eor",
  utilization: "3_tons_utilized_lca",
};

/* Each box of lines 15 and 17 by its number (rates.ts, 8933/election.ts). */
const BOX_KEYS: Readonly<Record<string, string>> = {
  "15a": "15a_pre2023_equipment_geological_not_eor",
  "15b": "15b_pre2023_equipment_geological_eor",
  "15c": "15c_pre2023_equipment_utilized",
  "15d": "15d_post2022_equipment_geological_not_eor",
  "15e": "15e_post2022_equipment_geological_eor",
  "15f": "15f_post2022_equipment_utilized",
  "17a": "17a_rate_old_equipment_no_eor",
  "17b": "17b_rate_old_equipment_eor",
  "17c": "17c_rate_new_equipment_no_eor",
  "17d": "17d_rate_new_equipment_eor",
  "17e": "17e_rate_post_2022_no_eor",
  "17f": "17f_rate_post_2022_eor",
  "17g": "17g_rate_dac_no_eor",
  "17h": "17h_rate_dac_eor",
};

const NO_BOX_GAP =
  "Line 17 has no box for the $17 rate on injection or utilization by equipment placed in service after July 4, 2025 (irs-8933-sche-face-2025::sec::face-part-i-2::b02); line 5 prints the rate.";

const PART_II_KEYS = [
  "4_tons_allowed_to_claimant",
  "5_credit_rate",
  "6_credit_allowed_to_claimant",
  "7_tons_not_allowed_to_claimant",
  "8_credit_retained_by_electing_taxpayer",
];

/* Part I: the electing taxpayer, the claimant, and the boxes of lines 12 to 17. */
function partICells(fact: CarbonOxideElectionFact, figures: ElectionFigures | undefined): Cells {
  const value = fact.value;
  const facility = figures?.facility;
  const site = value.path === "utilization" ? undefined : value.disposalSite;
  const box17 = figures?.box17;
  return {
    ...withPrefix(PART_I, {
      "1_electing_taxpayer_name": value.electingTaxpayer.name,
      "2_electing_taxpayer_tin": value.electingTaxpayer.tin,
      "3_electing_taxpayer_address": value.electingTaxpayer.address,
      "4_capture_facility_location": facility?.captureFacilityLocation,
      "5_capture_equipment_placed_in_service_date": usDate(facility?.placedInService),
      "6_industrial_facility_type": facility?.industrialFacilityType,
      "7a_capture_facility_irs_registration_number": facility?.registrationNumber,
      "7b_capture_facility_epa_eggrt_id": facility?.eggrtIds,
      "8_credit_claimant_name": value.creditClaimant.name,
      "9_credit_claimant_tin": value.creditClaimant.tin,
      "10_credit_claimant_address": value.creditClaimant.address,
      ...yesNo("11_claimant_not_subcontractor", value.claimantNotSubcontractor),
      [PATH_BOX[value.path]]: true,
      "13_disposal_site_location": site?.location,
      "14a_disposal_site_irs_registration_number": site?.registrationNumber,
      "14b_disposal_site_epa_eggrt_id": site?.eggrtIds,
      ...(figures?.box15 && { [BOX_KEYS[figures.box15]!]: true }),
      "16_elect_pre_2018_credit_rates": figures?.oldRatesElected,
    }),
    ...withPrefix(PART_I_PAGE_2, {
      ...(box17 && { [BOX_KEYS[box17]!]: true }),
      ...(figures?.rate !== undefined &&
        box17 === undefined &&
        gapCells([BOX_KEYS["17e"]!], unsupported(NO_BOX_GAP))),
    }),
  };
}

/* Part II lines 1 to 8. */
function partIICells(
  fact: CarbonOxideElectionFact,
  figures: ElectionFigures | { gap: string },
): Cells {
  const value = fact.value;
  const tons = { [PATH_TONS[value.path]]: tonsText(value.claimantTons) };
  if (!("rate" in figures) || figures.rate === undefined) {
    return withPrefix(PART_II, {
      ...tons,
      ...gapCells(PART_II_KEYS, unsupported(figures.gap ?? NO_BOX_GAP)),
    });
  }
  return withPrefix(PART_II, {
    ...tons,
    "4_tons_allowed_to_claimant": tonsText(figures.tonsAllowed),
    "5_credit_rate": rateText(figures.rate),
    "6_credit_allowed_to_claimant": figures.credit,
    "7_tons_not_allowed_to_claimant": tonsText(figures.tonsKept),
    "8_credit_retained_by_electing_taxpayer": figures.creditKept,
  });
}

function electionCopy(inputs: ResolverInputs, fact: CarbonOxideElectionFact): FormCopy {
  const figures = electionFigures(inputs, fact);
  const known = "facility" in figures ? figures : undefined;
  const header: Cells =
    fact.value.role === "received"
      ? {
          [HEADER_NAME]: fact.value.electingTaxpayer.name,
          [HEADER_ID]: fact.value.electingTaxpayer.tin,
        }
      : {};
  const missingLocation =
    fact.value.role === "made" &&
    known !== undefined &&
    !known.facility.captureFacilityLocation.trim();
  return {
    key: fact.key,
    cells: { ...header, ...partICells(fact, known), ...partIICells(fact, figures) },
    waiting: missingLocation,
  };
}

/* Every Schedule E, in the order the facts were recorded: the taxpayer's own and the received copies. */
export function scheduleECopies(inputs: ResolverInputs): FormCopy[] {
  return getCarbonOxideElectionFacts(inputs.facts).map((fact) => electionCopy(inputs, fact));
}
