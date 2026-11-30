import {
  getForm1118CategoryFacts,
  getForm1118FilerFact,
  getForm1118ScheduleKFacts,
  scheduleKFactKeyOfCategory,
  type Form1118CategoryFact,
  type Form1118FilerValue,
  type Form1118ScheduleKFact,
  type Form1118ScheduleKValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import type { CopyFigures } from "../1118/copy.js";
import { resolve1118Info } from "../1118/resolveInfo.js";
import { partIIReading, scheduleKCopy, type ScheduleKCopy } from "./figures.js";
import {
  SCHEDULE_K_MUST_FILE_KEY,
  canCarryOver,
  hasExcessForeignTaxes,
  isScheduleKComplete,
  statedCarryoverWithoutAnswers,
} from "./filing.js";
import type { Form1118ScheduleKFilingInfo } from "./filingInfo.js";

const FORM = "form-1118-schedule-k";
const MUST_FILE_KEY = SCHEDULE_K_MUST_FILE_KEY;
const FORM_1118_KEY = "decisions.scope.must_file_1118";

/* The categories that can carry over, have excess foreign taxes this year, and have no Schedule K answers yet. */
function excessWithoutAnswers(
  categories: readonly Form1118CategoryFact[],
  facts: readonly Form1118ScheduleKFact[],
  parentCopies: readonly CopyFigures[],
): Form1118CategoryFact[] {
  return categories
    .filter(canCarryOver)
    .filter((category) => !facts.some((fact) => fact.categoryKey === category.key))
    .filter((category) =>
      hasExcessForeignTaxes(parentCopies.find((copy) => copy.key === category.key)),
    );
}

/*
 * The categories that print a copy, in the order of Form 1118's copies, and
 * each one's stated answers. With the explicit decision, every category
 * that can carry over prints; with none, only a category with its answers.
 */
function copiesToPrint(
  categories: readonly Form1118CategoryFact[],
  facts: readonly Form1118ScheduleKFact[],
  decided: boolean,
): Array<{ category: Form1118CategoryFact; stated: Form1118ScheduleKValue }> {
  return categories.filter(canCarryOver).flatMap((category) => {
    const fact = facts.find((each) => each.categoryKey === category.key);
    if (fact === undefined && !decided) return [];
    return [{ category, stated: fact?.value ?? {} }];
  });
}

/*
 * Who files: "With respect to each separate category of income, any
 * corporation filing Form 1118 that has a foreign tax carryover in the prior
 * tax year, the current tax year, or both must file Schedule K (Form 1118)
 * for that separate category of income" (irs-1118-schk-inst-2025::sec::who-must-file::b01).
 * It files with Form 1118 when a category that can carry over has its
 * Schedule K answers (corporate_ftc.category.<slug>.schedule_k), or has
 * excess foreign taxes this year, or states a carryover from earlier years
 * on Form 1118 itself (in both cases it waits for those answers), or by its
 * own decision (filing.ts; QUESTIONS.md, item 1). One copy for each such
 * category (spec.ts). It sends nothing to Form 1040: Form 1118, Schedule B,
 * Part II, line 5 takes line 3, column (xiv) (links.ts).
 */
export function resolve1118ScheduleKInfo(inputs: ResolverInputs): Form1118ScheduleKFilingInfo {
  const facts = getForm1118ScheduleKFacts(inputs.facts);
  const categories = getForm1118CategoryFacts(inputs.facts);
  const parent =
    inputs.decisionByKey.get(FORM_1118_KEY) === true ? resolve1118Info(inputs) : undefined;
  const parentFiles = parent?.mustFile?.["form-1118"]?.value === true;
  const categoryOf = (fact: Form1118ScheduleKFact) =>
    categories.find((category) => category.key === fact.categoryKey);
  const counted = facts.filter((fact) => {
    const category = categoryOf(fact);
    return category === undefined || canCarryOver(category);
  });
  const excess = excessWithoutAnswers(categories, facts, parent?.form1118?.copies ?? []);
  const statedOnly = statedCarryoverWithoutAnswers(categories, facts);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "files with Form 1118 when a category that can carry over has its Schedule K answers, excess foreign taxes this year, or a carryover stated on Form 1118",
        value: parentFiles && (counted.length > 0 || excess.length > 0 || statedOnly.length > 0),
        triggeredByFactKeys: [
          ...counted.map((fact) => fact.key),
          ...excess.map((category) => category.key),
          ...statedOnly.map((category) => category.key),
        ],
        triggeredByDecisionKeys: [FORM_1118_KEY],
      },
    ],
  });
  const filed = { mustFile: { [FORM]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM]: [] } };
  const decided = inputs.decisionByKey.get(MUST_FILE_KEY) === true;
  const waiting = [
    ...(parentFiles ? [] : [FORM_1118_KEY]),
    ...(parent?.missingInputs?.["form-1118"] ?? []),
    ...counted.filter((fact) => categoryOf(fact) === undefined).map((fact) => fact.categoryKey),
    ...counted.filter((fact) => !isScheduleKComplete(fact.value)).map((fact) => fact.key),
    // With the decision, a category with no answers prints its current year alone; without it, the answers are asked.
    ...(decided ? [] : excess.map((category) => scheduleKFactKeyOfCategory(category.key))),
    // A carryover stated on Form 1118 needs its history either way: line 5 is line 3, column (xiv).
    ...statedOnly.map((category) => scheduleKFactKeyOfCategory(category.key)),
  ];
  const missingInputs = { [FORM]: [...new Set(waiting)] };
  const filer = getForm1118FilerFact(inputs.facts);
  if (waiting.length > 0 || filer === undefined) return { ...filed, missingInputs };
  const copies = allCopies(filer, categories, facts, decided, parent?.form1118?.copies ?? []);
  return { ...filed, missingInputs, form1118ScheduleK: { copies } };
}

/* Every copy, in the order of Form 1118's copies, each with its category's Part II. */
function allCopies(
  filer: Form1118FilerValue,
  categories: readonly Form1118CategoryFact[],
  facts: readonly Form1118ScheduleKFact[],
  decided: boolean,
  parentCopies: readonly CopyFigures[],
): ScheduleKCopy[] {
  const placeOf = (category: Form1118CategoryFact) =>
    parentCopies.findIndex((copy) => copy.key === category.key);
  const ordered = [...categories].sort((first, second) => placeOf(first) - placeOf(second));
  return copiesToPrint(ordered, facts, decided).map(({ category, stated }) =>
    scheduleKCopy(
      filer,
      category,
      stated,
      partIIReading(parentCopies.find((copy) => copy.key === category.key)),
    ),
  );
}
