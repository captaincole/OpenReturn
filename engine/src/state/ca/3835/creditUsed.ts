/*
 * The State Historic Rehabilitation Tax Credit the return takes: FTB 3835
 * line 5a, code 243 in Schedule P (540) Section B2 ("Offset Tax in Section:
 * B2", ca-540-sched-p-inst-2025::sec::credit-table::b03). Form 540 lines 43 to
 * 45, Schedule P (540) lines 16 to 19, Schedule S line 2, FTB 3503, FTB
 * 3801-CR and FTB 3804-CR read it here. `read` takes a full field id.
 *
 * In Section B2 the credit comes after FTB 3592's College Access Tax Credit
 * and before FTB 3503's natural heritage preservation credit (the DECISION
 * below).
 */

import type { Form2555FilingInfo } from "../../../federal/2555/filingInfo.js";
import { excludedAmounts, files2555 } from "../../../federal/2555/results.js";
import { isGap } from "../../../federal/3800/cells.js";
import type { Form4563FilingInfo } from "../../../federal/4563/filingInfo.js";
import { files4563, form4563Line15Total } from "../../../federal/4563/results.js";
import type { Form8839FilingInfo } from "../../../federal/8839/filingInfo.js";
import { educatorExpensesBeforeExclusion } from "../../../federal/schedule-1/adjustments.js";
import type { Schedule1FilingInfo } from "../../../federal/schedule-1/filingInfo.js";
import {
  puertoRicoExcludedIncome,
  puertoRicoWaits,
  type PuertoRicoInfo,
} from "../../../federal/schedule-8812/puertoRico.js";
import {
  savingsBondExclusionWaits,
  type TaxableInterestInfo,
} from "../../../federal/schedule-b/interestLines.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { competesCreditOnReturn } from "../3531/creditUsed.js";
import { filmCreditsUsedTotal } from "../3541/creditUsed.js";
import {
  collegeAccessCreditUsed,
  collegeAccessScheduleLine,
  collegeAccessSectionB2RowCount,
  type Info as Form3592Info,
} from "../3592/creditUsed.js";
import { enterpriseZoneCreditUsed } from "../3805z/creditUsed.js";
import { ttaCreditUsed } from "../3809/creditUsed.js";
import { taxBeforeSectionB2 } from "../540/creditBalance.js";
import type { Form3835FilingInfo } from "./filingInfo.js";
import {
  carryoverAfterDisposition,
  creditUsedUpToTax,
  HISTORIC_REHAB_CREDIT_CODE,
  HISTORIC_REHAB_CREDIT_NAME,
  limitCanBind,
  line3,
  line4,
  residenceMagiEligible,
  section86Magi,
  wholeCredit,
} from "./lines.js";

type ReadField = (fieldId: string) => unknown;
export type Info = Form3835FilingInfo & Form3592Info;

export { HISTORIC_REHAB_CREDIT_CODE, HISTORIC_REHAB_CREDIT_NAME };

/* Schedule P (540) Section B2 has four coded lines: lines 16 to 19 (3801-cr/creditUsed.ts, SECTION_B2_LINES). */
const SECTION_B2_LAST_LINE = 19;
const LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3835 = (info: BaseFilingInfo) => files(info, "form-3835");

const NONRESIDENT_RETURN = unsupported(
  "Line 5a on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which the engine does not fill for this credit.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3835 is figured only for a Form 540 return; a fiduciary or entity return (Form 541, 100, 100S, 565, 568) is not in the engine.",
);
const DISREGARDED_ENTITY = unsupported(
  "A State Historic Rehabilitation Tax Credit from a disregarded business entity is limited to the regular tax with the entity's income less the regular tax without it (ca-3835-inst-2025::sec::c-limitations::b01), which needs the tax figured twice; the engine does not figure it.",
);
const OTHER_CONFIRMATION_NUMBERS = unsupported(
  'The return has more than one tax credit allocation confirmation number, and "you must file a separate form FTB 3835 for each number" (ca-3835-inst-2025::sec::specific-line-instructions::b02); the engine fills one FTB 3835.',
);
const BUSINESS_BUILDING = unsupported(
  'The credit is for a certified historic structure the taxpayer owns and uses in a business or rental. "An expense deduction will not be allowed when a credit for that expense is allowed" (ca-3835-inst-2025::sec::important-information::b02), so the California depreciation of the credited rehabilitation can differ from the federal; the engine does not figure that effect on FTB 3885A and Schedule CA (540).',
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is above $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3835-inst-2025::sec::general-information::b01, ::line-5c-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply to the State Historic Rehabilitation Tax Credit; the engine does not figure them.",
);
const TOO_MANY_B2_CREDITS = unsupported(
  "The motion picture, enterprise zone, TTA, California Competes and College Access credits fill Schedule P (540) lines 16 to 19, so the State Historic Rehabilitation Tax Credit needs a continuation statement, which the engine does not write.",
);

