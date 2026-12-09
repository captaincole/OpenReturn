/*
 * One fact per farm (Schedule F). The farmer states these answers from the
 * farm's books; the amounts of Forms 1099-PATR, 1099-G, CCC-1099-G, 1099-A and
 * 1099-MISC (crop insurance) are in the totals, as the instructions say: "Include
 * the Form 1099 or CCC-1099-G amounts in the total amount reported on that line"
 * (irs-1040sf-inst-2025::sec::part-i::b02). readFarmFacts checks the amounts,
 * because a fact can also be written by hand.
 *
 * The income amounts are the year's, whatever the accounting method: Schedule F
 * prints them in Part I (cash) or Part III (accrual).
 */

import { withMethodChangeAdjustments } from "../../federal/3115/placement.js";
import { healthCreditReductions } from "../../federal/8941/figures.js";
import { withConservationScope } from "../../federal/schedule-f/conservationScope.js";
import { withFarmInterestLimit } from "../../federal/schedule-f/interestLimit.js";
import { withFarmOtherIncomeGap } from "../../federal/schedule-f/otherIncomeGap.js";
import { atLeast, sum } from "../../money.js";
import type { MethodChangeHold } from "./accountingMethodChange.js";
import { isAtRiskAmounts, type AtRiskAmounts } from "./atRisk.js";
import type { BusinessInterestHold } from "./business.js";
import { isFarmVehicle, vehicleOnOtherForm, type FarmVehicle } from "./depreciation.js";
import { differentialWageCreditByActivity } from "./differentialWageGap.js";
import { empowermentZoneFigures } from "./empowermentZone.js";
import { paidLeaveFigures } from "./paidFamilyLeave.js";
import { withFarmRecapture } from "./section179Recapture.js";
import { reducedExpenses, smallEmployerPlanReductions } from "./smallEmployerPlan.js";
import { workOpportunityCreditByActivity } from "./workOpportunity.js";

export { isFarmVehicle, vehicleOnOtherForm, type FarmVehicle };

type FactRow = { key: string; value: unknown; category: string };

/* Schedule F Part II lines that take an amount as stated (lines 10, 12, 22 and 32 are figured). */
export interface FarmExpenses {
  /* Line 10, actual expenses other than parking fees and tolls (vehicles give those). */
  carAndTruck?: number;
  chemicals?: number; // 11
  customHire?: number; // 13
  /*
   * Line 14: depreciation and section 179 expense from the farm's depreciation
   * records. The engine does not fill Form 4562 for a farm, so property placed
   * in service in 2025 makes line 14 a gap (newDepreciableProperty).
   */
  depreciation?: number;
  /* Line 15, before the Form 8941 credit (smallEmployerHealthCredit). */
  employeeBenefitPrograms?: number;
  feed?: number; // 16
  fertilizersAndLime?: number; // 17
  freightAndTrucking?: number; // 18
  gasolineFuelAndOil?: number; // 19
  insurance?: number; // 20
  mortgageInterest?: number; // 21a: paid to banks, with a Form 1098
  otherInterest?: number; // 21b
  /* Line 22, before the employment credits (employmentCredits). */
  laborHired?: number;
  pensionAndProfitSharing?: number; // 23
  rentVehiclesMachinery?: number; // 24a
  rentOther?: number; // 24b: land, animals, etc.
  repairs?: number; // 25
  seedsAndPlants?: number; // 26
  storageAndWarehousing?: number; // 27
  supplies?: number; // 28
  taxes?: number; // 29
  utilities?: number; // 30
  veterinaryBreedingMedicine?: number; // 31
}

/* Return-wide conservation scope set by farmsOnReturn (federal/schedule-f/conservationScope.ts). Never stated. */
export type FarmConservationScope =
  | { kind: "amount"; grossFromFarming: number }
  | { kind: "waits" }
  | { kind: "gap"; reason: string };

/* Line 12: soil and water conservation expenses, at most 25% of gross income from farming. */
export interface FarmConservation {
  /* This year's deductible conservation expenses (the farmland share, consistent with an approved plan). */
  expenses: number;
  /* The excess over the 25% limit carried from earlier years (irs-pub-225-2025::sec::assessment-for-depreciable::b08). */
  carryover?: number;
  /* Gains from sales of draft, breeding or dairy livestock on Form 4797: gross income from farming too (::b07). */
  livestockGains?: number;
}

