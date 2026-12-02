/*
 * Form 540 lines 116 and 117, the direct deposit of the refund: "Fill in the
 * information to authorize direct deposit of your refund into one or two
 * accounts" (the face, ca-540-face-2025::sec::face-page-5::b01). The accounts
 * are the taxpayer's stated answers (facts/kinds/caRefundDeposit.ts): account
 * 1 is line 116, account 2 line 117. Block ids are in
 * ca-540-inst-2025::sec::line-116-and-line-117-direct-deposit-of-refund::.
 */

import type { RefundDepositAccountFactValue } from "../../../facts/index.js";
import { numberOrBlank } from "../../../money.js";
import { depositAmounts } from "../540-2ez/balances.js";
import type { Form540FilingInfo } from "./filingInfo.js";
import type { Form540Form, Form540Line } from "./form540Binding.js";

/*
 * The refund to deposit: line 115 on an original return; on an amended return
 * "The amount from Schedule X, line 11 is your additional refund amount. This
 * amount will be carried over to your amended Form 540 and will be entered on
 * line 116 and line 117" (::b02).
 */
function refundOf(form: Form540Form, info: Form540FilingInfo): number | undefined {
  const amended = info.mustFile?.["schedule-x"]?.value === true;
  const refund = numberOrBlank(
    form[amended ? "schedule-x.0.part1.11_refund" : "line.115_refund_or_no_amount_due"],
  );
  return refund !== undefined && refund > 0 ? refund : undefined;
}

interface Deposit {
  first: RefundDepositAccountFactValue;
  second: RefundDepositAccountFactValue | undefined;
  line116: number;
  line117: number | undefined;
}

/*
 * "When filing an original return, the total of line 116 and line 117 must
 * equal the total amount of your refund on line 115" (::b02): the first
 * account's stated amount, capped at the refund, or all of it with none; the
 * second account takes "The remaining amount of my refund" (the face). With no
 * refund no account prints.
 */
function depositOf(form: Form540Form, info: Form540FilingInfo): Deposit | undefined {
  const refund = refundOf(form, info);
  const first = info.form540Answers?.depositAccount1;
  if (refund === undefined || first === undefined) return undefined;
  const second = info.form540Answers?.depositAccount2;
  const { line37, line38 } = depositAmounts(refund, first.amount, second !== undefined);
  return { first, second, line116: line37, line117: line38 };
}

/* Line 117 prints only when something is left for the second account. */
const secondOf = (form: Form540Form, info: Form540FilingInfo) => {
  const deposit = depositOf(form, info);
  return deposit?.line117 === undefined ? undefined : deposit;
};

/* "Check the appropriate box for the type of account. Do not check more than one box for each line" (::b01). */
const isType = (
  account: RefundDepositAccountFactValue | undefined,
  type: "checking" | "savings",
) => (account === undefined ? undefined : account.accountType === type ? true : undefined);

export const line116Checking: Form540Line<"line.116_account_type_checking"> = (form, info) =>
  isType(depositOf(form, info)?.first, "checking");
export const line116Savings: Form540Line<"line.116_account_type_savings"> = (form, info) =>
  isType(depositOf(form, info)?.first, "savings");
export const line116RoutingNumber: Form540Line<"line.116_routing_number"> = (form, info) =>
  depositOf(form, info)?.first.routingNumber;
export const line116AccountNumber: Form540Line<"line.116_account_number"> = (form, info) =>
  depositOf(form, info)?.first.accountNumber;
export const line116DirectDepositAmount: Form540Line<"line.116_direct_deposit_amount"> = (
  form,
  info,
) => depositOf(form, info)?.line116;

export const line117Checking: Form540Line<"line.117_secondary_account_type_checking"> = (
  form,
  info,
) => isType(secondOf(form, info)?.second, "checking");
export const line117Savings: Form540Line<"line.117_secondary_account_type_savings"> = (
  form,
  info,
) => isType(secondOf(form, info)?.second, "savings");
export const line117RoutingNumber: Form540Line<"line.117_secondary_routing_number"> = (
  form,
  info,
) => secondOf(form, info)?.second?.routingNumber;
export const line117AccountNumber: Form540Line<"line.117_secondary_account_number"> = (
  form,
  info,
) => secondOf(form, info)?.second?.accountNumber;
export const line117DirectDepositAmount: Form540Line<"line.117_secondary_direct_deposit_amount"> = (
  form,
  info,
) => secondOf(form, info)?.line117;
