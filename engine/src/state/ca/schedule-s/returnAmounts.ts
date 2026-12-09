/*
 * The amounts Schedule S takes from the rest of the return (lines 2 and 4), and
 * the credit of every copy. Schedule S, Form 540 line 43 and Schedule P (540)
 * line 20 read them the same way: `read` takes a full field id.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { naturalHeritageCreditUsed } from "../3503/creditUsed.js";
import { prisonLaborCreditOnReturn } from "../3507/creditUsed.js";
import { PRIOR_YEAR_AMT_CREDIT_USED, priorYearAmtCreditWaits } from "../3510/creditUsed.js";
import { competesCreditOnReturn } from "../3531/creditUsed.js";
import { repealedCreditsUsedTotal } from "../3540/creditUsed.js";
import { filmCreditsUsedTotal } from "../3541/creditUsed.js";
import { agTransportCreditOnReturn } from "../3547/creditUsed.js";
import { disabledAccessCreditOnReturn } from "../3548/creditUsed.js";
import { newEmploymentCreditOnReturn } from "../3554/creditUsed.js";
import { collegeAccessCreditOnReturn } from "../3592/creditUsed.js";
import { passiveCreditsUsedTotal } from "../3801-cr/creditUsed.js";
import { enterpriseZoneCreditUsed } from "../3805z/creditUsed.js";
import { lambraCreditOnReturn } from "../3807/creditUsed.js";
import { meaCreditOnReturn } from "../3808/creditUsed.js";
import { ttaCreditUsed } from "../3809/creditUsed.js";
import { freshFruitCreditOnReturn } from "../3814/creditUsed.js";
import { highRoadCreditOnReturn } from "../3820/creditUsed.js";
import { cannabisEquityCreditOnReturn } from "../3821/creditUsed.js";
import { homelessHiringCreditOnReturn } from "../3831/creditUsed.js";
import { historicRehabCreditOnReturn } from "../3835/creditUsed.js";
import type { OtherStateCreditInput, ScheduleSFilingInfo } from "./filingInfo.js";
import { scheduleSLines, type ScheduleSLines } from "./lines.js";

export type ReadField = (fieldId: string) => unknown;

export const NOT_FORM_540 = unsupported(
  "Schedule S for a nonresident or part-year resident takes Form 540NR lines 32 and 63 (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01); the engine fills it only for a Form 540 filer.",
);

/*
 * The credits that Form 540 line 47 adds, other than this credit: lines 40 and
 * 46 here, and each credit of lines 43 to 45 read from its own source in
 * californiaTaxLiability below (the credit for prior year AMT from Schedule P
 * (540) line 10 column (b), the passive, prison inmate labor, film, Section A2
 * and Section B2 credits from their forms). Form 540 lines 43 to 45 can hold
 * this credit, so reading them would make line 2 depend on its own credit. The
 * PTE elective tax credit is the one credit line 2 leaves out.
 */
const OTHER_CREDIT_LINES = [
  "form-540.line.40_child_dependent_care_credit",
  PRIOR_YEAR_AMT_CREDIT_USED,
  "form-540.line.46_renters_credit",
];

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;

/*
 * Line 2: "Residents – Form 540, line 48 (without other state tax credit and PTE
 * elective tax credit)" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01):
 * line 35 less the other credits of line 47, not less than 0. Line 2 is built
 * from line 35 and never subtracts the PTE elective tax credit (FTB 3804-CR),
 * so nothing needs adding back. With FTB 3506 or FTB 3510
 * filed, the line waits for its credit, as Form 540 line 47 does.
 */