/* Part III lines 45 to 48: the inventory of an accrual-method farm. */
export interface FarmInventory {
  beginning: number; // 45
  purchases?: number; // 46
  ending: number; // 48
  /* The valuation method; the line 49 footnote applies to the farm-price and unit-livestock-price methods. */
  method?: "cost" | "lower_of_cost_or_market" | "farm_price" | "unit_livestock_price";
}

/* Lines 32a to 32f: one other expense, with the farmer's description. */
export interface FarmOtherExpense {
  description: string;
  amount: number;
}

export interface FarmFactValue {
  /* Never stated: a Form 3115 change holds this activity's receiving lines (federal/3115/placement.ts). */
  methodChangeHold?: MethodChangeHold;
  /* Never stated: an accrual-method line 43 amount from another form that the engine does not add (federal/schedule-f/otherIncomeGap.ts). */
  otherIncomeGap?: string;
  /* Never stated: return-wide gross income from farming for line 12's 25% conservation limit (federal/schedule-f/conservationScope.ts). */
  conservationScope?: FarmConservationScope;
  /* Never stated: Form 8990's limit holds lines 21a, 21b, 33 and 34 (federal/schedule-f/interestLimit.ts). */
  interestLimitHold?: BusinessInterestHold;
  /* Never stated: a declined wage-credit form (Form 5884) holds line 22 and lines that sum it (federal/5884/declined.ts). */
  wageCreditGap?: string;
  owner?: "taxpayer" | "spouse";
  /* Line A: principal crop or activity. */
  activity: string;
  /* Line B: the six-digit code from Part IV. */
  code?: string;
  /* Line D: the EIN issued to the farmer, not an LLC's. */
  ein?: string;
  /* Line C. */
  accountingMethod?: "cash" | "accrual";
  /* Line E. */
  materiallyParticipated?: boolean;
  /* Line F. */
  paymentsRequire1099?: boolean;
  /* Line G, asked after a Yes on line F. */
  filedRequired1099?: boolean;
  /* Line 1a (cash method only): sales of livestock and other items bought for resale. */
  purchasedItemSales?: number;
  /* Line 1b: their cost or other basis. */
  purchasedItemBasis?: number;
  /* Line 2 (cash): sales of products raised; line 37 (accrual): sales of all products. */
  productSales?: number;
  /* Line 3a / 38a: cooperative distributions (Forms 1099-PATR). */
  cooperativeDistributions?: number;
  /* The part of line 3a from buying personal or family items, capital assets or depreciable assets: not on line 3b. */
  cooperativeDistributionsNotTaxable?: number;
  /*
   * Form 1099-PATR box 7 on the forms in line 3a: qualified payments from a
   * specified agricultural or horticultural cooperative, which bring the
   * patron reduction (Form 8995-A line 14). Asked when line 3a holds an
   * amount; 0 when no form shows box 7.
   */
  cooperativeQualifiedPayments?: number;
  /*
   * The part of line 3b that the cooperatives report as qualified items of
   * income on the Form 1099-PATR attachment, from a trade or business that is
   * not a specified service trade or business. Only that part of line 3b is
   * QBI (irs-8995a-inst-2025::sec::determining-your-qbi-deduction::b20). Asked
   * when line 3a holds an amount; 0 when no attachment reports any.
   */
  cooperativeQualifiedItems?: number;
  /*
   * The part of line 3b reported as qualified items of income from a
   * specified service trade or business: QBI only at or below the threshold
   * (::b20). Asked with cooperativeQualifiedItems; 0 when none.
   */
  cooperativeSstbQualifiedItems?: number;
  /*
   * Schedule D (Form 8995-A) line 2, asked when cooperativeQualifiedPayments is
   * above 0: the farm's QBI properly allocable to those qualified payments,
   * signed (irs-8995a-inst-2025::sec::line-2-2::b01). The farmer allocates by a
   * reasonable method (26 CFR 1.199A-7(f)(2)).
   */
  qbiAllocableToQualifiedPayments?: number;
  /* Schedule D (Form 8995-A) line 4: the farm's W-2 wages allocable to the qualified payments (::line-4-2::b01). */
  w2WagesAllocableToQualifiedPayments?: number;
  /*
   * Form 1099-PATR box 6 on the forms that show box 7: the section 199A(g)
   * deduction the cooperative passes through, for Form 8995-A line 38
   * (irs-8995a-face-2025::sec::face-part-iv::b01). Asked when
   * cooperativeQualifiedPayments is above 0; 0 when no form shows box 6.
   */
  cooperativeSection199AgDeduction?: number;
  /* Line 4a / 39a: agricultural program payments, market gain included. */
  agriculturalProgramPayments?: number;
  /* The market gain in line 4a (Form 1099-G box 9, CCC-1099-G): not taxable under the CCC loan election. */
  marketGain?: number;
  /* The cost-sharing payments in line 4a excluded under section 126 (irs-pub-225-2025::sec::cost-sharing-exclusion). */
  costShareExclusion?: number;
  /* The taxable CRP payments in line 4b received while receiving social security benefits (Schedule SE line 1b). */
  crpPaymentsWhileReceivingSocialSecurity?: number;
  /* The election (this year or earlier) to report CCC loans as income. */
  cccLoanElection?: boolean;
  /* Line 5a / 40a: CCC loans received in 2025 and reported under the election. */
  cccLoansReported?: number;
  /* Line 5b / 40b: CCC loans forfeited (Form 1099-A). */
  cccLoansForfeited?: number;
  /* Under the election: the basis in the commodity forfeited; line 5c takes the difference. */
  cccForfeitedCommodityBasis?: number;
  /* Line 6a / 41: crop insurance proceeds and federal crop disaster payments received in 2025. */
  cropInsurance?: number;
  /* The part of line 6a the farmer elects to include in 2026 (line 6c; cash method only). */
  cropInsuranceDeferred?: number;
  /* Line 6d: proceeds received in 2024 and elected into 2025. */
  cropInsuranceFrom2024?: number;
  /* Line 7 / 42: custom hire (machine work) income. */
  customHireIncome?: number;
  /* Line 8 / 43: other income; below 0 for a hedging loss (irs-1040sf-inst-2025::sec::line-8::b02). */
  otherIncome?: number;
  inventory?: FarmInventory;
  expenses?: FarmExpenses;
  vehicles?: FarmVehicle[];
  conservation?: FarmConservation;
  /*
   * Line 22: the credits of Forms 5884, 8844, 8932 and 8994 for the farm's
   * labor that no employee fact figures. farmsOnReturn adds the Form 5884,
   * 8844, 8932 and 8994 credits of the farm's employee facts
   * (FARM_LABOR_CREDITS); a credit those facts figure is not stated here.
   */
  employmentCredits?: number;
  /* Line 15: the Form 8941 credit for the farm's employee health insurance; farmsOnReturn sets it from the small employer health credit fact that names the farm (withHealthCredit). */
  smallEmployerHealthCredit?: number;
  /*
   * True when the farm needs Form 4562 for depreciation or amortization:
   * property placed in service in 2025, a section 179 deduction or prior-year
   * carryover, depreciation on any vehicle or other listed property (regardless
   * of when placed in service), or amortization beginning in 2025
   * (irs-4562-inst-2025::sec::who-must-file::b01).
   */
  newDepreciableProperty?: boolean;
  /* Form 4562 line 24a, for the farm's vehicles: evidence supports the business use claimed. */
  vehicleEvidence?: boolean;
  /* Form 4562 line 24b: the evidence is written. Asked after a Yes on line 24a. */
  vehicleEvidenceWritten?: boolean;
  /*
   * FTB 3885A: California's depreciation and amortization for the amount in
   * expenses.depreciation (line 14), when that amount is stated without the Form
   * 4562 answers. California's can differ: it allows no special depreciation
   * allowance and a smaller section 179 deduction
   * (ca-540-sched-ca-inst-2025::sec::line-6-farm-income-or-loss::b01). Asked
   * on a Form 540 return when the federal amount is above 0; the same amount
   * when California's does not differ. Schedule CA (540) takes the difference.
   */
  californiaDepreciation?: number;
  otherExpenses?: FarmOtherExpense[];
  /* Line 32f: the preproductive period and other costs capitalized under section 263A, a positive amount. */
  section263ACapitalized?: number;
  /* Line 36a (true) or 36b (false), asked for a loss. */
  allInvestmentAtRisk?: boolean;
  /* Form 6198's amounts at risk, asked for a loss with box 36b. */
  atRisk?: AtRiskAmounts;
  /* Form 8995-A line 4: W-2 wages the farm paid its employees. */
  w2WagesPaid?: number;
  /* Form 8995-A line 7: UBIA of qualified property. */
  qualifiedPropertyUbia?: number;
}

