/*
 * Form 8829 for one business's home office, from its homeOfficeActual answers,
 * for Schedule C line 30 (read before Form 8829 is evaluated) and the form's
 * bindings. Each line is rounded; a line that is arithmetic on others uses their
 * rounded amounts. figuresFromLines is the form's arithmetic on line amounts;
 * form8829Figures fills those amounts from the answers.
 */

import type { BusinessFactValue, HomeExpenses, HomeOfficeAnswers } from "../../facts/index.js";
import { atLeast, roundDollars, sum, sumOrBlank } from "../../money.js";
import { depreciationGap, partIII, type PartIII } from "./depreciation.js";
import { businessUsePercentage, SPECIAL_DAYCARE_GAP } from "./partI.js";

export { businessPercentage } from "./partI.js";

export const PART_OF_INCOME_GAP =
  "Not all of the business's gross income is from the home, and no fact gives the part that is (line 8, irs-8829-inst-2025::sec::part-ii::b01).";

export const SHARED_HOME_GAP =
  "Two or more of the owner's businesses have a home office by actual expenses; one Form 8829 covers each home and line 36 is allocated among its businesses (irs-8829-inst-2025::sec::line-36::b01), and no fact says which offices share a home.";

export const DISASTER_CASUALTY_GAP =
  "The home's casualty loss is from a federally declared disaster: line 9 takes the loss a worksheet version of Form 4684 allows as a personal expense (irs-8829-inst-2025::sec::lines-9-10-and-11::b01, b02), which the engine does not figure.";

export type HomeExpenseLine = keyof HomeExpenses;

/* Why one business's Form 8829 cannot stand alone: another of the owner's businesses has one too. */
export function sharedHomeGap(
  business: BusinessFactValue,
  onReturn: readonly BusinessFactValue[],
): string | undefined {
  if (!business.homeOfficeActual) return undefined;
  const owner = business.owner ?? "taxpayer";
  const others = onReturn.filter(
    (other) =>
      other !== business && other.homeOfficeActual && (other.owner ?? "taxpayer") === owner,
  );
  return others.length > 0 ? SHARED_HOME_GAP : undefined;
}

/* Why the engine does not figure line 36, or undefined when it does or still waits. */
export function homeOfficeActualGap(office: HomeOfficeAnswers): string | undefined {
  if (office.allGrossIncomeFromHome === false) return PART_OF_INCOME_GAP;
  if (office.daycare?.someAreaUsedExclusively) return SPECIAL_DAYCARE_GAP;
  if (office.deductionChoiceHold?.kind === "gap") return office.deductionChoiceHold.reason;
  if (office.casualty?.federallyDeclaredDisaster && casualtyAmount(office) > 0)
    return DISASTER_CASUALTY_GAP;
  if (office.ownsHome && office.homeDepreciation) return depreciationGap(office.homeDepreciation);
  return undefined;
}

/*
 * The answers line 36 needs and the fact does not give yet. For an owned home,
 * homeDepreciation === null explicitly leaves Part III blank (no depreciation
 * claimed); undefined waits for the Part III answer.
 */
export function homeOfficeActualOpen(office: HomeOfficeAnswers): boolean {
  const ownerOpen =
    office.ownsHome === true &&
    (office.mortgageInterest === undefined ||
      office.realEstateTaxes === undefined ||
      office.homeDepreciation === undefined);
  const casualtyOpen =
    casualtyAmount(office) > 0 && office.casualty?.federallyDeclaredDisaster === undefined;
  const carryoverOpen =
    (office.casualtyAndDepreciationCarryover ?? 0) > 0 && office.casualtyCarryover === undefined;
  return (
    office.ownsHome === undefined ||
    office.allGrossIncomeFromHome === undefined ||
    ownerOpen ||
    casualtyOpen ||
    carryoverOpen
  );
}

/* The open answers, or the return's deduction choice the home's amounts wait on. */
export function homeOfficeActualWaits(office: HomeOfficeAnswers): boolean {
  return homeOfficeActualOpen(office) || office.deductionChoiceHold?.kind === "waits";
}

