/*
 * Schedule C net profit from a business fact, for the forms that need it before
 * Schedule C is evaluated (Schedule SE must-file, Schedule 1 line 3). It follows
 * the form's lines with each line rounded. The home office (line 30) is the
 * simplified method or Form 8829 (federal/8829/lines.ts); line 13 and the Part V
 * amortization come from Form 4562 (attachments.ts). Cost of goods sold (line 4,
 * Part III) is costOfGoodsSold.ts: a business that has not said whether it
 * sells goods, or has not given Part III's answers, has no line 5 yet.
 */

// The fact kind itself, not the facts index: the facts layer reads these lines (federal/8990/limit.ts).
import {
  ownerOf,
  type BusinessExpenses,
  type BusinessFactValue,
  type HomeOfficeSimplified,
} from "../../facts/kinds/business.js";
import { atLeast, roundDollars, roundToPlaces, sum, sumOrBlank } from "../../money.js";
import {
  form8829Figures,
  homeOfficeActualGap,
  homeOfficeActualWaits,
  sharedHomeGap,
} from "../8829/lines.js";
import { daycareDecimal } from "../8829/partI.js";
import { allowedBusinessLoss } from "./atRisk.js";
import { line13Depreciation, partVEntries } from "./attachments.js";
import { costOfGoodsSold } from "./costOfGoodsSold.js";
import { FORM_4797_LIMIT_GAP } from "./homeOfficeSales.js";
import { deniedBy280E } from "./subjectTo280E.js";
import { carAndTruckExpenses, carAndTruckHeld } from "./vehicles.js";

export { carAndTruckExpenses, STANDARD_MILEAGE_RATE } from "./vehicles.js";

// irs-1040sc-inst-2025::sec::simplified-method-worksheet::b01: line 3a, $5 a square foot.
export const SIMPLIFIED_METHOD_RATE = 5;
// irs-1040sc-inst-2025::sec::line-2-2::b01: line 2 takes at most 300 square feet.
export const SIMPLIFIED_METHOD_MAX_SQUARE_FEET = 300;
// Worksheet line 3c: "enter the result to two decimal places".
const CENTS_PLACES = 2;

/* Line 27b: the Part V total (line 48), each listed amount rounded, amortization included. */
export function otherExpensesTotal(business: BusinessFactValue): number | undefined {
  return sumOrBlank(...partVEntries(business).map((entry) => roundDollars(entry.amount)));
}

/* Line 9 and line 13 are figured, not read from expenses. */
const FIGURED_LINES: ReadonlyArray<keyof BusinessExpenses> = ["carAndTruck", "depreciation"];

/*
 * Line 28: lines 8 through 27b; blank when the business states no expense, and
 * undefined while line 13 waits for Form 4562 (an answer, or a gap). A business
 * with nothing to depreciate adds no line 13. Blank for a business subject to
 * IRC 280E, which claims no expense (decision schedule-c-2, section280EBindings.ts).
 */
export function totalExpenses(business: BusinessFactValue): number | undefined {
  if (deniedBy280E(business)) return undefined;
  // Line 9 adds the standard mileage amounts to expenses.carAndTruck.
  const partII = Object.entries(business.expenses ?? {}).filter(
    ([key]) => !FIGURED_LINES.includes(key as keyof BusinessExpenses),
  );
  const line13 = line13Depreciation(business);
  // MANUAL EDIT: lines 16a and 16b held by Form 8990's limit hold the total too, as does a held line 9 or line 26.
  if (
    line13.kind !== "amount" ||
    business.interestLimitHold !== undefined ||
    business.wageCreditGap !== undefined
  ) {
    return undefined;
  }
  if (carAndTruckHeld(business)) return undefined;
  return sumOrBlank(
    ...partII.map(([, amount]) => roundDollars(amount)),
    carAndTruckExpenses(business),
    line13.amount,
    otherExpensesTotal(business),
  );
}

/* Line 3: line 1 less line 2. */
export function netReceipts(business: BusinessFactValue): number {
  return roundDollars(business.grossReceipts) - roundDollars(business.returnsAndAllowances ?? 0);
}

/*
 * Line 5: line 3 less line 4. A business that sells no goods has no line 4
 * (irs-pub-334-2025::sec::figuring-gross-profit::b01: "Your gross profit is the
 * same as your net receipts"); one that sells goods takes Part III's line 42
 * (costOfGoodsSold.ts), and line 5 waits with it.
 */
