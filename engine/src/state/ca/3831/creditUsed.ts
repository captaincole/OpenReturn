/*
 * FTB 3831 lines 1 to 4 from the filing info, and the credit the return
 * takes: code 244, one line in Schedule P (540) Section A2 ("Offset Tax in
 * Section: A2", ca-540-sched-p-inst-2025::sec::credit-table::b01). The form's
 * bindings, Schedule P (540), the Section A2 credits after it, Form 540 lines
 * 43 to 45 and Schedule S line 2 read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import type { Form3831FilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  passThroughTotal,
  priorYearCarryover,
  totalAvailable,
} from "./lines.js";
import { ownCreditLines, type OwnCreditLines } from "./ownCredit.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3831FilingInfo & Form3541FilingInfo & Form3807Info;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* The last Schedule P (540) Section A2 line the engine fills (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 8;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3831 = (info: BaseFilingInfo) => files(info, "form-3831");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3831 line 5a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3831 line 5a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_SMLLC = unsupported(
  "A Homeless Hiring Tax Credit from a disregarded single member LLC is limited to the regular tax with that LLC's income less the regular tax without it (ca-3831-form-2025::sec::f-limitations::b02), which needs the tax figured twice; the engine does not figure it.",
);
const PASSIVE_CREDIT = unsupported(
  "A Homeless Hiring Tax Credit from a passive activity is limited by FTB 3801-CR, which the engine does not take for code 244.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3831-form-2025::sec::credit-limitation::b01, ::line-5c::b01) can apply; the engine does not figure the limit across every business credit.",
);
const NO_SCHEDULE_P = unsupported(
  "The Homeless Hiring Tax Credit cannot reduce regular tax below tentative minimum tax (ca-3831-form-2025::sec::f-limitations::b02), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "FTB 3541's original and new credits and FTB 3807's LAMBRA credit fill Schedule P (540) Section A2 lines 6 to 8, so code 244 goes on line 9, which the engine does not fill.",
);

/* A case of the whole return the engine does not handle, else undefined. */
export function homelessHiringReturnGap(info: Form3831FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  const inputs = info.form3831;
  const rows = inputs?.passThroughRows ?? [];
  const smllcRow = rows.some((row) => row.throughDisregardedSmllc);
  if (inputs?.business?.throughDisregardedSmllc === true || smllcRow) return DISREGARDED_SMLLC;
  if (rows.some((row) => row.fromPassiveActivity)) return PASSIVE_CREDIT;
  return undefined;
}

/* Every stated pass-through credit, or undefined while one waits. */
export function passThroughCredits(info: Form3831FilingInfo): number[] | undefined {
  const credits = (info.form3831?.passThroughRows ?? []).map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? (credits as number[]) : undefined;
}

/* Question A, Worksheet 1, lines 1 to 4. `own` is undefined with no business of the taxpayer's own. */
export interface HomelessHiringLines {
  own?: OwnCreditLines;
  line2?: number;
  line3: number;
  line4: number;
}

/* Lines 1 to 4, or undefined while an answer waits. Line 2 is blank with no K-1 credit. */
export function homelessHiringLines(info: Form3831FilingInfo): HomelessHiringLines | undefined {
  const inputs = info.form3831;
  if (inputs === undefined) return undefined;
  if (inputs.businessStated && inputs.business === undefined) return undefined;
  const credits = passThroughCredits(info);
  if (credits === undefined || inputs.carryover === undefined) return undefined;
  const own = inputs.business === undefined ? undefined : ownCreditLines(inputs.business);
  const line2 = credits.length > 0 ? passThroughTotal(credits) : undefined;
  const line3 = priorYearCarryover(inputs.carryover);
  return { own, line2, line3, line4: totalAvailable(own?.line1, line2, line3) };
}

/*
 * Schedule P (540) Section A2 column (a) for code 244: line 4. 0 with no FTB
 * 3831 or a line 4 of 0. Above $5,000,000 of tax the business credit limit
 * can bind, and the engine does not figure it.
 */
export function homelessHiringCreditOffered(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (!files3831(info)) return 0;
  const form = info as Form3831FilingInfo;
  const lines = homelessHiringLines(form);
  if (lines === undefined) return undefined;
  if (lines.line4 <= 0) return 0;
  const gap = homelessHiringReturnGap(form);
  if (gap !== undefined) return gap;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return lines.line4;
}

/* 1 when the return offers this credit in Section A2, for the lines after it; a gap or a wait passes through. */
export function homelessHiringA2Count(read: ReadField, info: BaseFilingInfo) {
  const offered = homelessHiringCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  return offered > 0 ? 1 : 0;
}

/*
 * DECISION (2026-11-28, by the author, 3831-1): in Schedule P (540) Section
 * A2 the Homeless Hiring Tax Credit takes the line after FTB 3541's original
 * and new motion picture credits and FTB 3807's LAMBRA credit, and before
 * FTB 3554's New Employment Credit (234), FTB 3814's credit (238), FTB 3821's
 * (247), FTB 3820's (246), FTB 3808's (211), FTB 3548's (205), FTB 3547's
 * (204) and FTB 3540's credits.
 * - Schedule P (540) Section A2: "Follow the Credit Table Instructions to find
 *   out in which section to claim your credit. Then complete column (a)
 *   through column (d) for each credit in each section before going to the
 *   next section" (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01):
 *   no order inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). This credit carries over "for
 *   three years or until the credit is exhausted, whichever occurs first"
 *   (ca-3831-form-2025::sec::h-carryover::b01); code 234 for five years
 *   (A171), code 238 for seven (A172), codes 205 and 204 with no limit.
 * The film and LAMBRA credits keep their lines, as A171 kept them; among the
 * credits after them the shorter carryover goes first (A147, A151, A172), so
 * three years comes before five: one order for every return. It changes
 * dollars only when the tax over TMT cannot cover every Section A2 credit.
 */
export function homelessHiringScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const line = SECTION_A2_FILM_LINES[0] + filmA2 + (lambra > 0 ? 1 : 0);
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * Line 5a: Schedule P (540) column (b) of the code 244 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This amount
 * may be less than the amount on line 4 if your credit is limited by your tax
 * liability" (ca-3831-form-2025::sec::line-5a::b01). 0 with no FTB 3831 or no
 * credit offered. A gap passes through, so Form 540 never drops the credit
 * in silence. Undefined while it waits.
 */
export function homelessHiringCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const offered = homelessHiringCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = homelessHiringScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const homelessHiringCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => homelessHiringCreditUsed(read, info as Info);
