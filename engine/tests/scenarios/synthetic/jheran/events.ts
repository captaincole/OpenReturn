/*
 * Jheran's Schedule H answers for Tamarind Optics Partners LP (README.md):
 * the three events his Schedule G reports (column 7 and its Part VI lines).
 * Every amount is made up, in U.S. dollars. Each event names its property by
 * its id on his Schedule G fact (schedule.ts); column (a) prints the line
 * Schedule G gives it.
 */

import type { ForeignPartnershipScheduleHFactValue } from "../../../../src/facts/index.js";

export const tamarindEvents: ForeignPartnershipScheduleHFactValue = {
  successorPartnership: false,
  accelerationEvents: [
    {
      // Schedule G line 2, column 7(a): the partnership raised its basis in the trademarks by $150,000.
      property: "trademarks",
      description: "Cash distribution to Ilsabet Balisande; section 754 election in effect",
      date: "2025-06-30",
      kind: "partial_section_734",
      // 1,200,000 at contribution, less half of the year's 60,000 book over tax amortization.
      remainingBuiltInGain: 1170000,
      section734Adjustment: 150000,
      section731Gain: 0,
    },
  ],
  partialInterestDispositions: [
    {
      // 7 of his 70 percentage points, on the last day of the year (Schedule G column 7(d)).
      description: "Sale of 7% of Tamarind Optics Partners LP to an unrelated buyer for cash",
      date: "2025-12-31",
      indirect: false,
      disposedPercent: 7,
      retainedPercent: 63,
      // Immediately before the sale: Schedule G column (b) of each property for the whole interest.
      properties: [
        { property: "goodwill", remainingBuiltInGain: 1920000 },
        { property: "trademarks", remainingBuiltInGain: 990000 },
        { property: "warehouse", remainingBuiltInGain: 428846 },
      ],
    },
  ],
  section367Transfers: [
    {
      // Schedule G line 4, column 7(e): his mother's 25% is outside section 367.
      property: "land",
      description: "Transfer of the land to Kestrel Holdings Pte. Ltd. under section 351",
      date: "2025-11-03",
      indirect: false,
      remainingBuiltInGain: 350000,
      portionOutside367Percent: 25,
      transferee: {
        name: "Kestrel Holdings Pte. Ltd.",
        address: "1 Raffles Place, Singapore 048616, Singapore",
      },
    },
  ],
};
