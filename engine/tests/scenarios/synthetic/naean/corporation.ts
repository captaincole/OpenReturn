/*
 * Harrowgate Instruments Limited's 2025 Schedules Q, as Naean states them
 * from the company's books (README.md). Amounts in pounds sterling, the
 * functional currency; column (xii) in U.S. dollars. Made up.
 */

import type {
  CfcTestedItemValue,
  ForeignCorporationScheduleQFactValue,
  ForeignCorporationShareholderIncome,
  ForeignCorporationTestedIncomeValue,
  ScheduleQStated,
} from "../../../../src/facts/index.js";

const UK = { unitName: "Harrowgate Instruments Limited", countryCode: "UK" };
const DUBLIN = { unitName: "Harrowgate Dublin branch", countryCode: "EI" };

/* General category, foreign source: sales and services income, boycott income, a recapture, tested and residual income. */
const general: ScheduleQStated = {
  categoryCode: "GEN",
  source: "foreign",
  subpartFUnits: {
    foreignBaseCompanySales: [
      {
        ...UK,
        grossIncome: 180000,
        definitelyRelatedExpenses: 60000,
        relatedPersonInterestExpense: 4000,
        otherInterestExpense: 2000,
        researchAndExperimentalExpenses: 3000,
        otherExpenses: 6000,
        otherCurrentYearTaxes: 26250,
        creditableForeignTaxesUsd: 33600,
        averageAssetValue: 900000,
        highTaxException: true,
      },
      {
        ...DUBLIN,
        grossIncome: 240000,
        definitelyRelatedExpenses: 90000,
        relatedPersonInterestExpense: 6000,
        otherInterestExpense: 3000,
        researchAndExperimentalExpenses: 4000,
        otherExpenses: 7000,
        taxOnReattributedIncome: 1500,
        taxOnOtherDisregardedPayments: 500,
        otherCurrentYearTaxes: 15000,
        creditableForeignTaxesUsd: 20500,
        averageAssetValue: 1100000,
        lossAllocation: 10000,
      },
    ],
    foreignBaseCompanyServices: [
      {
        ...DUBLIN,
        grossIncome: 60000,
        definitelyRelatedExpenses: 22000,
        otherInterestExpense: 1000,
        otherExpenses: 2000,
        otherCurrentYearTaxes: 4375,
        creditableForeignTaxesUsd: 5900,
        averageAssetValue: 250000,
      },
    ],
  },
  internationalBoycottIncome: {
    countryCode: "UK",
    grossIncome: 8000,
    definitelyRelatedExpenses: 1000,
    otherCurrentYearTaxes: 1750,
    creditableForeignTaxesUsd: 2300,
    averageAssetValue: 40000,
  },
  recapturedSubpartFIncome: { countryCode: "UK", grossIncome: 12000, lossAllocation: 2000 },
  testedUnits: [
    {
      ...UK,
      grossIncome: 1400000,
      definitelyRelatedExpenses: 820000,
      relatedPersonInterestExpense: 20000,
      otherInterestExpense: 15000,
      researchAndExperimentalExpenses: 45000,
      otherExpenses: 60000,
      taxOnReattributedIncome: 2000,
      taxOnOtherDisregardedPayments: 1000,
      otherCurrentYearTaxes: 105000,
      creditableForeignTaxesUsd: 141000,
      averageAssetValue: 3200000,
      highTaxExclusion: true,
    },
    {
      ...DUBLIN,
      grossIncome: 900000,
      definitelyRelatedExpenses: 560000,
      relatedPersonInterestExpense: 10000,
      otherInterestExpense: 8000,
      researchAndExperimentalExpenses: 30000,
      otherExpenses: 40000,
      otherCurrentYearTaxes: 31250,
      creditableForeignTaxesUsd: 42000,
      averageAssetValue: 1800000,
    },
  ],
  residualUnits: [
    {
      ...UK,
      grossIncome: 50000,
      definitelyRelatedExpenses: 20000,
      otherExpenses: 5000,
      taxOnOtherDisregardedPayments: 750,
      otherCurrentYearTaxes: 6000,
      averageAssetValue: 400000,
    },
    {
      ...DUBLIN,
      grossIncome: 20000,
      definitelyRelatedExpenses: 9000,
      otherCurrentYearTaxes: 1250,
      averageAssetValue: 120000,
    },
  ],
};

