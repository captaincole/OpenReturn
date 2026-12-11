import type {
  CaResearchCreditMethod,
  CaResearchSeparateReturnShare,
} from "../../../facts/index.js";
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

/* One passive research credit fact (ca_passive_credit.*, code 183) with an amount above 0. */
export interface CaResearchPassiveRow {
  factKey: string;
  /* Activity/entity name from the passive credit fact (groups rows of the same interest). */
  activityName: string;
  /* Whole dollars, before the passive activity and IRC section 41(g) limits. */
  amount: number;
  /* True for column (a) (2025 credit); false for column (b) (prior-year unallowed). */
  current: boolean;
  /* California taxable income attributable to the taxpayer's interest; undefined while it waits. */
  attributableTaxableIncome?: number;
}

/* The stated inputs of FTB 3523, checked. */
export interface CaResearchInputs {
  /* The own credit; "waits" while the research fact misses an answer; undefined with no own research. */
  own?: CaOwnResearchCredit | "waits";
  /* Line 32's non-passive entities with a credit above 0, or not stated yet. */
  passThroughRows: CaResearchPassThroughRow[];
  /* Passive research credits (code 183) above 0: current (lines 32, 34) and prior-year (line 36). */
  passiveRows: CaResearchPassiveRow[];
  /* Line 37's own part: last year's non-passive carryover; undefined while it waits. */
  carryover?: number;
  /*
   * The part of the year's credit this return takes: "not_separate" on any
   * return but a separate one; on a separate one the stated share
   * (separateReturn.ts), undefined while it waits.
   */
  separateShare?: CaResearchSeparateReturnShare | "not_separate";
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
