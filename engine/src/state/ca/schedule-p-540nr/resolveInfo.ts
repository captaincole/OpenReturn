import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_KEYS,
  CA_AMT_KEYS,
  CA_MILITARY_PAY_KEY,
  CA_RESIDENCY_DECISION_KEY,
  isCaAmtiExclusion,
  type CaAmtCaliforniaAdjustmentName,
} from "../../../facts/index.js";
import { resolveIsoSpread } from "../../../isoSpread.js";
import {
  filesByItsLinesFallback,
  missingInputs,
  num,
  resolveMustFile,
  type ResolverInputs,
} from "../../../resolverInputs.js";
import { asFullYearResident } from "../540nr/californiaForms.js";
import { files540NR } from "../540nr/mustFile.js";
import { amtiExclusion } from "../schedule-p/lines.js";
import { resolveSchedulePInfo } from "../schedule-p/resolveInfo.js";
import { hasNolCarryover } from "../schedule-p/statedInputs.js";
import type { ScheduleP540NRFilingInfo } from "./filingInfo.js";
import {
  amtiExclusionAnswer,
  hasServicememberDomiciledOutsideCa,
  militaryPayAnswer,
  royaltyInvestmentInterest,
  statesCaliforniaNol,
} from "./returnAnswers.js";

export const MUST_FILE_SCHEDULE_P_540NR_KEY = "decisions.scope.must_file_schedule_p_540nr";
const RESIDENT_KEY = "decisions.scope.must_file_schedule_p";

const CALIFORNIA_ADJUSTMENT_NAMES = Object.keys(
  CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS,
) as CaAmtCaliforniaAdjustmentName[];

/*
 * Schedule P (540) on the same answers, as a full-year resident would file
 * it. Its own decision is left out: on this return only the Form 540NR key
 * decides, and the resident's tests (facts) run as they are.
 */
function residentScheduleP(inputs: ResolverInputs) {
  const resident = asFullYearResident(inputs);
  const decisionByKey = new Map(resident.decisionByKey);
  decisionByKey.delete(RESIDENT_KEY);
  return resolveSchedulePInfo({ ...resident, decisionByKey });
}

/* The stated California parts of the Part I adjustments, by name; only those stated. */
function californiaParts(
  inputs: ResolverInputs,
): Partial<Record<CaAmtCaliforniaAdjustmentName, number>> {
  const stated = CALIFORNIA_ADJUSTMENT_NAMES.map((name) => [
    name,
    num(inputs, CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS[name]),
  ]);
  return Object.fromEntries(stated.filter(([, amount]) => amount !== undefined));
}

/* A Part I adjustment stated with an amount other than 0: Part I prints it (schedule-p/statedAdjustments.ts). */
const statesAdjustment = (inputs: ResolverInputs, name: CaAmtCaliforniaAdjustmentName) =>
  (num(inputs, CA_AMT_ADJUSTMENT_KEYS[name]) ?? 0) !== 0;

/* Part I line 17 holds an exclusion: the stated receipts are under the limit. */
function takesAmtiExclusion(inputs: ResolverInputs): boolean {
  const exclusion = inputs.factByKey.get(CA_AMT_KEYS.amtiExclusion);
  if (!isCaAmtiExclusion(exclusion)) return false;
  return (
    amtiExclusion(exclusion.aggregateGrossReceipts, exclusion.businessTaxableIncome) !== undefined
  );
}

/*
 * The California answers lines 27 to 31 read: each is asked only when its
 * Part I line gives it something to split. Line 15's months are the record's
 * (Form 540NR's resolver asks them). Line 29d's
 * ISO part is asked while Part I line 10 holds a spread (never sold in the
 * year); line 27's when Part I line 17 holds an exclusion; line 31's when the
 * return carries a regular NOL (Part I line 20's test, schedule-p/statedInputs.ts)
 * or states a California NOL in Schedule CA (540NR) column E (line 26).
 */
