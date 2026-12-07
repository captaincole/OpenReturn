/*
 * Form 8882 next to other business credits on the same Schedule C expense line,
 * Part V entry, or depreciable asset:
 * "No deduction or credit shall be allowed under any other provision of this
 * chapter with respect to the amount of the credit determined under this section"
 * (usc-26-2025::sec::s45f::f) and Form 8882 instructions: reduce "Any
 * expenditures used to figure any other credit by the amount of the credit on
 * line 7 allocable to those expenditures (for purposes of figuring the other
 * credit)" (irs-8882-form-2025::sec::form-8882-rev-12-2017-page-2::b01).
 *
 * Each credit fact states aggregate totals per expense line or asset rather
 * than per-dollar tracking. When a business claims Form 8882 and another active
 * business credit on the same Schedule C line (or Part V other expense) and
 * their combined credit expenses exceed the stated expense, some of the same
 * dollars must be in both credits; similarly, when a facility_property asset is
 * also claimed by another basis-reducing credit, the same asset cost is in
 * both credits. In either case Form 8882 reports a gap rather than allowing
 * unreduced double credits. This file never imports 8882/figures.ts or
 * activitiesOnReturn.ts to keep the import graph acyclic.
 */

import type { BusinessFactValue } from "../../facts/kinds/business.js";
import {
  OTHER_EXPENSE,
  type ChildcareExpenditureFactValue,
} from "../../facts/kinds/childcareCredit.js";
import {
  DIFFERENTIAL_WAGE_SOURCE_FORM,
  differentialWageCreditOf,
  differentialWageEmployeesOnReturn,
  underReemploymentOrderOf,
} from "../../facts/kinds/differentialWage.js";
import { differentialWageGap } from "../../facts/kinds/differentialWageGap.js";
import { empowermentZoneFigures } from "../../facts/kinds/empowermentZone.js";
import { statedWageCreditsByBusiness } from "../../facts/kinds/generalBusinessCredit.js";
import {
  FORM_8994,
  paidLeaveFigures,
  readPaidLeaveEmployees,
} from "../../facts/kinds/paidFamilyLeave.js";
import { readResearchCreditFact } from "../../facts/kinds/researchCredit.js";
import { readSmallEmployerPlans } from "../../facts/kinds/smallEmployerPlan.js";
import {
  readWorkOpportunityEmployees,
  workOpportunityGap,
} from "../../facts/kinds/workOpportunity.js";
import { atLeast, roundDollars, sum } from "../../money.js";
import { creditBasisScope } from "../4562/creditBasis.js";
import { qualifiedFirstYearWages, qualifiedSecondYearWages } from "../5884/lines.js";
import { researchFiguresOf } from "../6765/figures.js";
import { paidByCategory } from "../6765/qualifiedExpenses.js";
import { orphanDrugFigures } from "../8820/figures.js";
import { disabledAccessFigures } from "../8826/figures.js";
import { countedWagesOf } from "../8844/lines.js";
import { tipCreditReductions } from "../8846/figures.js";
import { section1Of, section2Of } from "../8881/lines.js";
import { lowSulfurDieselFigures } from "../8896/figures.js";
import { trackMaintenanceReductions } from "../8900/figures.js";
import { costPlacementGap, energyEfficientHomes } from "../8908/figures.js";
import { CREDIT_RATE as DIFF_WAGE_CREDIT_RATE, eligiblePaymentsOf } from "../8932/lines.js";
import { healthCreditFigures } from "../8941/figures.js";
import { countedPeriodsOf } from "../8994/lines.js";

type FactRow = { key: string; value: unknown; category: string };
type Business = { key: string; value: BusinessFactValue };

export interface ChildcareExpenseEntry {
  key: string;
  value: ChildcareExpenditureFactValue;
  business: BusinessFactValue;
  share: number;
}

const lineKeyOf = (businessKey: string, line: string, otherExpense?: string) =>
  line === "otherExpenses"
    ? `${businessKey}|otherExpenses|${otherExpense}`
    : `${businessKey}|${line}`;

function entryLineKey(value: ChildcareExpenditureFactValue): string | undefined {
  if (value.kind === "facility_property" || value.deductedOn === undefined) return undefined;
  return value.deductedOn === OTHER_EXPENSE
    ? lineKeyOf(value.businessKey, "otherExpenses", value.otherExpense)
    : lineKeyOf(value.businessKey, value.deductedOn);
}

const lineName = (value: ChildcareExpenditureFactValue) =>
  value.otherExpense !== undefined ? `other expense "${value.otherExpense}"` : value.deductedOn;

