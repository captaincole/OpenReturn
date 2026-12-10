/*
 * The natural heritage preservation credit the return takes: FTB 3503 line
 * 7a, code 213 in Schedule P (540) Section B2 (ca-540-sched-p-inst-2025::sec::credit-table::b02;
 * "This credit can reduce regular tax below tentative minimum tax (TMT)",
 * ca-3503-form-2025::sec::d-limitations::b03). Form 540 lines 43 to 45,
 * Schedule P (540) lines 16 to 19, Schedule S line 2, FTB 3801-CR and FTB
 * 3804-CR read it here. `read` takes a full field id.
 */

import { isGap } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { competesCreditOnReturn, competesSectionB2RowCount } from "../3531/creditUsed.js";
import {
  filmCreditsUsedTotal,
  filmSectionB2Credits,
  SECTION_B2_FIRST_LINE,
} from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { collegeAccessCreditUsed, collegeAccessSectionB2RowCount } from "../3592/creditUsed.js";
import type { Form3592FilingInfo } from "../3592/filingInfo.js";
import { enterpriseZoneCreditUsed, enterpriseZoneSectionB2Count } from "../3805z/creditUsed.js";
import type { Info as Form3805ZInfo } from "../3805z/figures.js";
import { ttaCreditUsed, ttaSectionB2RowCount } from "../3809/creditUsed.js";
import type { Info as Form3809Info } from "../3809/figures.js";
import {
  historicRehabCreditUsed,
  historicRehabSectionB2RowCount,
  type Info as Form3835Info,
} from "../3835/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import { creditCapThroughLlc, usedWithinCap } from "../disregardedEntityCredit.js";
import {
  files3503,
  line6Of,
  llcPartOf,
  naturalHeritageReturnGap,
  type Info as FiguresInfo,
} from "./figures.js";
import {
  limitCanBind,
  line7a,
  NATURAL_HERITAGE_CREDIT_CODE,
  NATURAL_HERITAGE_CREDIT_NAME,
} from "./lines.js";

type ReadField = (fieldId: string) => unknown;
type Info = FiguresInfo &
  Form3541FilingInfo &
  Form3805ZInfo &
  Form3809Info &
  Form3592FilingInfo &
  Form3835Info;

export { files3503, NATURAL_HERITAGE_CREDIT_CODE, NATURAL_HERITAGE_CREDIT_NAME };

/* Schedule P (540) Section B2 has four coded lines: lines 16 to 19 (schedule-p/sectionB2.ts). */
const SECTION_B2_LAST_LINE = 19;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is above $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3503-form-2025::sec::credit-limitation::b01, ::line-7c::b01) can apply to the natural heritage preservation credit; the engine does not figure them.",
);
const TOO_MANY_B2_CREDITS = unsupported(
  "The motion picture (FTB 3541), enterprise zone (FTB 3805Z), TTA (FTB 3809), California Competes (FTB 3531), College Access (FTB 3592) and State Historic Rehabilitation (FTB 3835) credits fill Schedule P (540) lines 16 to 19, so the natural heritage preservation credit needs a continuation statement, which the engine does not write.",
);

/*
 * Schedule P (540) column (a): FTB 3503 line 6. 0 with no FTB 3503 or no
 * credit; a gap; undefined while line 6 waits. The $5,000,000 limit is a gap
 * when it can bind.
 */
export function naturalHeritageCreditAvailable(
  read: ReadField,
  info: FiguresInfo,
): number | Unsupported | undefined {
  if (!files3503(info)) return 0;
  const available = line6Of(info);
  if (typeof available !== "number" || available <= 0) return available;
  const gap = naturalHeritageReturnGap(info);
  if (gap !== undefined) return gap;
  const cap = naturalHeritageCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  const line35 = numberOrBlank(read("form-540.line.35_total_tax_after_credits"));
  if (line35 === undefined) return undefined;
  return limitCanBind(line35) ? OVER_BUSINESS_CREDIT_LIMIT : available;
}

/*
 * The most of line 6 the return may apply: the part from a disregarded entity
 * up to "the difference between the taxpayer's regular tax figured with the
 * income of the disregarded entity, and the taxpayer's regular tax figured
 * without", and nothing of it "If the disregarded entity reports a loss"
 * (ca-3503-form-2025::sec::d-limitations::b02, ::b03; ../disregardedEntityCredit.ts).
 * Line 6 with no credit through one; undefined while the tax on the LLC's
 * income waits; a gap.
 */
