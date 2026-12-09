/*
 * Schedule R (California), Apportionment and Allocation of Income, for an
 * individual. Written by hand from ca-100-sched-r-inst-2025 (no answer key:
 * QUESTIONS.md). "Individuals complete only Schedules R-1, R-2, and lines 17,
 * 18a, and 18b on Schedule R" (::b-individuals::b01): those parts have rules
 * here and in scheduleR1.ts and scheduleR2.ts. Every other field is a
 * corporation's or a partnership's, and the engine files neither return:
 * blank on an individual's schedule (NOT_FOR_AN_INDIVIDUAL).
 */

import { defineForm, type FormSpec } from "../../../defineForm.js";
import { namesOnCaliforniaReturn } from "../../../federal/returnNames.js";
import { unsupported } from "../../../types.js";
import { withRdpPartnerGaps } from "../schedule-rdp/rdpFiling.js";
import catalog from "./catalog.json";
import type { ScheduleRCaFilingInfo } from "./filingInfo.js";
import { percentBoxes } from "./lines.js";
import { businessOf, SCHEDULE_R1, type Bindings } from "./scheduleR1.js";
import { SCHEDULE_R2 } from "./scheduleR2.js";
import type { ScheduleRCa } from "./types.js";

type Spec = FormSpec<ScheduleRCa, ScheduleRCaFilingInfo>;

const FORM_PREFIX = "schedule-r-ca.";

/* Line 18a: the percentage from Schedule R-1, Part A line 2 or Part B line 5, or the factor's gap. */
const line18a = (part: "whole" | "decimals") => (_: unknown, info: ScheduleRCaFilingInfo) => {
  const apportionment = businessOf(info)?.figures?.apportionment;
  if (apportionment === undefined) return undefined;
  if (apportionment.kind === "gap") return unsupported(apportionment.reason);
  return percentBoxes(apportionment.percent)[part];
};

/*
 * "Name(s) as shown on your California tax return – Enter the individual or
 * business name"; "For an individual, enter the social security number"
 * (::schedules-r-and-r-1-through-r-6-entity-name-and-identification-number-fields::b01).
 */
const name = (_: unknown, info: ScheduleRCaFilingInfo) => namesOnCaliforniaReturn(info);
const ssn = (_: unknown, info: ScheduleRCaFilingInfo) => info.taxpayerSSN;

const OWN = {
  "0.header.name": name,
  "0.header.taxpayer_id_number": ssn,
  "1.header.name": name,
  "1.header.taxpayer_id_number": ssn,
  "2.header.taxpayer_name": name,
  "2.header.taxpayer_id": ssn,
  // Line 17: "the total income from the trade or business after any adjustment for federal and state differences" (::b-individuals::b01).
  "0.line.17_business_income_for_apportionment": (_: unknown, info: ScheduleRCaFilingInfo) =>
    businessOf(info)?.figures?.businessIncome,
  "0.line.18a_apportionment_percentage_whole": line18a("whole"),
  "0.line.18a_apportionment_percentage_decimal": line18a("decimals"),
  // Line 18b: "Multiply line 17 by line 18a" (the form); the gap of line 18a carries.
  "0.line.18b_business_income_apportioned_ca": (_: unknown, info: ScheduleRCaFilingInfo) => {
    const figures = businessOf(info)?.figures;
    if (figures?.apportionment.kind === "gap") return unsupported(figures.apportionment.reason);
    return figures?.apportioned;
  },
  ...SCHEDULE_R1,
  ...SCHEDULE_R2,
} as Bindings;

/*
 * The fields an individual leaves blank, by group. Side 1 lines 1a to 16 and
 * 19a to 27, Side 2 and Schedules R-3 to R-6: "Individuals complete only
 * Schedules R-1, R-2, and lines 17, 18a, and 18b on Schedule R"; nonbusiness
 * income "should be sourced using the normal sourcing rules that apply to
 * individuals ... and reported on the appropriate line of Schedule CA"
 * (::b-individuals::b01). Schedule R-7 is a corporations' group return
 * election (::o-combined-report::b01, ::p-group-return-election). The fiscal
 * year dates: an individual's return is for calendar year 2025.
 */
const NOT_FOR_AN_INDIVIDUAL = [
  "0.header.fiscal_year_",
  "0.line.",
  "1.line.",
  "3.r3.",
  "3.r4.",
  "4.r5.",
  "4.r6.",
  "5.",
  "6.",
];

function specOf(): Pick<Spec, "bindings"> {
  const own = OWN as Record<string, unknown>;
  const bindings: Record<string, unknown> = {};
  for (const { fieldId } of catalog.fields) {
    const field = fieldId.slice(FORM_PREFIX.length);
    if (field in own) bindings[field] = own[field];
    else if (NOT_FOR_AN_INDIVIDUAL.some((prefix) => field.startsWith(prefix))) {
      bindings[field] = () => undefined;
    } else throw new Error(`Schedule R (California) ${field} has no rule.`);
  }
  return { bindings: withRdpPartnerGaps("schedule-r-ca", bindings) as Spec["bindings"] };
}

export function register(): void {
  defineForm<ScheduleRCa, ScheduleRCaFilingInfo>("schedule-r-ca", specOf());
}