function statedAmountOf(entry: ChildcareExpenseEntry): number {
  const { value, business } = entry;
  if (value.otherExpense !== undefined) {
    return (
      (business.otherExpenses ?? []).find((each) => each.description === value.otherExpense)
        ?.amount ?? 0
    );
  }
  if (value.deductedOn === undefined || value.deductedOn === OTHER_EXPENSE) return 0;
  return business.expenses?.[value.deductedOn] ?? 0;
}

function addExpense(totals: Map<string, number>, key: string, amount: number | undefined): void {
  if (amount !== undefined && amount > 0) totals.set(key, sum(totals.get(key), amount));
}

/*
 * Other active business credits' expenses by `(businessKey, line)` (or Part V entry):
 * Forms 5884, 8844, 8932, 8994, 8846, 8826, 8881, 8896, 8820, 8941, and 6765.
 */
function otherCreditExpensesByLine(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, number> {
  const totals = new Map<string, number>();

  // Form 5884 (Work Opportunity Credit): qualified wages on line 26, when active.
  if (workOpportunityGap(facts, joint) === undefined) {
    for (const { value } of readWorkOpportunityEmployees(facts).employees) {
      const wages = sum(qualifiedFirstYearWages(value), qualifiedSecondYearWages(value));
      addExpense(totals, lineKeyOf(value.activityKey, "wages"), wages);
    }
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
  const rawLeave = readPaidLeaveEmployees(facts);
  const hasLeaveEmployees = rawLeave.employees.length > 0 || rawLeave.malformedKeys.length > 0;
  const figuredForms = [
    ...(diffCredit !== undefined || underReemploymentOrderOf(facts) === true
      ? [DIFFERENTIAL_WAGE_SOURCE_FORM]
      : []),
    ...(hasLeaveEmployees && !paidLeave.stopped ? [FORM_8994] : []),
  ];
  for (const [businessKey, amount] of statedWageCreditsByBusiness(facts, figuredForms)) {
    addExpense(totals, lineKeyOf(businessKey, "wages"), amount);
  }

  // Form 8846 (Tip Credit): employer FICA taxes on line 23.
  for (const [businessKey, amount] of tipCreditReductions(facts, joint)) {
    addExpense(totals, lineKeyOf(businessKey, "taxesAndLicenses"), amount);
  }

  // Form 8826 (Disabled Access Credit): skip when already gapped or waiting so Form 8826's own gap stands alone.
  const access = disabledAccessFigures(facts, joint);
  if (access.lines !== undefined && access.lines.line6 > 0) {
    for (const credit of access.credits) {
      if (credit.expenditures <= 0 || credit.deductedOn === "capitalized") continue;
      addExpense(
        totals,
        lineKeyOf(credit.businessKey, credit.deductedOn, credit.otherExpense),
        credit.expenditures,
      );
    }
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
  const orphanDrug = orphanDrugFigures(facts, joint);
  if (
    orphanDrug.fact !== undefined &&
    orphanDrug.lines !== undefined &&
    orphanDrug.lines.line2c > 0
  ) {
    const { businessKey, expenses, differentialWageCreditOnSameWages } = orphanDrug.fact.value;
    const overlap8932Wages = sum(differentialWageCreditOnSameWages) / DIFF_WAGE_CREDIT_RATE;
    const netWages = atLeast(0, sum(expenses.wages) - overlap8932Wages);
    addExpense(totals, lineKeyOf(businessKey, "wages"), netWages);
    addExpense(totals, lineKeyOf(businessKey, "supplies"), expenses.supplies);
    addExpense(totals, lineKeyOf(businessKey, "rentVehiclesMachinery"), expenses.computerRental);
    addExpense(totals, lineKeyOf(businessKey, "contractLabor"), expenses.contractTesting);
  }

  // Form 8941 (Small Employer Health Insurance Premiums): premiums on line 14.
  const health = healthCreditFigures(facts, joint, []);
  if (
    health.fact !== undefined &&
    health.lines !== undefined &&
    health.lines.line12 > 0 &&
    health.activity?.kind === "business"
  ) {
    const premiums = sum(
      ...health.fact.value.employees.flatMap((employee) =>
        (employee.coverage ?? []).map((plan) =>
          sum(plan.employerPremiumsPaid, plan.stateSubsidyPaidToInsurer),
        ),
      ),
    );
    addExpense(totals, lineKeyOf(health.activity.key, "employeeBenefitPrograms"), premiums);
  }

  // Form 6765 (Research Credit): qualified research expenses by category.
  const research = readResearchCreditFact(facts).fact?.value;
  if (research !== undefined && researchFiguresOf(research).creditGap === undefined) {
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

const assetKeyOf = (businessKey: string, asset: string) => `${businessKey}|${asset}`;

/* Other basis-reducing credits claiming an asset on this return: Forms 3468, 8911, 8900, and 8908. */
function otherBasisCreditAssets(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  businesses: ReadonlyArray<Business>,
): Map<string, string> {
  const claimed = new Map<string, string>();

  // Forms 3468 and 8911 (via Form 4562 creditBasisScope).
  const basisScope = creditBasisScope(facts, businesses);
  for (const [businessKey, assets] of basisScope.reductions) {
    for (const [asset, amount] of assets) {
      if (amount > 0) claimed.set(assetKeyOf(businessKey, asset), "Form 3468 or Form 8911");
    }
  }

  // Form 8900 (Railroad Track Maintenance Credit).
  for (const [businessKey, reductions] of trackMaintenanceReductions(facts, joint)) {
    for (const reduction of reductions) {
      if ("asset" in reduction && reduction.amount > 0) {
        claimed.set(assetKeyOf(businessKey, reduction.asset), "Form 8900");
      }
    }
  }

  // Form 8908 (Energy Efficient Home Credit).
  for (const home of energyEfficientHomes(facts).homes) {
    const { costIn } = home.value;
    if (
      home.credit !== undefined &&
      home.credit > 0 &&
      costIn.kind === "business_asset" &&
      costPlacementGap(home, facts, joint) === undefined
    ) {
      claimed.set(assetKeyOf(costIn.businessKey, costIn.asset), "Form 8908");
    }
  }

  return claimed;
}

/*
 * Why Form 8882's expenditures on a Schedule C line or facility_property asset
 * overlap another active business credit; undefined when no overlap is shown.
 */
export function childcareOverlapGap(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  businesses: ReadonlyArray<Business>,
  entries: ReadonlyArray<ChildcareExpenseEntry>,
): string | undefined {
  const deductible = entries.filter((entry) => entryLineKey(entry.value) !== undefined);
  if (deductible.length > 0) {
    const otherByLine = otherCreditExpensesByLine(facts, joint);
    const keys = new Set(deductible.map((entry) => entryLineKey(entry.value)!));
    for (const key of keys) {
      const onLine = deductible.filter((entry) => entryLineKey(entry.value) === key);
      if (sum(...onLine.map((entry) => entry.share)) <= 0) continue;
      const childcare = sum(...onLine.map((entry) => entry.value.amount));
      const other = otherByLine.get(key) ?? 0;
      const stated = statedAmountOf(onLine[0]!);
      if (childcare > 0 && other > 0 && childcare + other > stated) {
        return `The ${lineName(onLine[0]!.value)} of ${onLine[0]!.value.businessKey} ($${roundDollars(stated)}) is less than its childcare expenditures ($${roundDollars(childcare)}) and the expenses used for other business credits on the same line ($${roundDollars(other)}) together, so some of the same expenses are in both. Under IRC section 45F(f)(2) and the Form 8882 instructions, expenditures used for Form 8882 must be reduced by the allocable line 7 credit before figuring any other credit (irs-8882-form-2025::sec::form-8882-rev-12-2017-page-2::b01; usc-26-2025::sec::s45f::f).`;
      }
    }
  }

  const placedAssets = entries.filter(
    (entry) =>
      entry.value.kind === "facility_property" &&
      entry.value.notPlacedInService !== true &&
      entry.value.asset !== undefined &&
      entry.share > 0,
  );
  if (placedAssets.length > 0) {
    const otherAssets = otherBasisCreditAssets(facts, joint, businesses);
    for (const entry of placedAssets) {
      const asset = entry.value.asset!;
      const creditForm = otherAssets.get(assetKeyOf(entry.value.businessKey, asset));
      if (creditForm !== undefined) {
        return `The childcare facility asset "${asset}" of ${entry.value.businessKey} is also claimed for another basis-reducing credit (${creditForm}): under IRC section 45F(f)(2) and the Form 8882 instructions, expenditures used for Form 8882 must be reduced by the allocable line 7 credit before figuring any other credit (irs-8882-form-2025::sec::form-8882-rev-12-2017-page-2::b01; usc-26-2025::sec::s45f::f).`;
      }
    }
  }

  return undefined;
}
