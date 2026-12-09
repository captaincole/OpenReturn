/*
 * Form 8826 next to other business credits on the same Schedule C expense line:
 * "Denial of double benefit. To the extent of the credit shown on line 6, the
 * eligible access expenditures may not be claimed as a deduction in figuring
 * taxable income, capitalized, or used in figuring any other credit"
 * (irs-8826-form-2025::sec::line-6::b01; usc-26-2025::sec::s44::d-7).
 *
 * Each credit fact states aggregate totals per expense line rather than
 * per-dollar tracking. When a business claims Form 8826 and another business
 * credit on the same Schedule C line (or Part V other expense) and their
 * combined credit expenses exceed the stated line, some of the same dollars
 * must be in both credits, so Form 8826 reports a gap rather than allowing a
 * double credit. This file reads only facts and pure line modules (never
 * 8882/figures.ts or activitiesOnReturn.ts) to keep the import graph acyclic.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import { OTHER_EXPENSE, readChildcareExpenditureFacts } from "../../facts/kinds/childcareCredit.js";
import {
  DIFFERENTIAL_WAGE_SOURCE_FORM,
  differentialWageCreditOf,
  differentialWageEmployeesOnReturn,
  underReemploymentOrderOf,
} from "../../facts/kinds/differentialWage.js";
import { differentialWageGap } from "../../facts/kinds/differentialWageGap.js";
import type { DisabledAccessDeductedOn } from "../../facts/kinds/disabledAccess.js";
import { empowermentZoneFigures } from "../../facts/kinds/empowermentZone.js";
import { statedWageCreditsByBusiness } from "../../facts/kinds/generalBusinessCredit.js";
import { readOrphanDrugCreditFact } from "../../facts/kinds/orphanDrugCredit.js";
import { FORM_8994, form8994Figures, paidLeaveFigures } from "../../facts/kinds/paidFamilyLeave.js";
import { readResearchCreditFact } from "../../facts/kinds/researchCredit.js";
import { readSmallEmployerHealthCreditFacts } from "../../facts/kinds/smallEmployerHealthCredit.js";
import { readSmallEmployerPlans } from "../../facts/kinds/smallEmployerPlan.js";
import { readWorkOpportunityEmployees } from "../../facts/kinds/workOpportunity.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { qualifiedFirstYearWages, qualifiedSecondYearWages } from "../5884/lines.js";
import { paidByCategory } from "../6765/qualifiedExpenses.js";
import { countedWagesOf } from "../8844/lines.js";
import { tipCreditReductions } from "../8846/figures.js";
import { section1Of, section2Of } from "../8881/lines.js";
import { lowSulfurDieselFigures } from "../8896/figures.js";
import { CREDIT_RATE as DIFF_WAGE_CREDIT_RATE, eligiblePaymentsOf } from "../8932/lines.js";
import { countedPeriodsOf } from "../8994/lines.js";

type FactRow = { key: string; value: unknown; category: string };

export interface DisabledAccessExpenseEntry {
  businessKey: string;
  business: BusinessFactValue;
  deductedOn: DisabledAccessDeductedOn;
  otherExpense?: string;
  expenditures: number;
  share?: number;
}

const lineKeyOf = (businessKey: string, line: string, otherExpense?: string) =>
  line === "otherExpenses"
    ? `${businessKey}|otherExpenses|${otherExpense}`
    : `${businessKey}|${line}`;

const lineName = (entry: DisabledAccessExpenseEntry) =>
  entry.deductedOn === "otherExpenses" ? `other expense "${entry.otherExpense}"` : entry.deductedOn;

function statedAmountOf(entry: DisabledAccessExpenseEntry): number {
  if (entry.deductedOn === "capitalized") return 0;
  if (entry.deductedOn === "otherExpenses") {
    return (
      (entry.business.otherExpenses ?? []).find((each) => each.description === entry.otherExpense)
        ?.amount ?? 0
    );
  }
  return entry.business.expenses?.[entry.deductedOn] ?? 0;
}

function addExpense(totals: Map<string, number>, key: string, amount: number | undefined): void {
  if (amount !== undefined && amount > 0) totals.set(key, sum(totals.get(key), amount));
}

/*
 * Other business credits' expenses by `(businessKey, line)` (or Part V entry):
 * Forms 5884, 8844, 8932, 8994, 8846, 8881, 8882, 8896, 8820, 8941, and 6765.
 */
