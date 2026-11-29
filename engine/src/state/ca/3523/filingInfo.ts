import type { CaResearchCreditMethod } from "../../../facts/index.js";
import type { BaseFilingInfo } from "../../../filingInfo.js";
import type { RegularCreditLines, SimplifiedCreditLines } from "./lines.js";

/* The taxpayer's own research credit (Section A or Section B), from the facts. */
export interface CaOwnResearchCredit {
  method: CaResearchCreditMethod;
  reduced: boolean;
  /* Section A; undefined with Section B. */
  regular?: RegularCreditLines;
  /* Section B; undefined with Section A. */
  simplified?: SimplifiedCreditLines;
  /* Why lines 17a and 17b (or 31a and 31b) cannot be figured; undefined when they can. */
  creditGap?: string;
  /* Why line 33 cannot take the credit (a passive business); undefined when it can. */
  passiveGap?: string;
}

/* One line 32 entity. A field is undefined while its answer waits. */
export interface CaResearchPassThroughRow {
  factKey: string;
  entityName?: string;
  entityId?: string;
  /* As stated, with cents. */
  credit?: number;
  k1NotesReduction: boolean;
  attributableTaxableIncome?: number;
  carryover?: number;
  throughDisregardedSmllc: boolean;
}

/* The stated inputs of FTB 3523, checked. */
export interface CaResearchInputs {
  /* The own credit; "waits" while the research fact misses an answer; undefined with no own research. */
  own?: CaOwnResearchCredit | "waits";
  /* Line 32's non-passive entities with a credit above 0, or not stated yet. */
  passThroughRows: CaResearchPassThroughRow[];
  /* Line 34: the stated 2025 passive research credits (FTB 3801-CR column (a), code 183). */
  passiveCurrent: number;
  /* Line 37's own part: last year's non-passive carryover; undefined while it waits. */
  carryover?: number;
}

/*
 * FTB 3523 reads its inputs here. Schedule P (540) Section B2, Form 540 lines
 * 43 to 45, Schedule S line 2 and FTB 3804-CR read the credit through
 * 3801-cr/creditUsed.ts and creditUsed.ts; Schedule CA (540) line 3 reads the
 * deduction the credit lowers (figures.ts).
 */
export interface Form3523FilingInfo extends BaseFilingInfo {
  /* Undefined when the form does not file. */
  caResearch?: CaResearchInputs;
}
