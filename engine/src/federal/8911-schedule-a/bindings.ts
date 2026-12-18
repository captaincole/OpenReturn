/*
 * MANUAL EDIT: written by hand. Schedule A (Form 8911), one copy for each item
 * of refueling property (properties.ts; the copies entry in federal/index.ts).
 * Every field reads the copy being printed: Part I from the property fact
 * (details.ts), Parts II and III from its lines (lines.ts). Form 8911 adds the
 * lines 16 and 21 of every copy (federal/8911/credit.ts). A field the copy
 * does not reach ("skip", "stop here") is blank.
 */

import { defineForm } from "../../defineForm.js";
import type { RefuelingPropertyFactValue } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { SSN } from "../../values.js";
import { namesOnReturn } from "../returnNames.js";
import {
  coordinateBoxes,
  formDate,
  LATITUDE_DEGREE_BOXES,
  LONGITUDE_DEGREE_BOXES,
  type CoordinateBoxes,
} from "./details.js";
import type { Form8911ScheduleAFilingInfo, RefuelingScheduleA } from "./filingInfo.js";
import type { ScheduleALines } from "./lines.js";
import { isThirdPartyOwned, SELLER_EXCEPTION_GAP } from "./properties.js";
import type { Form8911ScheduleA } from "./types.js";

type Info = Form8911ScheduleAFilingInfo;

const copyOf = (info: Info): RefuelingScheduleA | undefined =>
  info.refuelingSchedulesA?.[info.form8911ScheduleACopyIndex ?? 0];

const detail =
  <T>(pick: (property: RefuelingPropertyFactValue) => T) =>
  (_: unknown, info: Info): T | undefined => {
    const sheet = copyOf(info);
    return sheet === undefined ? undefined : pick(sheet.property);
  };

const line =
  <T>(pick: (lines: ScheduleALines, sheet: RefuelingScheduleA) => T) =>
  (_: unknown, info: Info): T | undefined => {
    const sheet = copyOf(info);
    return sheet === undefined ? undefined : pick(sheet.lines, sheet);
  };

const sellerGap = (sheet: RefuelingScheduleA): Unsupported | undefined =>
  isThirdPartyOwned(sheet.property) ? unsupported(SELLER_EXCEPTION_GAP(sheet.factKey)) : undefined;

const section179GapOf = (sheet: RefuelingScheduleA): Unsupported | undefined =>
  sheet.section179Gap !== undefined ? unsupported(sheet.section179Gap) : undefined;

/* Form 7220 declined or for another form: lines 14 and 16 hold the increased rate (form7220.ts). */
const pwaGapOf = (sheet: RefuelingScheduleA): Unsupported | undefined =>
  sheet.pwaGap !== undefined ? unsupported(sheet.pwaGap) : undefined;

const coordinate = (
  side: "latitude" | "longitude",
  degreeBoxes: number,
  part: keyof CoordinateBoxes,
) => detail((property) => coordinateBoxes(property[side], degreeBoxes)?.[part]);

/* A Yes/No pair: each box checked only on its answer; both blank where the form skips the question. */
const answer = (value: boolean | undefined, box: boolean): boolean | undefined =>
  value === undefined ? undefined : value === box;