function californiaAnswersRequired(inputs: ResolverInputs): Record<string, unknown> {
  const iso = resolveIsoSpread(inputs);
  const keys = CA_AMT_CALIFORNIA_KEYS;
  const parts = CALIFORNIA_ADJUSTMENT_NAMES.filter((name) => statesAdjustment(inputs, name)).map(
    (name) => CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS[name],
  );
  return {
    ...(!iso.soldInYear && (iso.spread ?? 0) > 0
      ? { [keys.isoExerciseSpread]: num(inputs, keys.isoExerciseSpread) }
      : {}),
    ...Object.fromEntries(parts.map((key) => [key, num(inputs, key)])),
    ...(takesAmtiExclusion(inputs)
      ? { [keys.amtiExclusionBusinessIncome]: num(inputs, keys.amtiExclusionBusinessIncome) }
      : {}),
    ...(hasNolCarryover(inputs) || statesCaliforniaNol(inputs)
      ? { [keys.nolCarryover]: num(inputs, keys.nolCarryover) }
      : {}),
  };
}

/*
 * Who files: "Complete Schedule P (540NR) to see if AMT applies to you.
 * Attach it to your Form 540NR only if" there is AMT, more than two credits, a
 * credit of Section A1, A2 or C, lines 7 to 13 negative with AMT without
 * them, or Part I line 21 over Part II line 22 with an adjustment on line 4 or
 * 7 to 13l (ca-540nr-sched-p-inst-2025::sec::b-who-must-file::b01). The tests
 * that read the schedule's own lines are the spec's filesWhenItsLines
 * (whoFilesByLines.ts), and filesByItsLinesFallback files the form on the pass
 * that adds it. The tests of facts (a credit for prior year AMT, the prison
 * inmate labor credit, more than two credits, each Section A2 or C credit) are
 * Schedule P (540)'s, run on the same answers as a full-year resident's. The
 * explicit decision decides first.
 *
 * The answers are listed whether or not the form files yet: a form that does
 * not file asks nothing, and the lines that decide who files wait on them.
 * Lines 27 to 31 need the California answers above, Part I line 2 the
 * military pay of a servicemember domiciled outside California, and lines 17
 * and 19 the AMTI exclusion of an owner of a trade or business.
 */
export function resolveScheduleP540NRInfo(inputs: ResolverInputs): ScheduleP540NRFilingInfo {
  const resident = residentScheduleP(inputs);
  const residentResolution = resident.mustFile?.["schedule-p"];
  const filesNR = files540NR(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_SCHEDULE_P_540NR_KEY,
    fallbacks: [
      {
        rule: `fallback: Form 540NR files (${filesNR}) and Schedule P (540) would file on the same facts (${residentResolution?.derivation?.rule ?? "no"})`,
        value: filesNR && residentResolution?.value === true,
        triggeredByFactKeys: residentResolution?.derivation?.triggeredByFactKeys ?? [],
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_540nr",
          ...(residentResolution?.derivation?.triggeredByDecisionKeys ?? []),
        ],
      },
      filesByItsLinesFallback(inputs, "schedule-p-540nr"),
    ],
  });
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  const exclusion = amtiExclusionAnswer(inputs);
  return {
    mustFile: { "schedule-p-540nr": resolution },
    missingInputs: {
      "schedule-p-540nr": [
        ...(resident.missingInputs?.["schedule-p"] ?? []),
        ...missingInputs(californiaAnswersRequired(inputs)),
        ...missingInputs(militaryPayAnswer(inputs)),
        ...missingInputs(exclusion),
      ],
    },
    isoCaliforniaSpread: num(inputs, CA_AMT_CALIFORNIA_KEYS.isoExerciseSpread),
    caAmtCaliforniaParts: californiaParts(inputs),
    caAmtiExclusionCaliforniaIncome: num(
      inputs,
      CA_AMT_CALIFORNIA_KEYS.amtiExclusionBusinessIncome,
    ),
    caAmtNolCaliforniaCarryover: num(inputs, CA_AMT_CALIFORNIA_KEYS.nolCarryover),
    caResidency: typeof residency === "string" ? residency : undefined,
    caServicememberOutsideCa: hasServicememberDomiciledOutsideCa(inputs),
    caMilitaryPay: num(inputs, CA_MILITARY_PAY_KEY),
    caAmtiExclusionWaits: Object.values(exclusion).some((answer) => answer === undefined),
    royaltyInvestmentInterest: royaltyInvestmentInterest(inputs),
  };
}