const FARM_CATEGORY = "self_employment";
const FARM_PREFIX = "farm.";

/* The key holds an id Cade chooses once for the farm, so a correction updates the same fact. */
export function makeFarmFactKey(farmId: string): string {
  return `${FARM_PREFIX}${farmId}`;
}

export function isFarmFactKey(key: string): boolean {
  return key.startsWith(FARM_PREFIX) && key.split(".").length === 2;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;
const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isAmount = (value: unknown) => value === undefined || (isNumber(value) && value >= 0);
const isSigned = (value: unknown) => value === undefined || isNumber(value);
const isOptionalBoolean = (value: unknown) => value === undefined || typeof value === "boolean";
const isListOf = (value: unknown, check: (entry: Record<string, unknown>) => boolean) =>
  value === undefined ||
  (Array.isArray(value) && value.every((entry) => isRecord(entry) && check(entry)));

const AMOUNT_FIELDS = [
  "californiaDepreciation",
  "purchasedItemSales",
  "purchasedItemBasis",
  "productSales",
  "cooperativeDistributions",
  "cooperativeDistributionsNotTaxable",
  "cooperativeQualifiedPayments",
  "cooperativeQualifiedItems",
  "cooperativeSstbQualifiedItems",
  "agriculturalProgramPayments",
  "marketGain",
  "costShareExclusion",
  "crpPaymentsWhileReceivingSocialSecurity",
  "cccLoansReported",
  "cccLoansForfeited",
  "cccForfeitedCommodityBasis",
  "cropInsurance",
  "cropInsuranceDeferred",
  "cropInsuranceFrom2024",
  "customHireIncome",
  "employmentCredits",
  "smallEmployerHealthCredit",
  "section263ACapitalized",
  "w2WagesPaid",
  "qualifiedPropertyUbia",
  "w2WagesAllocableToQualifiedPayments",
  "cooperativeSection199AgDeduction",
] as const;

const BOOLEAN_FIELDS = [
  "materiallyParticipated",
  "paymentsRequire1099",
  "filedRequired1099",
  "cccLoanElection",
  "newDepreciableProperty",
  "allInvestmentAtRisk",
  "vehicleEvidence",
  "vehicleEvidenceWritten",
] as const;

const INVENTORY_METHODS = ["cost", "lower_of_cost_or_market", "farm_price", "unit_livestock_price"];

const isInventory = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    isNumber(value.beginning) &&
    isAmount(value.beginning) &&
    isAmount(value.purchases) &&
    isNumber(value.ending) &&
    isAmount(value.ending) &&
    (value.method === undefined || INVENTORY_METHODS.includes(value.method as string)));

