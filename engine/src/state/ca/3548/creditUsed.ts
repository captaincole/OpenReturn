/*
 * FTB 3548's lines 1 to 8 from the filing info, and the credit the return
 * takes: code 205, one line in Schedule P (540) Section A2 ("Offset Tax in
 * Section: A2", ca-540-sched-p-inst-2025::sec::credit-table::b01). The form's
 * bindings, Schedule P (540), Form 540 lines 43 to 45 and Schedule S line 2
 * read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { meaA2Count } from "../3808/figures.js";
import { freshFruitA2Count } from "../3814/creditUsed.js";
import { highRoadA2Count } from "../3820/creditUsed.js";
import { cannabisEquityA2Count } from "../3821/creditUsed.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import type { Form3548FilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  CREDIT_LIMIT,
  line5Of,
  line6Of,
  line7Of,
  line8Of,
} from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
type Info = Form3548FilingInfo & Form3541FilingInfo & Form3807Info & Form3554FilingInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_FILLED_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3548 = (info: BaseFilingInfo) => files(info, "form-3548");

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

const NONRESIDENT_RETURN = unsupported(
  "FTB 3548 line 9a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3548 line 9a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const LLC_PART_OF_LINE_6 = unsupported(
  "This year's disabled access credit comes partly through a disregarded single member LLC and partly from elsewhere, and line 6 cuts the total to $125; the LLC's part is limited to the tax on its income (ca-3548-form-2025::sec::f-limitations::b02), and no text says which part the $125 limit cuts, so the engine cannot tell the LLC's part of line 6.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3548-form-2025::sec::credit-limitation::b01, ::line-9c::b01) can apply to the disabled access credit; the engine does not figure them.",
);
const NO_SCHEDULE_P = unsupported(
  "The disabled access credit cannot reduce regular tax below tentative minimum tax (ca-3548-form-2025::sec::f-limitations::b03), which Schedule P (540) Section A2 figures (ca-540-sched-p-inst-2025::sec::credit-table::b01); the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (::b-who-must-file::b01).",
);
const NO_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before it (the motion picture, LAMBRA, FTB 3831, New Employment, FTB 3814, FTB 3821, FTB 3820 and FTB 3808 credits), so the disabled access credit needs a continuation statement, which the engine does not write.",
);

/* Lines 1 to 8; lines 1 to 4 are undefined with no expenditures of the taxpayer's own business. */
export interface DisabledAccessLines {
  line1?: number;
  line3?: number;
  line4?: number;
  line5?: number;
  line6: number;
  line7: number;
  line8: number;
}

/* Every stated pass-through credit, or undefined while one waits. */
export function passThroughCredits(info: Form3548FilingInfo): number[] | undefined {
  const credits = (info.form3548?.passThroughRows ?? []).map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? (credits as number[]) : undefined;
}

/*
 * Lines 1 to 8, the gap of lines 1 to 4, or undefined while an answer waits.
 * Line 5 is blank with no K-1 credit.
 */
export function disabledAccessLines(
  info: Form3548FilingInfo,
): DisabledAccessLines | Unsupported | undefined {
  const form = info.form3548;
  if (form === undefined) return undefined;
  if (form.gap !== undefined) return unsupported(form.gap);
  if (form.hasOwnExpenditures && form.own === undefined) return undefined;
  const credits = passThroughCredits(info);
  if (credits === undefined || form.carryover === undefined) return undefined;
  const line5 = credits.length > 0 ? line5Of(credits) : undefined;
  const line6 = line6Of(form.own?.line4, line5);
  const line7 = line7Of(form.carryover);
  return { ...form.own, line5, line6, line7, line8: line8Of(line6, line7) };
}

