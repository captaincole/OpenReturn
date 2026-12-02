/*
 * Form 540NR lines 126 and 127, the direct deposit of the refund, by Form
 * 540's rule for lines 116 and 117 (540/directDeposit.ts) on the same stated
 * accounts: "When filing an original return, the total of line 126 and line
 * 127 must equal the total amount of your refund on line 125"; on an amended
 * return "The amount from Schedule X, line 11 is your additional refund
 * amount. This amount will be carried over to your amended Form 540NR and will
 * be entered on line 126 and line 127"
 * (ca-540nr-booklet-2025::sec::line-126-and-line-127::b01, ::b02).
 */

import * as deposit from "../540/directDeposit.js";
import { fromForm540 } from "./fromForm540.js";

export const line126Checking = fromForm540<
  "4.line.126_account_type_checking",
  "line.116_account_type_checking"
>(deposit.line116Checking);
export const line126Savings = fromForm540<
  "4.line.126_account_type_savings",
  "line.116_account_type_savings"
>(deposit.line116Savings);
export const line126RoutingNumber = fromForm540<
  "4.line.126_routing_number",
  "line.116_routing_number"
>(deposit.line116RoutingNumber);
export const line126AccountNumber = fromForm540<
  "4.line.126_account_number",
  "line.116_account_number"
>(deposit.line116AccountNumber);
export const line126DirectDepositAmount = fromForm540<
  "4.line.126_direct_deposit_amount",
  "line.116_direct_deposit_amount"
>(deposit.line116DirectDepositAmount);

export const line127Checking = fromForm540<
  "4.line.127_secondary_account_type_checking",
  "line.117_secondary_account_type_checking"
>(deposit.line117Checking);
export const line127Savings = fromForm540<
  "4.line.127_secondary_account_type_savings",
  "line.117_secondary_account_type_savings"
>(deposit.line117Savings);
export const line127RoutingNumber = fromForm540<
  "4.line.127_secondary_routing_number",
  "line.117_secondary_routing_number"
>(deposit.line117RoutingNumber);
export const line127AccountNumber = fromForm540<
  "4.line.127_secondary_account_number",
  "line.117_secondary_account_number"
>(deposit.line117AccountNumber);
export const line127DirectDepositAmount = fromForm540<
  "4.line.127_secondary_direct_deposit_amount",
  "line.117_secondary_direct_deposit_amount"
>(deposit.line117DirectDepositAmount);