/* Passive category, grouping iv (no withholding tax, but other foreign tax), foreign source. */
const passive: ScheduleQStated = {
  categoryCode: "PAS",
  passiveGroupingCode: "iv",
  source: "foreign",
  subpartFUnits: {
    dividendsInterestRentsRoyaltiesAnnuities: [
      {
        ...UK,
        grossIncome: 30000,
        definitelyRelatedExpenses: 2000,
        otherInterestExpense: 500,
        otherCurrentYearTaxes: 7000,
        creditableForeignTaxesUsd: 9400,
        averageAssetValue: 600000,
      },
      {
        ...DUBLIN,
        grossIncome: 12000,
        definitelyRelatedExpenses: 800,
        otherCurrentYearTaxes: 1500,
        creditableForeignTaxesUsd: 2000,
        averageAssetValue: 200000,
        lossAllocation: 1000,
      },
    ],
    certainPropertyTransactions: [
      {
        ...UK,
        grossIncome: 9000,
        definitelyRelatedExpenses: 1000,
        otherCurrentYearTaxes: 2000,
        creditableForeignTaxesUsd: 2700,
      },
    ],
    commoditiesTransactions: [
      {
        ...UK,
        grossIncome: 1500,
        definitelyRelatedExpenses: 100,
        otherCurrentYearTaxes: 350,
        creditableForeignTaxesUsd: 470,
      },
    ],
    foreignCurrencyGain: [
      { ...DUBLIN, grossIncome: 3000, otherCurrentYearTaxes: 375, creditableForeignTaxesUsd: 500 },
    ],
    incomeEquivalentToInterest: [
      {
        ...UK,
        grossIncome: 4000,
        relatedPersonInterestExpense: 300,
        otherCurrentYearTaxes: 925,
        creditableForeignTaxesUsd: 1250,
      },
    ],
    otherForeignPersonalHoldingCompanyIncome: [
      {
        ...UK,
        grossIncome: 2500,
        otherExpenses: 200,
        otherCurrentYearTaxes: 575,
        creditableForeignTaxesUsd: 780,
      },
    ],
  },
};

export const HARROWGATE_SCHEDULE_Q: ForeignCorporationScheduleQFactValue = {
  schedules: [general, passive],
};

/* Schedule I: her 12% share of the subpart F income, her adviser's Worksheet A results in U.S. dollars. */
export const HARROWGATE_SHAREHOLDER_INCOME: ForeignCorporationShareholderIncome = {
  foreignPersonalHoldingCompanyIncome: 6180,
  foreignBaseCompanySalesIncome: 16070,
  foreignBaseCompanyServicesIncome: 4780,
  otherSubpartFIncome: 2380,
  incomeBlocked: false,
  incomeUnblocked: false,
  hasExtraordinaryDispositionAccount: false,
};

/*
 * Separate Schedule I-1, in pounds, from the same income groups as Schedule Q
 * (README.md). Line 1 is the gross income of the subpart F income groups and
 * the tested units, high-tax amounts included: 480,000 + 8,000 + 2,300,000 +
 * 62,000 = 2,850,000. It leaves out the residual group (£70,000), which is
 * neither subpart F income nor tested income and has no exclusion line here,
 * and the recaptured subpart F income (£12,000), which recharacterizes
 * earnings and adds no gross income. Line 2b: the subpart F groups that are
 * not high-taxed, 240,000 + 60,000 + 8,000 + 62,000. Line 2c: the English
 * unit's sales income under the subpart F high-tax exception and its tested
 * income under the GILTI high-tax exclusion (the column (xiv) boxes),
 * 180,000 + 1,400,000. Line 4 is the Dublin tested unit, and line 5 its
 * expenses and taxes: 560,000 + 10,000 + 8,000 + 30,000 + 40,000 + 31,250.
 */
export const HARROWGATE_TESTED_INCOME: ForeignCorporationTestedIncomeValue = {
  includesPassiveCategoryIncome: false,
  grossIncome: 2850000,
  subpartFIncome: 370000,
  highTaxExceptionIncome: 1580000,
  allocableDeductions: 679250,
  // The Dublin tested unit's taxes (Schedule Q line 3(2), column (x)).
  testedForeignIncomeTaxes: 31250,
  /*
   * No tangible property is stated for the company (no Schedule F for Category 5b), so no QBAI.
   * The Dublin tested unit's interest (columns (iv) and (v)); none is qualified interest expense.
   */
  interestExpense: 18000,
};

/*
 * Schedule A (Form 8992): her pro rata shares (Regulations section
 * 1.951A-1(d)). She holds 12% of the stock all year, so each
 * share is 12% of the Schedule I-1 dollars, kept to the cent: line 6
 * $290,843 and line 9d $23,715.
 */
export const HARROWGATE_SCHEDULE_A_SHARES: CfcTestedItemValue = {
  proRataShare: 34901.16,
  proRataShareOfTestedInterestExpense: 2845.8,
};
