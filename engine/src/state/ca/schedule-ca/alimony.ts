/*
 * Schedule CA (540) Section B line 2 and Section C line 19: alimony under an
 * agreement the federal return no longer counts. California still does:
 * - Received: "If you received alimony not included in your federal income
 *   and the divorce or separation agreement was executed after December 31,
 *   2018, and on or before December 31, 2025, or executed on or before
 *   December 31, 2018, and modified after that date and on or before
 *   December 31, 2025 (if the modification expressly provides that the
 *   amendments apply), enter the alimony received in column C"
 *   (ca-540-sched-ca-inst-2025::sec::line-2a-alimony-received::b01).
 * - Paid: "If you paid alimony and did not deduct it on your federal tax
 *   return and the divorce or separation agreement was executed after
 *   December 31, 2018, and on or before December 31, 2025 ... enter the
 *   alimony paid in column C" (::line-11-through-line-25::b03).
 * An agreement executed after December 31, 2025 follows the federal rule:
 * "California treatment is the same as federal and no adjustment is needed"
 * (::line-2a-alimony-received::b01). The federal answers (Schedule 1's
 * alimonyReceivedTaxable and alimonyPaidDeductible) say whether the federal
 * return counts it; undefined while they wait.
 */

import type { FormAccessor, FormSpec } from "../../../defineForm.js";
import { roundDollars } from "../../../money.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];
type Form = FormAccessor<ScheduleCa>;

/* The last agreement date California still counts (::line-2a-alimony-received::b01). */
export const CA_LAST_COUNTED_AGREEMENT_DATE = "2025-12-31";

/* Column C: the amount when the federal return leaves it out and California counts it; undefined while an answer waits. */
export function californiaOnlyAlimony(
  amount: number | undefined,
  federalCounts: boolean | undefined,
  agreementDate: string | undefined,
): number | undefined {
  if (amount === undefined || amount <= 0 || federalCounts !== false) return undefined;
  if (agreementDate === undefined || agreementDate > CA_LAST_COUNTED_AGREEMENT_DATE) {
    return undefined;
  }
  return roundDollars(amount);
}

/* "MM/YYYY" from a YYYY-MM-DD date, as Schedule 1 prints lines 2b and 19c. */
function monthYear(date: string | undefined): string | undefined {
  if (!date) return undefined;
  const [year, month] = date.split("-");
  return month === undefined ? undefined : `${month}/${year}`;
}

const federalText = (form: Form, id: string) => {
  const value = (form as Record<string, unknown>)[id];
  return typeof value === "string" ? value : undefined;
};

const receivedColumnC = (info: ScheduleCaFilingInfo) =>
  californiaOnlyAlimony(
    info.alimonyReceived,
    info.alimonyReceivedTaxable,
    info.alimonyReceivedAgreementDate,
  );

const paidColumnC = (info: ScheduleCaFilingInfo) =>
  californiaOnlyAlimony(
    info.alimonyPaid,
    info.alimonyPaidDeductible,
    info.alimonyPaidAgreementDate,
  );

/* Line 19 prints when column A or column C holds alimony paid. */
const line19Prints = (form: Form, info: ScheduleCaFilingInfo) =>
  typeof form["schedule-1.1.line.19a"] === "number" || paidColumnC(info) !== undefined;

export const alimonyBindings: Bindings = {
  "0.line.b2a_additions": (_, info) => receivedColumnC(info),
  /*
   * Line 2b: "the month and year of your original divorce or separation
   * agreement that relates to the alimony payment, if any"
   * (::section-b-line-2a-and-line-2b::b01): Schedule 1's, else the agreement
   * of the column C alimony.
   */
  "0.line.b2b_divorce_date": (form, info) =>
    federalText(form, "schedule-1.0.line.2b") ??
    (receivedColumnC(info) === undefined
      ? undefined
      : monthYear(info.alimonyReceivedAgreementDate)),
  "2.line.c19a_additions": (_, info) => paidColumnC(info),
  /*
   * Line 19b: "the social security number (SSN) or individual taxpayer
   * identification number (ITIN) and last name of the person to whom you paid
   * alimony"; line 19c: "the month and year of your original divorce or
   * separation agreement"
   * (ca-540-sched-ca-inst-2025::sec::line-19a-line-19b-and-line-19c::b01).
   * The last name is a stated answer; with none stated the box stays blank.
   */
  "2.line.c19b_recipient_ssn": (form, info) =>
    federalText(form, "schedule-1.1.line.19b") ??
    (paidColumnC(info) === undefined ? undefined : info.alimonyRecipientSsn),
  "2.line.c19b_recipient_last_name": (form, info) =>
    line19Prints(form, info) ? info.caAlimonyRecipientLastName : undefined,
  "2.line.c19c_divorce_date": (form, info) =>
    federalText(form, "schedule-1.1.line.19c") ??
    (paidColumnC(info) === undefined ? undefined : monthYear(info.alimonyPaidAgreementDate)),
};
