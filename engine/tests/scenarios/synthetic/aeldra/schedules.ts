/*
 * Corrib Outdoor Supply Limited's other separate schedules of Form 5471: E,
 * H, I-1, J, M, Q and R (README.md). Each holds the fewest answers that agree with
 * the amounts Aeldra already states (corporation.ts): the general category
 * only, as on her Schedule P; every amount in euros from the same books.
 * Made up.
 */

import type {
  ForeignCorporationDistributionsFactValue,
  ForeignCorporationEarningsAndProfitsValue,
  ForeignCorporationScheduleEValue,
  ForeignCorporationScheduleJValue,
  ForeignCorporationScheduleQFactValue,
  ForeignCorporationTestedIncomeValue,
  ForeignCorporationTransactionsFactValue,
} from "../../../../src/facts/index.js";

const CORRIB = "Corrib Outdoor Supply Limited";

// Schedule E: the Irish corporation tax of Schedule C line 21a, on income that is all subpart F income.
export const CORRIB_SCHEDULE_E: ForeignCorporationScheduleEValue = {
  exchangeRateElection: false,
  categories: [
    {
      code: "GEN",
      directTaxes: [
        {
          payorName: CORRIB,
          payorId: "CORRIB2023",
          country: "EI",
          foreignTaxYearEnd: "2025-12-31",
          // Schedule C line 19 with line 20: 91,700 − 1,500.
          incomeSubjectToTax: 90200,
          localCurrency: "EUR",
          taxInLocalCurrency: 10700,
          group: "subpart_f",
        },
      ],
    },
  ],
};

// Schedule H: line 1 is Schedule C line 22 (books in U.S. GAAP), no adjustment; all general category.
export const CORRIB_SCHEDULE_H: ForeignCorporationEarningsAndProfitsValue = {
  adjustments: {},
  passiveCategory: 0,
};

// Schedule I-1: all of Schedule C line 10 is subpart F gross income, so tested income is 0 and no GILTI.
export const CORRIB_SCHEDULE_I_1: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 198500,
  subpartFIncome: 198500,
  allocableDeductions: 0,
};

/*
 * Schedule J, general category: the earnings at the start of the year (the
 * beginning retained earnings, $413,000, about €366,000), of which €90,000 is
 * her 2024 PTEP (Schedule P line 1a); line 3 is Schedule H line 5c; line 8
 * moves this year's inclusion (Schedule P line 7) into PTEP; line 9 is the
 * June distribution (Schedule R).
 */
export const CORRIB_SCHEDULE_J: ForeignCorporationScheduleJValue = {
  categories: [
    {
      code: "GEN",
      lines: {
        "1a": { a: 276000, e_x: 90000 },
        "8": { a: -80493, e_x: 80493 },
        "9": { e_x: -6755 },
      },
    },
  ],
};

/*
 * Schedule M: her loans with the company, the largest balance of the year in
 * euros at the 2025 average of 0.886: her loan to it (Schedule F line 18,
 * $50,000) and its 2025 loan to her (line 6, $15,000).
 */
export const CORRIB_SCHEDULE_M: ForeignCorporationTransactionsFactValue = {
  amountsBorrowed: { filer: 44300 },
  amountsLoaned: { filer: 13290 },
};

/*
 * Schedule Q, general category, foreign source: one unit, the company. Its
 * Schedule C line 10 income by subpart F group (198,500 in all), and line 18's
 * deductions and line 21a's tax against the sales income.
 */
const unit = { unitName: CORRIB, countryCode: "EI" };
export const CORRIB_SCHEDULE_Q: ForeignCorporationScheduleQFactValue = {
  schedules: [
    {
      categoryCode: "GEN",
      source: "foreign",
      subpartFUnits: {
        // Schedule C lines 4, 5, 6a and 6b: 800 + 5,200 + 3,000 + 1,200.
        dividendsInterestRentsRoyaltiesAnnuities: [{ ...unit, grossIncome: 10200 }],
        certainPropertyTransactions: [{ ...unit, grossIncome: 1600 }],
        // Lines 8a and 8b: −600 + 400.
        foreignCurrencyGain: [{ ...unit, grossIncome: -200 }],
        otherForeignPersonalHoldingCompanyIncome: [{ ...unit, grossIncome: 900 }],
        foreignBaseCompanySales: [
          {
            ...unit,
            grossIncome: 186000,
            definitelyRelatedExpenses: 106800,
            otherCurrentYearTaxes: 10700,
          },
        ],
      },
    },
  ],
};

// Schedule R: the one distribution, her 2024 PTEP (Schedule P line 8).
export const CORRIB_SCHEDULE_R: ForeignCorporationDistributionsFactValue = {
  distributions: [
    { date: "2025-06-30", money: 6755, parts: [{ treatment: "ptep_section_959a", amount: 6755 }] },
  ],
};
