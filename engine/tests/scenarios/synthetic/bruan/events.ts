/*
 * Bruan's Schedule H answers for Halvren Optics KG (README.md): every event,
 * property and amount is made up. Amounts are in U.S. dollars; each event's
 * property is its line on his Schedule G, Part I.
 */

import type { ForeignPartnershipScheduleHFactValue } from "../../../../src/facts/index.js";

const lowerTier = {
  name: "Halvren Coatings KG",
  address: "Industriestrasse 41, Jena, Germany",
};

const halvrenAsia = {
  name: "Halvren Asia Pte. Ltd.",
  address: "18 Science Park Drive, Singapore",
};

export const halvrenEvents: ForeignPartnershipScheduleHFactValue = {
  successorPartnership: true,
  accelerationEvents: [
    {
      scheduleGLine: "2",
      description:
        "Contribution of the lens-coating patent to Brightfold Partners, not a controlled partnership",
      date: "2025-03-14",
      kind: "full",
      remainingBuiltInGain: 412350.4,
    },
    {
      scheduleGLine: "4",
      description: "Cash distribution to Kaelen Vessant; section 754 election in effect",
      date: "2025-06-30",
      kind: "partial_section_734",
      remainingBuiltInGain: 280000,
      section734Adjustment: 95500,
      section731Gain: 12250,
    },
    {
      scheduleGLine: "5",
      description: "Allocation of the polishing-machine depreciation to Kaelen Vessant",
      date: "2025-09-30",
      kind: "partial_regulatory_allocation",
      remainingBuiltInGain: 150000,
      regulatoryAllocation: 18725.6,
    },
  ],
  terminationEvents: [
    {
      scheduleGLine: "8",
      description: "Sale of the optical-sensor patent for cash",
      date: "2025-02-20",
      paragraph: "(b)(6)",
    },
    {
      scheduleGLine: "9",
      description: "Transfer of the grinding tooling to Halvren Tooling Inc. under section 351",
      date: "2025-05-12",
      paragraph: "(b)(2)",
    },
    {
      scheduleGLine: "10",
      description: "Distribution of the know-how license to Bruan Vessant",
      date: "2025-11-03",
      paragraph: "(b)(4)",
    },
  ],
  successorEvents: [
    {
      scheduleGLine: "11",
      description: "Contribution of the vacuum-process patent to a lower-tier partnership",
      date: "2025-04-01",
      paragraph: "(c)(5)(i)",
      successor: lowerTier,
    },
    {
      scheduleGLine: "12",
      description: "Contribution of the anti-glare trademark to a lower-tier partnership",
      date: "2025-04-01",
      paragraph: "(c)(5)(i)",
      successor: lowerTier,
    },
    {
      scheduleGLine: "13",
      description: "Contribution of the lens-mold design to a lower-tier partnership",
      date: "2025-08-18",
      paragraph: "(c)(5)(i)",
      successor: {
        name: "Halvren Lens Labs LP",
        address: "2200 Kietzke Lane, Reno, NV 89502",
        usTin: "00-0008872",
      },
    },
  ],
  partialInterestDispositions: [
    {
      description: "Sale of 6% of Halvren Optics KG to Marrow Ridge Capital for cash",
      date: "2025-01-31",
      indirect: false,
      disposedPercent: 6,
      retainedPercent: 54,
      properties: [
        { scheduleGLine: "1", remainingBuiltInGain: 900000 },
        { scheduleGLine: "3", remainingBuiltInGain: 450000 },
        { scheduleGLine: "6", remainingBuiltInGain: 120000 },
      ],
    },
    {
      description: "Sale of 4% of Halvren Optics KG to Marrow Ridge Capital for cash",
      date: "2025-07-15",
      indirect: false,
      disposedPercent: 4,
      retainedPercent: 50,
      properties: [
        { scheduleGLine: "1", remainingBuiltInGain: 790000 },
        { scheduleGLine: "3", remainingBuiltInGain: 395500 },
        { scheduleGLine: "6", remainingBuiltInGain: 101250 },
      ],
    },
    {
      description: "Sale by Vessant Holdings LP of 2% of Halvren Optics KG for cash",
      date: "2025-10-20",
      indirect: true,
      disposedPercent: 2,
      retainedPercent: 48,
      properties: [
        { scheduleGLine: "1", remainingBuiltInGain: 700000 },
        { scheduleGLine: "3", remainingBuiltInGain: 350000 },
        { scheduleGLine: "6", remainingBuiltInGain: 88000 },
      ],
    },
  ],
  section367Transfers: [
    {
      scheduleGLine: "14",
      description: "Transfer of the coating-formula patent to Halvren Asia under section 351",
      date: "2025-05-30",
      indirect: false,
      remainingBuiltInGain: 300000,
      portionOutside367Percent: 40,
      transferee: halvrenAsia,
    },
    {
      scheduleGLine: "15",
      description:
        "Transfer by Halvren Coatings KG of the curing-oven design to Halvren Asia under section 351",
      date: "2025-09-09",
      indirect: true,
      remainingBuiltInGain: 75000.5,
      portionOutside367Percent: 40,
      transferee: halvrenAsia,
    },
    {
      scheduleGLine: "16",
      description: "Transfer of the lens-tinting patent to Halvren Asia under section 351",
      date: "2025-12-01",
      indirect: false,
      remainingBuiltInGain: 52345,
      portionOutside367Percent: 40,
      transferee: halvrenAsia,
    },
  ],
};
