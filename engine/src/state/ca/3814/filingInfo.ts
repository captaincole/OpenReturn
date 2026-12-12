import type { CaFreshFruitDeductedOn } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { OldCarryoverPart } from "../expiredCarryoverPart.js";

/* One Part I row. A field is undefined while its answer waits. */
export interface FreshFruitDonationRow {
  factKey: string;
  /* Column (a), YYYY-MM-DD. */
  date?: string;
  /* Column (b). */
  productType?: string;
  /* Column (c), as printed: the quantity and its unit. */
  quantity?: string;
  /* Column (d). */
  county?: string;
  /* Column (e) with its cents; undefined while the valuation waits. */
  qualifiedValue?: number;
}

/* One Part II line 3 entity. A field is undefined while its answer waits. */
export interface FreshFruitPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
}

/*
 * FTB 3814 reads its inputs here, and Schedule P (540) through the form
 * accessor. Schedule P (540) Section A2, Form 540 lines 43 to 45, Schedule S
 * line 2 and Schedule CA (540) lines 3, 5, 6 and 12 read them through
 * creditUsed.ts and deductionReduction.ts.
 */
export interface Form3814FilingInfo extends BaseFilingInfo {
  /* Part I: the donations made in 2025, by date; empty when the form does not file. */
  freshFruitDonations?: FreshFruitDonationRow[];
  /* Where the federal return deducted the cost of the donated items; undefined while it waits. */
  freshFruitDeductedOn?: CaFreshFruitDeductedOn;
  /* Actual cost deducted on the federal return for the donated items, when stated; undefined when absent. */
  freshFruitDeductedCost?: number;
  /* The items were donated through a disregarded single member LLC. */
  freshFruitThroughSmllc?: boolean;
  /* Part II line 3, one entry per entity with a credit above 0 or not stated yet; empty when the form does not file. */
  freshFruitPassThroughRows?: FreshFruitPassThroughRow[];
  /* Part II line 4: the carryover from 2024; undefined while it waits. */
  freshFruitCarryover?: number;
  /* The prior-year carryover includes a credit generated before January 1, 2019 (R&TC 17053.88.5(f)). */
  freshFruitCarryoverPre2019?: boolean;
  /* With a carryover before 2019: it includes 2017 credit; undefined while the answer waits. */
  freshFruitCarryoverIncludes2017?: boolean;
  /* With 2017 credit: its part of line 4, the limitation answer and the extended part (../expiredCarryoverPart.ts). */
  freshFruitCarryover2017?: OldCarryoverPart;
  /* The copy being filled (copies.ts); undefined is the first. */
  form3814CopyIndex?: number;
}
