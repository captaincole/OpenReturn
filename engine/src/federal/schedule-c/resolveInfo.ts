import {
  BUSINESS_INTEREST_LIMIT_KEY,
  businessesOnReturn,
  type BusinessFactValue,
  type HomeOfficeSimplified,
  isW2FactKey,
  unlinkedMiscIncomeKeys,
  unlinkedNonemployeeCompensationKeys,
  unlinkedPaymentTransactionsKeys,
  type W2FactValue,
} from "../../facts/index.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  resolveMustFile,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { withDeclinedBusinesses as withDeclinedMethodChanges } from "../3115/declined.js";
import { withDeclinedBuildingGap } from "../7205/declined.js";
import {
  ITEMIZE_KEY,
  waitsOnDeductionChoice,
  withDeductionChoiceHold,
} from "../8829/deductionChoice.js";
import { homeOfficeActualOpen } from "../8829/lines.js";
import { businessNeedsForm6198, figureBusinessForm6198 } from "./atRisk.js";
import { costOfGoodsSoldOpen } from "./costOfGoodsSold.js";
import type { ScheduleCFilingInfo } from "./filingInfo.js";
import { profitBeforeLossRules, tentativeProfit } from "./lines.js";
import { vehicleAnswersOpen } from "./vehicles.js";

const MUST_FILE_KEY = "decisions.scope.must_file_schedule_c";

/*
 * irs-1040sc-inst-2025::sec::small-business-and-self-employed-sb-se-tax-center-do::b02:
 * Schedule C reports a business operated as a sole proprietor. A business fact
 * whose amounts are not numbers leaves the question open, so Cade asks again.
 * A 1099-K that names no business is open too, while there is no business: its
 * box 1a can be business receipts, personal sales or hobby income, and each
 * goes on a different line (irs-1040-inst-2025::sec::form-s-1099-k::b01). The
 * engine models only business receipts, so the 1099-K stays in missingInputs
 * until it is linked to a business, even after a "no Schedule C" decision. A
 * 1099-NEC that names no business is open the same way: box 1 belongs on line 1
 * (irs-1040sc-inst-2025::sec::line-1::b01) only when it is business income.
 * A statutory employee (a W-2 with box 13 checked) files Schedule C, but the
 * engine does not yet move box 1 there: line 1's box is a gap on every copy
 * (bindings.ts). Qualified joint ventures have no facts yet. A spouse's
 * business is on this return only when filing jointly; an unknown status counts
 * it until it is known.
 */
