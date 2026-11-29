/*
 * The corporation's Form 1118 and Schedule J answers (README.md): every name
 * and amount is invented. Five separate categories, one Schedule A line each,
 * so that every column of Schedule J has an amount. No input documents: these
 * schedules have none (facts/kinds/corporateForeignTaxCredit.ts,
 * facts/kinds/corporateFtcScheduleJ.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleJValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Corvane Basin Fabrication Inc",
  identifyingNumber: "00-0002118",
  method: "paid",
  taxableIncome: 2_000_000,
  usIncomeTax: 420_000,
};

/*
 * Schedule B, Part II, line 7 of each copy is Schedule J, Part I, line 11
 * (irs-1118-inst-2025::sec::line-7::b01). Form 1118 takes it as a stated
 * answer until it reads Schedule J (QUESTIONS.md of the schedule, Links to
 * join); each amount here is the schedule's line 11 (tests/unit/federal/1118-schedule-j/scenario.test.ts).
 */
export const SECTION_951A: Form1118CategoryValue = {
  code: "951A",
  rows: [{ country: "NL", inclusions: 350_000, deductions: { globalIntangible: 50_000 } }],
  scheduleJIncome: 21_574,
};

export const FOREIGN_BRANCH: Form1118CategoryValue = {
  code: "FB",
  rows: [
    { identifyingNumber: "Branch", country: "MX", sales: 140_000, deductions: { sales: 200_000 } },
  ],
  scheduleJIncome: 0,
};

export const PASSIVE: Form1118CategoryValue = {
  code: "PAS",
  rows: [{ country: "EI", interest: 100_000 }],
  scheduleJIncome: 356_342,
};

export const GENERAL: Form1118CategoryValue = {
  code: "GEN",
  rows: [{ country: "CA", services: 500_000, deductions: { services: 100_000 } }],
  scheduleJIncome: 204_951,
};

/* Income resourced by the treaty with Italy, general category (line a code "RBT GEN", line c "IT"). */
export const RESOURCED: Form1118CategoryValue = {
  code: "RBT GEN",
  country: "IT",
  rows: [{ country: "IT", services: 200_000 }],
  scheduleJIncome: 417_133,
};

/* Last year's Schedule J ending balances and this year's account changes. */
export const SCHEDULE_J: Form1118ScheduleJValue = {
  priorRecharacterizationBalances: {
    section951A: { general: 210_000 },
    passive: { section951A: 30_000 },
    general: { foreignBranch: 10_000, passive: 60_000, other: 40_000 },
    other: { passive: 5_000 },
  },
  overallForeignLossAccounts: {
    section951A: { beginning: 100_000, otherAdditions: 7_000 },
    foreignBranch: { beginning: 25_000 },
    passive: { beginning: 200_000 },
    general: { beginning: 500_000, reductions: 2_000 },
    other: { beginning: 40_000 },
  },
  overallDomesticLossAccounts: {
    passive: { beginning: 400_000, reductions: 10_000 },
    general: { otherAdditions: 12_000 },
    other: { beginning: 300_000 },
  },
  otherCategoryCountryName: "Italy",
};