export function grossProfit(business: BusinessFactValue): number | undefined {
  if (business.sellsGoods === false) return netReceipts(business);
  const line4 = costOfGoodsSold(business);
  return line4 === undefined ? undefined : netReceipts(business) - line4;
}

/* Line 7: line 5 plus line 6; undefined while either is unknown (otherIncomeGap.ts, and a Form 3115 hold: federal/3115/placement.ts). */
export function grossIncome(business: BusinessFactValue): number | undefined {
  const line5 = grossProfit(business);
  if (line5 === undefined || business.otherIncomeGap !== undefined) return undefined;
  if (business.methodChangeHold !== undefined) return undefined;
  return line5 + roundDollars(business.otherIncome ?? 0);
}

/*
 * Line 29: line 7 (gross income) less line 28 (total expenses). Under IRC 280E
 * it is line 7: gross income is "the total sales, less the cost of goods sold"
 * (cfr-26-2025::sec::s1.61-3::a), and no expense comes off it.
 */
export function tentativeProfit(business: BusinessFactValue): number | undefined {
  const line7 = grossIncome(business);
  if (line7 !== undefined && deniedBy280E(business)) return line7;
  if (line7 === undefined || line13Depreciation(business).kind !== "amount") return undefined;
  if (
    business.interestLimitHold !== undefined ||
    business.wageCreditGap !== undefined ||
    carAndTruckHeld(business)
  ) {
    return undefined;
  }
  return line7 - (totalExpenses(business) ?? 0);
}

/*
 * Worksheet line 2: the area used all year, or the average monthly allowable
 * area when it changed (irs-1040sc-inst-2025::sec::line-2-3::b06), at most 300.
 */
function allowableSquareFeet(office: HomeOfficeSimplified): number | undefined {
  const area = office.sameAreaAllYear ? office.businessSquareFeet : office.averageMonthlySquareFeet;
  if (office.sameAreaAllYear === undefined || area === undefined) return undefined;
  return Math.min(area, SIMPLIFIED_METHOD_MAX_SQUARE_FEET);
}

/*
 * Worksheet line 2 for this business and each other home office of its owner:
 * spouses each elect (irs-1040sc-inst-2025::sec::line-30::b02), so the 300
 * square-foot cap for all of one person's businesses in the home
 * (line-30::b03) is per owner. The fact's homes are taken to be one home.
 */
function ownerSquareFeet(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): Array<number | undefined> {
  const sharing = onReturn.filter(
    (other) => other !== business && other.homeOffice && ownerOf(other) === ownerOf(business),
  );
  return [business, ...sharing].map((each) =>
    each.homeOffice ? allowableSquareFeet(each.homeOffice) : undefined,
  );
}

/* Worksheet line 2 within the cap; blank while an area is unknown or above the cap. */
function cappedSquareFeet(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  const areas = ownerSquareFeet(business, onReturn);
  if (areas.some((area) => area === undefined)) return undefined;
  return sum(...areas) > SIMPLIFIED_METHOD_MAX_SQUARE_FEET ? undefined : areas[0];
}

/*
 * Why line 30 (and so line 31) is a case the engine does not handle: not all
 * gross income is from the home (irs-1040sc-inst-2025::sec::line-1-2::b02);
 * the owner's offices exceed the cap and the allocation is the taxpayer's
 * choice (line-30::b03); a daycare area partly used exclusively, which the
 * Daycare Facility Worksheet does not split; or one of the owner's businesses
 * uses the simplified method and another Form 8829 (mixedMethods); or Form
 * 4797 amounts of the business that could change the gross income limit
 * (homeOfficeSales.ts). Undefined when line 30 can be figured or still waits.
 */
export function homeOfficeGap(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): HomeOfficeGap | undefined {
  if (deniedBy280E(business)) return undefined;
  if (mixedMethods(business, onReturn)) return "mixedMethods";
  if (form4797LimitCouldChange(business, onReturn)) return "form4797Limit";
  if (!business.homeOffice) return undefined;
  if (business.homeOffice.allGrossIncomeFromHome === false) return "partOfIncomeFromHome";
  if (business.homeOffice.daycare?.someAreaUsedExclusively) return "daycarePartlyExclusive";
  const areas = ownerSquareFeet(business, onReturn);
  if (areas.some((area) => area === undefined)) return undefined;
  return sum(...areas) > SIMPLIFIED_METHOD_MAX_SQUARE_FEET ? "areaAllocation" : undefined;
}

export type HomeOfficeGap =
  | "partOfIncomeFromHome"
  | "areaAllocation"
  | "daycarePartlyExclusive"
  | "mixedMethods"
  | "form4797Limit";

