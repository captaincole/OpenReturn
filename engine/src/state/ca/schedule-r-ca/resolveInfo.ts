import {
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  getCaApportioningBusinessFacts,
  makeBusinessFactKey,
  statedBusinessesOnReturn,
  type CaApportioningBusinessFactValue,
  type CaApportionmentQuestionnaire,
  type CaStatedAmountLine,
} from "../../../facts/index.js";
import { sum } from "../../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { files540NR, form540MustFile, MUST_FILE_540NR_KEY } from "../540nr/mustFile.js";
import type { ScheduleRCaBusiness, ScheduleRCaFilingInfo } from "./filingInfo.js";
import { scheduleRFigures } from "./lines.js";

const EXPLICIT_KEY = "decisions.scope.must_file_schedule_r_ca";
const FORM_540_KEY = "decisions.scope.must_file_ca_540";

const isAmount = (value: unknown) => typeof value === "number" && Number.isFinite(value);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/* The amounts the schedule needs: line 17, the formula, the sales; Part B also property and payroll. */
function amountsComplete(value: unknown): value is CaApportioningBusinessFactValue {
  if (!isRecord(value) || !isAmount(value.businessIncome) || !isRecord(value.sales)) return false;
  if (typeof value.qualifiedBusinessActivity !== "boolean") return false;
  if (!value.qualifiedBusinessActivity) return true;
  return isRecord(value.property) && isRecord(value.payroll);
}

const stated = (text: unknown) => typeof text === "string" && text.trim() !== "";

/* An answer, and its explanation when the answer is the one the form asks to explain. */
const answered = (answer: unknown, explainWhen: boolean, explanation: unknown) =>
  typeof answer === "boolean" && (answer !== explainWhen || stated(explanation));

/* Schedule R-2: every question the form asks (line 5b only after a "Yes" on line 5a, ::line-5b::b01). */
type Question = keyof CaApportionmentQuestionnaire;

/* Lines 3, 4, 5a, 6, 7, 8 and 9: the answer, the answer that needs an explanation, and the explanation. */
const QUESTIONS: Array<[Question, boolean, Question]> = [
  ["usGovernmentSalesIncluded", false, "usGovernmentExplanation"],
  ["untaxedStateSalesIncluded", false, "untaxedStatesExplanation"],
  ["reasonableApproximationUsed", true, "approximationDescription"],
  ["itemsTreatedConsistently", false, "consistencyExplanation"],
  ["apportionmentMethodChanged", true, "methodChangeExplanation"],
  ["californiaDestinationSalesIncluded", false, "immuneSalesExplanation"],
  ["ultimateDestinationSalesIncluded", false, "ultimateDestinationExplanation"],
];

function questionnaireComplete(answers: CaApportionmentQuestionnaire | undefined): boolean {
  if (answers === undefined || !stated(answers.californiaActivities)) return false;
  const lineFiveB =
    answers.reasonableApproximationUsed !== true ||
    answered(answers.approximationMethodChanged, true, answers.newMethodDescription);
  return (
    lineFiveB &&
    QUESTIONS.every(([answer, explainWhen, explanation]) =>
      answered(answers[answer], explainWhen, answers[explanation]),
    )
  );
}

/*
 * The apportioning businesses of this return. A business tied to the
 * spouse's Schedule C on a return that is not joint belongs on the spouse's
 * return; one tied to no Schedule C fact waits (its key is missing).
 */
function businessesOfReturn(inputs: ResolverInputs) {
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const { businesses, spouseKeys } = statedBusinessesOnReturn(inputs.facts, joint);
  const rows: ScheduleRCaBusiness[] = [];
  const unknownKeys: string[] = [];
  for (const { key, value } of getCaApportioningBusinessFacts(inputs.facts)) {
    const id = isRecord(value) ? value.businessId : undefined;
    const scheduleC = typeof id === "string" ? makeBusinessFactKey(id) : undefined;
    if (scheduleC !== undefined && spouseKeys.includes(scheduleC)) continue;
    if (scheduleC !== undefined && !businesses.some((business) => business.key === scheduleC)) {
      unknownKeys.push(key);
    }
    rows.push({
      factKey: key,
      value,
      figures: amountsComplete(value) ? scheduleRFigures(value) : undefined,
      questionnaireComplete: isRecord(value) && questionnaireComplete(value.questionnaire),
    });
  }
  return { rows, unknownKeys, scheduleCKeys: businesses.map((business) => business.key) };
}

