/*
 * Form 1040 page 2 boxes that read stated answers (answers.ts): the former
 * spouse's SSN on line 26, line 27b, the ACTC opt-out on line 28, the direct
 * deposit on lines 35b to 35d and line 36. Block ids are in
 * irs-1040-inst-2025::sec:: unless named.
 */

import type { FormAccessor } from "../../defineForm.js";
import { sum } from "../../money.js";
import { ssnOf } from "../../values.js";
import { penaltyOnReturn } from "../2210/receivers.js";
import type { Form1040FilingInfo } from "./filingInfo.js";
import { splitOverpayment, type OverpaymentSplit } from "./lines.js";
import type { Form1040 } from "./types.js";

type Form = FormAccessor<Form1040>;

const answers = (info: Form1040FilingInfo) => info.form1040Answers;

/*
 * "If you got divorced in 2025 and you made joint estimated tax payments with
 * your former spouse, enter your former spouse’s SSN in the space provided on
 * line 26" (line-26::b01). The comb takes the nine digits. Blank with no answer.
 */
export const lineFormerSpouseSsn = (_: unknown, info: Form1040FilingInfo) =>
  ssnOf(answers(info)?.formerSpouseSsn);

/*
 * Blank by rule: "Check the box on line 27b if you are (1) a minister ... and
 * (2) filing Schedule SE and the amount on line 2 of that schedule includes an
 * amount that was also reported on Form 1040 or 1040-SR, line 1z"
 * (line-27b::b01). The engine's Schedule SE line 2 holds only Schedule C, F
 * and K-1 profit, never a line 1z amount (clergy wages on Schedule SE are not
 * modeled, schedule-eic/outcome.ts), so condition (2) never holds.
 */
export const line27bClergy = () => undefined;

/* "If you do not want to claim the additional child tax credit, check the box on line 28" (line-28::b01). */
export const declinesAdditionalChildTaxCredit = (info: Form1040FilingInfo) =>
  answers(info)?.declineAdditionalChildTaxCredit === true;

export const line28NoActcClaim = (_: unknown, info: Form1040FilingInfo) =>
  declinesAdditionalChildTaxCredit(info) ? true : undefined;

/*
 * Lines 35a and 36 when not all of line 34 is refunded: "Enter on line 36 the
 * amount, if any, of the overpayment on line 34 you want applied to your 2026
 * estimated tax" (line-36::b01), less the penalty (lines.ts). Waits for line
 * 34, the penalty and the stated amount.
 */
function split(form: Form, info: Form1040FilingInfo): OverpaymentSplit | "gap" | undefined {
  if (info.refundFullOverpaymentFederal !== false) return undefined;
  const overpaid = form["line.34"];
  const applied = answers(info)?.appliedTo2026EstimatedTax;
  const penalty = penaltyOnReturn(form, info);
  if (penalty === "waiting" || typeof overpaid !== "number" || applied === undefined) {
    return undefined;
  }
  if ("unsupported" in penalty) return "gap";
  return splitOverpayment(overpaid, sum(penalty.penalty), applied);
}

/* "If the penalty is more than the overpayment on line 34, enter -0- on lines 35a and 36" (figuring-the-penalty::b01). */
const penaltyTakesAll = (form: Form, info: Form1040FilingInfo, shown: OverpaymentSplit) =>
  shown.line35a === 0 && shown.line36 === 0 && typeof form["line.38"] === "number";

const shownOrZero = (amount: number, zero: boolean) => (amount > 0 ? amount : zero ? 0 : undefined);

export function line35aWithLine36(form: Form, info: Form1040FilingInfo) {
  const shown = split(form, info);
  if (shown === "gap") return penaltyGap(form, info);
  if (shown === undefined) return undefined;
  return shownOrZero(shown.line35a, penaltyTakesAll(form, info, shown));
}

export function line36(form: Form, info: Form1040FilingInfo) {
  const shown = split(form, info);
  if (shown === "gap") return penaltyGap(form, info);
  if (shown === undefined) return undefined;
  return shownOrZero(shown.line36, penaltyTakesAll(form, info, shown));
}

function penaltyGap(form: Form, info: Form1040FilingInfo) {
  const penalty = penaltyOnReturn(form, info);
  return penalty !== "waiting" && "unsupported" in penalty ? penalty : undefined;
}

/*
 * Lines 35b to 35d: the one refund account the taxpayer states
 * (facts/kinds/refundDeposit.ts, account 1). Two or more accounts file Form
 * 8888 instead: "Check the box on line 35a and attach Form 8888 if you want to
 * split the direct deposit of your refund into more than one account"
 * (starting-in-october-2025-the-irs::b01). Blank with no refund on line 35a.
 */
function account(form: Form, info: Form1040FilingInfo) {
  if (info.mustFile?.["form-8888"]?.value === true) return undefined;
  const refund = form["line.35a"];
  if (typeof refund !== "number" || refund <= 0) return undefined;
  return answers(info)?.refundAccount;
}

/* "The routing number must be nine digits" (line-35b::b01). */
export const line35bRoutingNumber = (form: Form, info: Form1040FilingInfo) =>
  account(form, info)?.routingNumber;

/* "Check the appropriate box for the type of account. Don’t check more than one box" (line-35c::b01). */
export const line35cChecking = (form: Form, info: Form1040FilingInfo) =>
  account(form, info)?.accountType === "checking" ? true : undefined;
export const line35cSavings = (form: Form, info: Form1040FilingInfo) =>
  account(form, info)?.accountType === "savings" ? true : undefined;

/* "The account number can be up to 17 characters ... Include hyphens but omit spaces and special symbols" (line-35d::b01). */
export const line35dAccountNumber = (form: Form, info: Form1040FilingInfo) =>
  account(form, info)?.accountNumber;
