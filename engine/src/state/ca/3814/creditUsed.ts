/*
 * The new donated fresh fruits or vegetables credit the return takes: code
 * 238, one line in Schedule P (540) Section A2 ("Offset Tax in Section: A2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b01). Schedule P (540), FTB
 * 3814 line 6a, FTB 3548's and FTB 3547's Section A2 lines, Form 540 lines 43
 * to 45 and Schedule S line 2 read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { filmCreditsAvailable, SECTION_A2_FILM_LINES } from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { newEmploymentCreditOffered } from "../3554/creditUsed.js";
import type { Form3554FilingInfo } from "../3554/filingInfo.js";
import { lambraCreditOffered, type Info as Form3807Info } from "../3807/figures.js";
import { homelessHiringA2Count } from "../3831/creditUsed.js";
import type { Form3814FilingInfo } from "./filingInfo.js";
import { BUSINESS_CREDIT_LIMIT, line2, line3, line4, line5, partILine2 } from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3814FilingInfo & Form3541FilingInfo & Form3807Info & Form3554FilingInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";
/* Section A2 has four coded lines: lines 6 to 9 (schedule-p/sectionA2.ts). */
const LAST_SECTION_A2_LINE = 9;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3814 = (info: BaseFilingInfo) => files(info, "form-3814");

const NONRESIDENT_RETURN = unsupported(
  "FTB 3814 line 6a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not figure for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3814 line 6a is figured only against Form 540; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_SMLLC = unsupported(
  "A credit from a disregarded single member LLC is limited to the regular tax with that LLC's income less the regular tax without it (ca-3814-inst-2025::sec::d-limitations::b03), which needs the tax figured twice; the engine does not figure it.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3814-inst-2025::sec::credit-limitation::b01, ::line-6c::b01) can apply; the engine does not figure the limit across every business credit.",
);
const NO_SCHEDULE_P = unsupported(
  "The credit cannot reduce regular tax below tentative minimum tax (ca-3814-inst-2025::sec::d-limitations::b03), which Schedule P (540) Section A2 figures; the decision says Schedule P (540) does not file, though a Section A2 credit attaches it (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01).",
);
const NO_SECTION_A2_LINE = unsupported(
  "Schedule P (540) Section A2 lines 6 to 9 already hold the credits that come before it (FTB 3541's original and new credits, FTB 3807's LAMBRA credit, FTB 3831's Homeless Hiring Tax Credit and FTB 3554's New Employment Credit), so code 238 needs a continuation statement, which the engine does not write.",
);
const PRE_2019_CARRYOVER = unsupported(
  "The prior-year carryover on FTB 3814 Part II line 4 includes credit generated in 2017, which carried over for seven years, 2018 through 2024 (ca-3814-inst-2025::sec::f-carryover::b01; ca-rtc-2025::sec::s17053.88.5::f), and is gone in 2025 unless the $5,000,000 limitation of 2020, 2021 or 2024 denied it, for as many years as it was denied (ca-rtc-2025::sec::s17039.3::f, ::s17039.4::i); the engine needs the 2017 part of line 4 and whether a limitation extended it, which no fact holds.",
);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* A case of the whole return the engine does not handle, else undefined. */
export function freshFruitReturnGap(info: Form3814FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (info.freshFruitThroughSmllc === true) return DISREGARDED_SMLLC;
  return undefined;
}

/* Every column (e) value with its cents, or undefined while one waits. */
export function donationValues(info: Form3814FilingInfo): number[] | undefined {
  const values = (info.freshFruitDonations ?? []).map((row) => row.qualifiedValue);
  return values.every((value) => value !== undefined) ? (values as number[]) : undefined;
}

/* Every stated pass-through credit, or undefined while one waits. */
export function passThroughCredits(info: Form3814FilingInfo): number[] | undefined {
  const credits = (info.freshFruitPassThroughRows ?? []).map((row) => row.credit);
  return credits.every((credit) => credit !== undefined) ? (credits as number[]) : undefined;
}

/* Part I line 2 and Part II lines 1 to 5 from the filing info. */
export interface FreshFruitLines {
  line1: number;
  line2: number;
  line3: number;
  line4: number;
  line5: number;
}

/*
 * Part II line 4 as stated; undefined while it waits. Credit before 2019 is
 * from 2017 or 2018, the first two years of the credit
 * (ca-3814-inst-2025::sec::b-description::b01). 2018 credit carries over "in
 * the following year, and for the six succeeding years" (ca-rtc-2025::sec::s17053.88.5::f),
 * 2019 to 2025, so it is still available on line 4. 2017 credit's years ended
 * in 2024: a gap.
 */
export function freshFruitCarryover(info: Form3814FilingInfo): number | Unsupported | undefined {
  const carryover = info.freshFruitCarryover;
  if (carryover === undefined) return undefined;
  if (info.freshFruitCarryoverPre2019 === true && carryover > 0) {
    const includes2017 = info.freshFruitCarryoverIncludes2017;
    if (includes2017 === undefined) return undefined;
    if (includes2017) return PRE_2019_CARRYOVER;
  }
  return line4(carryover);
}

