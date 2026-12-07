/*
 * Jheran's Schedule G answers for Tamarind Optics Partners LP (README.md).
 * Every amount is made up, in U.S. dollars. The four properties are recorded
 * out of order on purpose: the form lists them by fair market value. Each
 * has the id his Schedule H events name (events.ts).
 */

import type {
  ForeignPartnershipScheduleGFactValue,
  ScheduleGBookAndTax,
  ScheduleGItem,
  ScheduleGShares,
} from "../../../../src/facts/index.js";

/* Jheran 70%, his brother (a U.S. citizen) 5%, his mother (a nonresident alien) 25%, for every item. */
const SHARES: ScheduleGShares = {
  usTransferor: 70,
  relatedDomesticPartners: 5,
  relatedForeignPartners: 25,
};
const sharesForEveryItem: Record<ScheduleGItem, ScheduleGShares> = {
  income: SHARES,
  gain: SHARES,
  deduction: SHARES,
  loss: SHARES,
};

const none: ScheduleGBookAndTax = { book: 0, tax: 0 };

/*
 * On December 31, 2025 Jheran sold 10% of his interest (7 of his 70
 * percentage points) to an unrelated buyer for cash, a fully taxable sale. It
 * is column 7(d) of every property the partnership still held under the
 * method, and each keeps 90% of its remaining built-in gain
 * (cfr-26-2025::sec::s1.721(c)-5::f). The gain on the sale is not recorded
 * here (README.md).
 */
const SOLD_ON_DECEMBER_31 = { events: { taxDisposition: true }, interestDisposedPercent: 10 };

export const tamarindScheduleG: ForeignPartnershipScheduleGFactValue = {
  successorPartnership: false,
  successorUsTransferor: false,
  tieredPartnershipRules: false,
  properties: [
    {
      // Contributed in 2024: a U.S. building, effectively connected income property.
      id: "warehouse",
      contributionYear: 2024,
      description: "Warehouse at 2200 Commerce Street, Dallas, Texas",
      recoveryPeriod: "39 years",
      section197f9: false,
      effectivelyConnected: true,
      fairMarketValue: 900000,
      basis: 450000,
      ...SOLD_ON_DECEMBER_31,
      remainingGainAtStart: 440385,
      costRecovery: { book: 23077, tax: 11538 },
      remedialIncome: 3462,
      shares: sharesForEveryItem,
      allocatedToTransferor: {
        income: { book: 63000, tax: 66462 },
        gain: none,
        deduction: { book: 16154, tax: 8077 },
        loss: none,
      },
    },
    {
      // Contributed in 2023: a section 197(f)(9) intangible with no tax basis.
      id: "goodwill",
      contributionYear: 2023,
      description: "Customer relationships and goodwill of Balisande Instruments",
      recoveryPeriod: "15 years",
      section197f9: true,
      effectivelyConnected: false,
      fairMarketValue: 2400000,
      basis: 0,
      ...SOLD_ON_DECEMBER_31,
      remainingGainAtStart: 2080000,
      costRecovery: { book: 160000, tax: 0 },
      remedialIncome: 64000,
      shares: sharesForEveryItem,
      allocatedToTransferor: {
        income: { book: 0, tax: 64000 },
        gain: none,
        deduction: { book: 112000, tax: 0 },
        loss: none,
      },
    },
    {
      // Contributed in 2025 and moved to a foreign corporation the same year.
      id: "land",
      contributionYear: 2025,
      description: "Land at 2200 Commerce Street, Dallas, Texas",
      section197f9: false,
      effectivelyConnected: false,
      fairMarketValue: 600000,
      basis: 250000,
      events: { section367Transfer: true },
      remedialIncome: 0,
      section367Gain: 87500,
      shares: sharesForEveryItem,
      allocatedToTransferor: { income: none, gain: none, deduction: none, loss: none },
    },
    {
      // Contributed in 2025, with a partial acceleration event in June.
      id: "trademarks",
      contributionYear: 2025,
      description: "U.S. trademark registrations for the Balisande optics line",
      recoveryPeriod: "15 years",
      section197f9: false,
      effectivelyConnected: false,
      fairMarketValue: 1500000,
      basis: 300000,
      events: { acceleration: true, taxDisposition: true },
      deferralEnds: false,
      interestDisposedPercent: 10,
      costRecovery: { book: 80000, tax: 20000 },
      remedialIncome: 18000,
      accelerationGain: 150000,
      shares: sharesForEveryItem,
      allocatedToTransferor: {
        income: { book: 0, tax: 18000 },
        gain: none,
        deduction: { book: 56000, tax: 14000 },
        loss: none,
      },
    },
  ],
  additionalPropertyContributed: true,
  additionalGainDeferral: true,
  treatyWaiverFiled: true,
  incomeRemainedEffectivelyConnected: true,
  supplementalInformation: [
    "Part I, line 2, column 7(a): partial acceleration event under Regulations section 1.721(c)-5(d) on June 30, 2025; see Schedule H.",
    "Part I, line 4, column 7(e): the land was transferred to Kestrel Holdings Pte. Ltd. on November 3, 2025; see Schedule H.",
    "Part IV: no regulatory allocations. The partnership increased its basis in the line 2 property by $150,000 and in the line 4 property by $87,500.",
  ],
};
