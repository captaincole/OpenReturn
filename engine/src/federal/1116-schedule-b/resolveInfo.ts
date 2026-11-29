import {
  FOREIGN_TAX_CARRYOVER_KEYS,
  PRIOR_YEAR_KEYS,
  getForeignTaxCarryback,
  getForeignTaxCarryoverByYear,
  type ForeignTaxCarryoverCategory,
} from "../../facts/index.js";
import { missingInputs, num, resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { isGap } from "../1116/lines.js";
import { resolve1116Info } from "../1116/resolveInfo.js";
import type { Form1116ScheduleBFilingInfo, ScheduleBCategoryInfo } from "./filingInfo.js";
import { noPriorYearCarryover, priorYearLines } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_1116_schedule_b";

const STATED_CARRYOVER_KEY = {
  passive: PRIOR_YEAR_KEYS.foreignTaxCarryoverPassive,
  general: PRIOR_YEAR_KEYS.foreignTaxCarryoverGeneral,
} as const;

const NOT_WELL_FORMED =
  "The foreign tax carryover by year is not well formed: each year must be 2015 to 2024, each carryover at least 0, each adjustment a number, and each other adjustment must have a description.";

/*
 * One Schedule B. With no per-year answer, the copy files only by the
 * explicit decision: a stated one-amount carryover of 0 means every year is 0,
 * else the per-year answer waits.
 */
function categoryInfo(
  inputs: ResolverInputs,
  category: ForeignTaxCarryoverCategory,
): ScheduleBCategoryInfo {
  const carryback = getForeignTaxCarryback(inputs.facts, category);
  const answer = getForeignTaxCarryoverByYear(inputs.facts, category);
  if (answer === undefined) {
    const stated = num(inputs, STATED_CARRYOVER_KEY[category]);
    return { category, priorYear: stated === 0 ? noPriorYearCarryover() : undefined, carryback };
  }
  if (answer === null) {
    return { category, priorYear: undefined, priorYearGap: NOT_WELL_FORMED, carryback };
  }
  const lines = priorYearLines(answer);
  return isGap(lines)
    ? { category, priorYear: undefined, priorYearGap: lines.reason, carryback }
    : { category, priorYear: lines, carryback };
}

/* The answers each copy reads: the carryback, and the per-year answer while lines 1 to 3 wait. */
function requiredAnswers(copies: ScheduleBCategoryInfo[]): string[] {
  const required: Record<string, unknown> = {};
  for (const copy of copies) {
    required[FOREIGN_TAX_CARRYOVER_KEYS.carryback[copy.category]] = copy.carryback;
    if (copy.priorYearGap === undefined) {
      required[FOREIGN_TAX_CARRYOVER_KEYS.byYear[copy.category]] = copy.priorYear;
    }
  }
  return missingInputs(required);
}

/*
 * Who files (irs-1116-schb-inst-2025::sec::who-must-file::b01): each separate
 * category of a filed Form 1116 with a foreign tax carryover from the prior
 * year, one generated this year, or both. The engine files it for each
 * category of a filed Form 1116 with a per-year answer (the stated carryover
 * by year); the explicit decision files it for every category of the filed
 * Form 1116, or for none. A category with only the one stated carryover, or
 * with only a carryover generated this year, files no Schedule B unless the
 * decision says so (QUESTIONS.md 1): line 10 stays the stated amount.
 * Section 951A income files none (specific-instructions::b01); the engine
 * figures only the passive and general categories.
 */
export function resolve1116ScheduleBInfo(inputs: ResolverInputs): Form1116ScheduleBFilingInfo {
  const form1116Categories = (resolve1116Info(inputs).foreignTax?.categories ?? []).map(
    (each) => each.category,
  );
  const answered = form1116Categories.filter(
    (category) => getForeignTaxCarryoverByYear(inputs.facts, category) !== undefined,
  );
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: Form 1116 files ${form1116Categories.length} categor(ies); ${answered.length} with a foreign tax carryover by year`,
        value: answered.length > 0,
        triggeredByFactKeys: answered.map(
          (category) => FOREIGN_TAX_CARRYOVER_KEYS.byYear[category],
        ),
      },
    ],
  });
  const explicit = inputs.decisionByKey.get(MUST_FILE_KEY) === true;
  const filing = mustFile.value !== true ? [] : explicit ? form1116Categories : answered;
  const copies = filing.map((category) => categoryInfo(inputs, category));
  return {
    mustFile: { "form-1116-schedule-b": mustFile },
    missingInputs: { "form-1116-schedule-b": requiredAnswers(copies) },
    form1116ScheduleB: { copies },
  };
}