const isConservation = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    isNumber(value.expenses) &&
    isAmount(value.expenses) &&
    isAmount(value.carryover) &&
    isAmount(value.livestockGains));

const isOtherExpense = (entry: Record<string, unknown>) =>
  typeof entry.description === "string" && isNumber(entry.amount) && isAmount(entry.amount);

const isMethod = (value: unknown) => value === undefined || value === "cash" || value === "accrual";

function isFarm(value: unknown): value is FarmFactValue {
  if (!isRecord(value)) return false;
  const expenses = value.expenses ?? {};
  return (
    typeof value.activity === "string" &&
    (value.owner === undefined || value.owner === "taxpayer" || value.owner === "spouse") &&
    isMethod(value.accountingMethod) &&
    AMOUNT_FIELDS.every((field) => isAmount(value[field])) &&
    BOOLEAN_FIELDS.every((field) => isOptionalBoolean(value[field])) &&
    isSigned(value.otherIncome) &&
    isSigned(value.qbiAllocableToQualifiedPayments) &&
    isRecord(expenses) &&
    Object.values(expenses).every(isAmount) &&
    isInventory(value.inventory) &&
    isConservation(value.conservation) &&
    isListOf(value.vehicles, isFarmVehicle) &&
    isListOf(value.otherExpenses, isOtherExpense) &&
    isAtRiskAmounts(value.atRisk)
  );
}

