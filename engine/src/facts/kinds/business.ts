/*
 * One fact per sole-proprietor business (Schedule C). The taxpayer states these
 * answers; Cade records them with the record-business tool, whose schema checks
 * the amounts. readBusinessFacts checks them again, because a fact can also be
 * written by hand.
 */

import type { MethodChangeHold } from "./accountingMethodChange.js";
import { isAtRiskAmounts, type AtRiskAmounts } from "./atRisk.js";
import {
  isBusinessCostOfGoodsSold,
  type BusinessCostOfGoodsSold,
} from "./businessCostOfGoodsSold.js";
import { isActivityDepreciation, type ActivityDepreciation } from "./depreciation.js";
import {
  isHomeDaycare,
  isHomeOfficeActual,
  type HomeDaycare,
  type HomeOfficeAnswers,
} from "./homeOffice.js";
import { withSection280E } from "./section280E.js";
import { withSimplifiedHomeElection } from "./simplifiedHomeElection.js";
import { withStatutoryEmployees } from "./statutoryEmployee.js";

type FactRow = { key: string; value: unknown; category: string };

/* Schedule C lines 8–27a, one amount each. */
export interface BusinessExpenses {
  advertising?: number; // 8
  carAndTruck?: number; // 9: actual expenses other than parking fees and tolls (vehicles give those)
  commissionsAndFees?: number; // 10
  contractLabor?: number; // 11
  depletion?: number; // 12
  depreciation?: number; // 13 (Form 4562)
  employeeBenefitPrograms?: number; // 14
  insurance?: number; // 15
  mortgageInterest?: number; // 16a
  otherInterest?: number; // 16b
  legalAndProfessional?: number; // 17
  office?: number; // 18
  pensionAndProfitSharing?: number; // 19
  rentVehiclesMachinery?: number; // 20a
  rentOtherProperty?: number; // 20b
  repairs?: number; // 21
  supplies?: number; // 22
  taxesAndLicenses?: number; // 23
  travel?: number; // 24a
  deductibleMeals?: number; // 24b
  utilities?: number; // 25
  wages?: number; // 26
  energyEfficientBuildings?: number; // 27a
}

/* Part IV: one car or truck the business used. Line 9 takes its parking and tolls, and its standard mileage amount. */
export interface BusinessVehicle {
  /* Line 43: the date the vehicle was placed in service for the business, YYYY-MM-DD. */
  placedInService?: string;
  /* Line 44a. */
  businessMiles: number;
  /* Line 44b. */
  commutingMiles?: number;
  /* Line 44c. */
  otherMiles?: number;
  /* True when line 9 uses the standard mileage rate for this vehicle; false for actual expenses (expenses.carAndTruck). */
  standardMileageRate: boolean;
  /* Business parking fees and tolls. Line 9 takes them on either method; expenses.carAndTruck leaves them out. */
  parkingAndTolls?: number;
  /*
   * Actual expenses only: true when the taxpayer owns the vehicle and claims
   * depreciation on it for 2025; false when it is leased or fully depreciated
   * (irs-1040sc-inst-2025::sec::line-9::b03). A depreciated vehicle is listed
   * property on Form 4562 Part V, whatever year it was placed in service
   * (line-9::b04, line-13::b01): business.depreciation lists it as an asset.
   */
  depreciated?: boolean;
  /* Line 45: the vehicle was available for personal use during off-duty hours. */
  availableForPersonalUse?: boolean;
  /* Line 46: another vehicle was available for personal use. */
  anotherVehicleAvailable?: boolean;
  /* Line 47a. */
  hasEvidence?: boolean;
  /* Line 47b. */
  evidenceIsWritten?: boolean;
}

