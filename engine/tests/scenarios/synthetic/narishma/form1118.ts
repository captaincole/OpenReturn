/*
 * The corporation's Form 1118 and Schedule J answers (README.md): every name
 * and amount is invented. Two separate categories: foreign branch income and
 * a passive loss larger than it, so the rest of the loss reduces U.S. income
 * (Schedule J line 4). No input documents: these schedules have none
 * (facts/kinds/corporateForeignTaxCredit.ts, facts/kinds/corporateFtcScheduleJ.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleJValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Halvenrook Optics Inc",
  identifyingNumber: "00-0003118",
  method: "paid",
  taxableIncome: 200_000,
  usIncomeTax: 42_000,
};

/*
 * Schedule B, Part II, line 7 of each copy is Schedule J, Part I, line 11
 * (irs-1118-inst-2025::sec::line-7::b01). Form 1118 takes it as a stated
 * answer until it reads Schedule J (QUESTIONS.md of the schedule, Links to
 * join); each amount here is the schedule's line 11
 * (tests/unit/federal/1118-schedule-j/form.test.ts checks mandelain's).
 */
export const FOREIGN_BRANCH: Form1118CategoryValue = {
  code: "FB",
  rows: [
    { identifyingNumber: "Branch", country: "MX", sales: 900_000, deductions: { sales: 800_000 } },
  ],
  scheduleJIncome: 50_000,
};

export const PASSIVE: Form1118CategoryValue = {
  code: "PAS",
  rows: [
    {
      country: "UK",
      rentsAndRoyalties: 60_000,
      deductions: { rentalDepreciation: 220_000, rentalOther: 140_000 },
    },
  ],
  scheduleJIncome: 0,
};

/* Last year's Schedule J ending balances: one overall foreign loss account and one overall domestic loss account. */
export const SCHEDULE_J: Form1118ScheduleJValue = {
  overallForeignLossAccounts: {
    passive: { beginning: 30_000 },
  },
  overallDomesticLossAccounts: {
    foreignBranch: { beginning: 50_000 },
  },
};
