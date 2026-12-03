/*
 * Schedule CA (540) columns B and C and Part II on a joint return of
 * registered domestic partners. Column A of Part I is the worksheet's column
 * D (rdpColumnA.ts). Each other field computes from this filing's own rule
 * and the other partner's stated California amounts
 * (facts/kinds/caRdpPartnerCalifornia.ts), once the joint return is ready
 * (schedule-rdp/partnerCalifornia.ts); it waits while the partner's amounts
 * are not stated, and is a named gap otherwise.
 *
 * - Part I and Part II columns B and C: this filing's amount plus the
 *   partner's part of the line. A line whose rule takes the whole column A
 *   amount (line 6b, Section B line 7) already holds both partners, so the
 *   partner states no part of it; the totals add the lines.
 * - Part II column A: "Complete a federal Schedule A (Form 1040) for each
 *   taxpayer. Combine the line items for both taxpayers"
 *   (ftb-pub-737-2025::sec::part-ii-adjustments-to-federal::b01), with the
 *   limits figured again for the couple (rdpPartII.ts).
 * - Lines 23, 29 and 30 take Form 540 line 13 (the couple's federal AGI,
 *   Schedule RDP line 27) and the California filing status.
 */

import type { FormAccessor } from "../../../defineForm.js";
import type { RdpPartnerCaliforniaValue } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import { isUnsupported, sumOfSentParts } from "../../../lineAmount.js";
import { numberOrBlank } from "../../../money.js";
import { unsupported } from "../../../types.js";
import type { ScheduleRdpFilingInfo } from "../schedule-rdp/filingInfo.js";
import { rdpJointReturn, SCHEDULE_P, statedPart } from "../schedule-rdp/partnerCalifornia.js";
import { rdpFederalAgi } from "../schedule-rdp/results.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import { caItemizedLine29, gamblingLossesOnScheduleALine16 } from "./itemizedWorksheet.js";
import { deductionAnswers, scheduleAWaits } from "./partIITotals.js";
import {
  COUPLE_COLUMN_A_FIELDS,
  coupleColumnA,
  partIIInUse,
  RDP_PARTNER_GAMBLING_GAP,
} from "./rdpPartII.js";
import { standardOrItemized } from "./standardDeduction.js";

type AnyBinding = (form: FormAccessor<never>, info: BaseFilingInfo) => unknown;
type Read = Record<string, unknown>;
type Column = "subtractions" | "additions";
type CoupleRule = (form: Read, info: BaseFilingInfo, partner: RdpPartnerCaliforniaValue) => unknown;

const LINE_MARK = ".line.";
const PART_II_MARK = ".page2.";
const COLUMNS: readonly Column[] = ["subtractions", "additions"];

/* Part II lines whose columns B and C take a partner part, by the field's name. */
const PART_II_LINES: Readonly<Record<string, string>> = {
  taxes_6: "p2_6",
  interest_8a: "p2_8a",
  interest_8b: "p2_8b",
  interest_8c: "p2_8c",
  charity_11: "p2_11",
  charity_12: "p2_12",
  charity_13: "p2_13",
  other_deductions_16: "p2_16",
};

/*
 * The line and column of a column B or C field, as the partner fact names
 * them: "0.line.1a_subtractions" is line "1a", column B;
 * "4.page2.taxes_6_additions" is line "p2_6", column C.
 */
function partnerCell(key: string): { line: string; column: Column } | undefined {
  const mark = key.includes(LINE_MARK) ? LINE_MARK : PART_II_MARK;
  if (!key.includes(mark)) return undefined;
  const rest = key.slice(key.indexOf(mark) + mark.length);
  const column = COLUMNS.find((each) => rest.endsWith(`_${each}`));
  if (column === undefined) return undefined;
  const name = rest.slice(0, -(column.length + 1));
  const line = mark === LINE_MARK ? name : PART_II_LINES[name];
  return line === undefined ? undefined : { line, column };
}

const jointAgi = (form: Read, info: BaseFilingInfo) =>
  rdpFederalAgi(form as never, info as ScheduleRdpFilingInfo);

/* A column B or C field: this filing's amount plus the partner's part of the line. */
function withPartnerPart(line: string, column: Column, bind: AnyBinding): CoupleRule {
  return (form, info, partner) => {
    const own = bind(form as never, info);
    if (isUnsupported(own)) return own;
    if (line.startsWith("p2_") && !partIIInUse(form)) return own;
    const stated = (partner.scheduleCa[column] as Record<string, number | undefined>)[line];
    const ownAmount = numberOrBlank(own);
    return sumOfSentParts(ownAmount === undefined ? "none" : ownAmount, statedPart(stated));
  };
}

