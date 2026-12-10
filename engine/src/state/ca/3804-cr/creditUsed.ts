/*
 * The PTE elective tax credit that the return takes: FTB 3804-CR Part II line 4.
 * It reads Form 540, Schedule S and Schedule P (540); Form 540 lines 43 to 45
 * and Schedule P (540) line 21 read it here. `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageCreditUsed } from "../3503/creditUsed.js";
import { competesCreditOnReturn } from "../3531/creditUsed.js";
import { repealedCreditsUsedTotal } from "../3540/creditUsed.js";
import { filmCreditsUsedTotal } from "../3541/creditUsed.js";
import { collegeAccessCreditOnReturn } from "../3592/creditUsed.js";
import { passiveCreditsUsedTotal } from "../3801-cr/creditUsed.js";
import type { Form3801CRInfo } from "../3801-cr/filingInfo.js";
import { enterpriseZoneCreditUsed } from "../3805z/creditUsed.js";
import { ttaCreditUsed } from "../3809/creditUsed.js";
import { historicRehabCreditOnReturn } from "../3835/creditUsed.js";
import { creditsBeforeSectionB2 } from "../540/creditBalance.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import type { ScheduleSFilingInfo } from "../schedule-s/filingInfo.js";
import { filesScheduleS, otherStateCreditTotal } from "../schedule-s/returnAmounts.js";
import type { Form3804CRFilingInfo } from "./filingInfo.js";
import { columnC, creditClaimed, partIILine2, taxLeftForCredit } from "./lines.js";

type ReadField = (fieldId: string) => unknown;
type Info = Form3804CRFilingInfo & Pick<ScheduleSFilingInfo, "otherStateCredits"> & Form3801CRInfo;

export const PTE_CREDIT_AVAILABLE = "form-3804-cr.0.part2.3_total_available_credit";
export const PTE_CREDIT_CLAIMED = "form-3804-cr.0.part2.4_credit_claimed_current_year";
export const SCHEDULE_P_PTE_CREDIT_USED =
  "schedule-p.3.part3.21_pte_elective_tax_credit_used_col_b";

export const files3804Cr = (info: BaseFilingInfo) =>
  info.mustFile?.["form-3804-cr"]?.value === true;

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

const NONRESIDENT_RETURN = unsupported(
  "Line 4 on a Form 540NR return needs the credit limits of Form 540NR and Schedule P (540NR), which have no rules yet.",
);
const NOT_FORM_540 = unsupported(
  "Line 4 is figured only against Form 540; a fiduciary return (Form 541) is not in the engine.",
);
/*
 * The part of line 3 that came through a disregarded single member LLC, in
 * whole dollars: the 2025 rows through one, and the 2024 carryover when it
 * came through one. The limit reaches "any credit carryover from prior years"
 * too (ca-rtc-2025::sec::s17039::g-2; ca-3804cr-inst-2025::sec::e-limitations::b01).
 */
export function pteLlcPart(info: Info): number {
  const rows = (info.pteCreditRows ?? []).filter((row) => row.throughDisregardedSmllc);
  const carryover =
    info.pteCreditCarryoverThroughSmllc === true ? partIILine2(info.pteCreditCarryover ?? 0) : 0;
  return sum(...rows.map((row) => columnC(row.credit ?? 0)), carryover);
}

/*
 * The most of line 3 the return may apply (../disregardedEntityCredit.ts):
 * line 3 with no credit through an LLC; undefined while the tax on the LLC's
 * income waits; a gap with more than one LLC.
 */
export const pteCreditCap = (info: Info, line3: number): number | Unsupported | undefined =>
  creditCapThroughLlc(line3, pteLlcPart(info), info.pteLlcTaxes);

/* A case line 4 does not handle, or undefined when it can be figured. */
export function pteCreditGap(info: Info): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  const llcPart = pteLlcPart(info);
  const cap = creditCapThroughLlc(llcPart, llcPart, info.pteLlcTaxes);
  return typeof cap === "object" ? cap : undefined;
}

/*
 * Line 4 (and Schedule P line 21) waits while the SMLLC answer for a carryover
 * above 0 is missing, or while the tax on the LLC's income is.
 */
export const pteCreditWaits = (info: Info) =>
  ((info.pteCreditCarryover ?? 0) > 0 && info.pteCreditCarryoverThroughSmllc === undefined) ||
  (pteLlcPart(info) > 0 && info.pteLlcTaxes === undefined);

