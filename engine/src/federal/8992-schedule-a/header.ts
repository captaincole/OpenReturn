/*
 * The header that Form 8992 and Schedule A (Form 8992) share: the name of the
 * person filing, item A, the name of the U.S. shareholder and item B. Both
 * forms print the same text (irs-8992-inst-2025::sec::item-a-identifying-number::b01,
 * ::item-b-identifying-number::b01).
 */

import type { CfcStockOwner } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import { namesOnReturn } from "../returnNames.js";

/* The U.S. shareholder's name: the spouse who owns the CFC stock. */
export function shareholderName(info: BaseFilingInfo, owner: CfcStockOwner): string | undefined {
  const [first, last] =
    owner === "spouse"
      ? [info.spouseFirstName, info.spouseLastName]
      : [info.taxpayerFirstName, info.taxpayerLastName];
  return first && last ? `${first} ${last}` : undefined;
}

/*
 * Item B: "If the name of the U.S. shareholder ... is different from the name
 * of the person filing this return, enter the U.S. shareholder's identifying
 * number" (item-b-identifying-number::b01). Blank when the names are the same.
 */
export function shareholderIdentifyingNumber(
  info: BaseFilingInfo,
  owner: CfcStockOwner,
): string | undefined {
  const name = shareholderName(info, owner);
  if (name === undefined || name === namesOnReturn(info)) return undefined;
  return owner === "spouse" ? info.spouseSSN : info.taxpayerSSN;
}
