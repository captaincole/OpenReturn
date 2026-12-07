import {
  CA_HOMELESS_HIRING_KEYS,
  getCaHomelessHiringPassThroughFacts,
  type CaHomelessHiringBusinessFactValue,
  type CaHomelessHiringIndividual,
  type CaHomelessHiringPassThroughFact,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type {
  Form3831FilingInfo,
  HomelessHiringBusiness,
  HomelessHiringPassThroughRow,
} from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3831";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const DATE_PART_LENGTHS = [4, 2, 2] as const;
const MONTHS_IN_YEAR = 12;
const MAX_DAY = 31;

/* A YYYY-MM-DD calendar date, checked part by part. */
function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = value.split("-");
  if (parts.length !== DATE_PART_LENGTHS.length) return false;
  if (parts.some((part, index) => part.length !== DATE_PART_LENGTHS[index])) return false;
  const [year, month, day] = parts.map(Number) as [number, number, number];
  if (![year, month, day].every(Number.isInteger)) return false;
  if (month < 1 || month > MONTHS_IN_YEAR || day < 1 || day > MAX_DAY) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

const optionalBoolean = (value: unknown): { ok: true; value?: boolean } | { ok: false } =>
  value === undefined
    ? { ok: true, value: undefined }
    : typeof value === "boolean"
      ? { ok: true, value }
      : { ok: false };

const optionalFinite = (value: unknown): { ok: true; value?: number } | { ok: false } => {
  if (value === undefined) return { ok: true, value: undefined };
  const parsed = finite(value);
  return parsed === undefined ? { ok: false } : { ok: true, value: parsed };
};

/* A Worksheet 1 row with a name, the hours and the reservation answer, else undefined. */
function individualOf(raw: unknown): CaHomelessHiringIndividual | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaHomelessHiringIndividual>;
  const name = filled(value.name);
  const hours = finite(value.hoursWorked);
  if (name === undefined || hours === undefined) return undefined;
  if (typeof value.tentativeCreditReservation !== "boolean") return undefined;
  const hourlyWage = optionalFinite(value.hourlyWage);
  const uicWithholding = optionalBoolean(value.wagesSubjectToUicWithholding);
  const hasCert = optionalBoolean(value.hasHhtcCertificate);
  const certifiedHours = optionalFinite(value.hoursWorkedWhileCertified);
  if (!hourlyWage.ok || !uicWithholding.ok || !hasCert.ok || !certifiedHours.ok) return undefined;
  if (value.certificateIssuedDate !== undefined && !isIsoDate(value.certificateIssuedDate)) {
    return undefined;
  }
  return {
    name,
    hoursWorked: hours,
    tentativeCreditReservation: value.tentativeCreditReservation,
    ...(hourlyWage.value !== undefined ? { hourlyWage: hourlyWage.value } : {}),
    ...(uicWithholding.value !== undefined
      ? { wagesSubjectToUicWithholding: uicWithholding.value }
      : {}),
    ...(hasCert.value !== undefined ? { hasHhtcCertificate: hasCert.value } : {}),
    ...(value.certificateIssuedDate !== undefined
      ? { certificateIssuedDate: value.certificateIssuedDate }
      : {}),
    ...(certifiedHours.value !== undefined
      ? { hoursWorkedWhileCertified: certifiedHours.value }
      : {}),
  };
}

