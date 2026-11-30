/*
 * The corporation's Form 1118 and Schedule K answers (README.md): every name
 * and amount is invented. Three separate categories, each on a foreign
 * branch: general (an excess limitation that uses the carryover), foreign
 * branch (excess foreign taxes, part carried back) and passive (excess
 * foreign taxes, and the 10th preceding year's carryover expires). No input
 * documents: neither form has one (facts/kinds/corporateForeignTaxCredit.ts,
 * corporateForeignTaxCarryover.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleKValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Coldrock Freightways Inc",
  identifyingNumber: "00-0004904",
  method: "paid",
  taxableIncome: 10_000_000,
  usIncomeTax: 2_100_000,
};

const PAID = { datePaid: "2025-11-14" };

/* Line 9: 1,000,000 ÷ 10,000,000 = 0.1; line 13: 210,000. Taxes 190,000: an excess limitation of 20,000. */
export const GENERAL: Form1118CategoryValue = {
  code: "GEN",
  rows: [
    {
      identifyingNumber: "Branch",
      country: "GM",
      services: 1_000_000,
      taxes: { ...PAID, services: 190_000 },
    },
  ],
  // Schedule K, line 3, column (xiv) (GENERAL_CARRYOVER below).
  carryover: 33_050,
};

/* Line 9: 0.05; line 13: 105,000. Taxes 112,000: excess foreign taxes of 7,000. */
export const FOREIGN_BRANCH: Form1118CategoryValue = {
  code: "FB",
  rows: [
    {
      identifyingNumber: "Branch",
      country: "MX",
      sales: 500_000,
      taxes: { ...PAID, sales: 112_000 },
    },
  ],
};

/* Line 9: 0.02; line 13: 42,000. Taxes 50,000: excess foreign taxes of 8,000. */
export const PASSIVE: Form1118CategoryValue = {
  code: "PAS",
  rows: [
    {
      identifyingNumber: "Branch",
      country: "CA",
      interest: 200_000,
      taxes: { ...PAID, interest: 50_000 },
    },
  ],
  // Schedule K, line 3, column (xiv) (PASSIVE_CARRYOVER below).
  carryover: 4_400,
};

/* The general category's carryover history: five prior years with an amount, every kind of adjustment. */
export const GENERAL_CARRYOVER: Form1118ScheduleKValue = {
  priorCarryovers: [
    { precedingYear: 10, amount: 4_000 },
    { precedingYear: 9, amount: 1_000 },
    { precedingYear: 8, amount: 6_000 },
    { precedingYear: 6, amount: 2_500 },
    { precedingYear: 5, amount: 1_800 },
    { precedingYear: 3, amount: 9_000 },
    { precedingYear: 1, amount: 5_000 },
  ],
  carrybackAdjustment: 1_200,
  redeterminations: [
    { precedingYear: 8, amount: -500 },
    { precedingYear: 3, amount: 700 },
  ],
  otherAdjustments: [
    { description: "Audit adjustment, 2019 return", amounts: [{ precedingYear: 6, amount: 300 }] },
    { description: "Merger of Coldrock Air", amounts: [{ precedingYear: 4, amount: 2_000 }] },
    { description: "Sale of Coldrock Rail", amounts: [{ precedingYear: 3, amount: -300 }] },
    { description: "Translation correction", amounts: [{ precedingYear: 6, amount: 100 }] },
    { description: "Reallocated from passive", amounts: [{ precedingYear: 8, amount: 250 }] },
  ],
};

/* The foreign branch category: no carryover from earlier years, and 3,000 of excess limitation left in 2024. */
export const FOREIGN_BRANCH_CARRYOVER: Form1118ScheduleKValue = {
  priorYearExcessLimitation: 3_000,
};

/* The passive category: the 10th preceding year's 1,500 expires. */
export const PASSIVE_CARRYOVER: Form1118ScheduleKValue = {
  priorCarryovers: [
    { precedingYear: 10, amount: 1_500 },
    { precedingYear: 7, amount: 800 },
    { precedingYear: 2, amount: 2_400 },
  ],
  redeterminations: [{ precedingYear: 2, amount: -400 }],
  otherAdjustments: [
    { description: "Audit adjustment, 2018 return", amounts: [{ precedingYear: 7, amount: 100 }] },
  ],
};