/*
 * DECISION (2026-11-29, by the author, schedule-r-ca-3): Schedule CA (540NR)
 * line 3 column E is checked against Schedule R only when it can hold nothing
 * else. The Schedule R instructions: "Nonresidents or part-year residents
 * should enter the amount from line 18b on Schedule CA (540NR), Part II,
 * Section B, line 3 or line 5, column E" (ca-100-sched-r-inst-2025::sec::b-individuals::b01).
 * Schedule CA (540NR): column E of line 3 is "the total amount of profits or
 * losses ... from all businesses sourced to California while a nonresident"
 * (ca-540nr-sched-ca-inst-2025::sec::line-3-business-income-or-loss-2::b01),
 * and for a part-year resident it adds the businesses "conducted while a
 * California resident". The return takes column E as stated (decided
 * 2026-11-26). So the check runs for a nonresident all year on line 3 when
 * every Schedule C of the return has a Schedule R: then the line is the total
 * of the lines 18b. Line 5 also holds rents, royalties and K-1s, so it is not checked.
 */
function columnECheck(
  inputs: ResolverInputs,
  rows: ScheduleRCaBusiness[],
  scheduleCKeys: string[],
): Partial<Record<CaStatedAmountLine, number>> | undefined {
  const nonresident =
    inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY) === CA_RESIDENCY.nonresident;
  if (!nonresident || !files540NR(inputs)) return undefined;
  const lineThree = rows.filter((row) => typeof row.value.businessId === "string");
  const covered = scheduleCKeys.every((key) =>
    lineThree.some((row) => makeBusinessFactKey(row.value.businessId as string) === key),
  );
  const amounts = lineThree.map((row) => row.figures?.apportioned);
  if (lineThree.length === 0 || !covered || amounts.includes(undefined)) return undefined;
  return { b3: sum(...amounts) };
}

/*
 * Who files: "This schedule is used by all taxpayers who are required to
 * apportion business income" (ca-100-sched-r-inst-2025::sec::general-information::b01);
 * for an individual, a nonresident or a resident eligible for the other state
 * tax credit with a trade or business conducted within and outside California
 * (::b-individuals::b01). The taxpayer states each such business; the
 * schedule files with the California return (Form 540 or Form 540NR).
 */
export function resolveScheduleRCaInfo(inputs: ResolverInputs): ScheduleRCaFilingInfo {
  const { rows, unknownKeys, scheduleCKeys } = businessesOfReturn(inputs);
  const californiaReturn = files540NR(inputs) || form540MustFile(inputs).value === true;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: EXPLICIT_KEY,
    fallbacks: [
      {
        rule: `fallback: ${rows.length} apportioning business(es) stated, and a California return files (${californiaReturn})`,
        value: rows.length > 0 && californiaReturn,
        triggeredByFactKeys: rows.map((row) => row.factKey),
        triggeredByDecisionKeys: [MUST_FILE_540NR_KEY, FORM_540_KEY],
      },
    ],
  });
  const incomplete = rows
    .filter((row) => row.figures === undefined || !row.questionnaireComplete)
    .map((row) => row.factKey);
  return {
    mustFile: { "schedule-r-ca": resolution },
    missingInputs: {
      "schedule-r-ca":
        resolution.value === true ? [...new Set([...incomplete, ...unknownKeys])] : [],
    },
    scheduleRCaBusinesses: rows,
    scheduleRCaColumnE:
      resolution.value === true ? columnECheck(inputs, rows, scheduleCKeys) : undefined,
  };
}
