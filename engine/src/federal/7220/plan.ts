/*
 * Which parts one facility's Form 7220 completes, from its Part I answers
 * (irs-7220-face-2025::sec::face-part-i::b01, ::b02; the line instructions
 * irs-7220-inst-2025::sec::line-5::b01 to ::part-ii::b01), and whether an
 * answer it needs is missing. A missing answer leaves its lines blank, and the
 * resolver lists the facility fact (resolveInfo.ts).
 */

import type { PwaCreditForm, PwaFacilityFactValue } from "../../facts/index.js";
import { isUnsupported } from "../../lineAmount.js";
import { unsupported, type Unsupported } from "../../types.js";
import { FIRST_DAY_2025, FIRST_DAY_2026 } from "../3468/lines.js";
import { apprenticeRow, correctionRow, goodFaithRow, wageRow, type PlaRelief } from "./parts.js";
import { columnTotal, type TableRow } from "./table.js";

/*
 * Line 5: "Don't complete Part III if you're claiming increased amounts ... on
 * Form 8908 or Form 7213, Part II"; line 9: "Check 'Not applicable' only if
 * ... Form 8908 or Form 7213, Part II" (irs-7220-inst-2025::sec::line-5::b01,
 * ::line-9::b01).
 */
const NO_APPRENTICESHIP: readonly PwaCreditForm[] = ["8908", "7213_part_ii"];

/*
 * DECISION (2026-12-16, by the author, 7220-2): for these four incentives a
 * facility placed in service in an earlier year completes neither Part II nor
 * Part IV, whatever lines 8 and 10 say.
 * - The form: line 10 "Yes. Complete Part II", line 8 "Yes. Complete Part IV"
 *   (irs-7220-face-2025::sec::face-part-i::b02).
 * - The instructions: "Don't complete Parts II and IV for the section 30C ...
 *   45L ... 179D ... and the section 48C ... credit if the facility was not
 *   placed in service during the tax year" (irs-7220-inst-2025::sec::part-ii::b01).
 * The note is the narrower rule, and it matches the law it rests on: these
 * four "require that laborers and mechanics be paid ... during the
 * construction ... There are no prevailing wage requirements for alteration
 * or repair" (irs-7220-inst-2025::sec::prevailing-wage-requirements::b02).
 * Schedule A (Form 8911), Form 8908, Form 7205 and Form 3468 Part III. A
 * correction row that states penalty workers for such a facility is reported
 * nowhere, so it is a gap (STRANDED_PENALTY), never $0.
 */
const NO_ALTERATION_REQUIREMENT: readonly PwaCreditForm[] = [
  "8911_schedule_a_part_ii",
  "8908",
  "7205",
  "3468_part_iii",
];

export type Line9 = "yes" | "no" | "not_applicable";

export interface FacilityPlan {
  /* Line 5; undefined without a date on line 4. */
  placedThisYear: boolean | undefined;
  /* Line 8; undefined while Part IV's rows are not stated. */
  line8: boolean | undefined;
  /* Line 9; undefined when skipped (line 5 No) or while Part V's rows are not stated. */
  line9: Line9 | undefined;
  partII: boolean;
  partIII: boolean;
  partIV: boolean;
  partV: boolean;
  /* Line 7 and the penalties (parts.ts, DECISION 7220-3); undefined while an answer is missing. */
  pla: PlaRelief | undefined;
  /* Part IV is not completed (7220-2), but its rows state a penalty: a gap. */
  strandedPenalty: boolean;
  /* An answer a printed line needs is missing. */
  waiting: boolean;
}

/*
 * DECISION (2026-12-16, by the author, 7220-4): line 5 follows from line 4.
 * The form asks "Did you place the facility/project in service during the
 * current tax year?" (irs-7220-face-2025::sec::face-part-i::b01) next to
 * line 4, "Enter the date the facility was originally placed in service"
 * (irs-7220-inst-2025::sec::line-4::b01). No text says to answer it any other
 * way, so a second answer could only disagree with the date.
 */
export const placedIn2025 = (date: string): boolean =>
  date >= FIRST_DAY_2025 && date < FIRST_DAY_2026;

/* Line 9, asked only for a facility placed in service this year ("No. Skip lines 6 and 9"). */
function line9Of(
  value: Partial<PwaFacilityFactValue>,
  placed: boolean | undefined,
): Line9 | undefined {
  if (placed !== true) return undefined;
  if (value.claimedOn !== undefined && NO_APPRENTICESHIP.includes(value.claimedOn))
    return "not_applicable";
  const requests = value.goodFaithRequests;
  if (requests === undefined) return undefined;
  return requests.length > 0 ? "yes" : "no";
}

/* The answers the facility's form reads; a missing one makes it wait. */
function missingAnswer(value: Partial<PwaFacilityFactValue>, plan: Omit<FacilityPlan, "waiting">) {
  const asksLine9 = plan.placedThisYear === true && plan.line9 !== "not_applicable";
  return (
    typeof value.description !== "string" ||
    typeof value.constructionBegan !== "string" ||
    plan.placedThisYear === undefined ||
    value.claimedOn === undefined ||
    typeof value.projectLaborAgreement !== "boolean" ||
    typeof value.alterationsOrRepairs !== "boolean" ||
    plan.line8 === undefined ||
    (value.projectLaborAgreement === true && plan.pla === undefined) ||
    (asksLine9 && plan.line9 === undefined) ||
    (plan.partII && value.wages === undefined) ||
    (plan.partIII && !apprenticesAnswered(value))
  );
}

