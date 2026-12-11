/*
 * FTB 3523, the California research credit. California conforms to the
 * federal definition of qualified research expenses (QREs) under IRC section
 * 41(b) (ca-3523-inst-2025::sec::b-description::b01), but "The basic and
 * qualified research must have been conducted within California", and the
 * gross receipts of a business inside and outside California are the sales
 * delivered to California customers (::c-limitations::b01, ::line-11::b01).
 *
 * The taxpayer's own research is the federal research credit fact
 * (researchCredit.ts): the same Schedule C business, the same research
 * records. This kind holds what only California asks, and states an amount
 * only where California's amount differs from the federal one, so no cost is
 * stated twice:
 * - one fact for the taxpayer's own research (key `ca_research_credit`): the
 *   California method, the California section 280C election, and the
 *   California amounts where the research or the receipts were not all in
 *   California. An amount left out is the federal fact's amount;
 * - one fact per entity that passed a non-passive California research credit
 *   through on a Schedule K-1 (100S, 541, 565 or 568) (line 32). The California
 *   K-1 itself is not in the engine: the credit is stated as the K-1 prints
 *   it. A research credit from a passive activity is a California passive
 *   credit fact (caPassiveCredit.ts, code 183) instead: FTB 3801-CR limits it;
 * - last year's non-passive carryover that is not from one of those entities
 *   (line 37), from the 2024 FTB 3523 line 42.
 */

import type { ContractResearchPaid, FixedBaseInputs } from "./researchCredit.js";

type FactRow = { key: string; value: unknown; category: string };

export type CaResearchCreditMethod = "regular" | "alternative_simplified";

/* Lines 5 to 8 or 22 to 25 before the percentages: California research only. */
export interface CaResearchExpenses {
  /* Wages for qualified services performed in California. */
  wages?: number;
  /* Supplies used in qualified research in California. */
  supplies?: number;
  /* Rental or lease of computers for qualified research in California. */
  computerRental?: number;
  /* Contract research performed on the taxpayer's behalf in California, before the 65% and 75%. */
  contractResearch?: Pick<ContractResearchPaid, "researchConsortium" | "other">;
}

export interface CaResearchCreditFactValue {
  /* Section A (the regular credit) or Section B (the alternative simplified credit). */
  method: CaResearchCreditMethod;
  /* The reduced credit under IRC section 280C(c), elected on this return (lines 17b and 31b). */
  reducedCreditElection: boolean;
  /*
   * The California QREs. Absent: every QRE of the federal research fact was
   * paid for research in California, and its Section F amounts are the
   * California amounts. An amount left out of it is the federal fact's amount
   * (0 is stated as 0). Required with no federal research fact.
   */
  expenses?: CaResearchExpenses;
  /* Section A, line 10, in California amounts. Absent: the federal fact's fixed-base inputs. */
  fixedBase?: FixedBaseInputs;
  /*
   * Section A, line 11: the California gross receipts, less returns and
   * allowances, of the preceding years, oldest first, at most 4. Absent: the
   * federal fact's gross receipts (a business with every sale delivered in
   * California).
   */
  grossReceiptsPriorYears?: number[];
  /* Section B, line 27: the California QREs of each of the 3 preceding years. Absent: the federal fact's. */
  priorThreeYearsQres?: number[];
  /* With no federal research fact only: the Schedule C business ("business.<id>") that does the research. */
  businessKey?: string;
  /* With no federal research fact only: a member of a controlled group or of businesses under common control. */
  controlledGroup?: boolean;
}

export interface CaResearchCreditFact {
  key: string;
  value: CaResearchCreditFactValue;
}

/* Line 32: one entity's non-passive pass-through research credit (ca-3523-inst-2025::sec::line-32::b01 to ::b04). */
export interface CaResearchPassThroughFactValue {
  /* The entity's name. */
  entityName: string;
  /* The entity's California corporation number, Secretary of State file number or FEIN. */
  entityId: string;
  /* The credit as the Schedule K-1 (100S, 541, 565 or 568) reports it. */
  credit: number;
  /*
   * The K-1 reports the credit without the section 280C(c) reduction and
   * notes to reduce it by the taxpayer's percentage (ca-3523-inst-2025::sec::line-32::b02).
   */
  k1NotesReduction?: boolean;
  /*
   * The California taxable income attributable to the interest in the entity:
   * the numerator of the IRC section 41(g) limit (::line-32::b03). 0 or less
   * when the interest had no income this year.
   */
  attributableTaxableIncome: number;
  /*
   * Last year's non-passive carryover of a credit from this entity (part of
   * the 2024 FTB 3523 line 42), which takes the 41(g) limit again (::line-37::b01).
   */
  carryover?: number;
  /* The credit came through a disregarded single member LLC (::c-limitations::b03). */
  throughDisregardedSmllc?: boolean;
}

