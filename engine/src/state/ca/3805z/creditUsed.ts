/*
 * The enterprise zone credit the return takes, code 176: the hiring credit
 * carryover and the sales or use tax credit carryover on one line
 * (ca-3805z-booklet-2025::sec::credit-code::b01). It offsets tax in Schedule P
 * (540) Section B2 (ca-540-sched-p-inst-2025::sec::credit-table::b06), so it
 * "can reduce regular tax below TMT" and has no TMT floor. Schedule P (540),
 * Form 540 lines 43 to 45, Schedule S line 2, FTB 3801-CR and FTB 3804-CR
 * read it here. `read` takes a full field id.
 */

import { isGap } from "../../../federal/3800/cells.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, numberOrBlank } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import {
  filmCreditsUsedTotal,
  filmSectionB2Credits,
  SECTION_B2_FIRST_LINE,
} from "../3541/creditUsed.js";
import type { Form3541FilingInfo } from "../3541/filingInfo.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import { disallowedOnRow } from "../schedule-p/businessCreditLimit.js";
import { enterpriseZoneReturnGap, fieldsOf, partIOf, type Info as FiguresInfo } from "./figures.js";
import type { Form3805ZFilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  creditAvailable,
  ENTERPRISE_ZONE_CREDIT_CODE,
  ENTERPRISE_ZONE_CREDIT_NAME,
} from "./lines.js";

type ReadField = (fieldId: string) => unknown;
type Info = FiguresInfo & Form3541FilingInfo;

/* Schedule P (540) Section B2 has four coded lines: lines 16 to 19 (schedule-p/sectionB2.ts). */
const LAST_SECTION_B2_LINE = 19;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3805Z = (info: BaseFilingInfo) => files(info, "form-3805z");

const DISREGARDED_ENTITY = unsupported(
  "A credit carryover of a disregarded entity is limited to the regular tax with its income less the regular tax without it (ca-3805z-booklet-2025::sec::other-limitations::b01), which needs the tax figured twice; the engine does not figure it.",
);
const NO_SECTION_B2_LINE = unsupported(
  "The motion picture credits (FTB 3541) fill Schedule P (540) lines 16 to 19, so the enterprise zone credit needs a continuation statement, which the engine does not write.",
);

/* A case of the credit inputs the credit columns do not figure, else undefined. */
export function enterpriseZoneCreditInputGap(info: Form3805ZFilingInfo): Unsupported | undefined {
  return info.enterpriseZone?.business?.throughDisregardedEntity ? DISREGARDED_ENTITY : undefined;
}

/*
 * DECISION (2026-11-26, by the author): Schedule P (540) column (a) of the
 * enterprise zone line holds the carryovers only up to Schedule Z line 7, the
 * limitation based on EZ business income; FTB 3805Z, not Schedule P column
 * (d), holds the carryover to 2026.
 * - Schedule P (540) column (a): "Enter the amount of credit available to
 *   offset tax", and column (d) is the carryover "available to use in future
 *   years", column (a) less column (b)
 *   (ca-540-sched-p-inst-2025::sec::column-a-through-column-d-instructions::b01).
 * - FTB 3805Z line 8A column (f): the credit used on Schedule P column (b)
 *   "cannot be greater than the amount on line 8A, column (e)" (line 7), and
 *   line 8B column (g) "includes both the Schedule P ... limitation and the
 *   limitation based on EZ business income"
 *   (ca-3805z-booklet-2025::sec::part-ii-limitation-of-credits-for-corporations-individuals-estates-and-trusts::b01, ::b02).
 * The engine follows FTB 3805Z's arithmetic: only the part line 7 allows can
 * offset tax, so column (b) never passes line 7, and the full carryover is on
 * the credit's own form. Schedule P column (d) then shows only the part the
 * tax left could not take.
 *
 * The credit available: 0 with no FTB 3805Z or no credit carryover; a gap;
 * undefined while line 7 or a carryover waits.
 */
