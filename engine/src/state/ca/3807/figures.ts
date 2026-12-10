/*
 * FTB 3807's figures from the filing info and the return, by full field id:
 * Worksheet II, Schedule Z Part I, the credit Schedule P (540) is offered and
 * Schedule Z Part II. The form's bindings, Schedule P (540), Form 540 lines 43
 * to 45, Schedule S line 2 and Schedule CA (540) line 9b3 all figure them
 * here, so no reader waits on a line that has a gap. Each is the figures, the
 * reason the engine cannot figure them, or undefined while an input waits.
 */

import { FIRST_LAMBRA_NOL_YEAR, LAST_LAMBRA_NOL_YEAR } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, roundDollars } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { californiaTaxOn } from "../3800-ca/tax.js";
import { suspendedOf, type Info as Form3805VInfo } from "../3805v/figures.js";
import { creditCapThroughLlc } from "../disregardedEntityCredit.js";
import type { Form3807FilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  creditOffered,
  FIRST_20_YEAR_NOL_YEAR,
  FIRST_UNEXPIRED_HIRING_YEAR,
  modifiedTaxableIncome,
  scheduleZPartI,
  scheduleZPartII,
  worksheetII,
  type ScheduleZPartI,
  type ScheduleZPartII,
  type WorksheetII,
} from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3807FilingInfo & Form3805VInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3807 = (info: BaseFilingInfo) => files(info, "form-3807");

const NONRESIDENT_RETURN = unsupported(
  "FTB 3807 on a Form 540NR return reads Schedule CA (540NR) and Form 540NR line 42, which the engine does not figure for this form.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3807 is figured only for an individual on Form 540; a fiduciary or entity return (Form 541, 100, 100S, 109) is not in the engine.",
);
const MULTIPLE_LAMBRA_BUSINESSES = unsupported(
  '"Attach a separate form FTB 3807 for each LAMBRA business you operate and invest in that is located within a former LAMBRA" (ca-3807-booklet-2025::sec::how-to-claim-deductions-and-credit-carryovers::b01; ::part-ii-portion-of-business-attributable-to-the-lambra::b01); the engine fills one copy of the form and cannot compute separate apportionment factors and credit limitations.',
);
/*
 * All LAMBRAs were repealed as of January 1, 2014 and no sales or use tax
 * credit could be generated after 2013
 * (ca-3807-booklet-2025::sec::line-1b-sales-or-use-tax-credit-carryover::b01);
 * the remaining carryover runs only 10 taxable years from 2014
 * (::lambra-credits-carryover-period::b01). The resolver reads it as 0 when
 * the taxpayer states that no business credit limitation extended its period
 * (zoneCarryoverPeriods.ts), so a carryover above 0 here is one whose period
 * was extended, by a number of years the engine does not know.
 */
const SALES_CREDIT_PAST_ITS_PERIOD = unsupported(
  "A LAMBRA sales or use tax credit carries over only 10 years from 2014 (ca-3807-booklet-2025::sec::lambra-credits-carryover-period::b01), and the taxpayer states that a business credit limitation extended that period by the years it did not allow the credit (::general-information::b03; R&TC §§ 17039.2(e), 17039.3(f), 17039.4(i)); the engine does not know those years, so it cannot tell whether the credit reaches 2025.",
);
const HIRING_CREDIT_PAST_ITS_PERIOD = unsupported(
  "A LAMBRA hiring credit generated before 2015 carries over only 10 taxable years (ca-3807-booklet-2025::sec::lambra-credits-carryover-period::b01, ::line-1a-hiring-credit-carryover::b01), so that part ran out before 2025 unless a business credit limitation extended its period (::general-information::b03; R&TC §§ 17039.3(f), 17039.4(i)). The carryover is one total with only its earliest year, so the engine cannot tell how much of it was generated before 2015.",
);
export const HIRING_CREDIT_EXPIRES_AFTER_2025 = unsupported(
  "A LAMBRA hiring credit generated in 2015 reaches the end of its 10-year carryover period in 2025 (ca-3807-booklet-2025::sec::lambra-credits-carryover-period::b01), so unused credit carries past 2025 only when an earlier year's $5,000,000 business credit limitation extended its carryover period (::general-information::b03; R&TC §§ 17039.3(f), 17039.4(i)); the engine does not track that extension.",
);
const NOL_YEAR_OUTSIDE = unsupported(
  `A LAMBRA NOL carryover is stated for a year outside Worksheet II's lines 8a to 8m (${FIRST_LAMBRA_NOL_YEAR} to ${LAST_LAMBRA_NOL_YEAR}); no LAMBRA NOL arises after 2013 (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b01).`,
);
const NOL_BEFORE_DESIGNATION = unsupported(
  "A 2001 LAMBRA NOL carryover is stated for San Diego Naval Training Center (designated 6/1/2001) or Tustin Legacy (designated 9/1/2001); a business cannot generate LAMBRA NOLs before the first taxable year beginning on or after its designation date (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b05, ::former-lambra-designation::b01).",
);
const PRE_2008_NOL = unsupported(
  "A LAMBRA NOL from before 2008 has a 15-year carryover period (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b05), and the taxpayer states that an NOL suspension denied its deduction, which extends the period by one to four years for each suspension (R&TC §§ 17276.3(b), 17276.21(b), 17276.23(b), 17276.24(b)); the engine does not know which suspensions denied it, so it cannot tell whether the loss reaches 2025 or 2026 (lines 3b and 3c).",
);
const SAME_YEAR_OTHER_NOL = unsupported(
  "A LAMBRA NOL carryover shares a loss year with another California NOL carryover (FTB 3805V, FTB 3805Z, or FTB 3809); electing a LAMBRA NOL prohibits carrying over other NOLs from the same loss year (ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b06; R&TC § 17276.7(d)), and the engine does not track whether a same-year loss relates to LAMBRA activities.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3807-booklet-2025::sec::general-information::b02) can apply to the LAMBRA credits; the engine does not figure them.",
);

