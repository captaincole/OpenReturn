/*
 * A made-up category and Schedule H that fill every table of Form 1118 to its
 * last printed line, every optional column stated: the check that each
 * catalog field has a rule (form.test.ts).
 */

import type {
  Form1118AssetRow,
  Form1118CategoryCode,
  Form1118CategoryValue,
  Form1118IncomeRow,
  Form1118OtherDeductionRow,
  Form1118ProductLine,
  Form1118ScheduleHValue,
} from "../../../../src/facts/index.js";

const ID = "200001";
const corporation = {
  name: "Full CFC",
  identifyingNumber: ID,
  taxYearEnd: "202512",
  country: "OC",
  currency: "USD",
};
const times = <T>(count: number, make: (index: number) => T): T[] =>
  Array.from({ length: count }, (_, index) => make(index));

const fullRow = (identifyingNumber: string): Form1118IncomeRow => ({
  identifyingNumber,
  aggregateCode: "863(b)",
  country: "OC",
  inclusions: 100,
  dividends: 10,
  interest: 10,
  rentsAndRoyalties: 10,
  sales: 10,
  services: 10,
  currencyGain: 10,
  currencyGainCode: "988",
  other: 10,
  deductions: {
    dividendsReceived: 1,
    foreignDerivedIntangible: 1,
    globalIntangible: 1,
    rentalDepreciation: 1,
    rentalOther: 1,
    sales: 1,
    services: 1,
    currencyLoss: 1,
    currencyLossCode: "986c",
    other: 1,
  },
  taxes: {
    datePaid: "2026-01-15",
    dateAccrued: "2025-12-31",
    dividends: 1,
    branchRemittances: 1,
    interest: 1,
    rentsAndRoyalties: 1,
    otherWithheld: 1,
    sales: 1,
    services: 1,
    other: 1,
  },
});

export function fullCategory(code: Form1118CategoryCode): Form1118CategoryValue {
  return {
    code,
    country: "IR",
    rows: [fullRow(ID), fullRow("200002"), { ...fullRow("200003"), aggregateCode: "951A" }],
    netOperatingLoss: 5,
    releasedSuspendedTaxes: 1,
    highTaxKickout: 1,
    carryover: 1,
    limitationIncrease: 1,
    scheduleC: times(6, () => ({
      ...corporation,
      testedUnitId: "T1",
      subpartFGroup: "DIRRA",
      passiveGroup: "ii",
      testedUnitName: "Unit",
      netIncome: 100,
      eligibleTaxes: 10,
      inclusion: 80,
    })),
    scheduleD: {
      corporations: times(5, () => ({
        ...corporation,
        proRataTestedIncome: 50,
        testedIncome: 100,
        testedForeignIncomeTaxes: 10,
      })),
      inclusions: times(5, () => 50),
    },
    scheduleE: {
      distributions: times(6, () => ({
        ...corporation,
        ptepGroup: "951A",
        annualAccount: "2025",
        groupPtep: 100,
        groupTaxes: 10,
        distribution: 50,
        section965gDeemedPaid: 1,
        section960d4DeemedPaid: 1,
        withholdingTaxes: 2,
        section965gPaid: 1,
        section960d4Paid: 1,
      })),
      tiers: times(6, () => ({
        distributor: {
          name: "A Lower",
          identifyingNumber: "200009",
          taxYearEnd: "202512",
          country: "OC",
        },
        recipient: { name: "Full CFC", identifyingNumber: ID, taxYearEnd: "202512", country: "OC" },
        currency: "USD",
        ptepGroup: "951A",
        annualAccount: "2025",
        groupPtep: 100,
        groupTaxes: 10,
        distributed: 50,
      })),
    },
    reductions: {
      section901e: 1,
      foreignOilAndGas: 1,
      boycott: 1,
      section6038c: 1,
      section909Suspended: 1,
      section245A: 1,
      other: 1,
      disqualified901m: true,
      disqualified901jkl: false,
    },
  };
}

const pair = { grossIntangibleIncome: 10, grossReceipts: 100 };
const parties = { taxpayer: pair, controlled: pair, uncontrolled: pair };
const product = (sicCode: string): Form1118ProductLine => ({
  sicCode,
  worldwide: { grossIntangibleIncome: 100, grossReceipts: 3_000, researchDeductions: 100 },
  performedMostly: "abroad",
  usSource: parties,
  byGrouping: times(5, () => parties),
});
const assetRow: Form1118AssetRow = {
  nonfinancialAssets: 10,
  financialAssets: 10,
  stewardship: 1,
  damages: 1,
  other: 1,
};
const otherRow: Form1118OtherDeductionRow = {
  officersCompensation: 1,
  amortization: 1,
  depletion: 1,
  productLiability: 1,
  other: 1,
};

export function fullScheduleH(): Form1118ScheduleHValue {
  const total = {
    nonfinancialAssets: 100,
    financialAssets: 100,
    nonfinancialInterest: 10,
    financialInterest: 10,
  };
  return {
    groupings: [
      { code: "RBT PAS", country: "IR" },
      { code: "901j", country: "IR" },
      { code: "GEN" },
      { code: "PAS" },
      { code: "FB" },
    ],
    productLines: [product("1000"), product("2000")],
    assets: {
      method: "alternative_tax_book_value",
      totals: { ...total, stewardship: 10, damages: 10, other: 10 },
      excessRelatedParty: total,
      otherSpecific: total,
      excluded: { nonfinancialAssets: 1, financialAssets: 1 },
      byGrouping: times(5, () => ({ section245A: assetRow, other: assetRow })),
      residual: { section245A: assetRow, other: assetRow },
    },
    otherDeductions: {
      totals: otherRow,
      byGrouping: times(5, () => ({ section245A: otherRow, other: otherRow })),
      residual: { section245A: otherRow, other: otherRow },
    },
  };
}
