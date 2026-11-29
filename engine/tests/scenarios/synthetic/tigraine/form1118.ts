/*
 * The corporation's Form 1118 and Schedule J answers (README.md): every name
 * and amount is invented. Two separate categories with income and a U.S.
 * loss, so the U.S. loss reduces the foreign income (Schedule J line 5). No
 * input documents: these schedules have none
 * (facts/kinds/corporateForeignTaxCredit.ts, facts/kinds/corporateFtcScheduleJ.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleJValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Pellwick Instruments Inc",
  identifyingNumber: "00-0004118",
  method: "paid",
  taxableIncome: 450_000,
  usIncomeTax: 94_500,
};

/*
 * Schedule B, Part II, line 7 of each copy is Schedule J, Part I, line 11
 * (irs-1118-inst-2025::sec::line-7::b01). Form 1118 takes it as a stated
 * answer until it reads Schedule J (QUESTIONS.md of the schedule, Links to
 * join); each amount here is the schedule's line 11.
 */
export const GENERAL: Form1118CategoryValue = {
  code: "GEN",
  rows: [{ country: "UK", services: 650_000, deductions: { services: 150_000 } }],
  scheduleJIncome: 355_000,
};

export const PASSIVE: Form1118CategoryValue = {
  code: "PAS",
  rows: [{ country: "EI", interest: 100_000 }],
  scheduleJIncome: 55_000,
};

/* Last year's Schedule J ending balances: an overall foreign loss account and a balance to recharacterize. */
export const SCHEDULE_J: Form1118ScheduleJValue = {
  priorRecharacterizationBalances: {
    passive: { general: 20_000 },
  },
  overallForeignLossAccounts: {
    general: { beginning: 40_000 },
  },
};