/* A case of the whole return Schedule P (540) cannot figure for this credit, else undefined. */
export function disabledAccessReturnGap(info: Form3548FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/*
 * The part of line 6 that came through a disregarded single member LLC: line
 * 4 when the taxpayer's own business is one, and the K-1 credits through one.
 * All of line 6, or none of it, when the year's credit comes from one side
 * only; a gap when it comes from both and line 6 cut the total to $125.
 */
function llcPartOfLine6(
  form: NonNullable<Form3548FilingInfo["form3548"]>,
  lines: DisabledAccessLines,
): number | Unsupported {
  const ownLlc = form.ownThroughSmllc && form.hasOwnExpenditures ? (lines.line4 ?? 0) : 0;
  const rows = form.passThroughRows.filter((row) => row.throughDisregardedSmllc);
  const llc = ownLlc + roundDollars(sum(...rows.map((row) => row.credit ?? 0)));
  const total = sum(lines.line4, lines.line5);
  if (llc <= 0 || llc >= total) return llc <= 0 ? 0 : lines.line6;
  return total > CREDIT_LIMIT ? LLC_PART_OF_LINE_6 : llc;
}

/*
 * The most of line 8 Schedule P (540) column (b) may take: the LLC's part of
 * line 6 and, when the carryover came from one, line 7 are limited to the tax
 * on the LLC's income ("the credit amount received from the disregarded
 * entity that can be utilized is limited to the difference between the
 * taxpayer's regular tax figured with the income of the disregarded entity,
 * and the taxpayer's regular tax figured without",
 * ca-3548-form-2025::sec::f-limitations::b02; "including any credit carryover
 * from prior years", ca-rtc-2025::sec::s17039::g-2; ../disregardedEntityCredit.ts).
 * Line 8 with no credit through an LLC, 0 with no FTB 3548; undefined while a
 * line or the tax on the LLC's income waits; a gap the lines or the LLCs have.
 */
export function disabledAccessCreditCap(
  _read: ReadField,
  info: Form3548FilingInfo,
): number | Unsupported | undefined {
  const form = info.form3548;
  if (!files3548(info) || form === undefined) return 0;
  const lines = disabledAccessLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  const current = llcPartOfLine6(form, lines);
  if (isGap(current)) return current;
  const carryover = form.carryoverThroughSmllc === true ? lines.line7 : 0;
  return creditCapThroughLlc(lines.line8, current + carryover, form.llcTaxes);
}
/*
 * Schedule P (540) Section A2 column (a) for code 205: line 8, the credit
 * available. 0 with no FTB 3548. Above $5,000,000 of tax the business credit
 * limit can bind, and the engine does not figure it.
 */
export function disabledAccessCreditOffered(
  read: ReadField,
  info: Form3548FilingInfo,
): number | Unsupported | undefined {
  if (!files3548(info)) return 0;
  const lines = disabledAccessLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line8 <= 0) return 0;
  const gap = disabledAccessReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = disabledAccessCreditCap(read, info);
  if (typeof cap !== "number") return cap;
  const line35 = numberOrBlank(read(FORM_540_LINE_35));
  if (line35 === undefined) return undefined;
  if (line35 > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return lines.line8;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section A2 the
 * disabled access credit takes the line after FTB 3541's motion picture
 * credits and FTB 3807's LAMBRA credit, and before FTB 3547's donated
 * agricultural products transportation credit (decision A150).
 * - Schedule P (540) Section A2: "Follow the Credit Table Instructions to find
 *   out in which section to claim your credit. Then complete column (a)
 *   through column (d) for each credit in each section before going to the
 *   next section" (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01):
 *   no order inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). The disabled access credit
 *   carries over "until exhausted" (ca-3548-form-2025::sec::h-carryover::b01);
 *   the LAMBRA carryover is limited to 10 years and the film credits to 9.
 * The engine applies that rule in Section A2 too, so the credits with no
 * limit on their carryover go last, the same order on every return. FTB
 * 3547's credit (204) also carries over "until exhausted"
 * (ca-3547-form-2025::sec::g-carryover::b01), so that rule does not order the
 * two; the Credit Table prints code 205 before code 204
 * (ca-540-sched-p-inst-2025::sec::credit-table::b01), and the engine follows
 * the printed order. It changes dollars only when the tax over TMT cannot
 * cover all of them.
 */
export function disabledAccessScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  // FTB 3554's (234) and FTB 3814's (238) credits come before it (the DECISIONs in 3554/creditUsed.ts and 3814/creditUsed.ts).
  const newEmployment = newEmploymentCreditOffered(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  const freshFruit = freshFruitA2Count(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  // FTB 3831's credit (244) too (the DECISION in 3831/creditUsed.ts).
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  // FTB 3821's credit (247) comes before it too (the DECISION in 3821/creditUsed.ts).
  const cannabisEquity = cannabisEquityA2Count(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  // FTB 3820's credit (246) comes before it too (the DECISION in 3820/creditUsed.ts).
  const highRoad = highRoadA2Count(read, info);
  if (typeof highRoad !== "number") return highRoad;
  // FTB 3808's MEA credit (211) too (the DECISION in 3808/creditUsed.ts).
  const mea = meaA2Count(read, info);
  if (typeof mea !== "number") return mea;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const before = sum(
    filmA2,
    lambra > 0 ? 1 : 0,
    homelessHiring,
    newEmployment > 0 ? 1 : 0,
    freshFruit,
    cannabisEquity,
    highRoad,
    mea,
  );
  const line = SECTION_A2_FILM_LINES[0] + before;
  return line > LAST_FILLED_A2_LINE ? NO_A2_LINE : line;
}

/*
 * Line 9a: Schedule P (540) column (b) of the code 205 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This amount
 * may be less than the amount on line 8 if your credit is limited by your tax
 * liability" (ca-3548-form-2025::sec::line-9a::b01). 0 with no FTB 3548 or no
 * credit available. A gap passes through, so Form 540 never drops the credit
 * in silence. Undefined while it waits.
 */
export function disabledAccessCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const offered = disabledAccessCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = disabledAccessScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const disabledAccessCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => disabledAccessCreditUsed(read, info as Info);
