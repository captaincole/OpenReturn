/*
 * Who files Schedule K (Form 1118), for one category, as pure functions on
 * the facts and on Form 1118's own copy. The schedule's resolver uses them,
 * and so does Form 1118, which takes its Part II line 5 from this schedule
 * (links.ts); neither resolver calls the other one for it.
 */

import {
  type Form1118CategoryFact,
  type Form1118CategoryValue,
  type Form1118ScheduleKFact,
  type Form1118ScheduleKValue,
  type Form1118ScheduleKYearAmount,
} from "../../facts/index.js";
import { roundDollars } from "../../money.js";
import type { CopyFigures } from "../1118/copy.js";
import { partIIReading } from "./figures.js";
import { PRIOR_YEAR_COLUMNS } from "./lines.js";

export const SCHEDULE_K_MUST_FILE_KEY = "decisions.scope.must_file_1118_schedule_k";
const MAX_PRECEDING_YEAR = PRIOR_YEAR_COLUMNS.length;

/*
 * "Do not complete Schedule K for section 951A category income because the
 * carryover provisions of section 904(c) do not apply to foreign taxes
 * assigned to section 951A category income" (irs-1118-schk-inst-2025::sec::specific-instructions::b01).
 * The RBT 951A code is section 951A category income resourced by a treaty
 * (QUESTIONS.md, item 2).
 */
const NO_CARRYOVER_CODES: ReadonlySet<Form1118CategoryValue["code"]> = new Set([
  "951A",
  "RBT 951A",
]);

export const canCarryOver = (category: Form1118CategoryFact) =>
  !NO_CARRYOVER_CODES.has(category.value.code);

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

/* A list of amounts by prior year: each year 1 to 10 at most once; a carryover is never below 0. */
function isYearList(list: unknown, nonNegative: boolean): boolean {
  if (list === undefined) return true;
  if (!Array.isArray(list)) return false;
  const years = (list as Form1118ScheduleKYearAmount[]).map((each) => each?.precedingYear);
  const validYears = years.every(
    (year) => Number.isInteger(year) && year >= 1 && year <= MAX_PRECEDING_YEAR,
  );
  const amounts = (list as Form1118ScheduleKYearAmount[]).map((each) => each?.amount);
  const validAmounts = amounts.every((amount) => isAmount(amount) && (!nonNegative || amount >= 0));
  return validYears && validAmounts && new Set(years).size === years.length;
}

export function isScheduleKComplete(value: Form1118ScheduleKValue | undefined): boolean {
  if (value === undefined || value === null || typeof value !== "object") return false;
  const others = value.otherAdjustments;
  const othersValid =
    others === undefined ||
    (Array.isArray(others) &&
      others.every(
        (each) =>
          typeof each?.description === "string" &&
          each.description.trim() !== "" &&
          isYearList(each.amounts ?? [], false),
      ));
  const optionalAmount = (amount: unknown) => amount === undefined || isAmount(amount);
  return (
    isYearList(value.priorCarryovers, true) &&
    isYearList(value.redeterminations, false) &&
    othersValid &&
    optionalAmount(value.carrybackAdjustment) &&
    optionalAmount(value.priorYearExcessLimitation) &&
    (value.priorYearExcessLimitation ?? 0) >= 0
  );
}

/*
 * Excess foreign taxes this year: "If the corporation's current year foreign
 * taxes available for credit ... exceed its foreign tax credit limitation
 * ..., the corporation has excess foreign taxes" (irs-1118-schk-inst-2025::sec::who-must-file::b01),
 * read as decisions 1118-schedule-k-1 and -2 read them. Such a category has
 * a carryover in the current tax year, so it files Schedule K. Form 1118's
 * line 5 is not part of the test, so the answer does not depend on it.
 */
export function hasExcessForeignTaxes(copy: CopyFigures | undefined): boolean {
  const reading = partIIReading(copy);
  if (reading === undefined || "gap" in reading) return false;
  return reading.currentYearTaxes > reading.creditLimitation;
}

/*
 * A carryover from earlier years stated on Form 1118 itself (Part II line 5,
 * `carryover`) for a category with no Schedule K answers. Such a category
 * "has a foreign tax carryover in the prior tax year", so it "must file
 * Schedule K (Form 1118) for that separate category of income"
 * (irs-1118-schk-inst-2025::sec::who-must-file::b01), and line 5 is "the
 * amount from Schedule K (Form 1118), line 3, column (xiv)"
 * (irs-1118-inst-2025::sec::line-5::b01): the schedule asks for its history.
 */
export function statedCarryoverWithoutAnswers(
  categories: readonly Form1118CategoryFact[],
  facts: readonly Form1118ScheduleKFact[],
): Form1118CategoryFact[] {
  return categories
    .filter(canCarryOver)
    .filter((category) => !facts.some((fact) => fact.categoryKey === category.key))
    .filter((category) => roundDollars(category.value.carryover ?? 0) > 0);
}