export function resolveScheduleCInfo(inputs: ResolverInputs): ScheduleCFilingInfo {
  const status = filingStatusOf(inputs);
  const joint = status === undefined || status === "married_filing_jointly";
  const onReturn = businessesOnReturn(inputs.facts, joint);
  // MANUAL EDIT: a Form 7205 deduction, or a Form 3115 adjustment, the decision keeps off the return is a gap (7205/declined.ts, 3115/declined.ts).
  const businesses = withDeductionChoiceHold(
    withDeclinedMethodChanges(withDeclinedBuildingGap(onReturn.businesses, inputs, joint), inputs),
    inputs,
  );
  const { malformedKeys } = onReturn;
  const unlinkedKeys = [
    ...unlinkedPaymentTransactionsKeys(inputs.facts),
    ...unlinkedNonemployeeCompensationKeys(inputs.facts),
    ...unlinkedMiscIncomeKeys(inputs.facts),
  ];
  const open = malformedKeys.length > 0 || (unlinkedKeys.length > 0 && businesses.length === 0);
  const businessFallback = {
    rule: "fallback: a sole-proprietor business fact",
    value: businesses.length > 0,
    triggeredByFactKeys: businesses.map((business) => business.key),
  };
  // MANUAL EDIT: "Statutory employees report the amount shown in box 1 of Form W-2 on a Schedule C" (irs-1040-inst-2025::sec::were-you-a-statutory::b01).
  const statutoryKeys = statutoryEmployeeW2Keys(inputs);
  const statutoryFallback = {
    rule: "fallback: a Form W-2 with box 13 'Statutory employee' checked",
    value: statutoryKeys.length > 0,
    triggeredByFactKeys: statutoryKeys,
  };
  return {
    mustFile: {
      "schedule-c": resolveMustFile(inputs.decisionByKey, {
        explicitKey: MUST_FILE_KEY,
        fallbacks: open ? [] : [businessFallback, statutoryFallback],
      }),
    },
    missingInputs: {
      "schedule-c": missingInputs(
        Object.fromEntries([
          ...malformedKeys.map((key) => [key, undefined]),
          ...unlinkedKeys.map((key) => [key, undefined]),
          // MANUAL EDIT: line 5 waits for "sells goods" and Part III, line 31 for line G (with line G No, the prior year passive loss) and a loss for line 32, line 30 for the home office.
          ...businesses
            .filter(
              (business) =>
                business.value.sellsGoods === undefined ||
                costOfGoodsSoldOpen(business.value) ||
                headerAnswerOpen(business.value) ||
                business.value.materiallyParticipated === undefined ||
                (business.value.materiallyParticipated === false &&
                  business.value.priorYearUnallowedLoss === undefined) ||
                homeOfficeOpen(business.value.homeOffice) ||
                vehicleAnswersOpen(business.value) ||
                (business.value.homeOfficeActual !== undefined &&
                  homeOfficeActualOpen(business.value.homeOfficeActual)) ||
                atRiskOpen(
                  business.value,
                  businesses.map((entry) => entry.value),
                ),
            )
            .map((business) => [business.key, undefined]),
          // MANUAL EDIT: lines 16a, 16b and 28 to 31 wait on Form 8990's answers (federal/8990/reduction.ts).
          ...businesses
            .filter(
              ({ value }) =>
                value.interestLimitHold?.kind === "waits" && value.interestLimitHold.answer,
            )
            .map(() => [BUSINESS_INTEREST_LIMIT_KEY, undefined]),
          // MANUAL EDIT: an owned home office's line 30 waits on the deduction choice (8829/deductionChoice.ts).
          ...(waitsOnDeductionChoice(businesses) ? [[ITEMIZE_KEY, undefined]] : []),
        ]),
      ),
    },
    businesses: businesses.map((business) => business.value),
    businessKeys: businesses.map((business) => business.key),
    statutoryEmployeeW2: statutoryKeys.length > 0,
  };
}

/* The W-2s with box 13 "Statutory employee" checked. */
function statutoryEmployeeW2Keys(inputs: ResolverInputs): string[] {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .filter((row) => (row.value as W2FactValue).box13?.statutoryEmployee === true)
    .map((row) => row.key);
}

/*
 * Line F (3) "Other (specify)" needs the method's name; line J follows a line I
 * "Yes" (irs-1040sc-face-2025::sec::face-header::b01), as Schedule F line J does.
 */
function headerAnswerOpen(business: BusinessFactValue): boolean {
  return (
    (business.accountingMethod === "other" && business.otherAccountingMethod === undefined) ||
    (business.paymentsRequire1099 === true && business.filedRequired1099 === undefined)
  );
}

/*
 * Simplified Method Worksheet line 1 needs whether all gross income is from the
 * home use (irs-1040sc-inst-2025::sec::line-1-2::b01); line 2 needs the same-area
 * answer, and the average monthly area when the area changed (line-2-3::b06).
 */
function homeOfficeOpen(office: HomeOfficeSimplified | undefined): boolean {
  if (office === undefined) return false;
  return (
    office.allGrossIncomeFromHome === undefined ||
    office.sameAreaAllYear === undefined ||
    (office.sameAreaAllYear === false && office.averageMonthlySquareFeet === undefined)
  );
}

/*
 * A loss (line 29 below 0) needs line 32: whether all investment is at risk.
 * With box 32b, line 31 waits on Form 6198's amounts at risk (schedule-c/atRisk.ts).
 */
function atRiskOpen(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]): boolean {
  const line29 = tentativeProfit(business);
  if (line29 !== undefined && line29 < 0 && business.allInvestmentAtRisk === undefined) return true;
  const beforeAtRisk = profitBeforeLossRules(business, onReturn);
  return (
    beforeAtRisk !== undefined &&
    businessNeedsForm6198(business, beforeAtRisk) &&
    figureBusinessForm6198(business, beforeAtRisk).kind === "waiting"
  );
}

/* Schedule SE and Form 8995-A wait while Schedule C's must-file answer is open. */
export function scheduleCOpen(inputs: ResolverInputs): boolean {
  return resolveScheduleCInfo(inputs).mustFile?.["schedule-c"]?.value === undefined;
}