export const naturalHeritageCreditCap = (
  info: FiguresInfo,
  line6: number,
): number | Unsupported | undefined =>
  creditCapThroughLlc(line6, llcPartOf(info), info.naturalHeritage?.llcTaxes);

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section B2 the
 * natural heritage preservation credit (code 213) comes after FTB 3541's
 * motion picture credits, FTB 3805Z's enterprise zone credit, FTB 3809's
 * TTA credit, FTB 3531's California Competes Tax Credit (code 233), FTB
 * 3592's College Access Tax Credit (code 235) and FTB 3835's State Historic
 * Rehabilitation Tax Credit (code 243), and before FTB 3801-CR's research,
 * orphan drug and low-income housing credits.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - FTB 3503: "For credits generated on or after January 1, 2015, the credit
 *   carryover period has been extended to 15 years or until exhausted"
 *   (ca-3503-form-2025::sec::f-carryover::b01); the enterprise zone and TTA
 *   carryovers have 10 years from 2014 (decisions A90 to A92).
 * The credit is a business credit with a limited carryover, so it goes
 * before the passive credits (the low-income housing credit is "required to
 * be applied after any business credits are applied",
 * ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01); its
 * carryover runs longer than the enterprise zone and TTA carryovers, so it
 * comes after them. The College Access credit carries over "for up to six
 * years" (ca-3592-form-2025::sec::f-carryover::b01), less than this credit's
 * 15, so it comes first too; the Credit Table also prints it first
 * (ca-540-sched-p-inst-2025::sec::credit-table::b01, ::b02), though its code
 * is higher. One order for every return; it changes dollars only when the tax
 * left cannot cover all of them (decision A147).
 */
export function naturalHeritageScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const enterpriseZone = enterpriseZoneSectionB2Count(read, info);
  if (enterpriseZone === undefined || isGap(enterpriseZone)) return enterpriseZone;
  const tta = ttaSectionB2RowCount(read, info);
  if (tta === undefined || isGap(tta)) return tta;
  // FTB 3531's credit (code 233) before College Access (the DECISION 3531-2 in 3531/creditUsed.ts).
  const competes = competesSectionB2RowCount(read, info);
  if (competes === undefined || isGap(competes)) return competes;
  const collegeAccess = collegeAccessSectionB2RowCount(read, info);
  if (collegeAccess === undefined || isGap(collegeAccess)) return collegeAccess;
  // FTB 3835's credit (code 243) comes between them (the DECISION in 3835/creditUsed.ts).
  const historicRehab = historicRehabSectionB2RowCount(read, info);
  if (historicRehab === undefined || isGap(historicRehab)) return historicRehab;
  const line =
    SECTION_B2_FIRST_LINE +
    sum(film.length, enterpriseZone, tta, competes, collegeAccess, historicRehab);
  return line > SECTION_B2_LAST_LINE ? TOO_MANY_B2_CREDITS : line;
}

/* The Section B2 credit row, or null with no credit to offset tax; a gap; undefined while it waits. */
export function naturalHeritageSectionB2Credit(
  read: ReadField,
  info: Info,
): { code: string; name: string; allowed: number; cap: number } | null | Unsupported | undefined {
  const available = naturalHeritageCreditAvailable(read, info);
  if (typeof available !== "number") return available;
  if (available <= 0) return null;
  const line = naturalHeritageScheduleLine(read, info);
  if (typeof line !== "number") return line;
  const cap = naturalHeritageCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  const code = NATURAL_HERITAGE_CREDIT_CODE;
  return { code, name: NATURAL_HERITAGE_CREDIT_NAME, allowed: available, cap };
}

/* The Section B2 rows the credit takes ahead of the passive credits: 0 or 1. */
export function naturalHeritageSectionB2RowCount(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credit = naturalHeritageSectionB2Credit(read, info);
  if (credit === undefined || isGap(credit)) return credit;
  return credit === null ? 0 : 1;
}

/*
 * FTB 3503 line 7a, the credit the return takes. With Schedule P (540), its
 * Section B2 line column (b) (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01).
 * Without it, line 6 up to the tax left after the credits before it (the
 * film, enterprise zone, TTA, California Competes, College Access and State
 * Historic Rehabilitation credits): the same column (b) rule
 * (::column-a-through-column-d-instructions::b01). 0 with no FTB 3503.
 */
export function naturalHeritageCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const available = naturalHeritageCreditAvailable(read, info);
  if (typeof available !== "number" || available <= 0) return available;
  if (files(info, "schedule-p")) {
    const line = naturalHeritageScheduleLine(read, info);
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
  const collegeAccess = collegeAccessCreditUsed(read, info);
  if (typeof collegeAccess !== "number") return collegeAccess;
  const historicRehab = historicRehabCreditUsed(read, info);
  if (typeof historicRehab !== "number") return historicRehab;
  const creditsBefore = sum(film, enterpriseZone, tta, competes, collegeAccess, historicRehab);
  const cap = naturalHeritageCreditCap(info, available);
  if (typeof cap !== "number") return cap;
  return usedWithinCap(line7a(available, before - creditsBefore), cap);
}