export type FarmOwner = "taxpayer" | "spouse";

export function farmOwnerOf(farm: FarmFactValue): FarmOwner {
  return farm.owner ?? "taxpayer";
}

/*
 * Schedule F line 22: "Reduce your deduction by the amounts claimed on the
 * following. • Form 5884, Work Opportunity Credit. • Form 8844, Empowerment
 * Zone Employment Credit. • Form 8932, Credit for Employer Differential Wage
 * Payments ... • Form 8994, Employer Credit for Paid Family and Medical Leave."
 * (irs-1040sf-inst-2025::sec::line-22::b01). The credits the engine figures
 * from the farm's own employees, by farm key: Form 5884 line 2
 * (workOpportunity.ts), the farm's share of Form 8844 line 2
 * (empowermentZone.ts), of Form 8932 line 2 (differentialWage.ts) and of Form
 * 8994 line 1 (paidFamilyLeave.ts). A new credit form adds one entry.
 */
const FARM_LABOR_CREDITS: ReadonlyArray<
  (facts: ReadonlyArray<FactRow>, joint: boolean) => ReadonlyMap<string, number>
> = [
  (facts, joint) => workOpportunityCreditByActivity(facts, joint),
  (facts, joint) => empowermentZoneFigures(facts, joint).creditByEmployer,
  differentialWageCreditByActivity,
  (facts, joint) => paidLeaveFigures(facts, joint).creditByEmployer,
];

/* Each farm's figured labor credits, added. */
function figuredLaborCredits(facts: ReadonlyArray<FactRow>, joint: boolean) {
  const credits = FARM_LABOR_CREDITS.map((creditByFarm) => creditByFarm(facts, joint));
  return (key: string) => sum(...credits.map((byFarm) => byFarm.get(key)));
}

/*
 * The figured credits added to the stated employmentCredits, which Schedule F
 * line 22 takes off labor hired (federal/schedule-f/expenses.ts).
 */