/*
 * DECISION (2026-11-24, by the author, not reviewed by a person): the credit
 * is limited by the tax left, not by tentative minimum tax. Text A, the Form
 * 540 instructions: "the total amount you may claim for all credits is limited
 * by tentative minimum tax (TMT)"
 * (ca-540-inst-2025::sec::special-credits-and-nonrefundable-credits::b01).
 * Text B, this form's instructions: "This credit can reduce regular tax below
 * tentative minimum tax (TMT)" (ca-3804cr-inst-2025::sec::general-information::b03,
 * ::e-limitations::b01), and Schedule P (540) takes it in Section B4, below
 * line 11. The engine follows Text B: a form's own instructions decide, and
 * Text A is a general sentence that Schedule P's sections refine. The law
 * agrees: Revenue and Taxation Code section 17039(c)(1) says no credit reduces
 * the tax "below the tentative minimum tax, as defined by Section 17062, except
 * the following credits", and its item (AD) is "For taxable years beginning on
 * or after January 1, 2021, the credit allowed by Section 17052.10" (read on
 * 2026-11-25 from a public copy of the code; the library does not hold it).
 *
 * With no Schedule P (540): Form 540 line 35 less the credits applied before
 * this one, in Schedule P (540) Part III order: line 40 (Section A1), the
 * credit for prior year AMT (Section A2 line 10), the renter's credit (line 46,
 * Section B1), FTB 3801-CR's passive credits (Section B2 lines 16 to 19) and
 * the other state tax credit (Section B3 line 20). This credit
 * is Section B4 line 21, the last (ca-540-sched-p-inst-2025::sec::credit-table::b01,
 * ::pass-through-entity-pte-elective-tax-credit::b01). It "can reduce regular
 * tax below TMT" (ca-3804cr-inst-2025::sec::general-information::b03), so no
 * TMT floor applies. Undefined while any of them waits.
 */
export function taxBeforePteCredit(read: ReadField, info: Info): number | Unsupported | undefined {
  const tax = numberOrBlank(read("form-540.line.35_total_tax_after_credits"));
  if (tax === undefined) return undefined;
  const before = creditsBeforeSectionB2(read, info);
  if (before === undefined) return undefined;
  const otherState = filesScheduleS(info) ? otherStateCreditTotal(read, info) : 0;
  if (typeof otherState !== "number") return otherState;
  const passive = passiveCreditsUsedTotal(read, info);
  if (typeof passive !== "number") return passive;
  // FTB 3541's credits: Section A2 lines 6 and 7 and Section B2 before the passive credits.
  const film = filmCreditsUsedTotal(read, info);
  if (typeof film !== "number") return film;
  // FTB 3805Z's enterprise zone credit, then FTB 3809's TTA credit: Section B2 after the film credits.
  const enterpriseZone = enterpriseZoneCreditUsed(read, info);
  if (typeof enterpriseZone !== "number") return enterpriseZone;
  const tta = ttaCreditUsed(read, info);
  if (typeof tta !== "number") return tta;
  // FTB 3531's, FTB 3592's, FTB 3835's, then FTB 3503's credit: Section B2 after the TTA credit.
  const competes = competesCreditOnReturn(read, info);
  if (typeof competes !== "number") return competes;
  const collegeAccess = collegeAccessCreditOnReturn(read, info);
  if (typeof collegeAccess !== "number") return collegeAccess;
  const historicRehab = historicRehabCreditOnReturn(read, info);
  if (typeof historicRehab !== "number") return historicRehab;
  const heritage = naturalHeritageCreditUsed(read, info);
  if (typeof heritage !== "number") return heritage;
  // FTB 3540's Section B2 credits: after FTB 3503's (3540/repealedCredits.ts).
  const repealed = repealedCreditsUsedTotal(read, info);
  if (typeof repealed !== "number") return repealed;
  return taxLeftForCredit(tax, [
    ...before,
    film,
    enterpriseZone,
    tta,
    competes,
    collegeAccess,
    historicRehab,
    heritage,
    repealed,
    passive,
    otherState,
  ]);
}

/*
 * Line 4. With Schedule P (540) completed, its line 21 column (b)
 * (ca-540-sched-p-inst-2025::sec::how-to-claim-your-credits::b01); without
 * it, line 3 up to the tax left (ca-3804cr-inst-2025::sec::line-4-credit-claimed::b01)
 * and up to the LLC cap (pteCreditCap). Line 3 at 0 takes nothing; the part
 * the cap holds back stays in line 5, the carryover (ca-rtc-2025::sec::s17039::g-3).
 */
export function pteCreditClaimed(
  read: ReadField,
  info: Info,
  line3: number,
): number | Unsupported | undefined {
  const gap = pteCreditGap(info);
  if (gap !== undefined) return gap;
  if (line3 <= 0) return 0;
  if (pteCreditWaits(info)) return undefined;
  if (files(info, "schedule-p")) return numberOrBlank(read(SCHEDULE_P_PTE_CREDIT_USED));
  const cap = pteCreditCap(info, line3);
  if (typeof cap !== "number") return cap;
  const taxLeft = taxBeforePteCredit(read, info);
  return typeof taxLeft === "number" ? Math.min(creditClaimed(line3, taxLeft), cap) : taxLeft;
}

/*
 * The credit Form 540 lines 43 to 45 take: line 4, 0 with no FTB 3804-CR.
 * A gap passes through, so Form 540 never drops the credit in silence.
 * Undefined while line 4 waits.
 */
export function pteCreditOnReturn(read: ReadField, info: Info): number | Unsupported | undefined {
  if (!files3804Cr(info)) return 0;
  const gap = pteCreditGap(info);
  if (gap !== undefined) return gap;
  return numberOrBlank(read(PTE_CREDIT_CLAIMED));
}