/* The business with every answer stated, else undefined (it waits). */
function businessOf(raw: unknown): HomelessHiringBusiness | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaHomelessHiringBusinessFactValue>;
  const ownerOk = value.owner === "taxpayer" || value.owner === "spouse";
  const deductedOk =
    value.wagesDeductedOn === "schedule_c" || value.wagesDeductedOn === "schedule_f";
  if (!ownerOk || !deductedOk || !Array.isArray(value.eligibleIndividuals)) return undefined;
  const minWage = optionalBoolean(value.paysAtLeast120PercentMinimumWage);
  const uicWithholding = optionalBoolean(value.wagesSubjectToUicWithholding);
  if (!minWage.ok || !uicWithholding.ok) return undefined;
  const individuals = value.eligibleIndividuals.map(individualOf);
  if (individuals.some((each) => each === undefined)) return undefined;
  return {
    owner: value.owner as HomelessHiringBusiness["owner"],
    wagesDeductedOn: value.wagesDeductedOn as HomelessHiringBusiness["wagesDeductedOn"],
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
    ...(minWage.value !== undefined ? { paysAtLeast120PercentMinimumWage: minWage.value } : {}),
    ...(uicWithholding.value !== undefined
      ? { wagesSubjectToUicWithholding: uicWithholding.value }
      : {}),
    eligibleIndividuals: individuals as CaHomelessHiringIndividual[],
  };
}

function rowOf(fact: CaHomelessHiringPassThroughFact): HomelessHiringPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaHomelessHiringPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    entitySosFileNumber: filled(value.entitySosFileNumber),
    credit: finite(value.credit),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
    fromPassiveActivity: value.fromPassiveActivity === true,
  };
}

const complete = (row: HomelessHiringPassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaHomelessHiringPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

const businessStatedOf = (inputs: ResolverInputs) =>
  inputs.factByKey.get(CA_HOMELESS_HIRING_KEYS.business) !== undefined;

/*
 * The fact keys that put a credit on the return: the business that employs
 * the eligible individuals, a pass-through credit row, or a 2024 carryover
 * above 0. Schedule P (540) reads them: a Section A2 credit attaches it.
 */
export function homelessHiringCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_HOMELESS_HIRING_KEYS.carryover) ?? 0) > 0;
  return [
    ...(businessStatedOf(inputs) ? [CA_HOMELESS_HIRING_KEYS.business] : []),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_HOMELESS_HIRING_KEYS.carryover] : []),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 244 offsets tax in Section A2 (::credit-table::b01).
 */
export function homelessHiringSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = homelessHiringCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} Homeless Hiring Tax Credit input(s) (FTB 3831, Section A2)`,
    value:
      files540 &&
      keys.length > 0 &&
      resolve3831Info(inputs).mustFile?.["form-3831"]?.value === true,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_KEY],
  };
}

/*
 * Who files: "a qualified taxpayer that hires an eligible individual and
 * receives a tentative credit reservation for that eligible individual", and
 * the taxpayer who claims "pass-through HHTC received from an S corporation,
 * estate, trust, partnership, or limited liability company"
 * (ca-3831-form-2025::sec::a-purpose::b01); a taxpayer with a carryover from
 * 2024 (line 3, ::line-3::b01). "Attach to your California tax return" (the
 * form). A business stated with no reservation still files: Question A
 * answers "No" and the form stops. The explicit decision still wins.
 */
export function resolve3831Info(inputs: ResolverInputs): Form3831FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = homelessHiringCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} Homeless Hiring Tax Credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3831": resolution }, missingInputs: { "form-3831": [] } };
  }
  const businessStated = businessStatedOf(inputs);
  const business = businessOf(inputs.factByKey.get(CA_HOMELESS_HIRING_KEYS.business));
  const rows = passThroughRowsOf(inputs);
  const carryover = num(inputs, CA_HOMELESS_HIRING_KEYS.carryover);
  return {
    mustFile: { "form-3831": resolution },
    /* The business while an answer in it waits, each row while one waits, line 3 always. */
    missingInputs: {
      "form-3831": [
        ...(businessStated && business === undefined ? [CA_HOMELESS_HIRING_KEYS.business] : []),
        ...rows.filter((row) => !complete(row)).map((row) => row.factKey),
        ...(carryover === undefined ? [CA_HOMELESS_HIRING_KEYS.carryover] : []),
      ],
    },
    form3831: {
      businessStated,
      business,
      passThroughRows: rows,
      carryover: carryover === undefined ? undefined : Math.max(0, carryover),
    },
  };
}
