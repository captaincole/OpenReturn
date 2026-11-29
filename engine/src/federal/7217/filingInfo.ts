import type { PropertyDistributionFactValue } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { PassThroughEntity } from "../passThrough/items.js";
import type { Form7217Figures } from "./lines.js";

/* The computed lines of one form: figured, waiting on an answer, or a gap with its reason. */
export type Form7217Outcome =
  | { kind: "figured"; figures: Form7217Figures }
  | { kind: "waiting" }
  | { kind: "unsupported"; reason: string };

/* One Form 7217: one date of one partnership's distribution of property. */
export interface Form7217Copy {
  factKey: string;
  distribution: PropertyDistributionFactValue;
  /* The partnership's K-1 on this return; undefined while its fact is missing. */
  entity?: PassThroughEntity;
  outcome: Form7217Outcome;
}

export interface Form7217FilingInfo extends BaseFilingInfo {
  /* Every Form 7217 of the return, in date order. */
  form7217Copies?: Form7217Copy[];
  /* Which form this copy is (renderCopies sets it); absent means the first. */
  form7217CopyIndex?: number;
}