/* The casualty loss stated for the home, both columns. */
export function casualtyAmount(office: HomeOfficeAnswers): number {
  return sum(office.casualty?.direct, office.casualty?.indirect);
}

/* The amounts of lines 7–31 that the arithmetic of Part II starts from; a blank line is undefined. */
export interface Form8829LineInputs {
  /* Line 7 as a ratio (0.1108). */
  line7: number;
  line8: number;
  line9a?: number;
  line9b?: number;
  line10b?: number;
  line11a?: number;
  line11b?: number;
  line16b?: number;
  line17a?: number;
  line17b?: number;
  direct?: HomeExpenses;
  indirect?: HomeExpenses;
  line25?: number;
  line29?: number;
  line30?: number;
  line31?: number;
  /* The excess casualty losses in line 31 (casualtyCarryover). */
  line31Casualty?: number;
}

export interface Form8829Figures {
  line7: number;
  line8: number;
  line9a: number | undefined;
  line9b: number | undefined;
  line10b: number | undefined;
  line11a: number | undefined;
  line11b: number | undefined;
  line12a: number | undefined;
  line12b: number | undefined;
  line13: number | undefined;
  line14: number | undefined;
  line15: number;
  line16b: number | undefined;
  line17a: number | undefined;
  line17b: number | undefined;
  /* Line 23 column (a) and column (b), blank when no expense is given. */
  line23a: number | undefined;
  line23b: number | undefined;
  line24: number | undefined;
  line25: number | undefined;
  line26: number;
  line27: number;
  line28: number;
  line29: number | undefined;
  line30: number | undefined;
  line31: number | undefined;
  line32: number;
  line33: number;
  line34: number;
  line35: number | undefined;
  line36: number;
  line43: number;
  line44: number;
  /* Part III, for an owner. */
  partIII: PartIII | undefined;
}

const OPERATING_LINES: HomeExpenseLine[] = [
  "insurance",
  "rent",
  "repairsAndMaintenance",
  "utilities",
  "other",
];

/* Lines 18–22 of one column, each rounded. */
function operatingLines(expenses: HomeExpenses | undefined): Array<number | undefined> {
  return OPERATING_LINES.map((line) => roundDollars(expenses?.[line]));
}

/* Lines 9–15: the expenses deductible without a business use, and the limit they leave. */
function deductibleWithoutBusinessUse(lines: Form8829LineInputs) {
  const line12a = sumOrBlank(lines.line9a, lines.line11a);
  const line12b = sumOrBlank(lines.line9b, lines.line10b, lines.line11b);
  const line13 = line12b === undefined ? undefined : roundDollars(line12b * lines.line7);
  const line14 = sumOrBlank(line12a, line13);
  const line15 = atLeast(0, lines.line8 - (line14 ?? 0));
  return { line12a, line12b, line13, line14, line15 };
}

/* Lines 16–28: operating expenses up to the limit. */
function operatingExpenses(lines: Form8829LineInputs, line15: number) {
  const line23a = sumOrBlank(lines.line17a, ...operatingLines(lines.direct));
  const line23b = sumOrBlank(lines.line16b, lines.line17b, ...operatingLines(lines.indirect));
  const line24 = line23b === undefined ? undefined : roundDollars(line23b * lines.line7);
  const line26 = sum(line23a, line24, lines.line25);
  const line27 = Math.min(line15, line26);
  return { line23a, line23b, line24, line26, line27, line28: line15 - line27 };
}

/*
 * Line 35: the casualty loss in line 14 (line 9 column (a), and line 9 column
 * (b) at the line 7 percentage) and in line 33. Line 33 takes the casualty
 * losses (this year's line 29 and the casualty part of the line 31 carryover)
 * before depreciation: Pub. 587 takes "depreciation of your home ... last"
 * (irs-pub-587-2025::sec::deduction-limit::b01).
 */
function casualtyPortion(lines: Form8829LineInputs, line33: number): number | undefined {
  const inLine14 = sum(
    lines.line9a,
    lines.line9b === undefined ? undefined : roundDollars(lines.line9b * lines.line7),
  );
  const inLine33 = Math.min(line33, sum(lines.line29, lines.line31Casualty));
  const line35 = inLine14 + inLine33;
  return line35 > 0 ? line35 : undefined;
}

