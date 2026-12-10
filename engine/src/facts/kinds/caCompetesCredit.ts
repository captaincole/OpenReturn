/*
 * FTB 3531, the California Competes Tax Credit (CCTC): a credit that a
 * business gets by "a CCTC Allocation Agreement (credit agreement) with the
 * Governor's Office of Business and Economic Development (GO-Biz)"
 * (ca-3531-inst-2025::sec::b-description::b01). "If a taxpayer meets the
 * milestones for a taxable year as specified in the credit agreement, then
 * the credit for that year is earned" (::c-qualifications::b01). The
 * agreement is a contract, not an FTB form, so its amounts are stated answers.
 *
 * Four inputs: one fact per agreement of the taxpayer's own (lines 1a and 1b),
 * one fact per entity that passed a credit through on a Schedule K-1 (100S,
 * 541, 565 or 568) (line 4a), last year's carryovers by agreement and year
 * (line 6 and Part IV), and a recapture the Committee decided in 2025 (Part
 * III). The California K-1 itself is not in the engine: the credit is stated
 * as the K-1 prints it.
 */

import type { CaCreditEntityIdType } from "./caCollegeAccessCredit.js";

type FactRow = { key: string; value: unknown; category: string };

/* Line 1a or 1b: one credit agreement of the taxpayer's own (ca-3531-inst-2025::sec::line-1a::b01). */
export interface CaCompetesAgreementFactValue {
  /* "the agreement number that was approved by the California Competes Tax Credit Committee". */
  agreementNumber: string;
  /* "the amount of credit earned this year": the 2025 milestones met, as the agreement allocates it. */
  creditEarned: number;
  /* The form's question: does the credit earned "include the achievement of milestones from more than one year?" */
  milestonesFromMoreThanOneYear: boolean;
  /*
   * The business that holds the agreement is a single member LLC that
   * California disregards. The credit is then limited to the tax on that
   * LLC's income (ca-3531-inst-2025::sec::d-limitations::b01), which the
   * engine does not figure. Absent: the taxpayer holds it directly.
   */
  throughDisregardedSmllc?: boolean;
}

/* Line 4a: one entity's pass-through credit (::line-4a-pass-through-california-competes-tax-credit::b01). */
export interface CaCompetesPassThroughFactValue {
  /* The entity's name, number type and number, for the schedule line 4a asks for. */
  entityName: string;
  entityIdType: CaCreditEntityIdType;
  entityId: string;
  /* "the entity must provide the year the credit was earned, the agreement number, and the amount" (::line-11-column-d-credit-claimed::b01). */
  agreementNumber: string;
  /* A four-digit year, 2014 or later. */
  yearEarned: number;
  /* The credit as the Schedule K-1 reports it. */
  credit: number;
  /* The credit came through a disregarded single member LLC (the same limit as an agreement). */
  throughDisregardedSmllc?: boolean;
}

/* One row of last year's Part IV column (e): what one agreement and year carries into 2025. */
export interface CaCompetesCarryoverRow {
  agreementNumber: string;
  /* The year the credit was earned: four digits. */
  yearEarned: number;
  /* The amount still unused, after any credit the Committee recaptured. */
  amount: number;
  /* The credit came through a disregarded single member LLC (the same limit as an agreement, R&TC § 17039(g)(2)). */
  throughDisregardedSmllc?: boolean;
}

/* Part III: a recapture "by California Competes Tax Credit Committee" in 2025 (::line-10a-credit-recapture::b01). */
export interface CaCompetesRecaptureFactValue {
  /* Line 10a: the credit amount the Committee recaptured. */
  recaptured: number;
  /* Line 10b: the part of it that earlier returns used (::line-10b-amount-of-previously-used-recaptured-credit::b01); at most line 10a. */
  previouslyUsed: number;
}

export const CA_COMPETES_KEYS = {
  /*
   * Line 6 and Part IV: a CaCompetesCarryoverRow[] from last year's FTB 3531
   * Part IV column (e) (::f-carryover::b01). An empty list when there is
   * none. A row earned before 2019 is past its six years unless a business
   * credit limitation extended it: FTB 3531 then asks
   * prior_year.ca_business_credit_limitation_denied (caCreditLimitation.ts),
   * and drops the row on a no.
   */
  carryovers: "prior_year.ca_competes_credit_carryovers",
  /* A CaCompetesRecaptureFactValue. Absent: the Committee recaptured nothing in 2025. */
  recapture: "ca_competes.recapture",
} as const;

const CATEGORY = "state_local_tax";
const AGREEMENT_PREFIX = "ca_competes_agreement.";
const PASS_THROUGH_PREFIX = "ca_competes_pass_through.";

const hasPrefix = (key: string, prefix: string) => {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === prefix && parts[1] !== "";
};

export const makeCaCompetesAgreementFactKey = (slug: string): string =>
  `${AGREEMENT_PREFIX}${slug}`;
export const isCaCompetesAgreementFactKey = (key: string): boolean =>
  hasPrefix(key, AGREEMENT_PREFIX);
export const makeCaCompetesPassThroughFactKey = (slug: string): string =>
  `${PASS_THROUGH_PREFIX}${slug}`;
export const isCaCompetesPassThroughFactKey = (key: string): boolean =>
  hasPrefix(key, PASS_THROUGH_PREFIX);

export interface CaCompetesFact<T> {
  key: string;
  value: T;
}

const factsWith = <T>(facts: ReadonlyArray<FactRow>, isKey: (key: string) => boolean) =>
  facts
    .filter((row) => row.category === CATEGORY && isKey(row.key))
    .map((row): CaCompetesFact<T> => ({ key: row.key, value: row.value as T }));

/* Every agreement of the taxpayer's own, in the order recorded. */
export const getCaCompetesAgreementFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWith<CaCompetesAgreementFactValue>(facts, isCaCompetesAgreementFactKey);

/* Every pass-through credit, in the order recorded. */
export const getCaCompetesPassThroughFacts = (facts: ReadonlyArray<FactRow>) =>
  factsWith<CaCompetesPassThroughFactValue>(facts, isCaCompetesPassThroughFactKey);
