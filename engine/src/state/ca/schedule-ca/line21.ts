/*
 * Schedule CA (540) Part II line 21, "Other Expenses": "Enter the total
 * amount you paid to produce or collect taxable income and manage or protect
 * property held for earning income. List the type of each expense next to
 * line 21" (ca-540-sched-ca-inst-2025::sec::line-21-other-expenses::b01).
 * The taxpayer states two kinds: the investment fees (FTB 3526 line 5 reads
 * them) and the other expenses (facts/kinds/caMiscellaneousDeductions.ts).
 */

import type { FormSpec } from "../../../defineForm.js";
import { roundDollars, sum } from "../../../money.js";
import type { ScheduleCaFilingInfo } from "./filingInfo.js";
import type { ScheduleCa } from "./types.js";

type Bindings = FormSpec<ScheduleCa, ScheduleCaFilingInfo>["bindings"];

const positive = (amount: number | undefined) =>
  amount !== undefined && amount > 0 ? amount : undefined;

/* Each kind the taxpayer paid, with its type. */
function line21Parts(info: ScheduleCaFilingInfo) {
  const parts = [
    { type: "Investment fees", amount: positive(info.caInvestmentFees) },
    { type: "other expenses to produce income", amount: positive(info.caOtherExpenses) },
  ];
  return parts.filter((part) => part.amount !== undefined);
}

/* Part II is in use only with a completed federal Schedule A (the same gate as line 23). */
const partIIInUse = (form: { readonly [fieldId: string]: unknown }) =>
  form["schedule-a.0.line.17_total_itemized_deductions"] !== undefined;

export const line21Bindings: Bindings = {
  "5.page2.job_expenses_21_amount": (form, info) => {
    const parts = line21Parts(info);
    if (!partIIInUse(form) || parts.length === 0) return undefined;
    return roundDollars(sum(...parts.map((part) => part.amount)));
  },
  "5.page2.job_expenses_21_type": (form, info) => {
    if (form["5.page2.job_expenses_21_amount"] === undefined) return undefined;
    const types = line21Parts(info).map((part) => part.type);
    const listed = types.join("; ");
    return listed.charAt(0).toUpperCase() + listed.slice(1);
  },
};