/* The reason for each line 30 case the engine does not handle (homeOfficeGap). */
export const HOME_OFFICE_GAP: Record<HomeOfficeGap, string> = {
  partOfIncomeFromHome:
    "Not all of the business's gross income is from the home, and no fact gives the part that is (Simplified Method Worksheet line 1).",
  areaAllocation:
    "The home offices of two or more of the owner's businesses total more than 300 square feet, and no fact gives how the taxpayer allocates the 300 among the businesses.",
  daycarePartlyExclusive:
    "Part of the daycare area is used exclusively for the business and part is not, and the Daycare Facility Worksheet (Simplified Method Worksheet line 3b) does not split the area.",
  mixedMethods:
    "One of the owner's businesses uses the simplified method for its home office and another uses Form 8829. In one home, the simplified election applies to all of the owner's business uses (irs-1040sc-inst-2025::sec::line-30::b03), and no fact says whether the offices are in one home.",
  form4797Limit: FORM_4797_LIMIT_GAP,
};

/* A gross income limit no Form 4797 gain can pass: the limit's upper end. */
const NO_LIMIT = 1_000_000_000_000;

/*
 * Whether the business's Form 4797 sales could change line 30: the limit runs
 * from line 29 less the most the sales can lose up to line 29, or to any gain
 * when a sale can be of the home; line 30 is the same at both ends only when
 * the limit does not bind. False while line 29 or an answer waits.
 */
function form4797LimitCouldChange(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): boolean {
  const sales = business.form4797Sales;
  const line29 = tentativeProfit(business);
  if (sales === undefined || line29 === undefined) return false;
  const lowest = line29 - sales.lossBound;
  const highest = sales.homeGainPossible ? NO_LIMIT : line29;
  const actual = business.homeOfficeActual;
  if (actual) {
    if (homeOfficeActualWaits(actual) || homeOfficeActualGap(actual)) return false;
    return form8829Figures(actual, lowest).line36 !== form8829Figures(actual, highest).line36;
  }
  const office = business.homeOffice;
  const line2 = office ? cappedSquareFeet(business, onReturn) : undefined;
  if (!office || line2 === undefined) return false;
  const line4 = line2 * simplifiedRate(office);
  return Math.min(lowest, line4) !== Math.min(highest, line4);
}

/*
 * "If you conduct more than one business that qualifies for this deduction in
 * your home, your election to use the simplified method applies to all your
 * qualified business uses of your home" (irs-1040sc-inst-2025::sec::line-30::b03);
 * another home may use Form 8829 (line-30::b01, line-2-3::b10). One owner's
 * businesses with a simplified office and an office by Form 8829: no fact says
 * whether they are in one home, as for two offices by Form 8829
 * (federal/8829/lines.ts SHARED_HOME_GAP).
 */
function mixedMethods(business: BusinessFactValue, onReturn: readonly BusinessFactValue[]) {
  const others = onReturn.filter(
    (other) => other !== business && ownerOf(other) === ownerOf(business),
  );
  if (business.homeOffice) return others.some((other) => other.homeOfficeActual !== undefined);
  if (business.homeOfficeActual) return others.some((other) => other.homeOffice !== undefined);
  return false;
}

/*
 * Line 30 by Form 8829 (irs-1040sc-inst-2025::sec::line-30::b01: "include the
 * amount from line 36 of your Form 8829 on line 30"), for a home office by actual
 * expenses. Undefined while line 29 or an answer waits, or for a case Form 8829's
 * lines do not handle (homeOfficeActualGap).
 */
function form8829Line36(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  const office = business.homeOfficeActual;
  const line29 = tentativeProfit(business);
  if (!office || line29 === undefined) return undefined;
  if (homeOfficeActualWaits(office) || office.allGrossIncomeFromHome !== true) return undefined;
  if (homeOfficeActualGap(office) || sharedHomeGap(business, onReturn)) return undefined;
  if (homeOfficeGap(business, onReturn)) return undefined;
  return form8829Figures(office, line29).line36;
}

/*
 * Worksheet line 3c: line 3a ($5) times line 3b, "to two decimal places". Line
 * 3b is 1.0 for an area used exclusively, and the Daycare Facility Worksheet's
 * line 3 for a daycare area used regularly but not exclusively: hours used
 * over hours available (irs-1040sc-inst-2025::sec::line-3b::b01, line-2-3::b01),
 * a decimal with four places as on Form 8829 line 6 (federal/8829/partI.ts).
 */