export function enterpriseZoneCreditAvailable(
  read: ReadField,
  info: FiguresInfo,
): number | Unsupported | undefined {
  if (!files3805Z(info)) return 0;
  const gap = enterpriseZoneReturnGap(info);
  if (gap !== undefined) return gap;
  const hiring = info.enterpriseZone?.hiringCarryover;
  const salesOrUse = info.enterpriseZone?.salesTaxCarryover;
  if (hiring === undefined || salesOrUse === undefined) return undefined;
  if (hiring + salesOrUse <= 0) return 0;
  const inputGap = enterpriseZoneCreditInputGap(info);
  if (inputGap !== undefined) return inputGap;
  const partI = partIOf(fieldsOf(read), info);
  if (partI === undefined || isGap(partI)) return partI;
  return creditAvailable(partI.line7, hiring, salesOrUse);
}

export interface EnterpriseZoneSectionB2Credit {
  code: string;
  name: string;
  /* Schedule P (540) column (a). */
  allowed: number;
  /* The Section B2 line the credit takes. */
  line: number;
}

/*
 * DECISION (2026-11-26, by the author): in Schedule P (540) Section B2 the
 * enterprise zone credit comes after FTB 3541's motion picture credits and
 * before FTB 3801-CR's research, orphan drug and low-income housing credits.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - The business credit limitation: the low-income housing credit is
 *   "required to be applied after any business credits are applied"
 *   (ca-540-sched-p-inst-2025::sec::how-to-compute-the-limitation::b01).
 * The enterprise zone carryover runs out after 10 years
 * (ca-3805z-booklet-2025::sec::ez-credits-carryover-period::b01) and the
 * research credit has none, so the general rule puts it before them, and the
 * low-income housing credit stays last; the motion picture credits keep their
 * place (decision A75). One order for every return: the taxpayer does not pick.
 *
 * The credit's Section B2 line: [] with none to take; a gap; undefined while it waits.
 */
export function enterpriseZoneSectionB2Credits(
  read: ReadField,
  info: Info,
): EnterpriseZoneSectionB2Credit[] | Unsupported | undefined {
  const available = enterpriseZoneCreditAvailable(read, info);
  if (typeof available !== "number") return available;
  if (available <= 0) return [];
  const film = filmSectionB2Credits(info);
  if (film === undefined || isGap(film)) return film;
  const line = SECTION_B2_FIRST_LINE + film.length;
  if (line > LAST_SECTION_B2_LINE) return NO_SECTION_B2_LINE;
  const code = ENTERPRISE_ZONE_CREDIT_CODE;
  return [{ code, name: ENTERPRISE_ZONE_CREDIT_NAME, allowed: available, line }];
}

/*
 * DECISION (2026-11-26, by the author): the enterprise zone credit takes the
 * tax left after the credits of Schedule P (540) Sections A1, A2 and B1 (the
 * child and dependent care credit, the credit for prior year AMT, the
 * renter's credit), not before them.
 * - FTB 3805Z booklet: "Business credits should be applied against 'net tax'
 *   before other credits" (ca-3805z-booklet-2025::sec::general-information::b02).
 * - Schedule P (540): "If your credits are taken in more than one section,
 *   complete each section before going to the next section"
 *   (ca-540-sched-p-inst-2025::sec::to-complete-part-iii::b01), and Section B2
 *   comes after Sections A1, A2 and B1.
 * The engine follows Schedule P, the form that orders the credits: the
 * booklet's sentence sits in its paragraph on the $5,000,000 business credit
 * limit, and FTB 3507 reads it the same way (3507/QUESTIONS.md, item 3).
 *
 * The credit taken and the part the $5,000,000 limitation disallowed. With
 * Schedule P (540), its line: column (b), and the shared rule on the row
 * (../schedule-p/businessCreditLimit.ts, disallowedOnRow). Without it, the
 * same column rules on Form 540: the credit up to the tax left after the
 * credits before Section B2 and the motion picture credits before it
 * (::column-a-through-column-d-instructions::b01), and up to what the
 * limitation leaves after those business credits: "The total of all business
 * credits including the carryover of any business credit for the taxable year
 * may not reduce the 'net tax' ... by more than $5,000,000"
 * (ca-3805z-booklet-2025::sec::general-information::b02). Undefined while it
 * waits.
 */
