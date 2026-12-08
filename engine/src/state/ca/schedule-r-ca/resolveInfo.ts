import {
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  getCaApportioningBusinessFacts,
  makeBusinessFactKey,
  readCaResidencyFact,
  statedBusinessesOnReturn,
  type CaApportioningBusinessFactValue,
  type CaApportionmentQuestionnaire,
  type CaStatedAmountLine,
} from "../../../facts/index.js";
import { sum } from "../../../money.js";
import { filingStatusOf, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { files540NR, form540MustFile, MUST_FILE_540NR_KEY } from "../540nr/mustFile.js";
import { resolveScheduleSInfo } from "../schedule-s/resolveInfo.js";
import type {
  ScheduleRCaBusiness,
  ScheduleRCaColumnELine,
  ScheduleRCaFilingInfo,
} from "./filingInfo.js";
import { scheduleRFigures } from "./lines.js";

const EXPLICIT_KEY = "decisions.scope.must_file_schedule_r_ca";
const FORM_540_KEY = "decisions.scope.must_file_ca_540";
const SCHEDULE_S_KEY = "decisions.scope.must_file_schedule_s";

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

/* Schedule R-2: every question the form asks, including line 5b regardless of line 5a (::line-5b::b01). */
type Question = keyof CaApportionmentQuestionnaire;

/* Lines 3, 4, 5a, 5b, 6, 7, 8 and 9: the answer, the answer that needs an explanation, and the explanation. */
const QUESTIONS: Array<[Question, boolean, Question]> = [
  ["usGovernmentSalesIncluded", false, "usGovernmentExplanation"],
  ["untaxedStateSalesIncluded", false, "untaxedStatesExplanation"],
  ["reasonableApproximationUsed", true, "approximationDescription"],
  ["approximationMethodChanged", true, "newMethodDescription"],
  ["itemsTreatedConsistently", false, "consistencyExplanation"],
  ["apportionmentMethodChanged", true, "methodChangeExplanation"],
  ["californiaDestinationSalesIncluded", false, "immuneSalesExplanation"],
  ["ultimateDestinationSalesIncluded", false, "ultimateDestinationExplanation"],
];

function questionnaireComplete(answers: CaApportionmentQuestionnaire | undefined): boolean {
  if (answers === undefined || !stated(answers.californiaActivities)) return false;
  return QUESTIONS.every(([answer, explainWhen, explanation]) =>
    answered(answers[answer], explainWhen, answers[explanation]),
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
 * DECISION (2026-12-07, by the author, schedule-r-ca-3): Schedule R line 18b
 * feeds or guards Schedule CA (540NR) Part II, Section B, line 3 (businessId
 * set) or line 5 (businessId omitted), column E. The Schedule R instructions:
 * "Nonresidents or part-year residents should enter the amount from line 18b on
 * Schedule CA (540NR), Part II, Section B, line 3 or line 5, column E"
 * (ca-100-sched-r-inst-2025::sec::b-individuals::b01). Schedule CA (540NR)
 * line 3 column E is "the total amount of profits or losses ... from all
 * businesses sourced to California while a nonresident", and for a part-year
 * resident adds businesses "conducted while a California resident"
 * (ca-540nr-sched-ca-inst-2025::sec::line-3-business-income-or-loss-2::b01).
 * Any Schedule R line 18b gap or incomplete state propagates to its target line
 * (b3 or b5) regardless of residency or other businesses. For a full-year
 * nonresident on line 3 when every Schedule C on the return has a Schedule R,
 * line 18b transfers directly to column E (and reconciles against any stated
 * amount, emitting a gap naming both if they differ). When column E cannot be
 * verified solely from line 18b (a part-year resident, line 5 Schedule E, or a
 * mixed Schedule C return with another Schedule C lacking Schedule R), column E
 * emits a named gap naming line 18b rather than accepting an unverified amount.
 */
function isFullYearNonresident(inputs: ResolverInputs): boolean {
  if (inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY) !== CA_RESIDENCY.nonresident) {
    return false;
  }
  const joint = filingStatusOf(inputs) === "married_filing_jointly";
  const taxpayer = readCaResidencyFact(inputs.facts, "taxpayer")?.residency;
  const spouse = readCaResidencyFact(inputs.facts, "spouse")?.residency;
  return (
    (taxpayer === undefined || taxpayer === "nonresident") &&
    (!joint || spouse === undefined || spouse === "nonresident")
  );
}

function columnEEntry(
  line: "b3" | "b5",
  lineRows: ScheduleRCaBusiness[],
  hasFirstCopy: boolean,
  nonresident: boolean,
  covered: boolean,
  unknownKeys: readonly string[],
): ScheduleRCaColumnELine | undefined {
  if (lineRows.length === 0) return undefined;
  const gapRow = lineRows.find((row) => row.figures?.apportionment.kind === "gap");
  if (gapRow?.figures?.apportionment.kind === "gap") {
    return {
      kind: "gap",
      reason: `Schedule R (California) line 18b (${gapRow.factKey}): ${gapRow.figures.apportionment.reason}`,
      hasFirstCopy,
    };
  }
  if (lineRows.some((row) => row.figures === undefined || unknownKeys.includes(row.factKey))) {
    return { kind: "waits", hasFirstCopy };
  }
  const total = sum(...lineRows.map((row) => row.figures?.apportioned));
  if (line === "b5") {
    return {
      kind: "gap",
      reason: `Schedule R (California) line 18b apportions ${total} of Schedule E business income to California (ca-100-sched-r-inst-2025::sec::b-individuals::b01), but Schedule CA (540NR) line 5 column E also holds rents, royalties, and pass-through items, so column E cannot be verified against line 18b.`,
      hasFirstCopy,
    };
  }
  if (!nonresident) {
    return {
      kind: "gap",
      reason: `Schedule R (California) line 18b apportions ${total} of nonresident-period business income to California (ca-100-sched-r-inst-2025::sec::b-individuals::b01), but for a part-year resident Schedule CA (540NR) line 3 column E also includes income earned while a California resident, so column E cannot be verified against line 18b.`,
      hasFirstCopy,
    };
  }
  if (!covered) {
    return {
      kind: "gap",
      reason: `Schedule R (California) line 18b apportions ${total} of business income to California (ca-100-sched-r-inst-2025::sec::b-individuals::b01), but the return also has a Schedule C business without a Schedule R, so Schedule CA (540NR) line 3 column E cannot be verified against line 18b.`,
      hasFirstCopy,
    };
  }
  return { kind: "amount", value: total, hasFirstCopy };
}

function columnECheck(
  inputs: ResolverInputs,
  rows: ScheduleRCaBusiness[],
  scheduleCKeys: string[],
  unknownKeys: readonly string[],
): Partial<Record<CaStatedAmountLine, ScheduleRCaColumnELine>> | undefined {
  if (!files540NR(inputs) || rows.length === 0) return undefined;
  const firstCopyLine = typeof rows[0].value.businessId === "string" ? "b3" : "b5";
  const lineThree = rows.filter((row) => typeof row.value.businessId === "string");
  const lineFive = rows.filter((row) => typeof row.value.businessId !== "string");
  const nonresident = isFullYearNonresident(inputs);
  const covered =
    scheduleCKeys.length > 0 &&
    scheduleCKeys.every((key) =>
      lineThree.some((row) => makeBusinessFactKey(row.value.businessId as string) === key),
    );
  const b3 = columnEEntry(
    "b3",
    lineThree,
    firstCopyLine === "b3",
    nonresident,
    covered,
    unknownKeys,
  );
  const b5 = columnEEntry("b5", lineFive, firstCopyLine === "b5", nonresident, false, unknownKeys);
  const entries: Partial<Record<CaStatedAmountLine, ScheduleRCaColumnELine>> = {};
  if (b3 !== undefined) entries.b3 = b3;
  if (b5 !== undefined) entries.b5 = b5;
  return Object.keys(entries).length > 0 ? entries : undefined;
}

/*
 * Who files: "This schedule is used by all taxpayers who are required to
 * apportion business income" (ca-100-sched-r-inst-2025::sec::general-information::b01);
 * for an individual, a nonresident or a resident eligible for the other state
 * tax credit with a trade or business conducted within and outside California
 * (::b-individuals::b01; R&TC 18001(c)). The taxpayer states each such
 * business; the schedule files with Form 540NR, or with Form 540 when the
 * resident is eligible for the other state tax credit (Schedule S).
 */
export function resolveScheduleRCaInfo(inputs: ResolverInputs): ScheduleRCaFilingInfo {
  const { rows, unknownKeys, scheduleCKeys } = businessesOfReturn(inputs);
  const files540 = form540MustFile(inputs).value === true;
  const scheduleS = resolveScheduleSInfo(inputs).mustFile?.["schedule-s"];
  const residentEligibleForOstc = files540 && scheduleS?.value === true;
  const californiaReturn = files540NR(inputs) || residentEligibleForOstc;
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: EXPLICIT_KEY,
    fallbacks: [
      {
        rule: `fallback: ${rows.length} apportioning business(es) stated, and a qualifying California return files (${californiaReturn})`,
        value: rows.length > 0 && californiaReturn,
        triggeredByFactKeys: [
          ...rows.map((row) => row.factKey),
          ...(scheduleS?.derivation?.triggeredByFactKeys ?? []),
        ],
        triggeredByDecisionKeys: [MUST_FILE_540NR_KEY, FORM_540_KEY, SCHEDULE_S_KEY],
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
      resolution.value === true
        ? columnECheck(inputs, rows, scheduleCKeys, unknownKeys)
        : undefined,
  };
}