/* Every field of one copy; the tests read a later copy through it. */
export const scheduleABindings = {
  "0.header.taxpayer_name": (_, info) => (copyOf(info) ? namesOnReturn(info) : undefined),
  // A joint return shows the SSN listed first on Form 1040, the taxpayer's.
  "0.header.identifying_number": (_, info) => (copyOf(info) ? info.taxpayerSSN : undefined),

  /* Part I (irs-8911-scha-face-2025::sec::face-part-i::b01). Line 1 only with an election (specific-instructions-for-schedule-a::b01). */
  "0.line.1_irs_registration_number": detail((property) => property.registrationNumber),
  "0.line.2a_property_description": detail((property) => property.description),
  // Line 2b: "If different than filer".
  "0.line.2b_i_owner_name": detail((property) => property.ownerName),
  "0.line.2b_ii_owner_tin": detail((property) => property.ownerTin),
  "0.line.3a_property_address": detail((property) => property.address),
  "0.line.3b_i_latitude_sign": coordinate("latitude", LATITUDE_DEGREE_BOXES, "sign"),
  "0.line.3b_i_latitude_degrees": coordinate("latitude", LATITUDE_DEGREE_BOXES, "degrees"),
  "0.line.3b_i_latitude_decimal": coordinate("latitude", LATITUDE_DEGREE_BOXES, "decimal"),
  "0.line.3b_ii_longitude_sign": coordinate("longitude", LONGITUDE_DEGREE_BOXES, "sign"),
  "0.line.3b_ii_longitude_degrees": coordinate("longitude", LONGITUDE_DEGREE_BOXES, "degrees"),
  "0.line.3b_ii_longitude_decimal": coordinate("longitude", LONGITUDE_DEGREE_BOXES, "decimal"),
  // Lines 4 and 5 (line-4::b01, line-5::b01).
  "0.line.4_date_construction_began": detail((property) =>
    formDate(property.constructionBeganDate),
  ),
  "0.line.5_date_placed_in_service": detail((property) => formDate(property.placedInServiceDate)),
  // Line 6a (line-6::b01): a property outside an eligible tract files no Schedule A (properties.ts).
  "0.line.6a_eligible_census_tract_yes": detail((property) => property.eligibleCensusTract),
  "0.line.6a_eligible_census_tract_no": detail((property) => !property.eligibleCensusTract),
  "0.line.6b_census_tract_geoid": detail((property) => property.censusTractGeoid),
  // Line 7: "If there is no applicable certification and/or permit number, do not fill out this line" (line-7::b01).
  "0.line.7_certification_permit_number": detail((property) => property.permitNumber),

  // Part II (face-part-ii::b01). Line 9 prints the number; the form prints the "%".
  "0.line.8_refueling_property_cost": line((lines) => lines.line8),
  "0.line.9_business_use_percentage": line((lines) => String(lines.line9)),
  "0.line.10_business_use_cost": line((lines) => lines.line10),
  "0.line.11_section_179_deduction": line((lines, sheet) => section179GapOf(sheet) ?? lines.line11),
  "0.line.12_cost_less_section_179": line((lines, sheet) => section179GapOf(sheet) ?? lines.line12),
  "0.line.13_prevailing_wage_yes": line((lines) => answer(lines.line13, true)),
  "0.line.13_prevailing_wage_no": line((lines) => answer(lines.line13, false)),
  "0.line.14_tentative_business_credit": line(
    (lines, sheet) => sellerGap(sheet) ?? section179GapOf(sheet) ?? pwaGapOf(sheet) ?? lines.line14,
  ),
  "0.line.16_business_use_credit": line(
    (lines, sheet) => sellerGap(sheet) ?? section179GapOf(sheet) ?? pwaGapOf(sheet) ?? lines.line16,
  ),

  // Part III (face-part-iii::b01).
  "0.line.17_main_home_yes": line((lines) => answer(lines.line17, true)),
  "0.line.17_main_home_no": line((lines) => answer(lines.line17, false)),
  "0.line.18_personal_use_cost": line((lines) => lines.line18),
  "0.line.19_tentative_personal_credit": line((lines, sheet) =>
    lines.line19 === undefined ? undefined : (sellerGap(sheet) ?? lines.line19),
  ),
  "0.line.21_personal_use_credit": line((lines, sheet) =>
    lines.line21 === undefined ? undefined : (sellerGap(sheet) ?? lines.line21),
  ),
} satisfies Record<keyof Form8911ScheduleA, (form: unknown, info: Info) => unknown>;

export function register(): void {
  defineForm<Form8911ScheduleA, Info>("form-8911-schedule-a", {
    bindings: scheduleABindings,

    // The SSN widget (text, maxLength 11) keeps the dashes.
    formatters: {
      "0.header.identifying_number": (value) =>
        SSN.format(value as Parameters<typeof SSN.format>[0]),
    },

    filesOnlyWith: "form-8911",
  });
}