function simplifiedRate(office: HomeOfficeSimplified): number {
  if (!office.daycare) return SIMPLIFIED_METHOD_RATE;
  return roundToPlaces(SIMPLIFIED_METHOD_RATE * daycareDecimal(office.daycare), CENTS_PLACES);
}

/*
 * Line 30 by the Simplified Method Worksheet (line 5: the smaller of line 1 or
 * line 4, -0- if zero or less). Line 1 is line 29 when all the business's
 * gross income is from the home use (irs-1040sc-inst-2025::sec::line-1-2::b01)
 * and no Form 4797 sale of the business can change it (homeOfficeSales.ts). Otherwise
 * line 1 needs the part of gross income from the home (line-1-2::b02), which no
 * fact gives, so line 30 is blank (homeOfficeGap says why). Line 3c is
 * simplifiedRate. onReturn is every business on the return.
 */
export function homeOfficeExpenses(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  // IRC 280E: no line 30 (decision schedule-c-2).
  if (deniedBy280E(business)) return undefined;
  if (business.homeOfficeActual) return form8829Line36(business, onReturn);
  const office = business.homeOffice;
  const line29 = tentativeProfit(business);
  if (!office || office.allGrossIncomeFromHome !== true || line29 === undefined) return undefined;
  if (homeOfficeGap(business, onReturn)) return undefined;
  const line2 = cappedSquareFeet(business, onReturn);
  if (line2 === undefined) return undefined;
  const line4 = line2 * simplifiedRate(office);
  return roundDollars(atLeast(0, Math.min(line29, line4)));
}

/*
 * Line 29 less line 30: the profit or loss before the at-risk and passive loss
 * rules, Form 6198 line 1 for a business with box 32b. Undefined while line 29,
 * or a home office's line 30, is blank.
 */
export function profitBeforeLossRules(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  const line29 = tentativeProfit(business);
  const line30 = homeOfficeExpenses(business, onReturn);
  if (line29 === undefined) return undefined;
  const hasOffice = business.homeOffice !== undefined || business.homeOfficeActual !== undefined;
  if (hasOffice && !deniedBy280E(business) && line30 === undefined) return undefined;
  return line29 - (line30 ?? 0);
}

/*
 * Line 31: line 29 less line 30. irs-1040sc-inst-2025::sec::line-31::b01–b02:
 * a loss waits for the at-risk and passive loss rules. With line G "Yes" and all
 * investment at risk (box 32a), neither reduces the loss
 * (irs-1040sc-inst-2025::sec::line-32::b02), so line 31 takes it. With box 32b,
 * Form 6198 figures the loss and the passive rules do not apply (::line-32::b03):
 * line 31 takes the loss Form 6198 allows (atRisk.ts), blank while it waits.
 * Line G "No" is a passive activity (passiveLossGap): a profit with no prior
 * year unallowed passive loss is the net profit (line-31::b01); a loss or a
 * prior year loss needs Form 8582, which does not take Schedule C businesses,
 * so line 31 is blank then. A home office whose line 30 is blank leaves line 31
 * blank too. Schedule SE line 2 and Schedule 1 line 3 take this amount.
 */
export function netProfit(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): number | undefined {
  const line31 = profitBeforeLossRules(business, onReturn);
  if (line31 === undefined || business.materiallyParticipated === undefined) return undefined;
  if (!business.materiallyParticipated && passiveLimitApplies(business, line31) !== false) {
    return undefined;
  }
  // MANUAL EDIT: with some investment not at risk a profit goes through Form 6198 too, for recapture.
  if (business.allInvestmentAtRisk === false) return allowedBusinessLoss(business, line31);
  return line31 >= 0 || business.allInvestmentAtRisk === true ? line31 : undefined;
}

/*
 * A passive business (line G "No"): whether Form 8582 decides line 31 — a loss,
 * or a profit with a prior year unallowed passive loss (irs-1040sc-inst-2025::sec::line-31::b01;
 * line-g::b06). Undefined while the prior year loss is not stated.
 */
export function passiveLimitApplies(business: BusinessFactValue, line29Less30: number) {
  if (line29Less30 < 0) return true;
  const prior = business.priorYearUnallowedLoss;
  return prior === undefined ? undefined : prior > 0;
}

export const PASSIVE_LOSS_GAP =
  "Line G is No, so this business is a passive activity, and its loss or its prior year unallowed passive loss goes through Form 8582 before line 31 (irs-1040sc-inst-2025::sec::line-31::b01); the engine's Form 8582 does not take Schedule C businesses.";
