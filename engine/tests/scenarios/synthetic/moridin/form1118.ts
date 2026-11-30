/*
 * The corporation's Form 1118 answers (README.md): every name and amount is
 * invented. Two separate categories (general and section 951A), Schedule H,
 * and the general category's Schedule K. No input documents: Form 1118 has
 * none (facts/kinds/corporateForeignTaxCredit.ts, corporateForeignTaxCarryover.ts).
 */

import type {
  Form1118CategoryValue,
  Form1118FilerValue,
  Form1118ScheduleHValue,
  Form1118ScheduleKValue,
} from "../../../../src/facts/index.js";

export const FILER: Form1118FilerValue = {
  name: "Shayol Ridge Instruments Inc",
  identifyingNumber: "00-0001118",
  method: "accrued",
  taxableIncome: 4_200_000,
  taxableIncomeAdjustments: 50_000,
  usIncomeTax: 882_000,
};

const CFC1 = {
  name: "Shayol Components BV",
  identifyingNumber: "100041",
  taxYearEnd: "202512",
  country: "NL",
  currency: "EUR",
};
const CFC2 = {
  name: "Shayol Metals SA",
  identifyingNumber: "100042",
  taxYearEnd: "202512",
  country: "SZ",
  currency: "CHF",
};
const DATES = { dateAccrued: "2025-12-31", datePaid: "2026-04-30" };

export const GENERAL: Form1118CategoryValue = {
  code: "GEN",
  rows: [
    {
      identifyingNumber: CFC1.identifyingNumber,
      country: "NL",
      inclusions: 564_334,
      dividends: 120_000,
      interest: 15_000,
      rentsAndRoyalties: 40_000,
      currencyGain: 3_000,
      currencyGainCode: "988",
      other: 2_500,
      deductions: {
        dividendsReceived: 120_000,
        rentalDepreciation: 6_000,
        rentalOther: 4_000,
        currencyLoss: 1_000,
        currencyLossCode: "987",
        other: 2_000,
      },
      taxes: {
        ...DATES,
        dividends: 18_000,
        interest: 1_500,
        rentsAndRoyalties: 6_000,
        otherWithheld: 500,
      },
    },
    {
      identifyingNumber: "Branch",
      country: "GM",
      sales: 650_000,
      services: 90_000,
      other: 7_500,
      deductions: {
        foreignDerivedIntangible: 5_000,
        sales: 110_000,
        services: 40_000,
        other: 3_500,
      },
      taxes: { ...DATES, branchRemittances: 2_000, sales: 30_000, services: 12_000, other: 1_000 },
    },
    {
      identifyingNumber: CFC2.identifyingNumber,
      country: "SZ",
      interest: 8_000,
      deductions: { other: 500 },
      taxes: { ...DATES, interest: 800 },
    },
  ],
  netOperatingLoss: 20_000,
  releasedSuspendedTaxes: 2_500,
  highTaxKickout: 1_500,
  // Part II line 5 is Schedule K, line 3, column (xiv) (GENERAL_CARRYOVER below).
  limitationIncrease: 1_000,
  scheduleC: [
    {
      ...CFC1,
      subpartFGroup: "FBCSA",
      netIncome: 600_000,
      eligibleTaxes: 90_000,
      inclusion: 400_000,
    },
    {
      ...CFC1,
      subpartFGroup: "FBCSE",
      netIncome: 200_000,
      eligibleTaxes: 36_000,
      inclusion: 100_000,
    },
  ],
  scheduleE: {
    distributions: [
      {
        ...CFC1,
        ptepGroup: "965a",
        annualAccount: "2017",
        groupPtep: 200_000,
        groupTaxes: 30_000,
        distribution: 100_000,
        section965gDeemedPaid: 8_355,
        withholdingTaxes: 5_000,
        section965gPaid: 2_785,
      },
      {
        ...CFC2,
        ptepGroup: "951a1A",
        annualAccount: "2024",
        groupPtep: 150_000,
        groupTaxes: 21_000,
        distribution: 60_000,
        withholdingTaxes: 3_000,
      },
      {
        ...CFC1,
        name: `A ${CFC1.name}`,
        ptepGroup: "959c1",
        annualAccount: "2023",
        groupPtep: 80_000,
        groupTaxes: 12_000,
        distribution: 40_000,
      },
    ],
    tiers: [
      {
        distributor: {
          name: "A Shayol Optics GmbH",
          identifyingNumber: "100043",
          taxYearEnd: "202506",
          country: "AU",
        },
        recipient: {
          name: CFC1.name,
          identifyingNumber: CFC1.identifyingNumber,
          taxYearEnd: "202512",
          country: "NL",
        },
        currency: "EUR",
        ptepGroup: "959c1",
        annualAccount: "2023",
        groupPtep: 90_000,
        groupTaxes: 0,
        distributed: 40_000,
      },
      {
        distributor: {
          name: "B Shayol Alloys Srl",
          identifyingNumber: "100044",
          taxYearEnd: "202412",
          country: "IT",
        },
        recipient: {
          name: CFC2.name,
          identifyingNumber: CFC2.identifyingNumber,
          taxYearEnd: "202412",
          country: "SZ",
        },
        currency: "EUR",
        ptepGroup: "951a1A",
        annualAccount: "2024",
        groupPtep: 100_000,
        groupTaxes: 9_000,
        distributed: 60_000,
      },
    ],
  },
  reductions: {
    section901e: 2_000,
    foreignOilAndGas: 1_500,
    boycott: 700,
    section6038c: 900,
    section909Suspended: 1_200,
    section245A: 18_000,
    other: 300,
    disqualified901m: true,
    disqualified901jkl: true,
  },
};

