/*
 * When a finite-carryover repealed credit (codes 240, 241, 224, 218, 203) can
 * no longer be claimed. "If the available credit carryover for the current
 * taxable year exceeds the current year tax, any unused amount may be carried
 * over to succeeding years unless the credit carryover period has expired"
 * (ca-3540-inst-2025::sec::d-limitations::b02). The period is longer only for
 * credit a business credit limitation did not allow: "The carryover period for
 * disallowed credits is extended by the number of taxable years the credit was
 * not allowed" (ca-3540-inst-2025::sec::part-i-credit-carryover::b02;
 * ca-rtc-2025::sec::s17039.2::e, ::s17039.3::f, ::s17039.4::i).
 */

import type { RepealedCreditRow } from "./filingInfo.js";
import { TAX_YEAR } from "./lines.js";
import { repealedCreditOf } from "./repealedCredits.js";

/*
 * The last taxable year the credit can be used: the stated extended year, else
 * the year it was incurred plus its carryover years. Undefined for a credit
 * with no limit, or with no year to start from.
 */
export function carryoverFinalYear(row: RepealedCreditRow): number | undefined {
  const credit = repealedCreditOf(row.code);
  if (credit?.carryoverYears === undefined) return undefined;
  if (row.extendedThroughYear !== undefined) return row.extendedThroughYear;
  const origin =
    row.originationYear !== undefined && credit.lastOriginationYear !== undefined
      ? Math.min(row.originationYear, credit.lastOriginationYear)
      : (row.originationYear ?? credit.lastOriginationYear);
  return origin === undefined ? undefined : origin + credit.carryoverYears;
}

/*
 * "open": the credit can be claimed in 2025. "expired": its period ended
 * before 2025, as stated or with no limitation that denied credit, so no
 * carryover of it is available and Part I does not list it ("You may claim
 * these credits only if carryovers are available from a prior year",
 * ca-3540-inst-2025::sec::part-i-credit-carryover::b01). "waits": its own
 * period ended before 2025, and the answer on a limitation (or, after a yes,
 * the extended last year) is not in.
 */
export type CarryoverExpiry = "open" | "expired" | "waits";

export function carryoverExpiry(
  row: RepealedCreditRow,
  limitationDenied: boolean | undefined,
): CarryoverExpiry {
  const finalYear = carryoverFinalYear(row);
  if (finalYear === undefined || finalYear >= TAX_YEAR) return "open";
  if (row.extendedThroughYear !== undefined) return "expired";
  return limitationDenied === false ? "expired" : "waits";
}
