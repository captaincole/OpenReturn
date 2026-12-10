import type { CaAgTransportDeductedOn } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";

/* One line 3 entity. A field is undefined while its answer waits. */
export interface AgTransportPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
}

/*
 * FTB 3547 reads its inputs here, and Schedule P (540) through the form
 * accessor. Schedule P (540) Section A2, Form 540 lines 43 to 45, Schedule S
 * line 2 and Schedule CA (540) lines 3, 5 and 6 column C read them through
 * creditUsed.ts and deductionReduction.ts.
 */
export interface Form3547FilingInfo extends BaseFilingInfo {
  /* Line 1 in whole dollars; undefined while the costs wait or when the form does not file. */
  agTransportCosts?: number;
  /* Where the federal return deducted the same costs; undefined while it waits. */
  agTransportDeductedOn?: CaAgTransportDeductedOn;
  /* The costs were paid through a disregarded single member LLC. */
  agTransportThroughSmllc?: boolean;
  /* A prior-year carryover on line 5 came from a disregarded single member LLC (R&TC 17039(g)(2)). */
  agTransportCarryoverThroughSmllc?: boolean;
  /*
   * The tax on each disregarded LLC's income (ca_disregarded_entity.tax_on_income,
   * ../disregardedEntityCredit.ts); undefined while it waits, or when no credit
   * came through an LLC.
   */
  agTransportLlcTaxes?: number[];
  /* Line 3, one entry per entity with a credit above 0 or not stated yet; empty when the form does not file. */
  agTransportPassThroughRows?: AgTransportPassThroughRow[];
  /* Line 5: the carryover from 2024; undefined while it waits. */
  agTransportCarryover?: number;
}