/* A second confirmation number requires a separate FTB 3835 regardless of this form's line 4. */
export function otherConfirmationNumbersGap(info: Form3835FilingInfo): Unsupported | undefined {
  return info.historicRehab?.allocation?.hasOtherConfirmationNumbers === true
    ? OTHER_CONFIRMATION_NUMBERS
    : undefined;
}

/* A case of the whole return the credit lines do not handle, or undefined. */
export function historicRehabReturnGap(info: Form3835FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  const otherNumbers = otherConfirmationNumbersGap(info);
  if (otherNumbers !== undefined) return otherNumbers;
  const allocation = info.historicRehab?.allocation;
  if (allocation?.throughDisregardedSmllc === true) return DISREGARDED_ENTITY;
  const own = allocation !== undefined && allocation.generatedBy !== "pass_through_entity";
  if (own && !allocation.qualifiedResidence && allocation.businessOrRentalUse === true) {
    return BUSINESS_BUILDING;
  }
  return undefined;
}

export interface HistoricRehabLines {
  line1?: number;
  line2?: number;
  line3: number;
  line4: number;
}

type MagiInfo = Form3835FilingInfo &
  Form2555FilingInfo &
  Form4563FilingInfo &
  Form8839FilingInfo &
  PuertoRicoInfo &
  TaxableInterestInfo &
  Pick<Schedule1FilingInfo, "educatorExpenses">;

const accessorOf = (read: ReadField): { readonly [fieldId: string]: unknown } =>
  new Proxy(
    {},
    {
      get: (_, prop) => (typeof prop === "string" ? read(prop) : undefined),
    },
  );

/*
 * IRC section 86(b)(2) modified adjusted gross income for the $200,000
 * qualified residence ceiling (R&TC section 17053.91(b)(2)). Undefined while
 * federal AGI or an active exclusion waits; an Unsupported gap if Form 2555's
 * exclusion has one. Gaps on read lines propagate via gapsOnRead.ts.
 */
function section86MagiOnReturn(
  read: ReadField,
  baseInfo: Form3835FilingInfo,
): number | Unsupported | undefined {
  const info = baseInfo as MagiInfo;
  const federalAgi = numberOrBlank(read("form-1040.line.11b"));
  if (federalAgi === undefined) return undefined;
  const taxableSocialSecurity = numberOrBlank(read("form-1040.line.6b")) ?? 0;
  const taxExemptInterest = numberOrBlank(read("form-1040.line.2a")) ?? 0;
  const studentLoanInterest = numberOrBlank(read("schedule-1.1.line.21")) ?? 0;

  const accessor = accessorOf(read);
  let savingsBondExclusion = 0;
  let educatorExpenseReduction = 0;
  if (files(info, "form-8815")) {
    const line14 = numberOrBlank(read("form-8815.0.line.14_excludable_bond_interest"));
    if (line14 === undefined) {
      if (savingsBondExclusionWaits(accessor, info)) return undefined;
    } else {
      savingsBondExclusion = line14;
    }
    const educatorBefore = educatorExpensesBeforeExclusion(info);
    if (educatorBefore !== undefined) {
      educatorExpenseReduction = atLeast(
        0,
        educatorBefore - (numberOrBlank(read("schedule-1.1.line.11")) ?? 0),
      );
    }
  }

  let adoptionBenefitsExcluded = 0;
  if (files(info, "form-8839")) {
    if (info.adoptionPartIII === "waits" || info.adoptionPartIII === undefined) return undefined;
    if (info.adoptionPartIII === "applies") {
      const line30 = numberOrBlank(read("form-8839.1.line.30_total_excluded_benefits"));
      if (line30 === undefined) return undefined;
      adoptionBenefitsExcluded = line30;
    }
  }

  let foreignExcluded = 0;
  if (files2555(info)) {
    const excluded = excludedAmounts(accessor, info);
    if (excluded === undefined || isGap(excluded)) return excluded;
    foreignExcluded = excluded;
  }

  let americanSamoaExcluded = 0;
  if (files4563(info)) {
    const line15 = form4563Line15Total(info);
    if (line15 === undefined) return undefined;
    americanSamoaExcluded = line15;
  }

  if (puertoRicoWaits(info)) return undefined;
  const puertoRicoExcluded = puertoRicoExcludedIncome(info) ?? 0;

  return section86Magi({
    federalAgi,
    taxableSocialSecurity,
    taxExemptInterest,
    studentLoanInterest,
    savingsBondExclusion,
    educatorExpenseReduction,
    adoptionBenefitsExcluded,
    foreignExcluded,
    americanSamoaExcluded,
    puertoRicoExcluded,
  });
}