function withLaborCredits(
  farms: Array<{ key: string; value: FarmFactValue }>,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Array<{ key: string; value: FarmFactValue }> {
  const creditOf = figuredLaborCredits(facts, joint);
  return farms.map((farm) => {
    const credit = creditOf(farm.key);
    if (credit === 0) return farm;
    const employmentCredits = sum(farm.value.employmentCredits, credit);
    return { ...farm, value: { ...farm.value, employmentCredits } };
  });
}

/*
 * Form 8881 lines 5 and 6g come off the farm's other expense lines: the
 * startup costs line the fact names and line 23 (smallEmployerPlan.ts). They
 * are not labor hired, so they are not in FARM_LABOR_CREDITS.
 */
function withPlanCredits(
  farms: Array<{ key: string; value: FarmFactValue }>,
  facts: ReadonlyArray<FactRow>,
): Array<{ key: string; value: FarmFactValue }> {
  const reductions = smallEmployerPlanReductions(facts);
  if (reductions.size === 0) return farms;
  return farms.map((farm) => {
    const expenses = reducedExpenses(farm.value.expenses, reductions.get(farm.key));
    return expenses === farm.value.expenses
      ? farm
      : { ...farm, value: { ...farm.value, expenses } };
  });
}

/*
 * Schedule F line 15: "You must reduce your line 15 deduction by the amount of
 * any credit for small employer health insurance premiums determined on Form
 * 8941" (irs-1040sf-inst-2025::sec::line-15::b01). Form 8941 line 12 of the
 * farm the fact names (federal/8941/figures.ts) becomes the farm's
 * smallEmployerHealthCredit, which Schedule F line 15 takes off
 * (federal/schedule-f/expenses.ts). A farm that also states one is a gap on
 * Form 8941, so no credit is taken off twice.
 */
function withHealthCredit(
  farms: Array<{ key: string; value: FarmFactValue }>,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  spouseFarmKeys: ReadonlyArray<string>,
): Array<{ key: string; value: FarmFactValue }> {
  const credits = healthCreditReductions(facts, joint, "farm", farms, spouseFarmKeys);
  if (credits.size === 0) return farms;
  return farms.map((farm) => {
    const credit = credits.get(farm.key);
    if (credit === undefined) return farm;
    return { ...farm, value: { ...farm.value, smallEmployerHealthCredit: credit } };
  });
}

/*
 * The farms on this return as stated, before any credit. Filing jointly,
 * every farm. On any other status, only the taxpayer's: a spouse's farm is on
 * the spouse's return, and its key is in spouseKeys so a form can wait on it.
 * A malformed fact is listed.
 */
export function statedFarmsOnReturn(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): {
  farms: Array<{ key: string; value: FarmFactValue }>;
  spouseKeys: string[];
  malformedKeys: string[];
} {
  const rows = facts.filter((fact) => fact.category === FARM_CATEGORY && isFarmFactKey(fact.key));
  const farms = rows
    .filter((row) => isFarm(row.value))
    .map((row) => ({ key: row.key, value: row.value as FarmFactValue }));
  const offReturn = (farm: { value: FarmFactValue }) =>
    !joint && farmOwnerOf(farm.value) === "spouse";
  return {
    farms: farms.filter((farm) => !offReturn(farm)),
    spouseKeys: farms.filter(offReturn).map((farm) => farm.key),
    malformedKeys: rows.filter((row) => !isFarm(row.value)).map((row) => row.key),
  };
}

/* Form 8941 line 12 reductions for Schedule C businesses, supplying stated farms to avoid an import circle. */
export function businessHealthCreditReductions(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, number> {
  const { farms, spouseKeys } = statedFarmsOnReturn(facts, joint);
  return healthCreditReductions(facts, joint, "business", farms, spouseKeys);
}

/* The farms on this return (statedFarmsOnReturn), with the credits that lower their expenses. */
export function farmsOnReturn(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): {
  farms: Array<{ key: string; value: FarmFactValue }>;
  spouseKeys: string[];
  malformedKeys: string[];
} {
  const stated = statedFarmsOnReturn(facts, joint);
  const withHealth = withHealthCredit(stated.farms, facts, joint, stated.spouseKeys);
  const onReturn = withLaborCredits(withHealth, facts, joint);
  // Form 4797 line 35: a Part IV recapture the fact names this farm for, on line 8 (section179Recapture.ts).
  const recaptured = withFarmRecapture(onReturn, facts);
  // Form 3115: the 2025 part of a section 481(a) adjustment, on line 8 or line 32 (federal/3115/placement.ts).
  const adjusted = withMethodChangeAdjustments(withPlanCredits(recaptured, facts), facts);
  // Accrual-method Form 4136 credit gap on line 43 propagates to lines 44, 50, 9, 12, 33, 34 (schedule-f/otherIncomeGap.ts).
  const withIncomeGaps = withFarmOtherIncomeGap(adjusted, facts);
  // Line 12's 25% conservation limit aggregates gross income from farming across all farming activities (schedule-f/conservationScope.ts).
  const withConservation = withConservationScope(withIncomeGaps, facts, joint);
  // Form 8990's business interest limit holds lines 21a, 21b, 33 and 34 (schedule-f/interestLimit.ts).
  return {
    ...stated,
    farms: withFarmInterestLimit(withConservation, facts, joint),
  };
}

/*
 * The figured part of the farms' line 22 reductions (Forms 5884, 8844,
 * 8932 and 8994; Schedule CA line 6): the farms' figured credits in total, and the labor
 * hired they took off, at most each farm's stated labor hired, so the two
 * credits of one farm take no dollar twice.
 */
export function figuredLaborCreditReduction(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): { credit: number; reduction: number } {
  const creditOf = figuredLaborCredits(facts, joint);
  const farms = farmsOnReturn(facts, joint).farms.map(({ key, value }) => ({
    credit: creditOf(key),
    labor: value.expenses?.laborHired,
  }));
  return {
    credit: sum(...farms.map((farm) => farm.credit)),
    reduction: sum(
      ...farms.map(({ credit, labor }) =>
        labor === undefined ? 0 : Math.min(atLeast(0, labor), credit),
      ),
    ),
  };
}