function creditTaken(
  read: ReadField,
  info: Info,
  credit: EnterpriseZoneSectionB2Credit,
): { used: number; disallowed: number } | Unsupported | undefined {
  if (files(info, "schedule-p")) {
    const column = (suffix: string) =>
      numberOrBlank(read(`schedule-p.3.part3.${credit.line}_${suffix}`));
    const used = column("credit_used_col_b");
    const balance = column("tax_balance_col_c");
    if (used === undefined || balance === undefined) return undefined;
    return { used, disallowed: disallowedOnRow(credit.allowed, used, balance) };
  }
  const film = filmCreditsUsedTotal(read, info);
  if (typeof film !== "number") return film;
  const before = taxBeforeSectionB2(read, info);
  if (before === undefined) return undefined;
  const byTax = Math.min(credit.allowed, atLeast(0, before - film));
  const used = Math.min(byTax, atLeast(0, BUSINESS_CREDIT_LIMIT - film));
  return { used, disallowed: byTax - used };
}

/* The credit taken: Schedule P (540) column (b), or the same rule on Form 540. 0 with none; a gap; undefined while it waits. */
export function enterpriseZoneCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credits = enterpriseZoneSectionB2Credits(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  if (credits.length === 0) return 0;
  const taken = creditTaken(read, info, credits[0]);
  return taken === undefined || isGap(taken) ? taken : taken.used;
}

/*
 * The part of the credit the $5,000,000 limitation disallowed (FTB 3805Z line
 * 1d with the FTB 3870 election, ca-3805z-booklet-2025::sec::line-1d-credit-limitation::b01):
 * 0 at a Form 540 line 35 of $5,000,000 or less, where the limit takes
 * nothing. 0 with no credit; a gap; undefined while it waits.
 */
export function enterpriseZoneDisallowedByLimit(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credits = enterpriseZoneSectionB2Credits(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  if (credits.length === 0) return 0;
  const taken = creditTaken(read, info, credits[0]);
  return taken === undefined || isGap(taken) ? taken : taken.disallowed;
}

const AMENDED_REFUNDABLE_ELECTION = unsupported(
  "An amended Form 540 (Schedule X filing): the irrevocable FTB 3870 refundable credit election must be made on an original, timely filed return (ca-3805z-booklet-2025::sec::general-information::b02; R&TC § 17039.5(d)(2)), and the engine lacks the original return's election.",
);

/*
 * Line 1d: the part the $5,000,000 limitation disallowed, all of it with the
 * FTB 3870 election and 0 without: "You may not elect to have a partial
 * amount of your disallowed credit to be refundable"
 * (ca-3805z-booklet-2025::sec::line-1d-credit-limitation::b01). The election
 * is made "using form FTB 3870"; with no election stated the return has no
 * FTB 3870 (3870/resolveInfo.ts), so the line is 0 and the disallowed part
 * carries over ("If a taxpayer does not choose to make the election ...
 * business credits disallowed due to the limitation may be carried over",
 * ::general-information::b03). Schedule P (540) column (d) leaves it out too.
 * A gap; undefined while it waits.
 */
export function enterpriseZoneRefundable(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const disallowed = enterpriseZoneDisallowedByLimit(read, info);
  if (disallowed === undefined || isGap(disallowed)) return disallowed;
  if (disallowed <= 0 || info.enterpriseZone?.refundableElection !== true) return 0;
  return files(info, "schedule-x") ? AMENDED_REFUNDABLE_ELECTION : disallowed;
}

/* The count of Section B2 lines the credit takes (0 or 1); a gap; undefined while it waits. */
export function enterpriseZoneSectionB2Count(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credits = enterpriseZoneSectionB2Credits(read, info);
  if (credits === undefined || isGap(credits)) return credits;
  return credits.length;
}
