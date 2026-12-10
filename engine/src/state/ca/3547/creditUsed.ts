/*
 * The donated agricultural products transportation credit the return takes:
 * code 204, one line in Schedule P (540) Section A2 ("Offset Tax in Section:
 * A2", ca-540-sched-p-inst-2025::sec::credit-table::b01). Schedule P (540),
 * FTB 3547 line 7a, Form 540 lines 43 to 45 and Schedule S line 2 read it
 * here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { disabledAccessCreditOffered } from "../3548/creditUsed.js";
import type { Form3548FilingInfo } from "../3548/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { meaA2Count } from "../3808/figures.js";
import { freshFruitA2Count } from "../3814/creditUsed.js";
import { highRoadA2Count } from "../3820/creditUsed.js";
import { cannabisEquityA2Count } from "../3821/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import type { Form3547FilingInfo } from "./filingInfo.js";
import { BUSINESS_CREDIT_LIMIT, line2, line3, line4, line5, line6 } from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3547FilingInfo &
  Form3541FilingInfo &
  Form3807Info &
  Form3548FilingInfo &
  Form3554FilingInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3547 = (info: BaseFilingInfo) => files(info, "form-3547");

const NONRESIDENT_RETURN = unsupported(
  "Line 7a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "Line 7a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3547-form-2025::sec::credit-limitation::b01, ::line-7c::b01) can apply; the engine does not figure the limit across every business credit.",
);
const NO_SCHEDULE_P = unsupported(
  "The credit cannot reduce regular tax below tentative minimum tax (ca-3547-form-2025::sec::d-definitions::b04), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before it (FTB 3541's original and new credits, FTB 3807's LAMBRA credit, FTB 3831's Homeless Hiring Tax Credit, FTB 3554's New Employment Credit, FTB 3814's, FTB 3821's, FTB 3820's and FTB 3808's credits and FTB 3548's disabled access credit), so code 204 needs a continuation statement, which the engine does not write.",
);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* A case of the whole return the engine does not handle, else undefined. */
export function agTransportReturnGap(info: Form3547FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/* Every stated pass-through credit, or undefined while one waits. */
export function passThroughCredits(info: Form3547FilingInfo): number[] | undefined {
  const credits = (info.agTransportPassThroughRows ?? []).map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? (credits as number[]) : undefined;
}

/* Lines 1 to 6 from the filing info; undefined while an amount waits. */
export interface AgTransportLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
  line6: number;
}

export function agTransportLines(info: Form3547FilingInfo): AgTransportLines | undefined {
  const line1 = info.agTransportCosts;
  const credits = passThroughCredits(info);
  const carryover = info.agTransportCarryover;
  if (line1 === undefined || credits === undefined || carryover === undefined) return undefined;
  const own = line2(line1);
  const passThrough = line3(credits);
  const current = line4(own, passThrough);
  const prior = line5(carryover);
  return {
    line1,
    line2: own,
    line3: passThrough,
    line4: current,
    line5: prior,
    line6: line6(current, prior),
  };
}

/*
 * The part of line 6 that came through a disregarded single member LLC, in
 * whole dollars: line 2 when the costs were paid through one, and line 5 when
 * the carryover came from one. "If a taxpayer owns an interest in a
 * disregarded business entity ... the credit amount received from the
 * disregarded entity that can be utilized is limited to the difference
 * between the taxpayer's regular tax figured with the income of the
 * disregarded entity, and the taxpayer's regular tax figured without"
 * (ca-3547-form-2025::sec::d-definitions::b03); "including any credit
 * carryover from prior years" (ca-rtc-2025::sec::s17039::g-2).
 */
const llcPartOf = (info: Form3547FilingInfo, lines: AgTransportLines): number =>
  (info.agTransportThroughSmllc === true ? lines.line2 : 0) +
  (info.agTransportCarryoverThroughSmllc === true ? lines.line5 : 0);

/*
 * The most of line 6 Schedule P (540) column (b) may take
 * (../disregardedEntityCredit.ts): line 6 with no credit through an LLC, 0
 * with no FTB 3547. Undefined while a line or the tax on the LLC's income
 * waits; a gap with more than one LLC.
 */
