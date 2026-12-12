/*
 * Separate Schedule M (Form 5471): the transactions of the foreign
 * corporation's annual accounting period between it and the filer or other
 * related persons (irs-5471-inst-2025::sec::schedule-m::b01). One part fact
 * per corporation, attached to its foreign_corporation.<slug> fact:
 * foreign_corporation.<slug>.schedule_m. The corporation itself (name, EIN,
 * functional currency, period) is the main fact's; this fact never repeats it.
 *
 * Every amount is in the corporation's functional currency (Form 5471 line
 * 1h), the total of the year for that kind of transaction with that group of
 * persons, from the corporation's books. The engine translates to U.S. dollars
 * at the average rate (federal/5471-schedule-m/averageRate.ts). A corporation
 * on the accrual method states accrued amounts (::lines-32-and-34::b01).
 */

import {
  getForeignCorporationPartFacts,
  makeForeignCorporationPartFactKey,
} from "./foreignCorporation.js";

type FactRow = { key: string; value: unknown; category: string };

/*
 * The five columns (b) to (f): the persons the corporation dealt with. Each is
 * optional: absent means no such transaction.
 */
export interface ForeignCorporationTransactionAmounts {
  /* (b) The U.S. person filing this return. */
  filer?: number;
  /* (c) Any domestic corporation or partnership the filer controls. */
  filerDomesticEntities?: number;
  /* (d) Any other foreign corporation or partnership the filer controls. */
  filerForeignEntities?: number;
  /* (e) A 10% or more U.S. shareholder of this corporation, other than the filer. */
  otherUsShareholders?: number;
  /* (f) A 10% or more U.S. shareholder of any corporation controlling this corporation. */
  controllingCorporationShareholders?: number;
}

/* One kind of "other amounts" (lines 14 and 29): a row of the attached statement (::lines-14-and-29::b01). */
export interface ForeignCorporationOtherTransaction {
  /* Column (a) of the statement: the type of amount. */
  description: string;
  amounts: ForeignCorporationTransactionAmounts;
}

/* Each line of Schedule M that the filer states; lines 15 and 30 are totals the engine adds. */
export interface ForeignCorporationTransactionsFactValue {
  salesOfInventory?: ForeignCorporationTransactionAmounts; // line 1
  salesOfTangibleProperty?: ForeignCorporationTransactionAmounts; // line 2
  salesOfPropertyRights?: ForeignCorporationTransactionAmounts; // line 3
  /* Line 4: without netting (::lines-4-and-19::b01). */
  platformContributionsReceived?: ForeignCorporationTransactionAmounts;
  /* Line 5: only a corporation that itself incurred intangible development costs (::lines-5-and-20::b01). */
  costSharingReceived?: ForeignCorporationTransactionAmounts;
  servicesCompensationReceived?: ForeignCorporationTransactionAmounts; // line 6
  commissionsReceived?: ForeignCorporationTransactionAmounts; // line 7
  rentsAndRoyaltiesReceived?: ForeignCorporationTransactionAmounts; // line 8
  /* Line 9: tiered hybrid dividends received (::lines-9-and-24::b01). */
  hybridDividendsReceived?: ForeignCorporationTransactionAmounts;
  /* Line 10: not previously taxed under subpart F, no hybrid dividends (::lines-10-and-25::b01). */
  dividendsReceived?: ForeignCorporationTransactionAmounts;
  interestReceived?: ForeignCorporationTransactionAmounts; // line 11
  insurancePremiumsReceived?: ForeignCorporationTransactionAmounts; // line 12
  loanGuaranteeFeesReceived?: ForeignCorporationTransactionAmounts; // line 13
  /* Line 14: one row per type of amount. */
  otherAmountsReceived?: ForeignCorporationOtherTransaction[];
  purchasesOfInventory?: ForeignCorporationTransactionAmounts; // line 16
  purchasesOfTangibleProperty?: ForeignCorporationTransactionAmounts; // line 17
  purchasesOfPropertyRights?: ForeignCorporationTransactionAmounts; // line 18
  platformContributionsPaid?: ForeignCorporationTransactionAmounts; // line 19
  costSharingPaid?: ForeignCorporationTransactionAmounts; // line 20
  servicesCompensationPaid?: ForeignCorporationTransactionAmounts; // line 21
  commissionsPaid?: ForeignCorporationTransactionAmounts; // line 22
  rentsAndRoyaltiesPaid?: ForeignCorporationTransactionAmounts; // line 23
  /* Line 24: hybrid dividends or tiered hybrid dividends paid. */
  hybridDividendsPaid?: ForeignCorporationTransactionAmounts;
  /* Line 25: not previously taxed under subpart F, no hybrid dividends. */
  dividendsPaid?: ForeignCorporationTransactionAmounts;
  interestPaid?: ForeignCorporationTransactionAmounts; // line 26
  insurancePremiumsPaid?: ForeignCorporationTransactionAmounts; // line 27
  loanGuaranteeFeesPaid?: ForeignCorporationTransactionAmounts; // line 28
  /* Line 29: one row per type of amount. */
  otherAmountsPaid?: ForeignCorporationOtherTransaction[];
  /* Lines 31 and 33: the largest aggregate balance during the year, from services or property only (::lines-31-and-33::b01). */
  accountsPayable?: ForeignCorporationTransactionAmounts;
  /* Lines 32 and 34: the largest outstanding loan balance during the year (::lines-32-and-34::b01). */
  amountsBorrowed?: ForeignCorporationTransactionAmounts;
  accountsReceivable?: ForeignCorporationTransactionAmounts; // line 33
  amountsLoaned?: ForeignCorporationTransactionAmounts; // line 34
  /*
   * True when these amounts include those of each disregarded entity and
   * foreign branch the corporation is the tax owner of (its Form 8858 and
   * Schedule M (Form 8858)) and of each partnership it is a partner in (its
   * Schedules K-1 and K-3), as "the amounts reported on Form 8858, Schedules
   * K-1 and K-3 ... must be included in determining the amounts reported on
   * Form 5471" (irs-5471-inst-2025::sec::foreign-disregarded-entities-and-branches::b01).
   * Asked only when the corporation owns one. Absent: not stated.
   */
  includesOwnedEntities?: boolean;
}

export const FOREIGN_CORPORATION_TRANSACTIONS_PART = "schedule_m";

export function makeForeignCorporationTransactionsFactKey(slug: string): string {
  return makeForeignCorporationPartFactKey(slug, FOREIGN_CORPORATION_TRANSACTIONS_PART);
}

export interface ForeignCorporationTransactionsFact {
  key: string;
  slug: string;
  value: ForeignCorporationTransactionsFactValue;
}

/* Every corporation's Schedule M answers, in the order recorded. */
export function getForeignCorporationTransactionsFacts(
  facts: ReadonlyArray<FactRow>,
): ForeignCorporationTransactionsFact[] {
  return getForeignCorporationPartFacts(facts, FOREIGN_CORPORATION_TRANSACTIONS_PART).map(
    (fact) => ({ ...fact, value: fact.value as ForeignCorporationTransactionsFactValue }),
  );
}
