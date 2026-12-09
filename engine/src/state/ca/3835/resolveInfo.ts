import {
  CA_HISTORIC_REHAB_KEYS,
  isIsoDate,
  type CaHistoricRehabAllocationFactValue,
  type CaHistoricRehabRecaptureFactValue,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form3835FilingInfo, HistoricRehabInputs } from "./filingInfo.js";
import { residenceCreditInRange } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3835";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const GENERATORS = ["taxpayer", "spouse", "pass_through_entity"];
const ID_TYPES = ["fein", "ca_corporation_number", "sos_file_number"];
const EVENTS = ["residence_not_principal", "disposition"];

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) => typeof value === "string" && value.trim() !== "";
const isFlag = (value: unknown) => typeof value === "boolean";

type Partial3835<T> = Partial<T> | undefined;

/* The entity's three answers, needed only for a pass-through credit. */
const entityComplete = (raw: Partial<CaHistoricRehabAllocationFactValue>) =>
  raw.generatedBy !== "pass_through_entity" ||
  (filled(raw.entityName) && ID_TYPES.includes(raw.entityIdType as string) && filled(raw.entityId));

/*
 * The allocation, or undefined while an answer it needs is missing. An
 * allocation of the taxpayer's own that is not a qualified residence also
 * answers whether the building is used in a business or rental. A qualified
 * residence credit "equal to or more than $5,000 but not exceeding $25,000"
 * (ca-3835-inst-2025::sec::important-information::b02) is the only one
 * allowed: a stated 2025 allocation outside it is asked again (QUESTIONS.md).
 */
function allocationOf(inputs: ResolverInputs): CaHistoricRehabAllocationFactValue | undefined {
  const raw = inputs.factByKey.get(
    CA_HISTORIC_REHAB_KEYS.allocation,
  ) as Partial3835<CaHistoricRehabAllocationFactValue>;
  if (raw === undefined || !filled(raw.confirmationNumber)) return undefined;
  if (!GENERATORS.includes(raw.generatedBy as string) || !entityComplete(raw)) return undefined;
  const credit = finite(raw.currentYearCredit);
  if (credit === undefined || !isFlag(raw.qualifiedResidence)) return undefined;
  const own = raw.generatedBy !== "pass_through_entity";
  if (own && raw.qualifiedResidence === false && !isFlag(raw.businessOrRentalUse)) return undefined;
  if (own && raw.qualifiedResidence && credit > 0) {
    if (!isFlag(raw.priorResidenceCreditInLastNineYears)) return undefined;
    if (!residenceCreditInRange(credit)) return undefined;
  }
  return { ...(raw as CaHistoricRehabAllocationFactValue), currentYearCredit: credit };
}

/* The recapture event, or undefined while an answer it needs is missing. */
function recaptureOf(raw: Partial<CaHistoricRehabRecaptureFactValue>) {
  if (!EVENTS.includes(raw.event as string) || finite(raw.creditAllowed) === undefined) {
    return undefined;
  }
  if (raw.event === "disposition" && !(isIsoDate(raw.placedInService) && isIsoDate(raw.eventDate)))
    return undefined;
  return raw as CaHistoricRehabRecaptureFactValue;
}

/*
 * The fact keys that put the credit on the return: an allocation, a
 * carryover above 0, or a recapture event. Schedule P (540) counts the credit
 * (creditCount.ts) with an allocation credit or a carryover above 0.
 */
export function historicRehabCreditFactKeys(inputs: ResolverInputs): string[] {
  const raw = inputs.factByKey.get(
    CA_HISTORIC_REHAB_KEYS.allocation,
  ) as Partial3835<CaHistoricRehabAllocationFactValue>;
  const current =
    raw !== undefined &&
    ((finite(raw.currentYearCredit) ?? 1) > 0 || raw.hasOtherConfirmationNumbers === true);
  const carried = (num(inputs, CA_HISTORIC_REHAB_KEYS.carryover) ?? 0) > 0;
  return [
    ...(current ? [CA_HISTORIC_REHAB_KEYS.allocation] : []),
    ...(carried ? [CA_HISTORIC_REHAB_KEYS.carryover] : []),
  ];
}

function triggerKeys(inputs: ResolverInputs): string[] {
  const keys = [CA_HISTORIC_REHAB_KEYS.allocation, CA_HISTORIC_REHAB_KEYS.recapture].filter((key) =>
    inputs.factByKey.has(key),
  );
  const carried = (num(inputs, CA_HISTORIC_REHAB_KEYS.carryover) ?? 0) > 0;
  return carried ? [...keys, CA_HISTORIC_REHAB_KEYS.carryover] : keys;
}

function inputsOf(inputs: ResolverInputs): HistoricRehabInputs {
  const raw = inputs.factByKey.get(
    CA_HISTORIC_REHAB_KEYS.recapture,
  ) as Partial3835<CaHistoricRehabRecaptureFactValue>;
  const recapture = raw === undefined ? undefined : recaptureOf(raw);
  return {
    allocation: allocationOf(inputs),
    carryover: finite(num(inputs, CA_HISTORIC_REHAB_KEYS.carryover)),
    recapture,
    recaptureWaits: raw !== undefined && recapture === undefined,
  };
}

const missingOf = (rehab: HistoricRehabInputs): string[] => [
  ...(rehab.allocation === undefined ? [CA_HISTORIC_REHAB_KEYS.allocation] : []),
  ...(rehab.carryover === undefined ? [CA_HISTORIC_REHAB_KEYS.carryover] : []),
  ...(rehab.recaptureWaits ? [CA_HISTORIC_REHAB_KEYS.recapture] : []),
];

/*
 * Who files: "Use form FTB 3835 to report the credit amount for the current
 * year, the amount to carryover to future years, and any amount recaptured.
 * Also, use this form to claim pass-through credits"
 * (ca-3835-inst-2025::sec::a-purpose::b01), attached to the California return
 * (the form's heading). The form files with a California return that has an
 * allocation, a carryover above 0 or a recapture event. Each needs the
 * allocation (the header names its confirmation number and the taxpayer that
 * generated it), so it is asked. The explicit decision still wins.
 */
export function resolve3835Info(inputs: ResolverInputs): Form3835FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = triggerKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} State Historic Rehabilitation Tax Credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3835": resolution }, missingInputs: { "form-3835": [] } };
  }
  const historicRehab = inputsOf(inputs);
  return {
    mustFile: { "form-3835": resolution },
    missingInputs: { "form-3835": missingOf(historicRehab) },
    historicRehab,
  };
}
