/*
 * The accounts that get a direct deposit of the California refund: "Fill in
 * the information to authorize direct deposit of your refund into one or two
 * accounts" (the Form 540 2EZ face, lines 37 and 38;
 * ca-540-2ez-booklet-2025::sec::direct-deposit). One fact per account, as the
 * federal Form 8888 facts hold them (refundDeposit.ts): account 1 is line 37,
 * account 2 line 38. Account 1's amount is optional: absent, it takes the whole
 * refund ("All or the following amount of my refund"). Account 2 takes the
 * rest ("The remaining amount of my refund"), so its amount is not read. The
 * taxpayer states each account; no document carries it.
 */

import type { RefundDepositAccountFactValue } from "./refundDeposit.js";

export const CA_REFUND_DEPOSIT_POSITIONS = [1, 2] as const;
export type CaRefundDepositPosition = (typeof CA_REFUND_DEPOSIT_POSITIONS)[number];

/* Cade records each account fact in this category. */
export const CA_REFUND_DEPOSIT_CATEGORY = "other";
const CA_REFUND_DEPOSIT_PREFIX = "ca_refund_deposit.account_";

export function makeCaRefundDepositFactKey(position: CaRefundDepositPosition): string {
  return `${CA_REFUND_DEPOSIT_PREFIX}${position}`;
}

/* The account fact in this position, or undefined when none is recorded. */
export function caRefundDepositAccount(
  factByKey: ReadonlyMap<string, unknown>,
  position: CaRefundDepositPosition,
): RefundDepositAccountFactValue | undefined {
  const value = factByKey.get(makeCaRefundDepositFactKey(position));
  return value === undefined || value === null
    ? undefined
    : (value as RefundDepositAccountFactValue);
}