export function californiaTaxLiability(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (!files(info, "form-540")) return NOT_FORM_540;
  const line35 = numberOrBlank(read("form-540.line.35_total_tax_after_credits"));
  if (line35 === undefined) return undefined;
  if (files(info, "form-3506")) {
    const credit = numberOrBlank(read("form-3506.0.line.12_child_dependent_care_credit"));
    if (credit === undefined) return undefined;
    if (credit > 0 && numberOrBlank(read(OTHER_CREDIT_LINES[0])) === undefined) return undefined;
  }
  if (priorYearAmtCreditWaits(read, info)) return undefined;
  // FTB 3801-CR's passive credits and FTB 3507's credit are on line 43 to 45 too; read from their source, as above.
  const passive = passiveCreditsUsedTotal(read, info);
  if (typeof passive !== "number") return passive;
  const prisonLabor = prisonLaborCreditOnReturn(read, info);
  if (typeof prisonLabor !== "number") return prisonLabor;
  // FTB 3541's credits are on lines 43 to 45 too; read from their source.
  const film = filmCreditsUsedTotal(read, info);
  if (typeof film !== "number") return film;
  /*
   * On lines 43 to 45 too, in Schedule P (540) order: FTB 3807's LAMBRA credit,
   * FTB 3831's Homeless Hiring Tax Credit, FTB 3554's New Employment Credit, FTB 3814's new donated fresh fruits or
   * vegetables credit, FTB 3821's cannabis equity tax credit, FTB 3820's high-road cannabis credit, FTB 3808's MEA hiring credit, FTB 3548's disabled access credit and FTB 3547's
   * credit (Section A2), then
   * FTB 3805Z's enterprise zone, FTB 3809's TTA, FTB 3531's California
   * Competes, FTB 3592's College Access,
   * FTB 3835's State Historic Rehabilitation and FTB 3503's natural heritage
   * preservation credits (Section B2).
   */
  const lambra = lambraCreditOnReturn(read, info);
  if (typeof lambra !== "number") return lambra;
  const homelessHiring = homelessHiringCreditOnReturn(read, info);
  if (typeof homelessHiring !== "number") return homelessHiring;
  const newEmployment = newEmploymentCreditOnReturn(read, info);
  if (typeof newEmployment !== "number") return newEmployment;
  const freshFruit = freshFruitCreditOnReturn(read, info);
  if (typeof freshFruit !== "number") return freshFruit;
  // FTB 3821's cannabis equity tax credit, after code 238 in Section A2.
  const cannabisEquity = cannabisEquityCreditOnReturn(read, info);
  if (typeof cannabisEquity !== "number") return cannabisEquity;
  const highRoad = highRoadCreditOnReturn(read, info);
  if (typeof highRoad !== "number") return highRoad;
  const mea = meaCreditOnReturn(read, info);
  if (typeof mea !== "number") return mea;
  const disabledAccess = disabledAccessCreditOnReturn(read, info);
  if (typeof disabledAccess !== "number") return disabledAccess;
  const agTransport = agTransportCreditOnReturn(read, info);
  if (typeof agTransport !== "number") return agTransport;
  const enterpriseZone = enterpriseZoneCreditUsed(read, info);
  if (typeof enterpriseZone !== "number") return enterpriseZone;
  const tta = ttaCreditUsed(read, info);
  if (typeof tta !== "number") return tta;
  const competes = competesCreditOnReturn(read, info);
  if (typeof competes !== "number") return competes;
  const collegeAccess = collegeAccessCreditOnReturn(read, info);
  if (typeof collegeAccess !== "number") return collegeAccess;
  const historicRehab = historicRehabCreditOnReturn(read, info);
  if (typeof historicRehab !== "number") return historicRehab;
  const heritage = naturalHeritageCreditUsed(read, info);
  if (typeof heritage !== "number") return heritage;
  // FTB 3540's repealed credits (Sections A2 and B2) are on lines 43 to 45 too.
  const repealed = repealedCreditsUsedTotal(read, info);
  if (typeof repealed !== "number") return repealed;
  const otherCredits = sum(
    ...OTHER_CREDIT_LINES.map(read),
    passive,
    prisonLabor,
    film,
    lambra,
    homelessHiring,
    newEmployment,
    freshFruit,
    cannabisEquity,
    highRoad,
    mea,
    disabledAccess,
    agTransport,
    enterpriseZone,
    tta,
    competes,
    collegeAccess,
    historicRehab,
    heritage,
    repealed,
  );
  return atLeast(0, line35 - otherCredits);
}

