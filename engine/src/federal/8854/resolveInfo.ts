import {
  EXPATRIATION_ANNUAL_KEY,
  EXPATRIATION_BALANCE_SHEET_KEY,
  EXPATRIATION_EXCEPTED_ITEMS_KEY,
  EXPATRIATION_GENERAL_KEY,
  EXPATRIATION_TESTS_KEY,
  RETURN_PREPARER_KEY,
  expatriationAnnual,
  expatriationBalanceSheet,
  expatriationExceptedItems,
  expatriationGeneral,
  expatriationProperties,
  expatriationTests,
  type ExpatriationAnnualValue,
  type ExpatriationGeneralValue,
  type ReturnPreparerFactValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { Form8854FilingInfo, Form8854Initial } from "./filingInfo.js";
import { annualGap, deemedSalesGap, incomeGap, periodGap } from "./gaps.js";
import {
  EXCLUSION_AMOUNT_2025,
  balanceSheetLines,
  deemedSaleRows,
  isCitizenByBirth,
  isCoveredExpatriate,
  taxLiabilityLines,
} from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_8854";
const TAX_YEAR = "2025";

const yearOf = (date: string) => date.slice(0, 4);

/*
 * The annual statement files for a person who expatriated before 2025 and
 * "1. Deferred the payment of tax, 2. Have an item of eligible deferred
 * compensation, or 3. Are a beneficiary of a nongrantor trust"
 * (irs-8854-inst-2025::sec::who-must-file::b01).
 */
function annualIsDue(annual: ExpatriationAnnualValue | undefined): boolean {
  if (annual === undefined) return false;
  return (
    annual.deferredProperties.length > 0 ||
    annual.hasEligibleDeferredCompensation ||
    annual.isNongrantorTrustBeneficiary
  );
}

function mustFileOf(inputs: ResolverInputs, general: ExpatriationGeneralValue | undefined) {
  const date = general?.expatriationDate;
  const initial = date !== undefined && yearOf(date) === TAX_YEAR;
  const annual =
    date !== undefined && yearOf(date) < TAX_YEAR && annualIsDue(expatriationAnnual(inputs.facts));
  return resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: an expatriation date in 2025 (the initial statement)",
        value: initial,
        triggeredByFactKeys: [EXPATRIATION_GENERAL_KEY],
      },
      {
        rule: "fallback: an earlier expatriation with deferred tax, eligible deferred compensation or a nongrantor trust (the annual statement)",
        value: annual,
        triggeredByFactKeys: [EXPATRIATION_GENERAL_KEY, EXPATRIATION_ANNUAL_KEY],
      },
    ],
  });
}

/* Part II from Sections A, B and C's facts; covered stays undefined while a test input is missing. */
function initialOf(inputs: ResolverInputs, general: ExpatriationGeneralValue): Form8854Initial {
  const tests = expatriationTests(inputs.facts);
  const balanceSheetFact = expatriationBalanceSheet(inputs.facts);
  const balanceSheet = balanceSheetFact && balanceSheetLines(balanceSheetFact);
  const liabilities = tests && taxLiabilityLines(tests);
  const covered =
    tests && liabilities && balanceSheet
      ? isCoveredExpatriate(tests, liabilities, balanceSheet.line25)
      : undefined;
  if (covered !== true) {
    return { tests, liabilities, balanceSheet, balanceSheetFact, covered, deemedSales: [] };
  }
  const properties = expatriationProperties(inputs.facts).map((property) => property.value);
  const rows = deemedSaleRows(properties, EXCLUSION_AMOUNT_2025, isCitizenByBirth(general));
  const exceptedItems = expatriationExceptedItems(inputs.facts);
  return {
    tests,
    liabilities,
    balanceSheet,
    balanceSheetFact,
    covered,
    exceptedItems,
    deemedSales: properties.map((value, index) => ({ value, row: rows[index] })),
    deemedSalesGap: deemedSalesGap(properties, general, balanceSheetFact, exceptedItems),
  };
}

function missingOf(initial: Form8854Initial | undefined, annualMissing: boolean): string[] {
  if (initial === undefined) return annualMissing ? [EXPATRIATION_ANNUAL_KEY] : [];
  const line5Missing =
    initial.tests?.dualCitizenAtBirth === true &&
    initial.tests.residentNotMoreThan10Of15Years === undefined;
  return [
    ...(initial.tests === undefined || line5Missing ? [EXPATRIATION_TESTS_KEY] : []),
    ...(initial.balanceSheet === undefined ? [EXPATRIATION_BALANCE_SHEET_KEY] : []),
    ...(initial.covered === true && initial.exceptedItems === undefined
      ? [EXPATRIATION_EXCEPTED_ITEMS_KEY]
      : []),
  ];
}

/* The stated paid preparer; undefined on a self-prepared return. */
function paidPreparer(inputs: ResolverInputs): ReturnPreparerFactValue | undefined {
  const value = inputs.factByKey.get(RETURN_PREPARER_KEY);
  return typeof value === "object" && value !== null
    ? (value as ReturnPreparerFactValue)
    : undefined;
}

/*
 * Who files: the initial statement (Parts I and II) for a person who
 * relinquished U.S. citizenship or ended long-term residency in 2025; the
 * annual statement (Parts I and III) for an earlier expatriate who deferred
 * tax, has an eligible deferred compensation item or is a beneficiary of a
 * nongrantor trust (irs-8854-inst-2025::sec::who-must-file::b01). The explicit
 * decision still wins.
 */
export function resolve8854Info(inputs: ResolverInputs): Form8854FilingInfo {
  const general = expatriationGeneral(inputs.facts);
  const mustFile = mustFileOf(inputs, general);
  const filed = { mustFile: { "form-8854": mustFile } };
  if (mustFile.value !== true) return filed;
  if (general === undefined) {
    return { ...filed, missingInputs: { "form-8854": [EXPATRIATION_GENERAL_KEY] } };
  }
  const gap = periodGap(general.expatriationDate);
  if (gap !== undefined) {
    return { ...filed, form8854Gap: gap, missingInputs: { "form-8854": [] } };
  }
  const statement = yearOf(general.expatriationDate) === TAX_YEAR ? "initial" : "annual";
  const initial = statement === "initial" ? initialOf(inputs, general) : undefined;
  const annual = statement === "annual" ? expatriationAnnual(inputs.facts) : undefined;
  return {
    ...filed,
    missingInputs: {
      "form-8854": missingOf(initial, statement === "annual" && annual === undefined),
    },
    form8854: { general, statement, initial, annual, annualGap: annual && annualGap(annual) },
    form8854IncomeGap: initial && incomeGap(initial),
    form8854PaidPreparer: paidPreparer(inputs),
  };
}