/*
 * The general category's carryover history (Schedule K): 2,500 from the
 * third preceding year and 1,500 from the first. Line 3, column (xiv) is
 * 4,000, Form 1118 Part II line 5. The year's excess limitation (line 13
 * 172,518 less taxes of 155,490) uses all of it.
 */
export const GENERAL_CARRYOVER: Form1118ScheduleKValue = {
  priorCarryovers: [
    { precedingYear: 3, amount: 2_500 },
    { precedingYear: 1, amount: 1_500 },
  ],
};

export const GLOBAL_INTANGIBLE: Form1118CategoryValue = {
  code: "951A",
  rows: [
    {
      aggregateCode: "951A",
      inclusions: 1_000_000,
      deductions: { globalIntangible: 400_000, other: 1_000 },
    },
    { identifyingNumber: CFC2.identifyingNumber, country: "SZ", taxes: { ...DATES } },
  ],
  scheduleD: {
    corporations: [
      {
        ...CFC1,
        proRataTestedIncome: 700_000,
        testedIncome: 700_000,
        testedForeignIncomeTaxes: 140_000,
      },
      {
        ...CFC2,
        proRataTestedIncome: 480_000,
        testedIncome: 600_000,
        testedForeignIncomeTaxes: 60_000,
      },
    ],
    inclusions: [1_000_000],
  },
  scheduleE: {
    distributions: [
      {
        ...CFC2,
        ptepGroup: "951A",
        annualAccount: "2025",
        groupPtep: 250_000,
        groupTaxes: 50_000,
        distribution: 100_000,
        section960d4DeemedPaid: 2_000,
        withholdingTaxes: 3_500,
        section960d4Paid: 350,
      },
    ],
  },
};

const pair = (grossIntangibleIncome: number, grossReceipts: number) => ({
  grossIntangibleIncome,
  grossReceipts,
});
const parties = (taxpayer: number[], controlled: number[], uncontrolled: number[]) => ({
  taxpayer: pair(taxpayer[0], taxpayer[1]),
  controlled: pair(controlled[0], controlled[1]),
  uncontrolled: pair(uncontrolled[0], uncontrolled[1]),
});