export function agTransportCreditCap(
  _read: ReadField,
  info: Form3547FilingInfo,
): number | Unsupported | undefined {
  if (!files3547(info)) return 0;
  const lines = agTransportLines(info);
  if (lines === undefined) return undefined;
  return creditCapThroughLlc(lines.line6, llcPartOf(info, lines), info.agTransportLlcTaxes);
}

/*
 * Schedule P (540) Section A2 column (a) for code 204: line 6. 0 with no FTB
 * 3547 or a line 6 of 0. Above $5,000,000 of tax the business credit limit can
 * bind, and the engine does not figure it. Undefined while the tax on the
 * income of an LLC the credit came through waits (agTransportCreditCap).
 */
export function agTransportCreditOffered(
  read: ReadField,
  info: Form3547FilingInfo,
): number | Unsupported | undefined {
  if (!files3547(info)) return 0;
  const lines = agTransportLines(info);
  if (lines === undefined) return undefined;
  if (lines.line6 <= 0) return 0;
  const gap = agTransportReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = agTransportCreditCap(read, info);
  if (typeof cap !== "number") return cap;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return lines.line6;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section A2 the
 * donated agricultural products transportation credit takes the line after
 * FTB 3541's original and new motion picture credits, FTB 3807's LAMBRA
 * credit and FTB 3548's disabled access credit (decision A148).
 * - Schedule P (540) Section A2: "Follow the Credit Table Instructions to find
 *   out in which section to claim your credit. Then complete column (a)
 *   through column (d) for each credit in each section before going to the
 *   next section" (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01):
 *   no order inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). This credit's carryover has no
 *   limit ("until exhausted", ca-3547-form-2025::sec::g-carryover::b01), and
 *   the film (9 years) and LAMBRA (10 years) carryovers are limited, so they go
 *   first.
 * The engine puts code 204 after them, the same order on every return. The
 * disabled access credit (205) also carries over with no limit ("until
 * exhausted", ca-3548-form-2025::sec::h-carryover::b01), so the carryover
 * rule does not order the two; the Credit Table prints code 205 before code
 * 204 (ca-540-sched-p-inst-2025::sec::credit-table::b01), and the engine
 * follows that order (decision A150). It changes dollars only when the tax
 * over TMT cannot cover every Section A2 credit; the credit not used then
 * carries over with no limit.
 */
export function agTransportScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  // FTB 3554's New Employment Credit (234) comes before it (the DECISION in 3554/creditUsed.ts).
  const newEmployment = newEmploymentCreditOffered(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  // FTB 3814's credit (238) comes before this one too (the DECISION in 3814/creditUsed.ts).
  const freshFruit = freshFruitA2Count(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  // FTB 3821's credit (247) comes before this one too (the DECISION in 3821/creditUsed.ts).
  const cannabisEquity = cannabisEquityA2Count(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  // FTB 3820's credit (246) too (the DECISION in 3820/creditUsed.ts).
  const highRoad = highRoadA2Count(read, info);
  if (typeof highRoad !== "number") return highRoad;
  // FTB 3808's MEA credit (211) too (the DECISION in 3808/creditUsed.ts).
  const mea = meaA2Count(read, info);
  if (typeof mea !== "number") return mea;
  const disabledAccess = disabledAccessCreditOffered(read, info);
  if (disabledAccess === undefined || isGap(disabledAccess)) return disabledAccess;
  // FTB 3831's credit (244) too (the DECISION in 3831/creditUsed.ts).
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const before =
    filmA2 +
    (lambra > 0 ? 1 : 0) +
    homelessHiring +
    (newEmployment > 0 ? 1 : 0) +
    freshFruit +
    cannabisEquity +
    highRoad +
    mea +
    (disabledAccess > 0 ? 1 : 0);
  const line = SECTION_A2_FILM_LINES[0] + before;
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * The credit taken: Schedule P (540) column (b) of the code 204 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01). 0 with no
 * FTB 3547 or no credit offered. A gap passes through, so Form 540 never drops
 * the credit in silence. Undefined while it waits.
 */
export function agTransportCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const offered = agTransportCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = agTransportScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const agTransportCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => agTransportCreditUsed(read, info as Info);
