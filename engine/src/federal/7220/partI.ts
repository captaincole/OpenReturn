/*
 * Part I of one facility's Form 7220 (irs-7220-face-2025::sec::face-part-i::b01,
 * ::b02), as cells keyed by the catalog field after "form-7220.". The line
 * instructions: irs-7220-inst-2025::sec::specific-instructions::b01 (line 1)
 * to ::line-10::b01. A Yes/No pair with no answer prints neither box.
 */

import type { PwaCreditForm, PwaFacilityFactValue } from "../../facts/index.js";
import { yesNo, type Cells } from "../3468/cells.js";
import { coordinate, LATITUDE_DIGITS, LONGITUDE_DIGITS, usDate } from "../3468/partI.js";
import type { FacilityPlan } from "./plan.js";

const PART_I = "0.part1.";

/* Line 6: one box for each form. */
const LINE_6_BOXES: Record<PwaCreditForm, string> = {
  "3468_part_iii": "6_form_3468_part_iii",
  "3468_part_v": "6_form_3468_part_v",
  "3468_part_vi": "6_form_3468_part_vi",
  "7205": "6_form_7205",
  "7210": "6_form_7210",
  "7211": "6_form_7211",
  "7213_part_ii": "6_form_7213_part_ii",
  "7218": "6_form_7218",
  "8835": "6_form_8835",
  "8908": "6_form_8908",
  "8911_schedule_a_part_ii": "6_form_8911_schedule_a_part_ii",
  "8933": "6_form_8933",
};

/* Line 2a has two widgets; a description longer than the first goes on, at a space, in the second. */
const LINE_2A_WIDTH = 60;

export function descriptionLines(description: string | undefined): Cells {
  if (description === undefined || description.length <= LINE_2A_WIDTH) {
    return { "2a_facility_description": description };
  }
  const space = description.lastIndexOf(" ", LINE_2A_WIDTH);
  const cut = space > 0 ? space : LINE_2A_WIDTH;
  return {
    "2a_facility_description": description.slice(0, cut),
    "2a_facility_description_cont": description.slice(cut).trim(),
  };
}

/* The keys of Part I, prefixed with the page and the part. */
export const inPartI = (lines: Cells): Cells =>
  Object.fromEntries(
    Object.entries(lines)
      .filter(([, value]) => value !== undefined)
      .map(([line, value]) => [`${PART_I}${line}`, value]),
  );

/* Lines 1 to 4. */
function identityLines(value: Partial<PwaFacilityFactValue>): Cells {
  const coordinates = value.coordinates;
  return {
    "1_irs_registration_number": value.registrationNumber,
    ...descriptionLines(value.description),
    "2b_facility_address": value.address,
    ...(coordinates && coordinate("2c_latitude", coordinates.latitude, LATITUDE_DIGITS)),
    ...(coordinates && coordinate("2c_longitude", coordinates.longitude, LONGITUDE_DIGITS)),
    "3_date_construction_began": value.constructionBegan && usDate(value.constructionBegan),
    "4_date_placed_in_service": value.placedInService && usDate(value.placedInService),
  };
}

/* Line 9: Yes, No or Not applicable. */
function line9(plan: FacilityPlan): Cells {
  if (plan.line9 === undefined) return {};
  return { [`9_good_faith_effort_exception_${plan.line9}`]: true };
}

/* Part I of one facility. Line 5 No skips lines 6 and 9 (irs-7220-inst-2025::sec::line-5::b01). */
export function partICells(value: Partial<PwaFacilityFactValue>, plan: FacilityPlan): Cells {
  const line6 =
    plan.placedThisYear === true && value.claimedOn !== undefined
      ? { [LINE_6_BOXES[value.claimedOn]]: true }
      : {};
  return inPartI({
    ...identityLines(value),
    ...yesNo("5_placed_in_service_this_year", plan.placedThisYear),
    ...line6,
    ...yesNo("7_qualifying_pla", value.projectLaborAgreement),
    ...yesNo("8_wage_correction_payments", plan.line8),
    ...line9(plan),
    ...yesNo("10_alterations_or_repairs", value.alterationsOrRepairs),
  });
}