/* Lines 19 to 21: this filing's amount plus the partner's, before the 2% floor. */
function miscellaneous(line: "19" | "20" | "21", bind: AnyBinding): CoupleRule {
  return (form, info, partner) => {
    const own = numberOrBlank(bind(form as never, info));
    if (!partIIInUse(form)) return own;
    const itemized = partner.itemizedDeductions;
    const stated = itemized === "none" ? undefined : itemized.miscellaneous?.[line];
    return sumOfSentParts(own === undefined ? "none" : own, statedPart(stated));
  };
}

/* Line 23: Form 540 line 13, the couple's federal AGI. */
const line23: CoupleRule = (form, info) =>
  partIIInUse(form) ? numberOrBlank(jointAgi(form, info)) : undefined;

/*
 * Line 29: "Is the amount on Form 540, line 13 more than the amount shown
 * below for your filing status?" (ca-540-sched-ca-inst-2025::sec::line-29-california-itemized-deductions::b01):
 * the couple's AGI and the California status. The worksheet's line 2 takes
 * the couple's Schedule A lines 4, 9, 15 and the gambling losses in line 16;
 * the partner's line 16 does not say which part is gambling, so above the
 * threshold a partner line 16 is a gap.
 */
const line29: CoupleRule = (form, info, partner) => {
  const line28 = numberOrBlank(form["5.page2.total_itemized_28"]);
  const agi = numberOrBlank(jointAgi(form, info));
  const status = info.californiaFilingStatus;
  if (line28 === undefined || agi === undefined || status === undefined) return undefined;
  const columnA = coupleColumnA(form, info, partner);
  const partnerLine16 =
    partner.itemizedDeductions === "none" ? 0 : (partner.itemizedDeductions.scheduleA["16"] ?? 0);
  const total = caItemizedLine29({
    line28,
    federalAgi: agi,
    filingStatus: status,
    scheduleALine4: columnA["page2.medical_line4_federal"],
    scheduleALine9: columnA["page2.interest_9_federal"],
    scheduleALine15: columnA["page2.casualty_15_federal"],
    scheduleALine16: columnA["page2.other_deductions_16_federal"],
    gamblingLossesOnLine16: gamblingLossesOnScheduleALine16(
      (info as ScheduleCaFilingInfo).gamblingLosses,
      form["schedule-1.0.line.8b"],
    ),
  });
  const worksheetUsed = total !== undefined && total !== line28;
  return worksheetUsed && partnerLine16 !== 0 ? unsupported(RDP_PARTNER_GAMBLING_GAP) : total;
};

/*
 * Line 30: the larger of line 29 and the standard deduction for the California
 * status, by the rules of every return (standardDeduction.ts); it waits while
 * federal Schedule A waits (partIITotals.ts).
 */
const line30: CoupleRule = (form, info) => {
  const status = info.californiaFilingStatus;
  if (status === undefined || scheduleAWaits(form, info)) return undefined;
  const line29 = numberOrBlank(form["5.page2.total_itemized_29"]);
  return standardOrItemized(form, status, deductionAnswers(info as ScheduleCaFilingInfo), line29);
};

/* The couple's rule of a field; undefined when the field keeps its own rule. */
function coupleRule(key: string, bind: AnyBinding): CoupleRule | undefined {
  const field = key.slice(key.indexOf(".") + 1);
  if (COUPLE_COLUMN_A_FIELDS.has(field)) {
    return (form, info, partner) => coupleColumnA(form, info, partner)[field];
  }
  if (field === "page2.job_expenses_19") return miscellaneous("19", bind);
  if (field === "page2.job_expenses_20") return miscellaneous("20", bind);
  if (field === "page2.job_expenses_21_amount") return miscellaneous("21", bind);
  if (field === "page2.job_expenses_23_agi") return line23;
  if (field === "page2.total_itemized_29") return line29;
  if (field === "page2.total_itemized_30_standard_or_itemized") return line30;
  const cell = partnerCell(key);
  return cell === undefined ? undefined : withPartnerPart(cell.line, cell.column, bind);
}

/*
 * One Schedule CA (540) field on an RDP filing: its own rule on every other
 * return, and on an RDP filing the couple's rule once the joint return is
 * ready. The header always keeps its rule.
 */
function onRdpFiling(key: string, bind: AnyBinding): AnyBinding {
  const couple = coupleRule(key, bind);
  return (form, info) => {
    const joint = rdpJointReturn(info, [SCHEDULE_P]);
    if (joint.kind === "not_rdp" || key.includes(".header.")) return bind(form, info);
    if (joint.kind === "gap") return unsupported(joint.reason);
    if (joint.kind === "waits") return undefined;
    return couple ? couple(form as Read, info, joint.partner) : bind(form, info);
  };
}

/* Schedule CA (540)'s bindings with the rules of an RDP filing. */
export const withRdpCouple = <TBindings extends object>(bindings: TBindings): TBindings =>
  Object.fromEntries(
    Object.entries(bindings).map(([key, bind]) => [
      key,
      bind ? onRdpFiling(key, bind as AnyBinding) : bind,
    ]),
  ) as TBindings;
