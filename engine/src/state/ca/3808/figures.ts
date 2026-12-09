/*
 * FTB 3808's figures from the filing info and the return, by full field id:
 * Schedule Z Part I, the credit Schedule P (540) is offered and Schedule Z
 * Part II. The form's bindings, Schedule P (540), FTB 3548's, FTB 3547's and
 * FTB 3540's Section A2 lines, Form 540 lines 43 to 45 and Schedule S line 2
 * all figure them here. Each is the figures, the reason the engine cannot
 * figure them, or undefined while an input waits.
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { numberOrBlank, roundDollars } from "../../../money.js";
import { unsupported, type Unsupported } from "../../../types.js";
import { californiaTaxOn } from "../3800-ca/tax.js";
import type { Form3808FilingInfo } from "./filingInfo.js";
import {
  BUSINESS_CREDIT_LIMIT,
  creditOffered,
  isQualifyingMeaSicCode,
  scheduleZPartI,
  scheduleZPartII,
  type ScheduleZPartI,
  type ScheduleZPartII,
} from "./lines.js";

export type ReadField = (fieldId: string) => unknown;
export type Info = Form3808FilingInfo;

const FORM_540_LINE_35 = "form-540.line.35_total_tax_after_credits";

const files = (info: BaseFilingInfo, formId: string) => info.mustFile?.[formId]?.value === true;
export const files3808 = (info: BaseFilingInfo) => files(info, "form-3808");

const NONRESIDENT_RETURN = unsupported(
  "FTB 3808 on a Form 540NR return reads Form 540NR line 42 and Schedule P (540NR), which the engine does not figure for this form.",
);
const NOT_FORM_540 = unsupported(
  "FTB 3808 is figured only for an individual on Form 540; a fiduciary or entity return (Form 541, 100, 100S, 100W, 109) is not in the engine.",
);
const DISREGARDED_ENTITY = unsupported(
  "An MEA hiring credit carryover from a disregarded business entity is limited to the regular tax with the entity's income less the regular tax without it (ca-3808-booklet-2025::sec::other-limitations::b01), which needs the tax figured twice; the engine does not figure it.",
);
const OVER_BUSINESS_CREDIT_LIMIT = unsupported(
  "Form 540 line 35 is over $5,000,000, so the business credit limitation and the FTB 3870 election (ca-3808-booklet-2025::sec::credit-limitation::b01, ::line-1b-credit-amount-to-be-elected-as-refundable-in-future-years::b01) can apply to the MEA credit; the engine does not figure them.",
);
const NON_QUALIFYING_SIC = unsupported(
  "The stated SIC code is outside the qualifying 1987 SIC codes for the MEA hiring credit (0211–0291, 0723, or 2011–3999; ca-3808-booklet-2025::sec::standard-industrial-classification-manual-1987-edition-partial-listing::b03); repealed R&TC § 17053.47 is absent from the library to confirm whether a non-qualifying current-year SIC disallows prior-year carryovers.",
);
const PRE_2016_CARRYOVER = unsupported(
  "The prior-year MEA hiring credit carryover includes a credit generated before January 1, 2016, which is subject to the 10-year carryover period (ca-3808-booklet-2025::sec::expired-mea-credits-carryover-period::b01, ::credit-limitations::b01, ::credit-limitation::b02) and may have expired or be expiring after 2025 unless extended by prior $5,000,000 limitation years (repealed R&TC § 17053.47 is absent from the library); the engine does not track carryover origination years or extensions.",
);

const isGap = (value: unknown): value is Unsupported =>
  typeof value === "object" && value !== null && "unsupported" in value;

/* A case of the whole return the engine does not handle, else undefined. */
export function meaReturnGap(info: Info): Unsupported | undefined {
  if (files(info, "form-540nr")) return NONRESIDENT_RETURN;
  if (!files(info, "form-540")) return NOT_FORM_540;
  if (info.meaBusiness?.throughDisregardedEntity === true) return DISREGARDED_ENTITY;
  if (
    info.meaBusiness?.sicCode !== undefined &&
    !isQualifyingMeaSicCode(info.meaBusiness.sicCode)
  ) {
    return NON_QUALIFYING_SIC;
  }
  return undefined;
}

/* The return has a hiring credit carryover above 0 (Schedule Z is completed). */
export const hasMeaCredit = (info: Info): boolean => (info.meaHiringCarryover ?? 0) > 0;

/* The hiring credit carryover in whole dollars, or a gap when it includes a pre-2016 credit; undefined while it waits. */
export function hiringCarryoverOf(info: Info): number | Unsupported | undefined {
  if (info.meaCarryoverPre2016 === true && (info.meaHiringCarryover ?? 0) > 0) {
    return PRE_2016_CARRYOVER;
  }
  return roundDollars(info.meaHiringCarryover);
}

/* Schedule Z, Part I; undefined while the income, the filing status or line 35 waits. */
export function partIOf(read: ReadField, info: Info): ScheduleZPartI | Unsupported | undefined {
  const gap = meaReturnGap(info);
  if (gap !== undefined) return gap;
  const income = info.meaBusinessIncome;
  const status = info.filingStatus;
  const line35 = numberOrBlank(read(FORM_540_LINE_35));
  if (income === undefined || status === undefined || line35 === undefined) return undefined;
  return scheduleZPartI(income, line35, (amount) => californiaTaxOn(amount, status));
}

/*
 * Schedule P (540) Section A2 column (a) for code 211 (lines.ts,
 * creditOffered): 0 with no FTB 3808 or no carryover. Above $5,000,000 of tax
 * the business credit limit can bind, and the engine does not figure it.
 */
export function meaCreditOffered(
  read: ReadField,
  info: BaseFilingInfo,
): number | Unsupported | undefined {
  const form = info as Info;
  if (!files3808(form)) return 0;
  const hiring = hiringCarryoverOf(form);
  if (hiring === undefined || isGap(hiring)) return hiring;
  if (hiring <= 0) return 0;
  const partI = partIOf(read, form);
  if (partI === undefined || isGap(partI)) return partI;
  if (partI.line4b > BUSINESS_CREDIT_LIMIT) return OVER_BUSINESS_CREDIT_LIMIT;
  return creditOffered(partI.line5, hiring);
}

/* 1 when the return offers the MEA credit in Section A2, for the lines after it; a gap or a wait passes through. */
export function meaA2Count(read: ReadField, info: BaseFilingInfo) {
  const offered = meaCreditOffered(read, info);
  if (typeof offered !== "number") return offered;
  return offered > 0 ? 1 : 0;
}

/* Schedule Z, Part II from the credit Schedule P (540) column (b) lets the return use. */
export function partIIOf(
  read: ReadField,
  info: Info,
  used: number,
): ScheduleZPartII | Unsupported | undefined {
  const partI = partIOf(read, info);
  const hiring = hiringCarryoverOf(info);
  if (partI === undefined || isGap(partI)) return partI;
  if (hiring === undefined || isGap(hiring)) return hiring;
  return scheduleZPartII(partI.line5, hiring, used);
}