/* Part II and Part IV from the line amounts (the form's arithmetic). */
export function figuresFromLines(lines: Form8829LineInputs): Omit<Form8829Figures, "partIII"> {
  const limit = deductibleWithoutBusinessUse(lines);
  const operating = operatingExpenses(lines, limit.line15);
  const line32 = sum(lines.line29, lines.line30, lines.line31);
  const line33 = Math.min(operating.line28, line32);
  const line34 = sum(limit.line14, operating.line27, line33);
  const line35 = casualtyPortion(lines, line33);
  return {
    line7: lines.line7,
    line8: lines.line8,
    line9a: lines.line9a,
    line9b: lines.line9b,
    line10b: lines.line10b,
    line11a: lines.line11a,
    line11b: lines.line11b,
    line16b: lines.line16b,
    line17a: lines.line17a,
    line17b: lines.line17b,
    line25: lines.line25,
    line29: lines.line29,
    line30: lines.line30,
    line31: lines.line31,
    ...limit,
    ...operating,
    line32,
    line33,
    line34,
    line35,
    line36: line34 - (line35 ?? 0),
    line43: atLeast(0, operating.line26 - operating.line27),
    line44: atLeast(0, line32 - line33),
  };
}

/* A stated amount, rounded, or blank when it is 0 or not stated. */
function amountOrBlank(value: number | undefined): number | undefined {
  const rounded = roundDollars(value);
  return rounded !== undefined && rounded > 0 ? rounded : undefined;
}

/*
 * Line 29 with the standard deduction and no disaster loss: the whole business
 * part of the casualty loss (irs-8829-inst-2025::sec::lines-9-10-and-11::b01),
 * the direct loss and the indirect loss at the line 7 percentage
 * (irs-8829-inst-2025::sec::line-29::b01).
 */
function line29(office: HomeOfficeAnswers, line7: number): number | undefined {
  if (casualtyAmount(office) <= 0) return undefined;
  const direct = office.casualty?.direct ?? 0;
  const indirect = office.casualty?.indirect ?? 0;
  return amountOrBlank(direct + indirect * line7);
}

/*
 * Part II for the cases homeOfficeActualGap leaves: all gross income from the
 * home, and, for an owner, the standard deduction (deductionChoice.ts). With the
 * standard deduction lines 9–11 are blank, and lines 16 and 17 take all the
 * mortgage interest and real estate taxes of the home
 * (irs-8829-inst-2025::sec::lines-9-10-and-11::b01, line-16::b01, line-17::b01).
 * tentativeProfit is line 8: Schedule C line 29, plus the gain of a Form 4797
 * sale of the home's business part, less the business's other Form 4797
 * losses (irs-8829-inst-2025::sec::part-ii::b01; the caller adds them with
 * federal/schedule-c/homeOfficeSales.ts grossIncomeLimit).
 */
export function form8829Figures(
  office: HomeOfficeAnswers,
  tentativeProfit: number,
): Form8829Figures {
  const line7 = businessUsePercentage(office) ?? 0;
  const owner = office.ownsHome === true;
  const depreciation =
    owner && office.homeDepreciation ? partIII(office.homeDepreciation, line7) : undefined;
  const lines: Form8829LineInputs = {
    line7,
    line8: tentativeProfit,
    line16b: owner ? amountOrBlank(office.mortgageInterest) : undefined,
    line17b: owner ? amountOrBlank(office.realEstateTaxes) : undefined,
    direct: office.direct,
    indirect: office.indirect,
    line25: roundDollars(office.operatingExpenseCarryover),
    line29: line29(office, line7),
    line30: depreciation?.line42,
    line31: roundDollars(office.casualtyAndDepreciationCarryover),
    line31Casualty: roundDollars(
      Math.min(office.casualtyCarryover ?? 0, office.casualtyAndDepreciationCarryover ?? 0),
    ),
  };
  return { ...figuresFromLines(lines), partIII: depreciation };
}
