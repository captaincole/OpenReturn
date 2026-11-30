/*
 * Bryne's Schedule G answers for Montebrisa Vineyards S.a.s. (README.md).
 * Every amount is made up, in U.S. dollars. The 2025 building is the
 * contribution his Form 8865 reports; the vineyard land, contributed in 2023,
 * is the property the method still covers (his gainDeferral answer
 * methodAppliedThisYear). No event happened to either in 2025, so no
 * Schedule H files.
 */

import type {
  ForeignPartnershipScheduleGFactValue,
  ScheduleGItem,
  ScheduleGShares,
} from "../../../../src/facts/index.js";

/* Bryne 60%, his brother Tavian (a nonresident alien) 20%; the two U.S. partners are not related. */
const SHARES: ScheduleGShares = {
  usTransferor: 60,
  relatedDomesticPartners: 0,
  relatedForeignPartners: 20,
};
const sharesForEveryItem: Record<ScheduleGItem, ScheduleGShares> = {
  income: SHARES,
  gain: SHARES,
  deduction: SHARES,
  loss: SHARES,
};

const none = { book: 0, tax: 0 };

export const montebrisaScheduleG: ForeignPartnershipScheduleGFactValue = {
  successorPartnership: false,
  successorUsTransferor: false,
  tieredPartnershipRules: false,
  properties: [
    {
      // The building of his Form 8865 contribution ($150,000), depreciated from mid-2025.
      id: "cellar-building",
      contributionYear: 2025,
      description: "Wine cellar building at Localita Poggio Alto 3, Montalcino",
      recoveryPeriod: "30 years",
      section197f9: false,
      effectivelyConnected: false,
      fairMarketValue: 150000,
      basis: 90000,
      costRecovery: { book: 2500, tax: 1500 },
      // Tavian's 20% of the book over tax depreciation.
      remedialIncome: 200,
      shares: sharesForEveryItem,
      allocatedToTransferor: {
        income: { book: 0, tax: 200 },
        gain: none,
        deduction: { book: 1500, tax: 900 },
        loss: none,
      },
    },
    {
      id: "vineyard-land",
      contributionYear: 2023,
      description: "Vineyard land at Poggio Alto, Montalcino",
      section197f9: false,
      effectivelyConnected: false,
      fairMarketValue: 400000,
      basis: 250000,
      // Land is not depreciated: the whole built-in gain remains.
      remainingGainAtStart: 150000,
      remedialIncome: 0,
      shares: sharesForEveryItem,
      allocatedToTransferor: { income: none, gain: none, deduction: none, loss: none },
    },
  ],
  additionalPropertyContributed: true,
  additionalGainDeferral: true,
  // Neither property is effectively connected income property: no waiver of treaty benefits applies.
  treatyWaiverFiled: false,
};
