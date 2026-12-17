import type { BuildingClaimant } from "../../facts/index.js";
import type { BaseFilingInfo } from "../../filingInfo.js";
import type { BuildingRow } from "./figures.js";

export interface Form7205Figures {
  /* The rows claimed (a percentage of 25% or more), in the order recorded: Parts I to IV list them. */
  rows: BuildingRow[];
  /* The one status the rows claim as; undefined when they mix both. */
  claimant?: BuildingClaimant;
  /* Why line 3 cannot be figured (figures.ts formGap); undefined when it can. */
  gap?: string;
  /* A claimed row waits for its Form 7220 or its installation date (figures.ts): line 3 waits. */
  waits?: boolean;
}

export interface Form7205FilingInfo extends BaseFilingInfo {
  /* Undefined while Form 7205 does not file. */
  form7205?: Form7205Figures;
  /* Which Form 7205 this is: four rows to a form (index.ts copies). */
  form7205CopyIndex?: number;
}
