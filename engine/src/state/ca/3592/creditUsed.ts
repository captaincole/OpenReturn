/*
 * The College Access Tax Credit the return takes: FTB 3592 line 6a, code 235
 * in Schedule P (540) Section B2 ("Offset Tax in Section: B2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b01). Form 540 lines 43 to 45,
 * Schedule P (540) lines 16 to 19, Schedule S line 2, FTB 3801-CR and FTB
 * 3804-CR read it here. `read` takes a full field id.
 *
 * In Section B2 the credit comes after FTB 3541's motion picture credits, FTB
 * 3805Z's enterprise zone credit, FTB 3809's TTA credit and FTB 3531's
 * California Competes Tax Credit (3531/creditUsed.ts), and before FTB
 * 3503's natural heritage preservation credit and FTB 3801-CR's passive
 * credits (the DECISION below).
 */

import { isGap } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { competesCreditOnReturn, competesSectionB2RowCount } from "../3531/creditUsed.js";
import {
  filmCreditsUsedTotal,
  filmSectionB2Credits,
  SECTION_B2_FIRST_LINE,
} from "../3541/creditUsed.js";
import { enterpriseZoneCreditUsed, enterpriseZoneSectionB2Count } from "../3805z/creditUsed.js";
import { ttaCreditUsed, ttaSectionB2RowCount } from "../3809/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import { creditCapThroughLlc, usedWithinCap } from "../disregardedEntityCredit.js";
import type { Form3592FilingInfo } from "./filingInfo.js";
import {
  COLLEGE_ACCESS_CREDIT_CODE,
  COLLEGE_ACCESS_CREDIT_NAME,
  creditUsedUpToTax,
  limitCanBind,
  line1a,
  line2,
  line3,
  line4,
  line5,
} from "./lines.js";

type ReadField = (fieldId: string) => unknown;
export type Info = Form3592FilingInfo & Parameters<typeof ttaSectionB2RowCount>[1];

export { COLLEGE_ACCESS_CREDIT_CODE, COLLEGE_ACCESS_CREDIT_NAME };

/* Schedule P (540) Section B2 has four coded lines: lines 16 to 19 (schedule-p/sectionB2.ts). */
const SECTION_B2_LAST_LINE = 19;
const LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3592 = (info: BaseFilingInfo) => files(info, "form-3592");

const NONRESIDENT_RETURN = unsupported(
  "Line 6a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3592 is figured only for a Form 540 return; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
export const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is above $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3592-form-2025::sec::credit-limitation::b01, ::line-6c::b01) can apply to the College Access Tax Credit; the engine does not figure them.",
);
const TOO_MANY_B2_CREDITS = unsupported(
  "The motion picture, enterprise zone, TTA and California Competes credits fill Schedule P (540) lines 16 to 19, so the College Access Tax Credit needs a continuation statement, which the engine does not write.",
);

