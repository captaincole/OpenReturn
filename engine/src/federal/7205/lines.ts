/*
 * Form 7205 arithmetic for one row (one building's property), tax years
 * beginning in 2025: the Worksheet for Form 7205, Line 1, Column (f), then
 * Part II. Pure functions on numbers; figures.ts reads the facts.
 */

import { atLeast, roundDollars, roundToPlaces, sum } from "../../money.js";

/* Per-square-foot amounts and decimals keep two places ("$1.03", "0.26"). */
export const PER_FOOT_PLACES = 2;

/*
 * Worksheet line 2a: "If the percentage is less than 25%, STOP; you cannot
 * claim the deduction for this building. If the percentage is 25% or greater,
 * enter the percentage as a decimal, rounded to two decimal places (for
 * example, 26.22% enter as '0.26')" (irs-7205-inst-2025::sec::part-iv-designer-allocation::b01).
 * Line 2b subtracts the same 0.25.
 */
export const MINIMUM_SAVINGS = 0.25;
const PERCENT = 100;

/* Line 2c: "Multiply line 2b by 2" (part-iv-designer-allocation::b01). */
export const BASE_RATE_PER_POINT = 2;
/* Line 2d: "Add 0.58 to line 2c" (part-iv-designer-allocation::b02). */
export const BASE_DOLLAR_VALUE = 0.58;
/* Line 3: "If the amount on line 2d is greater than $1.16, enter $1.16" (b02). */
export const BASE_MAXIMUM = 1.16;
/* Line 4b: "Multiply line 4a by 12" (b02). */
export const INCREASED_RATE_PER_POINT = 12;
/* Line 4c: "Add 2.90 to line 4b" (b02). */
export const INCREASED_DOLLAR_VALUE = 2.9;
/* Line 4d: "If the amount on line 4c is greater than $5.81, enter $5.81" (b02, b03). */
export const INCREASED_MAXIMUM = 5.81;

/*
 * Line 2 column (b): "Subtract line 2, column (a), from the maximum full
 * amount allowed (from the chart below) for the tax year": for tax years
 * beginning on or after January 1, 2025, $5.81 with line 1(d) checked and
 * $1.16 without (irs-7205-inst-2025::sec::part-ii-computation-of-energy::b01, ::b02).
 */
export const MAXIMUM_ALLOWED_INCREASED = 5.81;
export const MAXIMUM_ALLOWED_BASE = 1.16;

const perFoot = (value: number) => roundToPlaces(value, PER_FOOT_PLACES);

/* The Worksheet for Form 7205, Line 1, Column (f), one line each. Lines 4a to 4d only with column 1(d) checked. */
export interface Line1fWorksheet {
  line1: number;
  line2a: number;
  line2b: number;
  line2c: number;
  line2d: number;
  line3: number;
  line4a?: number;
  line4b?: number;
  line4c?: number;
  line4d?: number;
  /* Line 5, Form 7205 line 1 column (f). */
  line5: number;
}

/*
 * The worksheet (part-iv-designer-allocation::b01 to ::b03). Undefined when
 * the percentage is less than 25%: "STOP; you cannot claim the deduction for
 * this building".
 */
export function line1fWorksheet(percent: number, increased: boolean): Line1fWorksheet | undefined {
  const line2a = roundToPlaces(percent / PERCENT, PER_FOOT_PLACES);
  if (percent / PERCENT < MINIMUM_SAVINGS) return undefined;
  const line2b = perFoot(line2a - MINIMUM_SAVINGS);
  const line2c = perFoot(line2b * BASE_RATE_PER_POINT);
  const line2d = perFoot(BASE_DOLLAR_VALUE + line2c);
  const line3 = Math.min(line2d, BASE_MAXIMUM);
  const base = { line1: percent, line2a, line2b, line2c, line2d, line3 };
  if (!increased) return { ...base, line5: line3 };
  const line4b = perFoot(line2b * INCREASED_RATE_PER_POINT);
  const line4c = perFoot(INCREASED_DOLLAR_VALUE + line4b);
  const line4d = Math.min(line4c, INCREASED_MAXIMUM);
  return { ...base, line4a: line2b, line4b, line4c, line4d, line5: line4d };
}

/* What one row reads: the facts' numbers. */
export interface RowInputs {
  savingsPercent: number;
  increased: boolean;
  squareFootage: number;
  /* The worksheet for column 2(a), line 1: dollars claimed for the building in the prior 3 (4) years. */
  priorDeductions: number;
  cost: number;
  /* 100 when the taxpayer owns the whole building. */
  ownershipPercent: number;
  /* Column 2(j), a designer only. */
  designerAllocation?: number;
}