/* Line 2: pass-through K-1 credit in whole dollars; blank otherwise. Does not depend on MAGI. */
export function historicRehabLine2(info: Form3835FilingInfo): number | undefined {
  const rehab = info.historicRehab;
  const allocation = rehab?.allocation;
  if (allocation === undefined || rehab?.carryover === undefined) return undefined;
  const credit = allocation.currentYearCredit > 0 ? wholeCredit(allocation.currentYearCredit) : 0;
  return allocation.generatedBy === "pass_through_entity" && credit > 0 ? credit : undefined;
}

/*
 * Line 3: prior-year carryover in whole dollars, reduced by the IRC section
 * 50(a)(1)(B) recapture percentage on a disposition (IRC section 50(a)(5) via
 * R&TC section 17053.91(k)). Waits while allocation or carryover is missing,
 * or while a recapture event is incomplete and carryover > 0.
 */
export function historicRehabLine3(info: Form3835FilingInfo): number | undefined {
  const rehab = info.historicRehab;
  if (rehab?.allocation === undefined || rehab.carryover === undefined) return undefined;
  if (rehab.carryover > 0 && rehab.recaptureWaits) return undefined;
  if (rehab.carryover > 0 && rehab.recapture?.event === "disposition") {
    return carryoverAfterDisposition(
      rehab.carryover,
      rehab.recapture.placedInService as string,
      rehab.recapture.eventDate as string,
    );
  }
  return line3(rehab.carryover);
}

/*
 * Lines 1 to 4 from the stated inputs; undefined while one waits, or an
 * Unsupported gap if MAGI has one. Line 1 is the taxpayer's own CTCAC
 * allocation, line 2 a K-1 credit; the other is blank. A 2025 credit of 0 (a
 * later year of the credit) leaves both blank. For an own qualified residence
 * credit above 0, line 1 is disallowed if the taxpayer claimed one in the
 * prior nine taxable years (R&TC section 17053.91(a)(3)(A)) or if IRC section
 * 86(b)(2) MAGI exceeds $200,000 (R&TC section 17053.91(b)(2)).
 */
export function historicRehabLines(
  read: ReadField,
  info: Form3835FilingInfo,
): HistoricRehabLines | Unsupported | undefined {
  const rehab = info.historicRehab;
  const allocation = rehab?.allocation;
  const third = historicRehabLine3(info);
  if (allocation === undefined || third === undefined) return undefined;
  const credit = allocation.currentYearCredit > 0 ? wholeCredit(allocation.currentYearCredit) : 0;
  const passThrough = allocation.generatedBy === "pass_through_entity";
  let line1: number | undefined;
  if (!passThrough && credit > 0) {
    if (!allocation.qualifiedResidence) {
      line1 = credit;
    } else if (allocation.priorResidenceCreditInLastNineYears !== true) {
      const magi = section86MagiOnReturn(read, info);
      if (magi === undefined || isGap(magi)) return magi;
      if (residenceMagiEligible(magi)) line1 = credit;
    }
  }
  const line2 = passThrough && credit > 0 ? credit : undefined;
  return { line1, line2, line3: third, line4: line4(line1, line2, third) };
}

/*
 * Schedule P (540) column (a): line 4. 0 with no FTB 3835 or a line 4 of 0
 * (unless another confirmation number requires a separate FTB 3835); a gap;
 * undefined while a line waits. Above the $5,000,000 limit the credit is a gap.
 */
export function historicRehabCreditAvailable(
  read: ReadField,
  info: Form3835FilingInfo,
): number | Unsupported | undefined {
  if (!files3835(info)) return 0;
  const lines = historicRehabLines(read, info);
  if (lines === undefined || isGap(lines)) return lines;
  const otherNumbers = otherConfirmationNumbersGap(info);
  if (otherNumbers !== undefined) return otherNumbers;
  if (lines.line4 <= 0) return 0;
  const gap = historicRehabReturnGap(info);
  if (gap !== undefined) return gap;
  const line35 = numberOrBlank(read(LINE_35));
  if (line35 === undefined) return undefined;
  return limitCanBind(line35) ? OVER_BUSINESS_CREDIT_LIMIT : lines.line4;
}