/* Line 30 by the simplified method (the Simplified Method Worksheet). */
export interface HomeOfficeSimplified {
  /* Line 30 (a): the total area of the home, in square feet. */
  homeSquareFeet: number;
  /* Line 30 (b): the area used regularly and exclusively for the business, in square feet. */
  businessSquareFeet: number;
  /* True when the same area was used for the business all year (worksheet line 2). */
  sameAreaAllYear?: boolean;
  /* Worksheet line 2 when the area was not the same all year: each month's allowable square feet (at most 300) summed, divided by 12. */
  averageMonthlySquareFeet?: number;
  /* True when all of the business's gross income is from this business use of the home (worksheet line 1). */
  allGrossIncomeFromHome?: boolean;
  /*
   * A daycare area used regularly, but not exclusively, for the business: the
   * Daycare Facility Worksheet's hours, whose decimal is worksheet line 3b
   * (irs-1040sc-inst-2025::sec::line-3b::b01). Absent: the area is used
   * exclusively (line 3b is 1.0).
   */
  daycare?: HomeDaycare;
}

/* Part V: one other expense, with the taxpayer's description. */
export interface BusinessOtherExpense {
  description: string;
  amount: number;
}

export interface BusinessFactValue {
  owner?: "taxpayer" | "spouse";
  /* Line A: principal business or profession. */
  activity: string;
  /*
   * True when the business is fees for services as a notary public: not
   * self-employment income, so its line 31 stays off Schedule SE
   * (irs-1040sc-inst-2025::sec::line-31::b03; section 1402(c)(1)).
   */
  notaryPublic?: boolean;
  /*
   * True when the business is trading in financial instruments or commodities
   * (section 475(e)(2)) as a trader for the taxpayer's own account. Its income
   * is net investment income even when the taxpayer materially participates
   * (usc-26-2025::sec::s1411::c-2: "a trade or business of trading in
   * financial instruments or commodities"), and its expenses may reduce NII
   * on Form 8960 line 10 (irs-8960-inst-2025::sec::line-10-additional-modifications::b01).
   * Absent: not a trader.
   */
  tradesFinancialInstruments?: boolean;
  /*
   * True when the business consists of trafficking in a controlled substance
   * of schedule I or II that federal law prohibits, such as a business that
   * sells or grows cannabis. IRC 280E allows it no deduction and no credit
   * (usc-26-2025::sec::s280e::text): Schedule C takes only the cost of goods
   * sold (federal/schedule-c/section280E.ts). Absent: not subject. The business
   * that earns FTB 3820's credit, a Type-10 or Type-12 cannabis licensee, is
   * subject without this answer (section280E.ts in this folder).
   */
  subjectToSection280E?: boolean;
  /*
   * The fact key of the Form W-2 with box 13 "Statutory employee" checked whose
   * box 1 is this business's line 1 (line 1's box is checked); grossReceipts is
   * then not read, and the profit stays off Schedule SE
   * (irs-1040sc-inst-2025::sec::line-1::b01, ::line-31::b03; statutoryEmployee.ts).
   */
  statutoryEmployeeW2?: string;
  /* Line B: the six-digit code from the instructions. */
  code?: string;
  /* Line C. */
  name?: string;
  /* Line D. */
  ein?: string;
  /* Line E. */
  address?: { street: string; city: string; state: string; zip: string };
  /* Line F. */
  accountingMethod?: "cash" | "accrual" | "other";
  /* Line F (3): the method's name when accountingMethod is "other", such as "Hybrid". */
  otherAccountingMethod?: string;
  /* Line G. */
  materiallyParticipated?: boolean;
  /* Line H. */
  startedThisYear?: boolean;
  /* Line I: made payments that would require Form 1099. */
  paymentsRequire1099?: boolean;
  /* Line J: the required Forms 1099 were or will be filed. Asked only after line I "Yes". */
  filedRequired1099?: boolean;
  /* Part III: the business sells goods or keeps inventory (cost of goods sold, line 4). */
  sellsGoods?: boolean;
  /* Part III (lines 33 to 42), asked when sellsGoods is true. */
  costOfGoodsSold?: BusinessCostOfGoodsSold;
  /* Line 1. */
  grossReceipts: number;
  /* Line 2. */
  returnsAndAllowances?: number;
  /*
   * Line 6: other income, such as a fuel tax credit or refund. Not the Form 4797
   * Part IV recapture: businessesOnReturn adds it from its own fact.
   */
  otherIncome?: number;
  expenses?: BusinessExpenses;
  /* Part V (line 48), totaled on line 27b. */
  otherExpenses?: BusinessOtherExpense[];
  /* Part IV and line 9. */
  vehicles?: BusinessVehicle[];
  /*
   * Asked when the business lists five or more vehicles and one is at the
   * standard mileage rate: true when it used five or more vehicles at the same
   * time (alternating vehicles is not at the same time). Then every vehicle
   * takes actual expenses (irs-1040sc-inst-2025::sec::line-9::b01).
   */
  fiveOrMoreVehiclesAtOnce?: boolean;
  /* Line 30, simplified method. */
  homeOffice?: HomeOfficeSimplified;
  /* Line 30 by actual expenses (Form 8829). A business has homeOffice or homeOfficeActual, not both. */
  homeOfficeActual?: HomeOfficeAnswers;
  /* Line 13 and Part V amortization through Form 4562; expenses.depreciation is then left out. */
  depreciation?: ActivityDepreciation;
  /*
   * FTB 3885A: California's depreciation and amortization for the amount in
   * expenses.depreciation (line 13), when that amount is stated without the Form
   * 4562 answers. California's can differ: it allows no special depreciation
   * allowance and a smaller section 179 deduction
   * (ca-540-sched-ca-inst-2025::sec::line-3-business-income-or-loss::b01). Asked
   * on a Form 540 return when the federal amount is above 0; the same amount
   * when California's does not differ. Schedule CA (540) takes the difference.
   */
  californiaDepreciation?: number;
  /*
   * Line G "No" (a passive activity): this business's passive activity losses
   * from earlier years that were not allowed then (the 2024 Form 8582
   * worksheets), as a positive amount; 0 when none. A profit with none goes on
   * line 31 in full (irs-1040sc-inst-2025::sec::line-31::b01).
   */
  priorYearUnallowedLoss?: number;
  /* Line 32a (true) or 32b (false): all of the investment in the business is at risk. Asked for a loss. */
  allInvestmentAtRisk?: boolean;
  /* Form 6198's amounts at risk, asked for a loss with box 32b (atRisk.ts). */
  atRisk?: AtRiskAmounts;
  /*
   * Section 199A qualified trade or business: absent or true means it counts
   * toward QBI; false excludes a Schedule C activity that is not a qualified
   * trade or business (e.g., services performed as an employee/public official
   * under IRC § 199A(d)(1)(B), § 3401(c), Treas. Reg. § 1.199A-5(d)).
   */
  qualifiedBusiness?: boolean;
  /* Form 8995-A: a specified service trade or business. */
  specifiedService?: boolean;
  /* Form 8995-A line 4: W-2 wages the business paid its employees (their Forms W-2). */
  w2WagesPaid?: number;
  /* Form 8995-A line 7: UBIA (unadjusted basis immediately after acquisition) of qualified property. */
  qualifiedPropertyUbia?: number;
  /*
   * Never stated: Form 8990's limit holds lines 16a and 16b and every line that
   * adds them, while the limit waits on an answer or cannot be figured
   * (federal/8990/reduction.ts sets it in businessesOnReturn).
   */
  interestLimitHold?: BusinessInterestHold;
  /*
   * Never stated: a line 6 amount from another form that the engine cannot add
   * (federal/schedule-c/otherIncomeGap.ts sets it in businessesOnReturn). Line 7
   * and every line after it carry this reason.
   */
  otherIncomeGap?: string;
  /* Never stated: a Form 3115 change holds this activity's receiving lines (federal/3115/placement.ts). */
  methodChangeHold?: MethodChangeHold;
  /* Never stated: a declined wage-credit form (Form 5884) holds line 26 and lines that sum it (federal/5884/declined.ts). */
  wageCreditGap?: string;
  /*
   * Never stated: when a Form 4797 sale names this business, the gain of the
   * home's business part, the business's other losses and the sales' net
   * (federal/schedule-c/homeOfficeSales.ts sets it in businessesOnReturn). The
   * home office's gross income limit and Form 6198 read it.
   */
  form4797Sales?: BusinessForm4797Sales;
}