/* Part III's rows, each with column (h) answered (0 when the requirements were met). */
const apprenticesAnswered = (value: Partial<PwaFacilityFactValue>): boolean =>
  value.apprentices !== undefined &&
  value.apprentices.every((row) => typeof row.hoursShort === "number");

function plaOf(
  value: Partial<PwaFacilityFactValue>,
  line8: boolean | undefined,
): PlaRelief | undefined {
  if (value.projectLaborAgreement === undefined) return undefined;
  if (!value.projectLaborAgreement) return "none";
  if (line8 === undefined) return undefined;
  if (!line8) return "relieved";
  const inTime = value.correctionsPaidByClaimDate;
  if (inTime === undefined) return undefined;
  return inTime ? "relieved" : "late";
}

export function facilityPlan(value: Partial<PwaFacilityFactValue>): FacilityPlan {
  const placed =
    typeof value.placedInService === "string" ? placedIn2025(value.placedInService) : undefined;
  const noAlteration =
    placed === false &&
    value.claimedOn !== undefined &&
    NO_ALTERATION_REQUIREMENT.includes(value.claimedOn);
  const noApprenticeship =
    value.claimedOn !== undefined && NO_APPRENTICESHIP.includes(value.claimedOn);
  const line8 = value.corrections === undefined ? undefined : value.corrections.length > 0;
  const line9 = line9Of(value, placed);
  const parts = {
    placedThisYear: placed,
    line8,
    line9,
    // Line 5 Yes: "complete Parts II and III"; line 10 Yes: "Complete Part II"; not for noAlteration (7220-2).
    partII: !noAlteration && (placed === true || value.alterationsOrRepairs === true),
    partIII: placed === true && !noApprenticeship,
    partIV: !noAlteration && line8 === true,
    partV: line9 === "yes",
    pla: plaOf(value, line8),
    strandedPenalty:
      noAlteration && (value.corrections ?? []).some((row) => (row.workersWithPenalty ?? 0) > 0),
  };
  return { ...parts, waiting: missingAnswer(value, parts) };
}

/* The printed rows of each part the facility completes; an empty list for a part it does not. */
export function facilityRows(value: Partial<PwaFacilityFactValue>, plan: FacilityPlan) {
  return {
    partII: plan.partII ? (value.wages ?? []).map(wageRow) : [],
    partIII: plan.partIII
      ? (value.apprentices ?? []).map((row) => apprenticeRow(row, plan.pla))
      : [],
    partIV: plan.partIV ? (value.corrections ?? []).map((row) => correctionRow(row, plan.pla)) : [],
    partV: plan.partV ? (value.goodFaithRequests ?? []).map(goodFaithRow) : [],
  } satisfies Record<string, TableRow[]>;
}

/*
 * A Part IV penalty that the facility states, on a form that does not complete
 * Part IV (DECISION 7220-2): it is reported nowhere, so it is a gap, not $0.
 */
export const STRANDED_PENALTY =
  "Part IV is not completed for a section 30C, 45L, 179D or 48C facility placed in service in an earlier year (irs-7220-inst-2025::sec::part-ii::b01), yet its correction rows state workers with a $5,000 penalty; the engine does not drop a stated penalty.";

/*
 * The two penalties of one facility, as Form 4255 takes them: Part IV column
 * (f) and Part III column (i), line 18 (irs-7220-inst-2025::sec::column-a-3::b02,
 * ::column-a-2::b02); 0 for a part the facility does not complete. "waiting"
 * while an answer that decides them is missing: the date (Part III), the form
 * (Parts II and IV, and the Form 4255 line), lines 7 and 8 and Part III's rows
 * with their column (h).
 * A gap in either total is the facility's gap.
 */
export function facilityPenalties(
  value: Partial<PwaFacilityFactValue>,
): { prevailingWage: number; apprenticeship: number } | "waiting" | Unsupported {
  const plan = facilityPlan(value);
  const waits =
    plan.placedThisYear === undefined ||
    value.claimedOn === undefined ||
    plan.line8 === undefined ||
    plan.pla === undefined ||
    (plan.partIII && !apprenticesAnswered(value));
  if (waits) return "waiting";
  if (plan.strandedPenalty) return unsupported(STRANDED_PENALTY);
  const rows = facilityRows(value, plan);
  const prevailingWage = columnTotal(rows.partIV, "f") ?? 0;
  const apprenticeship = columnTotal(rows.partIII, "i") ?? 0;
  if (isUnsupported(prevailingWage)) return prevailingWage;
  if (isUnsupported(apprenticeship)) return apprenticeship;
  return { prevailingWage: prevailingWage as number, apprenticeship: apprenticeship as number };
}
