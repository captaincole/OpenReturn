/*
 * FTB 3554 lines 22 to 26 from the filing info, and the credit the return
 * takes: code 234, one line in Schedule P (540) Section A2 ("Offset Tax in
 * Section: A2", ca-540-sched-p-inst-2025::sec::credit-table::b02). The form's
 * bindings, Schedule P (540), FTB 3548, FTB 3547, Form 540 lines 43 to 45 and
 * Schedule S line 2 read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import { ownCreditLines, type OwnCreditLines } from "./creditLines.js";
import type { Form3554FilingInfo, NewEmploymentInputs } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  passThroughTotal,
  priorYearCarryover,
  totalAvailable,
} from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3554FilingInfo & Form3541FilingInfo & Form3807Info;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3554 = (info: BaseFilingInfo) => files(info, "form-3554");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3554 line 25a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3554 line 25a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3554-booklet-2025::sec::h-limitations::b01, ::all-other-qualified-taxpayers::b03) can apply; the engine does not figure the limit across every business credit.",
);
const NO_SCHEDULE_P = unsupported(
  "The New Employment Credit cannot reduce regular tax below tentative minimum tax (ca-3554-booklet-2025::sec::h-limitations::b02), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold four credits that come before code 234 (FTB 3541's original and new credits, FTB 3807's LAMBRA credit and FTB 3831's Homeless Hiring Tax Credit), so code 234 needs a continuation statement, which the engine does not write.",
);

/* A case of the whole return the engine does not handle, else undefined. */
export function newEmploymentReturnGap(info: Form3554FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/* Every stated pass-through credit, or undefined while one waits. */
export function passThroughCredits(info: Form3554FilingInfo): number[] | undefined {
  const credits = (info.form3554?.passThroughRows ?? []).map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? (credits as number[]) : undefined;
}

/* Items A to C, lines 1 to 24. `own` is undefined with no business of the taxpayer's own. */
export interface NewEmploymentLines {
  own?: OwnCreditLines;
  line22?: number;
  line23: number;
  line24: number | Unsupported;
}

/* Lines 1 to 24, or undefined while an answer waits. Line 22 is blank with no K-1 credit. */
export function newEmploymentLines(info: Form3554FilingInfo): NewEmploymentLines | undefined {
  const inputs = info.form3554;
  if (inputs === undefined) return undefined;
  if (inputs.businessStated && inputs.business === undefined) return undefined;
  const credits = passThroughCredits(info);
  if (credits === undefined || inputs.carryover === undefined) return undefined;
  const own = inputs.business === undefined ? undefined : ownCreditLines(inputs.business);
  const line22 = credits.length > 0 ? passThroughTotal(credits) : undefined;
  const line23 = priorYearCarryover(inputs.carryover);
  const line24 = own?.gap ?? totalAvailable(own?.line21, line22, line23);
  return { own, line22, line23, line24 };
}

/*
 * The part of line 24 that came through a disregarded single member LLC, in
 * whole dollars: line 21 when the business is one, the K-1 credits through
 * one, and line 23 when the carryover came from one.
 */
function llcPartOf(inputs: NewEmploymentInputs, lines: NewEmploymentLines): number {
  const own = inputs.business?.throughDisregardedSmllc === true ? (lines.own?.line21 ?? 0) : 0;
  const rows = inputs.passThroughRows.filter((row) => row.throughDisregardedSmllc);
  const passThrough = rows.length > 0 ? passThroughTotal(rows.map((row) => row.credit ?? 0)) : 0;
  const carryover = inputs.carryoverThroughSmllc === true ? lines.line23 : 0;
  return own + passThrough + carryover;
}

/*
 * The most of line 24 Schedule P (540) column (b) may take: "the usable credit
 * amount received from the disregarded entity is limited to the difference
 * between the taxpayer's regular tax figured with the income of the
 * disregarded entity, and the taxpayer's regular tax figured without"
 * (ca-3554-booklet-2025::sec::h-limitations::b01), "including any credit
 * carryover from prior years" (ca-rtc-2025::sec::s17039::g-2;
 * ../disregardedEntityCredit.ts). Line 24 with no credit through an LLC, 0
 * with no FTB 3554; undefined while a line or the tax on the LLC's income
 * waits; a gap.
 */
export function newEmploymentCreditCap(
  _read: ReadField,
  info: Form3554FilingInfo,
): number | Unsupported | undefined {
  const inputs = info.form3554;
  if (!files3554(info) || inputs === undefined) return 0;
  const lines = newEmploymentLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line24)) return lines.line24;
  return creditCapThroughLlc(lines.line24, llcPartOf(inputs, lines), inputs.llcTaxes);
}

/*
 * Schedule P (540) Section A2 column (a) for code 234: line 24. 0 with no FTB
 * 3554 or a line 24 of 0. Above $5,000,000 of tax the business credit limit
 * can bind, and the engine does not figure it.
 */
export function newEmploymentCreditOffered(
  read: ReadField,
  info: Form3554FilingInfo,
): number | Unsupported | undefined {
  if (!files3554(info)) return 0;
  const lines = newEmploymentLines(info);
  if (lines === undefined) return undefined;
  if (isGap(lines.line24)) return lines.line24;
  if (lines.line24 <= 0) return 0;
  const gap = newEmploymentReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = newEmploymentCreditCap(read, info);
  if (typeof cap !== "number") return cap;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return lines.line24;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section A2 the New
 * Employment Credit takes the line after FTB 3541's original and new motion
 * picture credits and FTB 3807's LAMBRA credit, and before FTB 3814's new
 * donated fresh fruits or vegetables credit (238), FTB 3548's disabled access
 * credit and FTB 3547's donated agricultural products transportation credit
 * (decision A171).
 * - Schedule P (540) Section A2: "Follow the Credit Table Instructions to find
 *   out in which section to claim your credit. Then complete column (a)
 *   through column (d) for each credit in each section before going to the
 *   next section" (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01):
 *   no order inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). This credit carries over "for
 *   five years" (ca-3554-booklet-2025::sec::j-carryover::b01); the disabled
 *   access and agricultural transportation credits carry over "until
 *   exhausted" (decisions A148, A150), the film (9 years) and LAMBRA (10 years)
 *   credits for a limited time, FTB 3814's credit for seven (decision A172).
 * The engine puts the limited carryovers first and the new one after those
 * already placed, as decision A151 placed FTB 3592; among the credits placed
 * after those, the shorter carryover goes first (5 years before FTB 3814's
 * 7), as decisions A147 and A151 put 6 years before 15: one order for every
 * return. It changes dollars only when the tax over TMT cannot cover every
 * Section A2 credit.
 */
export function newEmploymentScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  // FTB 3831's credit (244) comes before it (the DECISION in 3831/creditUsed.ts).
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const line = SECTION_A2_FILM_LINES[0] + filmA2 + (lambra > 0 ? 1 : 0) + homelessHiring;
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * Line 25a: Schedule P (540) column (b) of the code 234 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This amount
 * may be less than the amount on line 24 if your credit is limited by your tax
 * liability" (ca-3554-booklet-2025::sec::all-other-qualified-taxpayers::b02). 0
 * with no FTB 3554 or no credit offered. A gap passes through, so Form 540
 * never drops the credit in silence. Undefined while it waits.
 */
export function newEmploymentCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const offered = newEmploymentCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = newEmploymentScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const newEmploymentCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => newEmploymentCreditUsed(read, info as Info);
