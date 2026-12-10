/*
 * The California Competes Tax Credit the return takes: FTB 3531 line 8a,
 * code 233 in Schedule P (540) Section B2 ("Offset Tax in Section: B2",
 * ca-540-sched-p-inst-2025::sec::credit-table::b01). Form 540 lines 43 to 45
 * and 63, Schedule P (540) lines 16 to 19, Schedule S line 2, FTB 3592, FTB
 * 3835, FTB 3503, FTB 3540, FTB 3801-CR and FTB 3804-CR read it here. `read`
 * takes a full field id.
 *
 * In Section B2 the credit comes after FTB 3541's motion picture credits, FTB
 * 3805Z's enterprise zone credit and FTB 3809's TTA credit, and before FTB
 * 3592's College Access Tax Credit (the DECISION 3531-2 below).
 */

import { isGap } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import {
  filmCreditsUsedTotal,
  filmSectionB2Credits,
  SECTION_B2_FIRST_LINE,
} from "../3541/creditUsed.js";
import { enterpriseZoneCreditUsed, enterpriseZoneSectionB2Count } from "../3805z/creditUsed.js";
import { ttaCreditUsed, ttaSectionB2RowCount } from "../3809/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import { creditCapThroughLlc, usedWithinCap } from "../disregardedEntityCredit.js";
import type { CompetesInputs, Form3531FilingInfo } from "./filingInfo.js";
import {
  COMPETES_CREDIT_CODE,
  COMPETES_CREDIT_NAME,
  creditUsedUpToTax,
  limitCanBind,
  line2,
  line4a,
  line5a,
  line6,
  line7,
  OWN_AGREEMENT_LINES,
  pastSixYears,
  wholeDollars,
} from "./lines.js";

type ReadField = (fieldId: string) => unknown;
export type Info = Form3531FilingInfo & Parameters<typeof ttaSectionB2RowCount>[1];

export { COMPETES_CREDIT_CODE, COMPETES_CREDIT_NAME };

/* Schedule P (540) Section B2 has four coded lines: lines 16 to 19 (3801-cr/creditUsed.ts, SECTION_B2_LINES). */
const SECTION_B2_LAST_LINE = 19;
const LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3531 = (info: BaseFilingInfo) => files(info, "form-3531");

const NONRESIDENT_RETURN = unsupported(
  "FTB 3531 line 8a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3531 is figured only for a Form 540 return; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is above $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3531-inst-2025::sec::general-information::b01, ::line-8c-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply to the California Competes Tax Credit; the engine does not figure them.",
);
const TOO_MANY_B2_CREDITS = unsupported(
  "The motion picture, enterprise zone and TTA credits fill Schedule P (540) lines 16 to 19, so the California Competes Tax Credit needs a continuation statement, which the engine does not write.",
);
const MORE_THAN_TWO_AGREEMENTS = unsupported(
  "The taxpayer has more than two credit agreements of their own; FTB 3531 Part I has only lines 1a and 1b, and the instructions do not say where a third goes.",
);
const CARRYOVER_PAST_SIX_YEARS = unsupported(
  "A carryover or pass-through credit was earned before 2019, past the six years of ca-3531-inst-2025::sec::f-carryover::b01 (R&TC § 17059.2(e)), and the taxpayer says a business credit limitation denied credit on an earlier return; the period is longer only for the part the limitation denied, by the years it was denied (ca-rtc-2025::sec::s17039.3::f, ::s17039.4::i; ::general-information::b02), and the carryover rows do not say which part or how many years, so the engine does not figure it.",
);

/* A case of the whole return the credit lines do not handle, or undefined. */
export function competesReturnGap(info: Form3531FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  return undefined;
}

/*
 * The part of line 7 that came through a disregarded single member LLC, in
 * whole dollars: the agreements, K-1 credits and carryover rows through one.
 */
function llcPartOf(competes: CompetesInputs): number {
  const throughLlc = (row: { throughDisregardedSmllc: boolean }) => row.throughDisregardedSmllc;
  const agreements = competes.agreements.filter(throughLlc).map((row) => row.creditEarned ?? 0);
  const passThrough = competes.passThroughRows.filter(throughLlc).map((row) => row.credit ?? 0);
  const carryovers = (competes.carryovers ?? []).filter(throughLlc).map((row) => row.amount);
  return sum(...[...agreements, ...passThrough, ...carryovers].map(wholeDollars));
}

