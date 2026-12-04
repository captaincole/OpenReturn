/*
 * Lines 9b–9d (Part II 10b–10d): the account for a direct deposit of the
 * interest refunded. The routing number "must be nine digits. The first two
 * digits must be 01 through 12 or 21 through 32" (irs-8697-inst-2025::sec::line-9b::b01);
 * the account number "can be up to 17 characters ... Include hyphens but omit
 * spaces and special symbols" (::line-9d::b01). Form 8888's instructions say
 * the same, so the checks are Form 8888's (8888/accounts.ts).
 * "You are not eligible to request a direct deposit if: The receiving financial
 * institution is a foreign bank or a foreign branch of a U.S. bank"
 * (::line-9a::b02): the refund then comes by check, and lines 9b–9d stay blank.
 */

import type { LookBackFactValue } from "../../facts/index.js";
import {
  accountNumberAsEntered,
  isValidAccountNumber,
  isValidRoutingNumber,
} from "../8888/accounts.js";

type StatedDeposit = NonNullable<LookBackFactValue["refundDeposit"]>;

export type UsableDeposit = Pick<StatedDeposit, "routingNumber" | "accountNumber" | "accountType">;

/*
 * The account as the form prints it; "check" for a foreign institution or no
 * account; "invalid" when a number cannot be printed, so Cade asks again.
 */
export function depositOf(deposit: StatedDeposit | undefined): UsableDeposit | "check" | "invalid" {
  if (deposit === undefined || deposit.foreignInstitution === true) return "check";
  const { routingNumber, accountNumber, accountType } = deposit;
  if (typeof routingNumber !== "string" || !isValidRoutingNumber(routingNumber)) return "invalid";
  const entered = typeof accountNumber === "string" ? accountNumberAsEntered(accountNumber) : "";
  if (!isValidAccountNumber(entered)) return "invalid";
  if (accountType !== "checking" && accountType !== "savings") return "invalid";
  return { routingNumber, accountNumber: entered, accountType };
}
