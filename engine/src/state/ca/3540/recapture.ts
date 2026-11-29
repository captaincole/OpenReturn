/*
 * FTB 3540 Part II, credit recapture: lines 2a (code 207) and 2b (code 218).
 * "Include the recaptured amount from Part II, column (c), for each credit on
 * your California tax return ... Form 540, California Resident Income Tax
 * Return, line 63" (ca-3540-inst-2025::sec::specific-column-instructions-2::b01).
 */

import type { BaseFilingInfo } from "../../../filingInfo.js";
import { roundDollars } from "../../../money.js";
import type { Form3540FilingInfo } from "./filingInfo.js";
import {
  environmentalCreditProration,
  farmworkerHousingProration,
  recaptureAmount,
} from "./lines.js";

/* One Part II line: columns (a), (b) and (c). */
export interface RecaptureLine {
  totalClaimed: number;
  proration: number;
  recapture: number;
}

function lineOf(totalClaimed: number | undefined, proration: number | undefined) {
  if (totalClaimed === undefined || proration === undefined) return undefined;
  const claimed = roundDollars(totalClaimed);
  return { totalClaimed: claimed, proration, recapture: recaptureAmount(claimed, proration) };
}

/*
 * Line 2a: "the portion of the credit claimed that represents the portion of
 * the 360-month period must be recaptured" (ca-3540-inst-2025::sec::b-credit-recapture-definition::b01).
 * Undefined with no recapture or while an answer waits.
 */
export function farmworkerHousingRecaptureLine(
  info: Form3540FilingInfo,
): RecaptureLine | undefined {
  const stated = info.farmworkerHousingRecapture;
  const months = stated?.monthsOperated;
  return lineOf(
    stated?.totalCreditClaimed,
    months === undefined ? undefined : farmworkerHousingProration(months),
  );
}

/*
 * Line 2b: "The total credit claimed is multiplied by a fraction. The
 * numerator is the remaining term of five years and the denominator is five"
 * (ca-3540-inst-2025::sec::credit-218-2::b01).
 */
export function environmentalCreditRecaptureLine(
  info: Form3540FilingInfo,
): RecaptureLine | undefined {
  const stated = info.environmentalCreditRecapture;
  const years = stated?.yearsRemaining;
  return lineOf(
    stated?.totalCreditClaimed,
    years === undefined ? undefined : environmentalCreditProration(years),
  );
}

const waits = (stated: object | undefined) =>
  stated !== undefined && Object.values(stated).some((field) => field === undefined);

/* A recapture is stated but an answer of it waits: Form 540 line 64 waits too. */
export function creditRecaptureWaits(info: BaseFilingInfo): boolean {
  const form = info as Form3540FilingInfo;
  if (info.mustFile?.["form-3540"]?.value !== true) return false;
  return waits(form.farmworkerHousingRecapture) || waits(form.environmentalCreditRecapture);
}