/*
 * The most of line 7 the return may apply: "the credit amount a taxpayer
 * receives from the disregarded entity that can be utilized is limited to the
 * difference between the taxpayer's regular tax figured with the income of
 * the disregarded entity, and the taxpayer's regular tax figured without"
 * (ca-3531-inst-2025::sec::d-limitations::b01), "including any credit
 * carryover from prior years" (ca-rtc-2025::sec::s17039::g-2;
 * ../disregardedEntityCredit.ts). Line 7 with no credit through an LLC;
 * undefined while the tax on the LLC's income waits; a gap.
 */
export function competesCreditCap(
  info: Form3531FilingInfo,
  line7: number,
): number | Unsupported | undefined {
  const competes = info.competes;
  if (competes === undefined) return line7;
  return creditCapThroughLlc(line7, llcPartOf(competes), competes.llcTaxes);
}

/* Lines 1a to 7. A line is undefined when the form leaves it blank. */
export interface CompetesLines {
  line1a?: number;
  line1b?: number;
  line2?: number;
  line3?: number;
  line4a?: number;
  line5a: number;
  line6: number;
  line7: number;
}

/*
 * Lines 1a to 7 from the stated inputs; undefined while one waits; a gap the
 * form cannot hold. "If you are only claiming a credit that was allocated to
 * you from a Schedule K-1 ... skip to Part II, line 4 and do not enter any
 * information in Part I and in Part II, line 3"
 * (ca-3531-inst-2025::sec::specific-line-instructions::b01): with no
 * agreement of the taxpayer's own, lines 1a to 3 are blank.
 */
export function competesLines(info: Form3531FilingInfo): CompetesLines | Unsupported | undefined {
  const competes = info.competes;
  if (competes === undefined || competes.carryovers === undefined) return undefined;
  if (competes.agreements.length > OWN_AGREEMENT_LINES) return MORE_THAN_TWO_AGREEMENTS;
  const earned = competes.agreements.map((row) => row.creditEarned);
  const credits = competes.passThroughRows.map((row) => row.credit);
  const passThroughYears = competes.passThroughRows.map((row) => row.yearEarned);
  if (earned.some((amount) => amount === undefined)) return undefined;
  if (credits.some((amount) => amount === undefined)) return undefined;
  if (passThroughYears.some((year) => year === undefined)) return undefined;
  const carryovers = competes.carryovers;
  // A row before 2019 is still here only while the limitation answer waits or is yes (resolveInfo.ts).
  const old =
    carryovers.some((row) => pastSixYears(row.yearEarned)) || passThroughYears.some(pastSixYears);
  if (old) return competes.creditLimitDenied === undefined ? undefined : CARRYOVER_PAST_SIX_YEARS;
  const [first, second] = (earned as number[]).map(wholeDollars);
  const part1 = first === undefined ? undefined : line2(first, second);
  const fourA = credits.length === 0 ? undefined : line4a(credits as number[]);
  const fiveA = line5a(part1, fourA);
  const six = line6(carryovers.map((row) => row.amount));
  return {
    line1a: first,
    line1b: second,
    line2: part1,
    line3: part1,
    line4a: fourA,
    line5a: fiveA,
    line6: six,
    line7: line7(fiveA, six),
  };
}

/*
 * Schedule P (540) column (a): line 7. 0 with no FTB 3531 or a line 7 of 0;
 * a gap; undefined while a line waits. Above the $5,000,000 limit the credit
 * is a gap.
 */
export function competesCreditAvailable(
  read: ReadField,
  info: Form3531FilingInfo,
): number | Unsupported | undefined {
  if (!files3531(info)) return 0;
  const lines = competesLines(info);
  if (lines === undefined || isGap(lines)) return lines;
  if (lines.line7 <= 0) return 0;
  const gap = competesReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = competesCreditCap(info, lines.line7);
  if (typeof cap !== "number") return cap;
  const line35 = numberOrBlank(read(LINE_35));
  if (line35 === undefined) return undefined;
  return limitCanBind(line35) ? OVER_BUSINESS_CREDIT_LIMIT : lines.line7;
}