/*
 * The business's Form 4797 sales, figured from the sale facts: lines B and D of
 * the home office's gross income limit, and Form 6198 line 2b.
 */
export interface BusinessForm4797Sales {
  /*
   * Form 6198 line 2b: the gains and losses of the sales combined
   * (irs-6198-inst-2025::sec::lines-2a-2b-and-2c::b01). Undefined while a sale
   * cannot be figured.
   */
  net?: number;
  /* Line B: the gain of each sale that is the home's business part. */
  homeGain: number;
  /* Line D, as a positive number: the loss of each other sale. */
  otherLosses: number;
  /* The sale facts whose partOfHome answer is missing. */
  waitsOn: string[];
  /* Sales Form 4797 cannot figure: the most they can lose, and whether one can be the home's gain. */
  unfigured?: { lossBound: number; homeGainPossible: boolean };
}

/* answer: the Form 8990 answers (business_interest.limit) are what is missing. */
export type BusinessInterestHold =
  { kind: "waits"; answer: boolean } | { kind: "gap"; reason: string };

const BUSINESS_CATEGORY = "self_employment";

/*
 * The key holds an id that Cade chooses once for the business (record-business),
 * not its name or owner, so a correction to any field updates the same fact.
 */
export function makeBusinessFactKey(businessId: string): string {
  return `business.${businessId}`;
}