export interface CaResearchPassThroughFact {
  key: string;
  value: CaResearchPassThroughFactValue;
}

/* The answers to CA_RESEARCH_CREDIT_KEYS.separateReturnShare. */
export const CA_RESEARCH_SEPARATE_RETURN_SHARES = ["all", "half", "none"] as const;
export type CaResearchSeparateReturnShare = (typeof CA_RESEARCH_SEPARATE_RETURN_SHARES)[number];

export const CA_RESEARCH_CREDIT_KEYS = {
  /* The taxpayer's own research (CaResearchCreditFactValue). */
  ownResearch: "ca_research_credit",
  /*
   * A married/RDP filing separately California return with a current-year
   * research credit: "A taxpayer and spouse/RDP may claim only one credit. If
   * separate tax returns are filed, the credit may be taken by either or
   * divided equally between them" (ca-3523-inst-2025::sec::c-limitations::b01;
   * R&TC 17039(e)(3)). One of CA_RESEARCH_SEPARATE_RETURN_SHARES: "all" (this
   * return takes the whole credit), "half" (divided equally) or "none" (the
   * spouse/RDP's return takes it).
   */
  separateReturnShare: "ca_research_credit.separate_return_share",
  /*
   * Line 37: last year's non-passive research credit carryover that is not
   * from an entity of a pass-through fact. A number; 0 when none. The credit
   * carries over "until exhausted" (ca-3523-inst-2025::sec::e-carryover::b01).
   */
  carryover: "prior_year.ca_research_credit_carryover",
} as const;

const OWN_CATEGORY = "self_employment";
const PASS_THROUGH_CATEGORY = "state_local_tax";
const PASS_THROUGH_PREFIX = "ca_research_pass_through.";
const MAX_PRIOR_YEARS = 4;
const ASC_PRIOR_YEARS = 3;

export function makeCaResearchPassThroughFactKey(entitySlug: string): string {
  return `${PASS_THROUGH_PREFIX}${entitySlug}`;
}

export function isCaResearchPassThroughFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === PASS_THROUGH_PREFIX && parts[1] !== "";
}

/* Every pass-through research credit fact, in the order recorded. */
export function getCaResearchPassThroughFacts(
  facts: ReadonlyArray<FactRow>,
): CaResearchPassThroughFact[] {
  return facts
    .filter(
      (row) => row.category === PASS_THROUGH_CATEGORY && isCaResearchPassThroughFactKey(row.key),
    )
    .map((row) => ({ key: row.key, value: row.value as CaResearchPassThroughFactValue }));
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isAmount = (value: unknown) =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);
const isAmountList = (value: unknown, min: number, max: number) =>
  value === undefined ||
  (Array.isArray(value) &&
    value.length >= min &&
    value.length <= max &&
    value.every((each) => typeof each === "number" && isAmount(each)));

const isExpenses = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    isAmount(value.wages) &&
    isAmount(value.supplies) &&
    isAmount(value.computerRental) &&
    (value.contractResearch === undefined ||
      (isRecord(value.contractResearch) &&
        isAmount(value.contractResearch.researchConsortium) &&
        isAmount(value.contractResearch.other))));

function isOwnResearch(value: unknown): value is CaResearchCreditFactValue {
  return (
    isRecord(value) &&
    (value.method === "regular" || value.method === "alternative_simplified") &&
    typeof value.reducedCreditElection === "boolean" &&
    isExpenses(value.expenses) &&
    (value.fixedBase === undefined || isRecord(value.fixedBase)) &&
    isAmountList(value.grossReceiptsPriorYears, 1, MAX_PRIOR_YEARS) &&
    isAmountList(value.priorThreeYearsQres, ASC_PRIOR_YEARS, ASC_PRIOR_YEARS) &&
    (value.businessKey === undefined || typeof value.businessKey === "string") &&
    (value.controlledGroup === undefined || typeof value.controlledGroup === "boolean")
  );
}

/* The taxpayer's own California research fact; malformed when it is there and its fields do not check. */
export function readCaResearchCreditFact(facts: ReadonlyArray<FactRow>): {
  fact?: CaResearchCreditFact;
  malformed: boolean;
} {
  const row = facts.find(
    (each) => each.category === OWN_CATEGORY && each.key === CA_RESEARCH_CREDIT_KEYS.ownResearch,
  );
  if (row === undefined) return { malformed: false };
  if (!isOwnResearch(row.value)) return { malformed: true };
  return { fact: { key: row.key, value: row.value }, malformed: false };
}
