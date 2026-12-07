import {
  FORM_1118_FILER_KEY,
  FORM_1118_SCHEDULE_J_KEY,
  getForm1118CategoryFacts,
  getForm1118FilerFact,
  getForm1118ScheduleHFact,
  getForm1118ScheduleJFact,
  type Form1118ScheduleJValue,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import {
  hasScheduleJActivity,
  isCategoryComplete,
  isCreditElection,
  isFilerComplete,
} from "../1118/complete.js";
import { hasCurrentYearLoss, scheduleJFigures } from "./figures.js";
import type { Form1118ScheduleJFilingInfo } from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_1118_schedule_j";
const FORM_1118_MUST_FILE_KEY = "decisions.scope.must_file_1118";
/* With no category stated, the pending answer names the kind of fact Cade records (as Form 1118 does). */
const ANY_CATEGORY_KEY = "corporate_ftc.category";
const MAXIMUM_PERCENTAGE = 100;
const MINIMUM_ELECTED_PERCENTAGE = 50;

const isAmount = (value: unknown) =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

/* An elected percentage: "a greater portion" than 50%, at most all of it (irs-1118-schj-inst-2025::sec::line-7::b02, ::line-10::b02). */
const isElectedPercentage = (value: unknown) =>
  value === undefined ||
  (typeof value === "number" && value > MINIMUM_ELECTED_PERCENTAGE && value <= MAXIMUM_PERCENTAGE);

/* Every stated amount of the fact is a number of 0 or more, and every election is in range. */
export function isScheduleJComplete(answers: Form1118ScheduleJValue | undefined): boolean {
  if (answers === undefined || typeof answers !== "object") return false;
  const grids = [
    ...Object.values(answers.priorRecharacterizationBalances ?? {}),
    ...[answers.overallForeignLossAccounts, answers.overallDomesticLossAccounts].flatMap(
      (accounts) => Object.values(accounts ?? {}),
    ),
  ];
  const amountsValid = grids.every((row) => Object.values(row ?? {}).every(isAmount));
  return (
    amountsValid &&
    isElectedPercentage(answers.electedForeignLossRecapturePercentage) &&
    isElectedPercentage(answers.electedDomesticLossRecapture?.percentage)
  );
}

/*
 * Who files: "If the corporation has a current-year overall domestic loss or
 * recapture of an overall domestic loss account, or, in any of its separate
 * categories, a current-year separate limitation loss, an overall foreign
 * loss, recapture of an overall foreign loss, or current-year separate
 * limitation income in a category in which it has a beginning balance of
 * income that must be recharacterized, adjustments must be made"
 * (irs-1118-inst-2025::sec::line-7::b01). Schedule J goes with Form 1118
 * ("Attach to Form 1118", irs-1118-schj-face-2025::sec::face-header::b01), so
 * it files by its own decision, or when Form 1118 files by its decision and
 * the Schedule J fact is stated. The fact holds the balances and choices;
 * Part I line 1 comes from Form 1118 (QUESTIONS.md).
 */
export function resolve1118ScheduleJInfo(inputs: ResolverInputs): Form1118ScheduleJFilingInfo {
  const answers = getForm1118ScheduleJFact(inputs.facts);
  const explicit1118 = inputs.decisionByKey.get(FORM_1118_MUST_FILE_KEY);
  const decided1118 = explicit1118 === true;
  const scheduleJActivity = hasScheduleJActivity(answers);
  const withForm1118 = decided1118 || (explicit1118 !== false && scheduleJActivity);
  const filer = getForm1118FilerFact(inputs.facts);
  const categories = getForm1118CategoryFacts(inputs.facts);
  const scheduleH = getForm1118ScheduleHFact(inputs.facts);
  const electsCredit = isCreditElection(filer, decided1118);
  const form1118Ready =
    isFilerComplete(filer, electsCredit) &&
    categories.length > 0 &&
    categories.every((fact) => isCategoryComplete(fact.value));
  const currentYearLoss =
    withForm1118 &&
    answers === undefined &&
    form1118Ready &&
    hasCurrentYearLoss(filer, categories, scheduleH, electsCredit);
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "Form 1118 files and the Schedule J (Form 1118) fact is stated",
        value: withForm1118 && answers !== undefined,
        triggeredByFactKeys: [FORM_1118_SCHEDULE_J_KEY],
        triggeredByDecisionKeys: decided1118 ? [FORM_1118_MUST_FILE_KEY] : [],
      },
      {
        rule: "Form 1118 has a current-year separate limitation loss, overall foreign loss, or overall domestic loss",
        value: currentYearLoss,
        triggeredByFactKeys: currentYearLoss
          ? [FORM_1118_FILER_KEY, ...categories.map((fact) => fact.key)]
          : [],
        triggeredByDecisionKeys: decided1118 ? [FORM_1118_MUST_FILE_KEY] : [],
      },
    ],
  });
  const filed = { mustFile: { "form-1118-schedule-j": mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { "form-1118-schedule-j": [] } };
  const explicitScheduleJ = inputs.decisionByKey.get(MUST_FILE_KEY) === true;
  const effectiveAnswers = answers ?? (!explicitScheduleJ && currentYearLoss ? {} : undefined);
  const waiting = [
    ...(isFilerComplete(filer, electsCredit) ? [] : [FORM_1118_FILER_KEY]),
    ...(categories.length === 0 ? [ANY_CATEGORY_KEY] : []),
    ...categories.filter((fact) => !isCategoryComplete(fact.value)).map((fact) => fact.key),
    ...(isScheduleJComplete(effectiveAnswers) ? [] : [FORM_1118_SCHEDULE_J_KEY]),
  ];
  const missingInputs = { "form-1118-schedule-j": waiting };
  if (
    waiting.length > 0 ||
    !isFilerComplete(filer, electsCredit) ||
    effectiveAnswers === undefined
  ) {
    return { ...filed, missingInputs };
  }
  return {
    ...filed,
    missingInputs,
    form1118ScheduleJ: scheduleJFigures(
      filer,
      categories,
      scheduleH,
      effectiveAnswers,
      electsCredit,
    ),
  };
}