function otherCreditExpensesByLine(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, number> {
  const totals = new Map<string, number>();

  // Form 5884 (Work Opportunity Credit): qualified wages on line 26.
  for (const { value } of readWorkOpportunityEmployees(facts).employees) {
    const wages = sum(qualifiedFirstYearWages(value), qualifiedSecondYearWages(value));
    addExpense(totals, lineKeyOf(value.activityKey, "wages"), wages);
  }

  // Form 8844 (Empowerment Zone): counted wages (already net of Form 5884 overlap) on line 26.
  const zone = empowermentZoneFigures(facts, joint);
  if (zone.waitingKeys.length === 0) {
    for (const { value } of zone.employees) {
      addExpense(totals, lineKeyOf(value.employerKey, "wages"), countedWagesOf(value));
    }
  }

  // Form 8932 (Differential Wage Payments): eligible payments on line 26, when active.
  const diffCredit = differentialWageCreditOf(facts, joint);
  if (
    diffCredit !== undefined &&
    !("waitingOn" in diffCredit) &&
    !diffCredit.disallowed &&
    differentialWageGap(facts, joint) === undefined
  ) {
    for (const { value } of differentialWageEmployeesOnReturn(facts, joint).employees) {
      addExpense(totals, lineKeyOf(value.activityKey, "wages"), eligiblePaymentsOf(value));
    }
  }

  // Form 8994 (Paid Family and Medical Leave): counted wages (already net of otherCreditWages) on line 26.
  const paidLeave = paidLeaveFigures(facts, joint);
  if (paidLeave.line1 !== undefined) {
    for (const { value } of paidLeave.employees) {
      const wages = sum(...countedPeriodsOf(value).map((period) => period.wages));
      addExpense(totals, lineKeyOf(value.employerKey, "wages"), wages);
    }
  }

  // Stated Form 8932 / 8994 credits when not figured from employee facts.
  const figuredForms = [
    ...(diffCredit !== undefined || underReemploymentOrderOf(facts) === true
      ? [DIFFERENTIAL_WAGE_SOURCE_FORM]
      : []),
    ...(form8994Figures(facts, joint) ? [FORM_8994] : []),
  ];
  for (const [businessKey, amount] of statedWageCreditsByBusiness(facts, figuredForms)) {
    addExpense(totals, lineKeyOf(businessKey, "wages"), amount);
  }

  // Form 8846 (Tip Credit): employer FICA taxes on line 23.
  for (const [businessKey, amount] of tipCreditReductions(facts, joint)) {
    addExpense(totals, lineKeyOf(businessKey, "taxesAndLicenses"), amount);
  }

  // Form 8881 (Small Employer Pension Plan): startup costs and employer contributions.
  const plan = readSmallEmployerPlans(facts).plans[0]?.value;
  if (plan !== undefined) {
    if (plan.startupCosts && (section1Of(plan.startupCosts)?.line5 ?? 0) > 0) {
      addExpense(
        totals,
        lineKeyOf(plan.activityKey, plan.startupCosts.deductedOn),
        plan.startupCosts.qualifiedCosts,
      );
    }
    if (
      plan.contributions &&
      plan.precedingYearEmployees !== undefined &&
      (section2Of({
        ...plan.contributions,
        precedingYearEmployees: plan.precedingYearEmployees,
      })?.line6g ?? 0) > 0
    ) {
      const contributions = sum(
        ...plan.contributions.employees.map((employee) => employee.contributions),
      );
      addExpense(totals, lineKeyOf(plan.activityKey, "pensionAndProfitSharing"), contributions);
    }
  }

  // Form 8882 (Employer-Provided Childcare Credit): operating, contract, and referral expenses.
  const childcare = readChildcareExpenditureFacts(facts);
  if (childcare.malformedKeys.length === 0) {
    for (const { value } of childcare.expenditures) {
      if (value.kind === "facility_property" || value.amount <= 0) continue;
      if (value.deductedOn === OTHER_EXPENSE && value.otherExpense !== undefined) {
        addExpense(
          totals,
          lineKeyOf(value.businessKey, "otherExpenses", value.otherExpense),
          value.amount,
        );
      } else if (value.deductedOn !== undefined && value.deductedOn !== OTHER_EXPENSE) {
        addExpense(totals, lineKeyOf(value.businessKey, value.deductedOn), value.amount);
      }
    }
  }

  // Form 8896 (Low Sulfur Diesel): line 6 reduction on the named deduction line.
  const diesel = lowSulfurDieselFigures(facts, joint);
  if (diesel.lines !== undefined && diesel.lines.line6 > 0 && diesel.facility !== undefined) {
    const { businessKey, deductionReducedOn, otherExpense } = diesel.facility.fact.value;
    addExpense(
      totals,
      lineKeyOf(businessKey, deductionReducedOn, otherExpense),
      diesel.lines.line6,
    );
  }

  // Form 8820 (Orphan Drug Credit): clinical testing expenses (net of any Form 8932 overlap on line 2b).
  const orphanDrug = readOrphanDrugCreditFact(facts).fact?.value;
  if (orphanDrug !== undefined && sum(...Object.values(orphanDrug.expenses)) > 0) {
    const overlap8932Wages =
      sum(orphanDrug.differentialWageCreditOnSameWages) / DIFF_WAGE_CREDIT_RATE;
    const netWages = atLeast(0, sum(orphanDrug.expenses.wages) - overlap8932Wages);
    addExpense(totals, lineKeyOf(orphanDrug.businessKey, "wages"), netWages);
    addExpense(totals, lineKeyOf(orphanDrug.businessKey, "supplies"), orphanDrug.expenses.supplies);
    addExpense(
      totals,
      lineKeyOf(orphanDrug.businessKey, "rentVehiclesMachinery"),
      orphanDrug.expenses.computerRental,
    );
    addExpense(
      totals,
      lineKeyOf(orphanDrug.businessKey, "contractLabor"),
      orphanDrug.expenses.contractTesting,
    );
  }

  // Form 8941 (Small Employer Health Insurance Premiums): business premiums on line 14 (household excluded).
  for (const { value: health } of readSmallEmployerHealthCreditFacts(facts).facts) {
    if (
      !health.shopCoverage ||
      health.creditClaimedBefore2024 ||
      health.qualifyingArrangement !== true
    ) {
      continue;
    }
    for (const employee of health.employees) {
      if (employee.household === true) continue;
      const activityKey = employee.activityKey ?? health.activityKey;
      if (activityKey === undefined) continue;
      const premiums = sum(
        ...(employee.coverage ?? []).map((plan) =>
          sum(plan.employerPremiumsPaid, plan.stateSubsidyPaidToInsurer),
        ),
      );
      addExpense(totals, lineKeyOf(activityKey, "employeeBenefitPrograms"), premiums);
    }
  }

  // Form 6765 (Research Credit): qualified research expenses by category.
  const research = readResearchCreditFact(facts).fact?.value;
  if (research !== undefined) {
    const paid = paidByCategory(research.expenses, research.businessComponents);
    addExpense(totals, lineKeyOf(research.businessKey, "wages"), paid.wages);
    addExpense(totals, lineKeyOf(research.businessKey, "supplies"), paid.supplies);
    addExpense(
      totals,
      lineKeyOf(research.businessKey, "rentVehiclesMachinery"),
      paid.computerRental,
    );
    addExpense(totals, lineKeyOf(research.businessKey, "contractLabor"), paid.contractResearch);
  }

  return totals;
}

/*
 * Why Form 8826's expenditures on a Schedule C line overlap another business
 * credit's expenses on the same line; undefined when no overlap is shown.
 */
export function disabledAccessOverlapGap(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  credits: ReadonlyArray<DisabledAccessExpenseEntry>,
): string | undefined {
  const otherByLine = otherCreditExpensesByLine(facts, joint);
  const keys = new Set(
    credits.map((credit) => lineKeyOf(credit.businessKey, credit.deductedOn, credit.otherExpense)),
  );
  for (const key of keys) {
    const onLine = credits.filter(
      (credit) => lineKeyOf(credit.businessKey, credit.deductedOn, credit.otherExpense) === key,
    );
    if (sum(...onLine.map((credit) => credit.share)) <= 0) continue;
    const access = sum(...onLine.map((credit) => credit.expenditures));
    const other = otherByLine.get(key) ?? 0;
    const stated = statedAmountOf(onLine[0]!);
    if (access > 0 && other > 0 && access + other > stated) {
      return `The ${lineName(onLine[0]!)} of ${onLine[0]!.businessKey} ($${roundDollars(stated)}) is less than its disabled access expenditures ($${roundDollars(access)}) and the expenses used for other business credits on the same line ($${roundDollars(other)}) together, so some of the same expenses are in both. "To the extent of the credit shown on line 6, the eligible access expenditures may not be claimed as a deduction in figuring taxable income, capitalized, or used in figuring any other credit" (irs-8826-form-2025::sec::line-6::b01; usc-26-2025::sec::s44::d-7).`;
    }
  }
  return undefined;
}
