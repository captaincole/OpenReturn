import {
  FORM_1118_FILER_KEY,
  getForm1118CategoryFacts,
  getForm1118FilerFact,
  getForm1118ScheduleIFacts,
  type Form1118CategoryValue,
  type Form1118FilerValue,
  type Form1118ScheduleIFact,
  type Form1118ScheduleIRow,
} from "../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../resolverInputs.js";
import { isCategoryComplete } from "../1118/resolveInfo.js";
import { scheduleICopy, type ScheduleICopy } from "./figures.js";
import type { Form1118ScheduleIFilingInfo } from "./filingInfo.js";

const FORM = "form-1118-schedule-i";
const MUST_FILE_KEY = "decisions.scope.must_file_1118_schedule_i";
const FORM_1118_MUST_FILE_KEY = "decisions.scope.must_file_1118";
/* With no Schedule I stated, the pending answer names the kind of fact (corporate_ftc.schedule_i.<slug>) Cade records. */
const ANY_SCHEDULE_KEY = "corporate_ftc.schedule_i";

const isText = (value: unknown) => typeof value === "string" && value.trim() !== "";

/* The header reads only the name and number of the Form 1118 filer. */
const hasHeader = (filer: Form1118FilerValue | undefined): filer is Form1118FilerValue =>
  filer !== undefined && isText(filer.name) && isText(filer.identifyingNumber);

/* A line names its country, or is the one line of section 863(b) income (irs-1118-schi-form-2025::sec::part-i::b01). */
const isRowComplete = (row: Form1118ScheduleIRow) =>
  row !== null && typeof row === "object" && (row.section863b === true || isText(row.country));

export const isScheduleComplete = (schedule: Form1118ScheduleIFact) =>
  Array.isArray(schedule.value?.rows) && schedule.value.rows.every(isRowComplete);

interface Attached {
  schedule: Form1118ScheduleIFact;
  category: Form1118CategoryValue | undefined;
}

/* The answers the schedule waits for: the filer's name and number, each category, each schedule. */
function waitingKeys(filer: Form1118FilerValue | undefined, attached: Attached[]): string[] {
  return [
    ...(attached.length === 0 ? [ANY_SCHEDULE_KEY] : []),
    ...(hasHeader(filer) ? [] : [FORM_1118_FILER_KEY]),
    ...attached
      .filter(({ category }) => category === undefined || !isCategoryComplete(category))
      .map(({ schedule }) => schedule.categoryKey),
    ...attached
      .filter(({ schedule }) => !isScheduleComplete(schedule))
      .map(({ schedule }) => schedule.key),
  ];
}

/* Each Schedule I fact with the Form 1118 category it is attached to. */
function attachedOf(facts: ResolverInputs["facts"]): Attached[] {
  const categories = new Map(getForm1118CategoryFacts(facts).map((fact) => [fact.key, fact.value]));
  return getForm1118ScheduleIFacts(facts).map((schedule) => ({
    schedule,
    category: categories.get(schedule.categoryKey),
  }));
}

/* Every copy from the facts, or undefined while an answer is missing. */
export function scheduleICopiesOf(facts: ResolverInputs["facts"]): ScheduleICopy[] | undefined {
  const filer = getForm1118FilerFact(facts);
  const attached = attachedOf(facts);
  if (waitingKeys(filer, attached).length > 0 || !hasHeader(filer)) return undefined;
  return attached.map(({ schedule, category }) =>
    scheduleICopy(schedule, filer, category as Form1118CategoryValue),
  );
}

/*
 * Who files: "If the corporation claims a credit for any income taxes paid,
 * accrued, or deemed paid during the tax year on combined foreign oil and gas
 * income, the amount of such taxes eligible for credit may be reduced"
 * (irs-1118-schi-form-2025::sec::who-must-file::b01), and the schedule is
 * "Attach to Form 1118" (::face-header::b01). It files when Form 1118 files
 * (its decision, decisions.scope.must_file_1118) and a Schedule I fact is
 * stated for a category, or by its own decision, which wins either way. One
 * copy for each Schedule I fact (spec.ts). It sends nothing to Form 1040: its
 * two results go to Form 1118 (results.ts, QUESTIONS.md "Links to join").
 */
export function resolve1118ScheduleIInfo(inputs: ResolverInputs): Form1118ScheduleIFilingInfo {
  const schedules = getForm1118ScheduleIFacts(inputs.facts);
  const parentFiles = inputs.decisionByKey.get(FORM_1118_MUST_FILE_KEY) === true;
  const mustFile = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: "fallback: Form 1118 files and a Schedule I is stated for one of its categories",
        value: parentFiles && schedules.length > 0,
        triggeredByFactKeys: schedules.map((schedule) => schedule.key),
        triggeredByDecisionKeys: [FORM_1118_MUST_FILE_KEY],
      },
    ],
  });
  const filed = { mustFile: { [FORM]: mustFile } };
  if (mustFile.value !== true) return { ...filed, missingInputs: { [FORM]: [] } };
  const filer = getForm1118FilerFact(inputs.facts);
  const missingInputs = { [FORM]: waitingKeys(filer, attachedOf(inputs.facts)) };
  return { ...filed, missingInputs, form1118ScheduleI: scheduleICopiesOf(inputs.facts) };
}