/*
 * DECISION (2026-11-28, by the author, 3531-2): in Schedule P (540) Section
 * B2 the California Competes Tax Credit (code 233) takes the line after FTB
 * 3809's TTA credit (code 210) and before FTB 3592's College Access Tax
 * Credit (code 235), FTB 3835's, FTB 3503's, FTB 3540's and the passive
 * credits.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - FTB 3531: "the unused credit may be carried over for up to six years"
 *   (ca-3531-inst-2025::sec::f-carryover::b01); FTB 3592's credit carries
 *   "for up to six years" too (ca-3592-form-2025::sec::f-carryover::b01),
 *   FTB 3835's eight and FTB 3503's 15; the Credit Table prints code 233
 *   first of all (ca-540-sched-p-inst-2025::sec::credit-table::b01).
 * The engine keeps the film, enterprise zone and TTA credits on their lines
 * (decisions A75, A90, A92) and applies the rule of decisions A151 and A174
 * to the credits after them: the shorter carryover first, and a tie of six
 * years keeps the Credit Table's printed order, so code 233 before code 235.
 * One order for every return; it changes dollars only when the tax left
 * cannot cover both.
 */
export function competesScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const enterpriseZone = enterpriseZoneSectionB2Count(read, info);
  if (enterpriseZone === undefined || isGap(enterpriseZone)) return enterpriseZone;
  const tta = ttaSectionB2RowCount(read, info);
  if (tta === undefined || isGap(tta)) return tta;
  const line = SECTION_B2_FIRST_LINE + film.length + enterpriseZone + tta;
  return line > SECTION_B2_LAST_LINE ? TOO_MANY_B2_CREDITS : line;
}

/* The Section B2 credit row, or null with no credit to offset tax; a gap; undefined while it waits. */
export function competesSectionB2Credit(
  read: ReadField,
  info: Info,
): { code: string; name: string; allowed: number; cap: number } | null | Unsupported | undefined {
  const available = competesCreditAvailable(read, info);
  if (typeof available !== "number") return available;
  if (available <= 0) return null;
  const line = competesScheduleLine(read, info);
  if (typeof line !== "number") return line;
  const cap = competesCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  return { code: COMPETES_CREDIT_CODE, name: COMPETES_CREDIT_NAME, allowed: available, cap };
}

/* The Section B2 rows the credit takes ahead of FTB 3592 and the passive credits: 0 or 1. */
export function competesSectionB2RowCount(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  const credit = competesSectionB2Credit(read, info as Info);
  if (credit === undefined || isGap(credit)) return credit;
  return credit === null ? 0 : 1;
}

/*
 * FTB 3531 line 8a, the credit the return takes. With Schedule P (540), its
 * Section B2 line column (b) (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01;
 * "This amount may be less than the amount on line 7 if your credit is
 * limited by your tax liability", ca-3531-inst-2025::sec::line-8a-credit-claimed::b01).
 * Without it, line 7 up to the tax left after the credits before it (the
 * film, enterprise zone and TTA credits): the same column (b) rule. 0 with
 * no FTB 3531 or a line 7 of 0.
 */
export function competesCreditUsed(read: ReadField, info: Info): number | Unsupported | undefined {
  const available = competesCreditAvailable(read, info);
  if (typeof available !== "number" || available <= 0) return available;
  if (files(info, "schedule-p")) {
    const line = competesScheduleLine(read, info);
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
  const cap = competesCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  const upToTax = creditUsedUpToTax(available, before - film - enterpriseZone - tta);
  return usedWithinCap(upToTax, cap);
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S, FTB 3592 and the others). */
export const competesCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => competesCreditUsed(read, info as Info);

/* FTB 3531 files with a recapture fact that is not complete: Form 540 line 64 waits for it. */
export const competesRecaptureWaits = (info: BaseFilingInfo): boolean =>
  files3531(info) && (info as Form3531FilingInfo).competes?.recaptureWaits === true;