/*
 * Undefined while an amount waits. Line 1 adds every donation, those on later
 * copies of the form too (copies.ts).
 */
export function freshFruitLines(
  info: Form3814FilingInfo,
): FreshFruitLines | Unsupported | undefined {
  const values = donationValues(info);
  const credits = passThroughCredits(info);
  const prior = freshFruitCarryover(info);
  if (values === undefined || credits === undefined || prior === undefined) return undefined;
  if (isGap(prior)) return prior;
  const line1 = partILine2(values);
  const own = line2(line1);
  const passThrough = line3(credits);
  return {
    line1,
    line2: own,
    line3: passThrough,
    line4: prior,
    line5: line5(own, passThrough, prior),
  };
}

/*
 * Schedule P (540) Section A2 column (a) for code 238: line 5. 0 with no FTB
 * 3814 or a line 5 of 0. Above $5,000,000 of tax the business credit limit can
 * bind, and the engine does not figure it.
 */
export function freshFruitCreditOffered(
  read: ReadField,
  info: Form3814FilingInfo,
): number | Unsupported | undefined {
  if (!files3814(info)) return 0;
  const lines = freshFruitLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line5 <= 0) return 0;
  const gap = freshFruitReturnGap(info);
  if (gap !== undefined) return gap;
  const tax = numberOrBlank(read(FORM_540_LINE_35));
  if (tax === undefined) return undefined;
  if (tax > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return lines.line5;
}

/* 1 when the return offers this credit in Section A2, for the lines after it; a gap or a wait passes through. */
export function freshFruitA2Count(read: ReadField, info: BaseFilingInfo) {
  const offered = freshFruitCreditOffered(read, info as Form3814FilingInfo);
  if (typeof offered !== "number") return offered;
  return offered > 0 ? 1 : 0;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section A2 the new
 * donated fresh fruits or vegetables credit (238) takes the line after FTB
 * 3541's original and new motion picture credits, FTB 3807's LAMBRA credit
 * and FTB 3554's New Employment Credit (234), and before FTB 3548's disabled
 * access credit (205) and FTB 3547's donated agricultural products
 * transportation credit (204) (decision A172).
 * - Schedule P (540) Section A2: "complete column (a) through column (d) for
 *   each credit in each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::section-a2-instructions::b01): no order
 *   inside the section.
 * - Section B2's rule for an order: "Generally, it is to your advantage to
 *   apply credits with limited carryovers before credits with no limitation on
 *   carryover" (::section-b2-instructions::b01). This credit carries over "for
 *   seven years" (ca-3814-inst-2025::sec::a-purpose::b01, ::f-carryover::b01),
 *   a limited carryover; code 234 "for five years" (decision A171); codes 205
 *   and 204 carry over "until exhausted".
 * The engine applies that rule in Section A2, as decisions A148 and A150 do:
 * the limited carryover goes before the two unlimited ones. Among the limited
 * carryovers it takes the line after the film and LAMBRA credits, as FTB
 * 3592's 6-year credit follows the 10-year ones in Section B2 (decision A151),
 * and after the 5-year code 234: among the credits placed after those, the
 * shorter carryover goes first, as decisions A147 and A151 put 6 years before
 * 15. One order for every return. It changes dollars only when the tax over TMT
 * cannot cover every Section A2 credit.
 */
export function freshFruitScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmCreditsAvailable(info);
  if (film === undefined || isGap(film)) return film;
  const lambra = lambraCreditOffered(read, info);
  if (lambra === undefined || isGap(lambra)) return lambra;
  const newEmployment = newEmploymentCreditOffered(read, info);
  if (newEmployment === undefined || isGap(newEmployment)) return newEmployment;
  // FTB 3831's credit (244) comes before it too (the DECISION in 3831/creditUsed.ts).
  const homelessHiring = homelessHiringA2Count(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  const filmA2 = film.filter((credit) => credit.program.section === "A2").length;
  const line =
    SECTION_A2_FILM_LINES[0] +
    filmA2 +
    (lambra > 0 ? 1 : 0) +
    homelessHiring +
    (newEmployment > 0 ? 1 : 0);
  return line > LAST_SECTION_A2_LINE ? NO_SECTION_A2_LINE : line;
}

/*
 * Line 6a: Schedule P (540) column (b) of the code 238 line
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); "This amount
 * may be less than the amount on line 5 if your credit is limited by your tax
 * liability" (ca-3814-inst-2025::sec::line-6a::b01). 0 with no FTB 3814 or no
 * credit offered. A gap passes through, so Form 540 never drops the credit in
 * silence. Undefined while it waits.
 */
export function freshFruitCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const offered = freshFruitCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  if (offered <= 0) return 0;
  if (!files(info, "schedule-p")) return NO_SCHEDULE_P;
  const line = freshFruitScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return numberOrBlank(read(`schedule-p.2.part3.${line}_credit_used_col_b`));
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S). */
export const freshFruitCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => freshFruitCreditUsed(read, info as Info);