/*
 * DECISION (2026-11-28, by the author): in Schedule P (540) Section B2 the
 * State Historic Rehabilitation Tax Credit (code 243) takes the line after
 * FTB 3592's College Access Tax Credit (code 235) and before FTB 3503's
 * natural heritage preservation credit (code 213) and FTB 3801-CR's passive
 * credits.
 * - Schedule P (540) Section B2: "Generally, it is to your advantage to apply
 *   credits with limited carryovers before credits with no limitation on
 *   carryover. However, you may apply credits with no limitation on carryover
 *   first, if that is to your advantage"
 *   (ca-540-sched-p-inst-2025::sec::section-b2-instructions::b01).
 * - FTB 3835: "the unused credit may be carried over for eight years"
 *   (ca-3835-inst-2025::sec::e-carryover::b01); FTB 3592's credit carries
 *   "for up to six years" (ca-3592-form-2025::sec::f-carryover::b01) and FTB
 *   3503's for 15 (ca-3503-form-2025::sec::f-carryover::b01). The Credit
 *   Table prints code 243 after both (ca-540-sched-p-inst-2025::sec::credit-table::b03).
 * The engine follows the carryover lengths, as decisions A147 and A151 order
 * the credits after the TTA credit: the shorter carryover goes first, so 6
 * years, then 8, then 15. The same order on every return; it changes dollars
 * only when the tax left cannot cover all of them.
 */
export function historicRehabScheduleLine(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const collegeAccess = collegeAccessSectionB2RowCount(read, info);
  if (collegeAccess === undefined || isGap(collegeAccess)) return collegeAccess;
  const before = collegeAccessScheduleLine(read, info);
  if (before === undefined) return undefined;
  // A gap of the College Access line means lines 16 to 19 are full before it.
  if (isGap(before)) return TOO_MANY_B2_CREDITS;
  const line = before + collegeAccess;
  return line > SECTION_B2_LAST_LINE ? TOO_MANY_B2_CREDITS : line;
}

/* The Section B2 credit row, or null with no credit to offset tax; a gap; undefined while it waits. */
export function historicRehabSectionB2Credit(
  read: ReadField,
  info: Info,
): { code: string; name: string; allowed: number } | null | Unsupported | undefined {
  const available = historicRehabCreditAvailable(read, info);
  if (typeof available !== "number") return available;
  if (available <= 0) return null;
  const line = historicRehabScheduleLine(read, info);
  if (typeof line !== "number") return line;
  return { code: HISTORIC_REHAB_CREDIT_CODE, name: HISTORIC_REHAB_CREDIT_NAME, allowed: available };
}

/* The Section B2 rows the credit takes ahead of FTB 3503 and the passive credits: 0 or 1. */
export function historicRehabSectionB2RowCount(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const credit = historicRehabSectionB2Credit(read, info);
  if (credit === undefined || isGap(credit)) return credit;
  return credit === null ? 0 : 1;
}

/*
 * FTB 3835 line 5a, the credit the return takes. With Schedule P (540), its
 * Section B2 line column (b) (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01;
 * "This amount may be less than the amount on line 4 if your credit is
 * limited by your tax liability", ca-3835-inst-2025::sec::line-5a-credit-claimed::b01).
 * Without it, line 4 up to the tax left after the credits before it (the
 * film, enterprise zone, TTA, California Competes and College Access credits): the same column
 * (b) rule. 0 with no FTB 3835 or a line 4 of 0.
 */
export function historicRehabCreditUsed(
  read: ReadField,
  info: Info,
): number | Unsupported | undefined {
  const available = historicRehabCreditAvailable(read, info);
  if (typeof available !== "number" || available <= 0) return available;
  if (files(info, "schedule-p")) {
    const line = historicRehabScheduleLine(read, info);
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
  const creditsBefore = sum(film, enterpriseZone, tta, competes, collegeAccess);
  return creditUsedUpToTax(available, before - creditsBefore);
}

/* The same for a reader typed with only the base filing info (Form 540, Schedule S, FTB 3804-CR). */
export const historicRehabCreditOnReturn = (
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined => historicRehabCreditUsed(read, info as Info);