/* San Diego Naval Training Center (6/1/2001) and Tustin Legacy (9/1/2001): first eligible calendar year was 2002. */
const MID_2001_LAMBRA_NAMES = /san\s+diego|naval\s+training|tustin/i;

/* A case of the whole return the engine does not handle, else undefined. */
export function lambraReturnGap(info: Form3807FilingInfo): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (info.lambraMultipleBusinesses === true) return MULTIPLE_LAMBRA_BUSINESSES;
  return undefined;
}

/* True when a positive hiring carryover is waiting on its earliest origination year. */
export const hiringOriginationYearWaits = (info: Form3807FilingInfo): boolean =>
  (info.lambraHiringCarryover ?? 0) > 0 && info.lambraHiringCreditOriginationYear === undefined;

/* A case of the credit inputs the credit columns do not figure, else undefined. */
export function lambraCreditInputGap(info: Form3807FilingInfo): Unsupported | undefined {
  if (!hasLambraCredit(info)) return undefined;
  if ((info.lambraSalesUseCarryover ?? 0) > 0) return SALES_CREDIT_PAST_ITS_PERIOD;
  const hiring = info.lambraHiringCarryover ?? 0;
  const originYear = info.lambraHiringCreditOriginationYear;
  if (hiring > 0 && originYear !== undefined && originYear < FIRST_UNEXPIRED_HIRING_YEAR) {
    return HIRING_CREDIT_PAST_ITS_PERIOD;
  }
  return undefined;
}

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* The return as a record of full field ids, for FTB 3805V's suspension test. */
const recordOf = (read: ReadField): Record<string, unknown> =>
  new Proxy({}, { get: (_, key) => (typeof key === "string" ? read(key) : undefined) });

/*
 * Worksheet II, with the NOL suspension test of FTB 3805V (the same rule:
 * suspended for 2025 when net business income and modified AGI are each
 * $1,000,000 or more, ca-3807-booklet-2025::sec::part-iii-net-operating-loss-nol-carryover-and-deduction::b01;
 * state/ca/3805v/figures.ts). No carryover stated: every total is 0.
 */
export function worksheetIIOf(read: ReadField, info: Info): WorksheetII | Unsupported | undefined {
  const gap = lambraReturnGap(info);
  if (gap !== undefined) return gap;
  const rows = info.lambraNolCarryovers;
  if (rows === undefined) return undefined;
  const carried = rows.filter((row) => row.carryover > 0);
  if (carried.length === 0) return worksheetII(0, rows, false);
  const outside = (year: number) => year < FIRST_LAMBRA_NOL_YEAR || year > LAST_LAMBRA_NOL_YEAR;
  if (carried.some((row) => outside(row.yearOfLoss))) return NOL_YEAR_OUTSIDE;
  if (
    carried.some((row) => row.yearOfLoss === FIRST_LAMBRA_NOL_YEAR) &&
    MID_2001_LAMBRA_NAMES.test(info.lambraBusiness?.lambraName ?? "")
  ) {
    return NOL_BEFORE_DESIGNATION;
  }
  const otherYears = new Set(info.lambraOtherNolYears ?? []);
  if (carried.some((row) => otherYears.has(row.yearOfLoss))) return SAME_YEAR_OTHER_NOL;
  if (carried.some((row) => row.yearOfLoss < FIRST_20_YEAR_NOL_YEAR)) return PRE_2008_NOL;
  const income = info.lambraBusinessIncome;
  if (income === undefined) return undefined;
  const suspended = suspendedOf(recordOf(read), info);
  if (suspended === undefined || isGap(suspended)) return suspended;
  return worksheetII(modifiedTaxableIncome(income), rows, suspended);
}

/* The LAMBRA NOL deduction (line 3b): 0 with no FTB 3807. */
export function lambraNolDeduction(read: ReadField, info: Info): number | Unsupported | undefined {
  if (!files3807(info)) return 0;
  const figures = worksheetIIOf(read, info);
  if (figures === undefined || isGap(figures)) return figures;
  return figures.totalDeducted;
}