/* A case of the whole return the credit lines do not handle, or undefined. */
export function collegeAccessReturnGap(info: Form3592FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/*
 * The most of line 5 the return may apply: "the credit amount a taxpayer
 * receives from the disregarded entity that can be utilized is limited to the
 * difference between the taxpayer's regular tax figured with the income of
 * the disregarded entity, and the taxpayer's regular tax figured without"
 * (ca-3592-form-2025::sec::d-limitations::b01), "including any credit
 * carryover from prior years" (ca-rtc-2025::sec::s17039::g-2;
 * ../disregardedEntityCredit.ts). The LLC's part is line 1a when the
 * contribution was made through one, the K-1 credits through one, and line 4
 * when the carryover came from one. Line 5 with no credit through an LLC;
 * undefined while the tax on the LLC's income waits; a gap.
 */
export function collegeAccessCreditCap(
  info: Form3592FilingInfo,
  line5Amount: number,
): number | Unsupported | undefined {
  const college = info.collegeAccess;
  if (college === undefined) return line5Amount;
  const certificate = college.certificate;
  const own = certificate?.throughDisregardedSmllc === true ? line1a(certificate.credit ?? 0) : 0;
  const rows = college.passThroughRows.filter((row) => row.throughDisregardedSmllc);
  const passThrough = rows.length > 0 ? line2(rows.map((row) => row.credit ?? 0)) : 0;
  const carryover = college.carryoverThroughDisregardedSmllc ? line4(college.carryover ?? 0) : 0;
  return creditCapThroughLlc(line5Amount, own + passThrough + carryover, college.llcTaxes);
}

/* Lines 1a, 2, 3, 4 and 5 from the stated inputs; undefined while one waits. */
export function collegeAccessLines(
  info: Form3592FilingInfo,
): { line1a?: number; line2: number; line3: number; line4: number; line5: number } | undefined {
  const college = info.collegeAccess;
  if (college === undefined || college.carryover === undefined) return undefined;
  const certificateCredit = college.certificate?.credit;
  if (college.certificate !== undefined && certificateCredit === undefined) return undefined;
  const credits = college.passThroughRows.map((row) => row.credit);
  if (credits.some((credit) => credit === undefined)) return undefined;
  const first = certificateCredit === undefined ? undefined : line1a(certificateCredit);
  const second = line2(credits as number[]);
  const third = line3(first, second);
  const fourth = line4(college.carryover);
  return { line1a: first, line2: second, line3: third, line4: fourth, line5: line5(third, fourth) };
}

/*
 * Schedule P (540) column (a): line 5. 0 with no FTB 3592; a gap; undefined
 * while a line waits. Above the $5,000,000 limit the credit is a gap.
 */
export function collegeAccessCreditAvailable(
  read: ReadField,
  info: Form3592FilingInfo,
): number | Unsupported | undefined {
  if (!files3592(info)) return 0;
  const lines = collegeAccessLines(info);
  if (lines === undefined) return undefined;
  if (lines.line5 <= 0) return 0;
  const gap = collegeAccessReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = collegeAccessCreditCap(info, lines.line5);
  if (typeof cap !== "number") return cap;
  const line35 = numberOrBlank(read(LINE_35));
  if (line35 === undefined) return undefined;
  return limitCanBind(line35) ? OVER_BUSINESS_CREDIT_LIMIT : lines.line5;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section B2 the
 * College Access Tax Credit (code 235) takes the line after FTB 3809's TTA
 * credit (code 210) and before FTB 3503's natural heritage preservation
 * credit (code 213) and FTB 3801-CR's research, orphan drug and low-income
 * housing credits.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - FTB 3592: "the unused credit may be carried over for up to six years"
 *   (ca-3592-form-2025::sec::f-carryover::b01); the enterprise zone and TTA
 *   carryovers last 10 years and the film credits 9 (decisions A75, A90, A92);
 *   the low-income housing credit is applied "after any business credits"
 *   (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01).
 * Section B2's rule puts every limited carryover before the research credit
 * and does not order the limited ones among themselves. The engine keeps the
 * film, enterprise zone and TTA credits on their lines and puts this credit
 * on the next one. FTB 3503's credit carries over 15 years
 * (ca-3503-form-2025::sec::f-carryover::b01), longer than this one's six, so
 * it comes after this credit (decision A147), and the Credit Table prints
 * College Access first (ca-540-sched-p-inst-2025::sec::credit-table::b01,
 * ::b02). The same order on every return; it changes dollars only when the
 * tax left cannot cover all of them (decision A151).
 */
export function collegeAccessScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const enterpriseZone = enterpriseZoneSectionB2Count(read, info);
  if (enterpriseZone === undefined || isGap(enterpriseZone)) return enterpriseZone;
  const tta = ttaSectionB2RowCount(read, info);
  if (tta === undefined || isGap(tta)) return tta;
  // FTB 3531's credit (code 233) comes before it (the DECISION 3531-2 in 3531/creditUsed.ts).
  const competes = competesSectionB2RowCount(read, info);
  if (competes === undefined || isGap(competes)) return competes;
  const line = SECTION_B2_FIRST_LINE + film.length + enterpriseZone + tta + competes;
  return line > SECTION_B2_LAST_LINE ? TOO_MANY_B2_CREDITS : line;
}

/* The Section B2 credit row, or null with no credit to offset tax; a gap; undefined while it waits. */
export function collegeAccessSectionB2Credit(
  read: ReadField,
  info: Info,
): { code: string; name: string; allowed: number; cap: number } | null | Unsupported | undefined {
  const available = collegeAccessCreditAvailable(read, info);
  if (typeof available !== "number") return available;
  if (available <= 0) return null;
  const line = collegeAccessScheduleLine(read, info);
  if (typeof line !== "number") return line;
  const cap = collegeAccessCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  const name = COLLEGE_ACCESS_CREDIT_NAME;
  return { code: COLLEGE_ACCESS_CREDIT_CODE, name, allowed: available, cap };
}

/* The Section B2 rows the credit takes ahead of the passive credits: 0 or 1. */
export function collegeAccessSectionB2RowCount(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credit = collegeAccessSectionB2Credit(read, info);
  if (credit === undefined || isGap(credit)) return credit;
  return credit === null ? 0 : 1;
}

/*
 * FTB 3592 line 6a, the credit the return takes. With Schedule P (540), its
 * Section B2 line column (b) (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01;
 * "This amount may be less than the amount on line 5 if your credit is
 * limited by your tax liability", ca-3592-form-2025::sec::line-6a::b01).
 * Without it, line 5 up to the tax left after the credits before it (the
 * film, enterprise zone and TTA credits): the same column (b) rule. 0 with
 * no FTB 3592 or a line 5 of 0.
 */
export function collegeAccessCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const available = collegeAccessCreditAvailable(read, info);
  if (typeof available !== "number" || available <= 0) return available;
  if (files(info, "schedule-p")) {
    const line = collegeAccessScheduleLine(read, info);
    if (typeof line !== "number") return line;
    return numberOrBlank(read(`schedule-p.3.part3.${line}_credit_used_col_b`));
  }
  const before = taxBeforeSectionB2(read, info);
  if (before === undefined) return undefined;
  const film = filmCreditsUsedTotal(read, info);
  if (typeof film !== "number") return film;
  const enterpriseZone = enterpriseZoneCreditUsed(read, info);
  if (typeof enterpriseZone !== "number") return enterpriseZone;
  const tta = ttaCreditUsed(read, info);
  if (typeof tta !== "number") return tta;
  const competes = competesCreditOnReturn(read, info);
  if (typeof competes !== "number") return competes;
  const cap = collegeAccessCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  const upToTax = creditUsedUpToTax(available, before - film - enterpriseZone - tta - competes);
  return usedWithinCap(upToTax, cap);
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S, FTB 3804-CR). */
export const collegeAccessCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => collegeAccessCreditUsed(read, info as Info);