/* The row's columns: Part I (f) to (h), Part II (a) to (k). Undefined where the form skips the column. */
export interface RowFigures {
  worksheet: Line1fWorksheet;
  potentialPerFoot: number; // 1(f)
  squareFootage: number; // 1(g)
  potentialDeduction: number; // 1(h)
  priorPerFoot: number; // 2(a)
  maximumLessPrior: number; // 2(b)
  atLeastPotential: boolean; // 2(c)
  fromColumnH: number; // 2(d)
  lessThanPotential: boolean; // 2(e)
  remainingTimesFootage?: number; // 2(f)
  cost: number; // 2(g)
  greaterOfDOrF: number; // 2(h)
  lesserOfGOrH: number; // 2(i)
  designerAllocation?: number; // 2(j)
  deduction: number; // 2(k)
}

/*
 * Column 2(a): "Divide line 1 by line 2. Enter this amount on Form 7205, line
 * 2, column (a)" (part-ii-computation-of-energy::b01): the prior deductions
 * per square foot, kept to cents like the other per-foot columns (QUESTIONS.md).
 */
export const priorPerFootOf = (priorDeductions: number, squareFootage: number) =>
  perFoot(priorDeductions / squareFootage);

/*
 * Column 2(b): the maximum full amount allowed less 2(a). Never below 0:
 * "Once the limit is reached, no further section 179D deductions may be taken
 * for the building" (part-i-building-and-eep-information::b04; QUESTIONS.md).
 */
export const maximumLessPriorOf = (priorPerFoot: number, increased: boolean) =>
  perFoot(
    atLeast(0, (increased ? MAXIMUM_ALLOWED_INCREASED : MAXIMUM_ALLOWED_BASE) - priorPerFoot),
  );

/*
 * Column 2(h): "enter the greater of column (d) or column (f)", and a partial
 * owner enters "your allocated percentage, as defined in the ownership
 * agreement, multiplied by the greater of column (d) or column (f)"
 * (part-ii-computation-of-energy::b03, ::b04).
 */
export const greaterOfDOrFOf = (
  columnD: number,
  columnF: number | undefined,
  ownershipPercent: number,
) => roundDollars((Math.max(columnD, columnF ?? 0) * ownershipPercent) / PERCENT);

/*
 * One row, from the worksheet to column 2(k); undefined when the percentage
 * is under 25% (the row is not claimed). Column 1(h): "multiply column 1(f) by
 * column 1(g)". Columns 2(c) to 2(f): with 2(b) at least 1(f), 2(d) is 1(h)
 * and 2(e), 2(f) are skipped; otherwise "enter zero on line 2, column (d)"
 * and 2(f) is 2(b) times 1(g) (part-ii-computation-of-energy::b02). Column
 * 2(k): "designers, enter the lesser of column 2(i) or column 2(j); building
 * owners, enter the amount from column 2(i)" (irs-7205-face-2025::sec::face-part-ii::b01).
 */
export function rowFigures(inputs: RowInputs): RowFigures | undefined {
  const worksheet = line1fWorksheet(inputs.savingsPercent, inputs.increased);
  if (worksheet === undefined) return undefined;
  const potentialPerFoot = worksheet.line5;
  const potentialDeduction = roundDollars(potentialPerFoot * inputs.squareFootage);
  const priorPerFoot = priorPerFootOf(inputs.priorDeductions, inputs.squareFootage);
  const maximumLessPrior = maximumLessPriorOf(priorPerFoot, inputs.increased);
  const atLeastPotential = maximumLessPrior >= potentialPerFoot;
  const fromColumnH = atLeastPotential ? potentialDeduction : 0;
  const remainingTimesFootage = atLeastPotential
    ? undefined
    : roundDollars(maximumLessPrior * inputs.squareFootage);
  const cost = roundDollars(inputs.cost);
  const greaterOfDOrF = greaterOfDOrFOf(
    fromColumnH,
    remainingTimesFootage,
    inputs.ownershipPercent,
  );
  const lesserOfGOrH = Math.min(cost, greaterOfDOrF);
  const allocation = roundDollars(inputs.designerAllocation);
  return {
    worksheet,
    potentialPerFoot,
    squareFootage: inputs.squareFootage,
    potentialDeduction,
    priorPerFoot,
    maximumLessPrior,
    atLeastPotential,
    fromColumnH,
    lessThanPotential: !atLeastPotential,
    remainingTimesFootage,
    cost,
    greaterOfDOrF,
    lesserOfGOrH,
    designerAllocation: allocation,
    deduction: allocation === undefined ? lesserOfGOrH : Math.min(lesserOfGOrH, allocation),
  };
}

/* Line 3: "Add amounts from column 2(k)" (irs-7205-inst-2025::sec::line-3::b01). */
export const line3Of = (rows: ReadonlyArray<RowFigures>) =>
  sum(...rows.map((row) => row.deduction));
