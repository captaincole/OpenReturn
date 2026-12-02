import {
  CA_AMT_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_ADJUSTMENT_KEYS,
  CA_AMT_CALIFORNIA_KEYS,
  CA_AMT_KEYS,
  CA_RENTERS_CREDIT_KEY,
  CA_RENTERS_CREDIT_MONTHS_KEY,
  CA_RESIDENCY,
  CA_RESIDENCY_DECISION_KEY,
  isCaAmtiExclusion,
  type CaAmtCaliforniaAdjustmentName,
  type CaRentersCreditFactValue,
} from "../../../facts/index.js";
import { resolveIsoSpread } from "../../../isoSpread.js";
import {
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

/* A part-year resident whose record says rent was paid: question 11 needs the months. */
function asksRentalMonths(inputs: ResolverInputs): boolean {
  const record = inputs.factByKey.get(CA_RENTERS_CREDIT_KEY) as
    CaRentersCreditFactValue | undefined;
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  return residency !== CA_RESIDENCY.nonresident && record?.paidRentHalfYear === true;
}

/*
 * The California answers lines 27 to 31 and line 15 read: each is asked only
 * when its Part I line (or the record) gives it something to split. Line 29d's
 * ISO part is asked while Part I line 10 holds a spread (never sold in the
 * year); line 27's when Part I line 17 holds an exclusion; line 31's when the
 * return carries a regular NOL (Part I line 20's test, schedule-p/statedInputs.ts).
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
    ...(hasNolCarryover(inputs) ? { [keys.nolCarryover]: num(inputs, keys.nolCarryover) } : {}),
    ...(asksRentalMonths(inputs)
      ? { [CA_RENTERS_CREDIT_MONTHS_KEY]: num(inputs, CA_RENTERS_CREDIT_MONTHS_KEY) }
      : {}),
  };
}

/*
 * Who files: "Complete Schedule P (540NR) to see if AMT applies to you.
 * Attach it to your Form 540NR only if" there is AMT, more than two credits, a
 * credit of Section A1, A2 or C, or adjustments on Part I lines 4 or 7 to 13l
 * with AMTI over the exemption (ca-540nr-sched-p-inst-2025::sec::b-who-must-file::b01).
 * These are Schedule P (540)'s tests (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * so the schedule files when Form 540NR files and Schedule P (540) would file
 * for the same answers on a Form 540: an ISO exercise or itemized deductions
 * (line 45 then says whether AMT is owed), a credit for prior year AMT, a
 * Section A1 or A2 credit, more than two credits, or a stated Part I
 * adjustment (schedule-p/resolveInfo.ts). The explicit decision decides first.
 *
 * Lines 27 to 31 and Part III line 15 need the California answers above: a
 * missing answer while its Part I line holds an amount, never 0.
 */
export function resolveScheduleP540NRInfo(inputs: ResolverInputs): ScheduleP540NRFilingInfo {
  const resident = residentScheduleP(inputs);
  const residentResolution = resident.mustFile?.["schedule-p"];
  const filesNR = files540NR(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_SCHEDULE_P_540NR_KEY,
    fallbacks: [
      {
        rule: `fallback: Form 540NR files (${filesNR}) and Schedule P (540) would file on the same answers (${residentResolution?.derivation?.rule ?? "no"})`,
        value: filesNR && residentResolution?.value === true,
        triggeredByFactKeys: residentResolution?.derivation?.triggeredByFactKeys ?? [],
        triggeredByDecisionKeys: [
          "decisions.scope.must_file_540nr",
          ...(residentResolution?.derivation?.triggeredByDecisionKeys ?? []),
        ],
      },
    ],
  });
  const files = resolution.value === true;
  const residency = inputs.decisionByKey.get(CA_RESIDENCY_DECISION_KEY);
  return {
    mustFile: { "schedule-p-540nr": resolution },
    missingInputs: {
      "schedule-p-540nr": files
        ? [
            ...(resident.missingInputs?.["schedule-p"] ?? []),
            ...missingInputs(californiaAnswersRequired(inputs)),
          ]
        : [],
    },
    isoCaliforniaSpread: num(inputs, CA_AMT_CALIFORNIA_KEYS.isoExerciseSpread),
    caAmtCaliforniaParts: californiaParts(inputs),
    caAmtiExclusionCaliforniaIncome: num(
      inputs,
      CA_AMT_CALIFORNIA_KEYS.amtiExclusionBusinessIncome,
    ),
    caAmtNolCaliforniaCarryover: num(inputs, CA_AMT_CALIFORNIA_KEYS.nolCarryover),
    caResidency: typeof residency === "string" ? residency : undefined,
    caRentersCaliforniaMonths: num(inputs, CA_RENTERS_CREDIT_MONTHS_KEY),
  };
}
