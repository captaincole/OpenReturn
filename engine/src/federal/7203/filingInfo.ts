import type { BaseFilingInfo } from "../../filingInfo.js";
import type { PassThroughEntity } from "../passThrough/items.js";

/*
 * One copy of Form 7203: the K-1's stock and debt basis at the end of the
 * year, or, with a disposal of part of the stock, the first form for the
 * shares disposed of at the date of the disposal (irs-7203-inst-2025::sec::line-13::b01).
 */
export interface Form7203Copy {
  entity: PassThroughEntity;
  period: "year" | "to_disposal";
}

export interface Form7203FilingInfo extends BaseFilingInfo {
  /* The copies, in fact order; a disposal of part of the stock puts its first form before the year's. */
  form7203Copies?: Form7203Copy[];
  /* Which copy this is (renderCopies sets it); absent means the first. */
  form7203CopyIndex?: number;
}