/*
 * Line 4: "Residents – Form 540, line 17, and any lump-sum distribution from
 * Schedule G-1" (ca-540-sched-s-inst-2025::sec::part-ii-figure-your-other-state-tax-credit::b01).
 * The lump sum is what Schedule G-1 taxes apart from AGI: the capital gain of
 * Part II (line 6) and the taxable amount of Part III (line 10) (QUESTIONS.md).
 * Waits while Schedule G-1 files and its tax (line 28, or line 7 with Part II only) is not figured.
 */
export function californiaAdjustedGrossIncome(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  if (!files(info, "form-540")) return NOT_FORM_540;
  const line17 = numberOrBlank(read("form-540.line.17_ca_agi"));
  if (line17 === undefined) return undefined;
  if (!files(info, "schedule-g-1")) return line17;
  const g1Tax =
    numberOrBlank(read("schedule-g-1.0.line.28_tax_on_lump_sum_distribution")) ??
    numberOrBlank(read("schedule-g-1.0.line.7_capital_gain_election_tax"));
  if (g1Tax === undefined) {
    return undefined;
  }
  return sum(
    line17,
    read("schedule-g-1.0.line.6_capital_gain_1099r_box_3"),
    read("schedule-g-1.0.line.10_total_taxable_amount"),
  );
}

const isUnsupported = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/*
 * Line 7 with a joint other-state return and separate California returns:
 * the joint tax "in proportion to the income reported on each California tax
 * return" (ca-540-sched-s-inst-2025::sec::b-application-of-the-credit::b01),
 * this return's Form 540 line 17 over both returns' (QUESTIONS.md, item 7).
 * Undefined while line 17 waits.
 */
function taxPaidShare(read: ReadField, input: OtherStateCreditInput, taxPaid: number) {
  const spouseIncome = input.spouseCaliforniaIncome;
  if (spouseIncome === undefined) return taxPaid;
  const ownIncome = numberOrBlank(read("form-540.line.17_ca_agi"));
  if (ownIncome === undefined) return undefined;
  if (ownIncome <= 0) return 0;
  const bothIncomes = ownIncome + atLeast(0, spouseIncome);
  return roundDollars((taxPaid * ownIncome) / bothIncomes);
}

/* One copy's lines; undefined while a stated answer or a return amount waits. */
export function copyLines(
  read: ReadField,
  info: BaseFilingInfo,
  input: OtherStateCreditInput,
): ScheduleSLines | Unsupported | undefined {
  const californiaTax = californiaTaxLiability(read, info);
  const californiaAgi = californiaAdjustedGrossIncome(read, info);
  if (isUnsupported(californiaTax)) return californiaTax;
  if (isUnsupported(californiaAgi)) return californiaAgi;
  const { items, otherStateAdjustedGrossIncome } = input;
  if (californiaTax === undefined || californiaAgi === undefined) return undefined;
  if (input.answersMissing === true || input.taxPaid === undefined) return undefined;
  const taxPaid = taxPaidShare(read, input, input.taxPaid);
  if (items === undefined || taxPaid === undefined || otherStateAdjustedGrossIncome === undefined) {
    return undefined;
  }
  return scheduleSLines({
    californiaTax,
    californiaAgi,
    items,
    taxPaid,
    otherStateAdjustedGrossIncome,
  });
}

/*
 * "Add the credits from each state's Schedule S, line 12 and enter the total on
 * your tax return" (ca-540-sched-s-inst-2025::sec::specific-line-instructions::b01).
 * Undefined while any copy waits.
 */
export function otherStateCreditTotal(
  read: ReadField,
  info: ScheduleSFilingInfo,
): number | Unsupported | undefined {
  let total = 0;
  for (const input of info.otherStateCredits ?? []) {
    const lines = copyLines(read, info, input);
    if (lines === undefined || isUnsupported(lines)) return lines;
    total += lines.line12;
  }
  return total;
}

/* Schedule S is on the return. */
export const filesScheduleS = (info: BaseFilingInfo) => files(info, "schedule-s");