/* Schedule Z, Part I; undefined while the income, the NOL, the filing status or line 35 waits. */
export function partIOf(read: ReadField, info: Info): ScheduleZPartI | Unsupported | undefined {
  const nol = worksheetIIOf(read, info);
  if (nol === undefined || isGap(nol)) return nol;
  const income = info.lambraBusinessIncome;
  const status = info.filingStatus;
  const line35 = numberOrBlank(read(FORM_540_LINE_35));
  if (income === undefined || status === undefined || line35 === undefined) return undefined;
  return scheduleZPartI(income, nol.totalDeducted, line35, (amount) =>
    californiaTaxOn(amount, status),
  );
}

/* Both credit carryovers in whole dollars; undefined while one waits. */
export function carryoversOf(info: Info): { hiring: number; salesUse: number } | undefined {
  const hiring = info.lambraHiringCarryover;
  const salesUse = info.lambraSalesUseCarryover;
  if (hiring === undefined || salesUse === undefined) return undefined;
  return { hiring: roundDollars(hiring), salesUse: roundDollars(salesUse) };
}

/* The return has a LAMBRA credit carryover above 0 (Schedule Z is completed). */
export const hasLambraCredit = (info: Form3807FilingInfo): boolean =>
  (info.lambraHiringCarryover ?? 0) + (info.lambraSalesUseCarryover ?? 0) > 0;

/*
 * Schedule P (540) Section A2 column (a) for code 198 (lines.ts,
 * creditOffered): 0 with no FTB 3807 or no credit carryover. Above $5,000,000
 * of tax the business credit limit can bind, and the engine does not figure it.
 * Undefined while the tax on the income of a disregarded LLC waits
 * (lambraCreditCap).
 */
export function lambraCreditOffered(read: ReadField, info: Info): number | Unsupported | undefined {
  const offered = offeredBeforeLlcLimit(read, info);
  if (typeof offered !== "number" || offered <= 0) return offered;
  const cap = capOf(info, offered);
  return typeof cap === "number" ? offered : cap;
}

/*
 * The most of the offered credit Schedule P (540) column (b) may take. "If a
 * taxpayer owns an interest in a disregarded business entity, the amount of
 * the credit carryover that can be utilized is limited to the difference
 * between the taxpayer's regular tax computed with the income of the
 * disregarded entity, and the taxpayer's regular tax computed without the
 * income of the disregarded entity"
 * (ca-3807-booklet-2025::sec::schedule-z-computation-of-credit-carryover-limitations::b03;
 * ca-rtc-2025::sec::s17039::g-2; ../disregardedEntityCredit.ts). The whole
 * carryover is the business's, so a business that is a disregarded LLC has
 * all of it limited. The offered credit with no such LLC, 0 with no credit;
 * undefined while it waits; a gap.
 */
export function lambraCreditCap(read: ReadField, info: Info): number | Unsupported | undefined {
  const offered = lambraCreditOffered(read, info);
  if (typeof offered !== "number" || offered <= 0) return offered;
  return capOf(info, offered);
}

const capOf = (info: Info, offered: number) =>
  creditCapThroughLlc(
    offered,
    info.lambraBusiness?.throughDisregardedEntity === true ? offered : 0,
    info.lambraLlcTaxes,
  );

/* The offered credit before the limit on a disregarded LLC's credit. */
function offeredBeforeLlcLimit(read: ReadField, info: Info): number | Unsupported | undefined {
  if (!files3807(info)) return 0;
  const gap = lambraReturnGap(info);
  if (gap !== undefined) return gap;
  const carryovers = carryoversOf(info);
  if (carryovers === undefined) return undefined;
  if (carryovers.hiring + carryovers.salesUse <= 0) return 0;
  if (hiringOriginationYearWaits(info)) return undefined;
  const inputGap = lambraCreditInputGap(info);
  if (inputGap !== undefined) return inputGap;
  const partI = partIOf(read, info);
  if (partI === undefined || isGap(partI)) return partI;
  if (partI.line6b > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return creditOffered(partI.line7, carryovers.hiring, carryovers.salesUse);
}

/* Schedule Z, Part II from the credit Schedule P (540) column (b) lets the return use. */
export function partIIOf(
  read: ReadField,
  info: Info,
  used: number,
): ScheduleZPartII | Unsupported | undefined {
  const carryovers = carryoversOf(info);
  if (carryovers === undefined) return undefined;
  if (carryovers.hiring + carryovers.salesUse > 0) {
    if (hiringOriginationYearWaits(info)) return undefined;
    const inputGap = lambraCreditInputGap(info);
    if (inputGap !== undefined) return inputGap;
  }
  const partI = partIOf(read, info);
  if (partI === undefined || isGap(partI)) return partI;
  return scheduleZPartII(partI.line7, carryovers.hiring, carryovers.salesUse, used);
}