export const SCHEDULE_H: Form1118ScheduleHValue = {
  groupings: [{ code: "GEN" }, { code: "951A" }],
  productLines: [
    {
      sicCode: "3829",
      worldwide: {
        grossIntangibleIncome: 2_000_000,
        grossReceipts: 10_000_000,
        researchDeductions: 400_000,
      },
      performedMostly: "united_states",
      usSource: parties([900_000, 5_000_000], [100_000, 1_500_000], [50_000, 500_000]),
      byGrouping: [
        parties([500_000, 1_800_000], [200_000, 600_000], [50_000, 200_000]),
        parties([150_000, 300_000], [40_000, 80_000], [10_000, 20_000]),
      ],
    },
    {
      sicCode: "3674",
      worldwide: {
        grossIntangibleIncome: 800_000,
        grossReceipts: 4_000_000,
        researchDeductions: 150_000,
      },
      performedMostly: "abroad",
      usSource: parties([200_000, 1_000_000], [50_000, 400_000], [30_000, 100_000]),
      byGrouping: [
        parties([300_000, 1_200_000], [100_000, 600_000], [20_000, 200_000]),
        parties([60_000, 300_000], [20_000, 150_000], [10_000, 50_000]),
      ],
    },
  ],
  assets: {
    method: "tax_book_value",
    totals: {
      nonfinancialAssets: 50_000_000,
      financialAssets: 10_000_000,
      nonfinancialInterest: 600_000,
      financialInterest: 150_000,
      stewardship: 40_000,
      damages: 25_000,
      other: 60_000,
    },
    excessRelatedParty: {
      nonfinancialAssets: 2_000_000,
      financialAssets: 500_000,
      nonfinancialInterest: 30_000,
      financialInterest: 10_000,
    },
    otherSpecific: {
      nonfinancialAssets: 1_000_000,
      financialAssets: 300_000,
      nonfinancialInterest: 15_000,
      financialInterest: 6_000,
    },
    excluded: { nonfinancialAssets: 7_000_000, financialAssets: 1_200_000 },
    byGrouping: [
      {
        section245A: {
          nonfinancialAssets: 4_000_000,
          financialAssets: 800_000,
          stewardship: 3_000,
          damages: 1_000,
          other: 2_000,
        },
        other: {
          nonfinancialAssets: 10_000_000,
          financialAssets: 2_000_000,
          stewardship: 9_000,
          damages: 5_000,
          other: 12_000,
        },
      },
      {
        section245A: {},
        other: {
          nonfinancialAssets: 6_000_000,
          financialAssets: 1_200_000,
          stewardship: 6_000,
          damages: 4_000,
          other: 8_000,
        },
      },
    ],
    residual: {
      section245A: {
        nonfinancialAssets: 2_000_000,
        financialAssets: 400_000,
        stewardship: 2_000,
        damages: 1_000,
        other: 3_000,
      },
      other: {
        nonfinancialAssets: 18_000_000,
        financialAssets: 3_600_000,
        stewardship: 20_000,
        damages: 14_000,
        other: 35_000,
      },
    },
  },
  otherDeductions: {
    totals: {
      officersCompensation: 300_000,
      amortization: 80_000,
      depletion: 20_000,
      productLiability: 50_000,
      other: 100_000,
    },
    byGrouping: [
      {
        section245A: {
          officersCompensation: 10_000,
          amortization: 2_000,
          depletion: 1_000,
          productLiability: 1_500,
          other: 3_000,
        },
        other: {
          officersCompensation: 45_000,
          amortization: 12_000,
          depletion: 4_000,
          productLiability: 8_000,
          other: 15_000,
        },
      },
      {
        section245A: {},
        other: {
          officersCompensation: 30_000,
          amortization: 8_000,
          depletion: 2_000,
          productLiability: 5_000,
          other: 10_000,
        },
      },
    ],
    residual: {
      section245A: {
        officersCompensation: 5_000,
        amortization: 1_000,
        depletion: 500,
        productLiability: 500,
        other: 2_000,
      },
      other: {
        officersCompensation: 210_000,
        amortization: 57_000,
        depletion: 12_500,
        productLiability: 35_000,
        other: 70_000,
      },
    },
  },
};