export function isBusinessFactKey(key: string): boolean {
  return key.startsWith("business.") && key.split(".").length === 2;
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/* Undefined, or a list whose every entry passes the check. */
const isListOf = (value: unknown, check: (entry: Record<string, unknown>) => boolean): boolean =>
  value === undefined ||
  (Array.isArray(value) && value.every((entry) => isRecord(entry) && check(entry)));

const isOtherExpense = (entry: Record<string, unknown>) =>
  typeof entry.description === "string" &&
  typeof entry.amount === "number" &&
  isAmount(entry.amount);

const isDigits = (part: string, length: number): boolean =>
  part.length === length && [...part].every((char) => char >= "0" && char <= "9");

/* Undefined, or a YYYY-MM-DD date (Part IV line 43 splits it into its boxes). */
const isOptionalIsoDate = (value: unknown): boolean => {
  if (value === undefined) return true;
  if (typeof value !== "string") return false;
  const [year, month, day, ...rest] = value.split("-");
  return (
    rest.length === 0 &&
    isDigits(year ?? "", 4) &&
    isDigits(month ?? "", 2) &&
    isDigits(day ?? "", 2) &&
    Number(month) >= 1 &&
    Number(month) <= 12 &&
    Number(day) >= 1 &&
    Number(day) <= 31
  );
};

const isVehicle = (entry: Record<string, unknown>) =>
  isOptionalIsoDate(entry.placedInService) &&
  typeof entry.businessMiles === "number" &&
  isAmount(entry.businessMiles) &&
  isAmount(entry.commutingMiles) &&
  isAmount(entry.otherMiles) &&
  isAmount(entry.parkingAndTolls) &&
  typeof entry.standardMileageRate === "boolean" &&
  isOptionalBoolean(entry.depreciated);

function isOptionalBoolean(value: unknown): boolean {
  return value === undefined || typeof value === "boolean";
}

const isHomeOffice = (value: unknown) =>
  value === undefined ||
  (isRecord(value) &&
    typeof value.homeSquareFeet === "number" &&
    isAmount(value.homeSquareFeet) &&
    typeof value.businessSquareFeet === "number" &&
    isAmount(value.businessSquareFeet) &&
    isAmount(value.averageMonthlySquareFeet) &&
    isOptionalBoolean(value.sameAreaAllYear) &&
    isOptionalBoolean(value.allGrossIncomeFromHome) &&
    isHomeDaycare(value.daycare));

const isOptionalText = (value: unknown): boolean =>
  value === undefined || typeof value === "string";

function isBusiness(value: unknown): value is BusinessFactValue {
  if (!isRecord(value)) return false;
  const fields = value;
  const expenses = (fields.expenses ?? {}) as Record<string, unknown>;
  return (
    typeof fields.activity === "string" &&
    typeof fields.grossReceipts === "number" &&
    isAmount(fields.grossReceipts) &&
    isAmount(fields.returnsAndAllowances) &&
    isAmount(fields.otherIncome) &&
    isAmount(fields.w2WagesPaid) &&
    isAmount(fields.qualifiedPropertyUbia) &&
    typeof expenses === "object" &&
    Object.values(expenses).every(isAmount) &&
    isListOf(fields.otherExpenses, isOtherExpense) &&
    isOptionalBoolean(fields.notaryPublic) &&
    isOptionalBoolean(fields.tradesFinancialInstruments) &&
    isOptionalBoolean(fields.subjectToSection280E) &&
    isOptionalText(fields.statutoryEmployeeW2) &&
    isListOf(fields.vehicles, isVehicle) &&
    isOptionalBoolean(fields.fiveOrMoreVehiclesAtOnce) &&
    isHomeOffice(fields.homeOffice) &&
    isHomeOfficeActual(fields.homeOfficeActual) &&
    // One method for line 30: the simplified method or Form 8829.
    (fields.homeOffice === undefined || fields.homeOfficeActual === undefined) &&
    isActivityDepreciation(fields.depreciation) &&
    isAmount(fields.californiaDepreciation) &&
    isAmount(fields.priorYearUnallowedLoss) &&
    isOptionalBoolean(fields.allInvestmentAtRisk) &&
    isAtRiskAmounts(fields.atRisk) &&
    isOptionalText(fields.otherAccountingMethod) &&
    isOptionalBoolean(fields.qualifiedBusiness) &&
    isOptionalBoolean(fields.filedRequired1099) &&
    isBusinessCostOfGoodsSold(fields.costOfGoodsSold)
  );
}

/* Each business fact whose amounts are numbers; a malformed one is left out and listed. */
export function readBusinessFacts(facts: ReadonlyArray<FactRow>): {
  businesses: Array<{ key: string; value: BusinessFactValue }>;
  malformedKeys: string[];
} {
  const rows = facts.filter(
    (fact) => fact.category === BUSINESS_CATEGORY && isBusinessFactKey(fact.key),
  );
  return {
    businesses: rows
      .filter((row) => isBusiness(row.value))
      .map((row) => ({ key: row.key, value: row.value as BusinessFactValue })),
    malformedKeys: rows.filter((row) => !isBusiness(row.value)).map((row) => row.key),
  };
}

export type BusinessOwner = "taxpayer" | "spouse";

export function ownerOf(business: BusinessFactValue): BusinessOwner {
  return business.owner ?? "taxpayer";
}

/*
 * The businesses on this return. Filing jointly, every business. On any other
 * status, only the taxpayer's: a spouse's business belongs on the spouse's
 * return, and its key is in spouseKeys so a form can wait on it. Forms read
 * businessesOnReturn (activitiesOnReturn.ts), which adds the return's
 * depreciation scope.
 */
export function statedBusinessesOnReturn(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): {
  businesses: Array<{ key: string; value: BusinessFactValue }>;
  spouseKeys: string[];
  malformedKeys: string[];
} {
  // A statutory employee's W-2 is a business of its own (statutoryEmployee.ts).
  const stated = withStatutoryEmployees(readBusinessFacts(facts), facts, joint);
  /*
   * The business that earns FTB 3820's credit is subject to IRC 280E (section280E.ts).
   * A Form 8829 office in the owner's simplified home takes the simplified method (simplifiedHomeElection.ts).
   */
  const businesses = withSimplifiedHomeElection(withSection280E(stated.businesses, facts));
  const { malformedKeys } = stated;
  const offReturn = (business: { value: BusinessFactValue }) =>
    !joint && ownerOf(business.value) === "spouse";
  return {
    businesses: businesses.filter((business) => !offReturn(business)),
    spouseKeys: businesses.filter(offReturn).map((business) => business.key),
    malformedKeys,
  };
}
