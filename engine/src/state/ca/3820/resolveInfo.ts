import {
  CA_HIGH_ROAD_CANNABIS_KEYS,
  CA_HIGH_ROAD_CANNABIS_LICENSE_TYPES,
  getCaCannabisActivityFacts,
  getCaHighRoadCannabisCompensationFacts,
  getCaHighRoadCannabisPassThroughFacts,
  isIsoDate,
  type CaHighRoadCannabisBusinessFactValue,
  type CaHighRoadCannabisCompensationFactValue,
  type CaHighRoadCannabisFact,
  type CaHighRoadCannabisPassThroughFactValue,
} from "../../../facts/index.js";
import { atLeast } from "../../../money.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type {
  Form3820FilingInfo,
  HighRoadCompensationRow,
  HighRoadDeductedOn,
  HighRoadOwnForm,
  HighRoadPassThroughForm,
} from "./filingInfo.js";
import { creditYearOpen, TAX_YEAR, WEEKS_PER_YEAR } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3820";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

const amount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const yesNo = (value: unknown) => (typeof value === "boolean" ? value : undefined);
const yearOf = (isoDate: string) => Number(isoDate.slice(0, 4));
const MS_PER_DAY = 86_400_000;

function utcDayMs(isoDate: string): number {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  return Date.UTC(year, month - 1, day);
}

/* The calendar year of a period that lies inside one year; NaN for one that does not. */
function periodYearOf(raw: Partial<CaHighRoadCannabisCompensationFactValue>) {
  if (!isIsoDate(raw.periodStart) || !isIsoDate(raw.periodEnd)) return undefined;
  const start = yearOf(raw.periodStart);
  return start === yearOf(raw.periodEnd) && raw.periodStart <= raw.periodEnd ? start : Number.NaN;
}

/*
 * Period length in weeks using the 52-week full-year convention (so 1,820
 * hours over a 365-day year averages exactly 35 hours/week, matching General
 * Information H Example 4). Undefined when dates are missing or invalid.
 */
function periodWeeksOf(raw: Partial<CaHighRoadCannabisCompensationFactValue>): number | undefined {
  const year = periodYearOf(raw);
  if (year === undefined || Number.isNaN(year)) return undefined;
  const days = (utcDayMs(raw.periodEnd!) - utcDayMs(raw.periodStart!)) / MS_PER_DAY + 1;
  return Math.min(WEEKS_PER_YEAR, days / 7);
}

function compensationRowOf(
  fact: CaHighRoadCannabisFact<CaHighRoadCannabisCompensationFactValue>,
): HighRoadCompensationRow {
  const raw = fact.value ?? ({} as Partial<CaHighRoadCannabisCompensationFactValue>);
  const hours = amount(raw.hours);
  const wages = amount(raw.wages);
  const benefits = [raw.healthInsurance, raw.childcare, raw.retirement].map((value) =>
    value === undefined ? 0 : amount(value),
  );
  const periodYear = periodYearOf(raw);
  const periodWeeks = periodWeeksOf(raw);
  const complete =
    hours !== undefined &&
    hours > 0 &&
    wages !== undefined &&
    benefits.every((each) => each !== undefined);
  return {
    factKey: fact.key,
    employeeName: filled(raw.employeeName),
    periodYear,
    input: complete
      ? {
          hours,
          wages,
          healthInsurance: benefits[0] as number,
          childcare: benefits[1] as number,
          retirement: benefits[2] as number,
          periodWeeks,
          salariedFullTime: yesNo(raw.salariedFullTime),
          subjectToCaliforniaWithholding: yesNo(raw.subjectToCaliforniaWithholding),
        }
      : undefined,
  };
}

const rowComplete = (row: HighRoadCompensationRow) =>
  row.employeeName !== undefined && row.periodYear !== undefined && row.input !== undefined;

/* Schedule C for a business, Schedule F for a farm, from the FTB 4197 activity the fact names. */
function deductedOnOf(
  inputs: ResolverInputs,
  activityKey: unknown,
): HighRoadDeductedOn | undefined {
  const activity = getCaCannabisActivityFacts(inputs.facts).find(
    (each) => each.key === activityKey,
  );
  if (activity?.value?.businessKey !== undefined) return "schedule_c";
  if (activity?.value?.farmKey !== undefined) return "schedule_f";
  return undefined;
}

function businessOf(inputs: ResolverInputs) {
  const raw = inputs.factByKey.get(CA_HIGH_ROAD_CANNABIS_KEYS.business) as
    Partial<CaHighRoadCannabisBusinessFactValue> | undefined;
  return typeof raw === "object" && raw !== null ? raw : undefined;
}

/* The own form's Part I and lines 2 and 3; the rows and the carryover go in ownFormOf. */
function businessFields(inputs: ResolverInputs, raw: Partial<CaHighRoadCannabisBusinessFactValue>) {
  const obtainedTcr = yesNo(raw.obtainedTcr);
  const benefits = yesNo(raw.providesHealthAndRetirement);
  return {
    factKey: CA_HIGH_ROAD_CANNABIS_KEYS.business,
    licenseName: filled(raw.licenseName),
    licenseType: CA_HIGH_ROAD_CANNABIS_LICENSE_TYPES.find((type) => type === raw.licenseType),
    licenseNumber: filled(raw.licenseNumber),
    obtainedTcr,
    tcrConfirmationNumber: filled(raw.tcrConfirmationNumber),
    qualified:
      obtainedTcr === false || benefits === false
        ? false
        : obtainedTcr === undefined || benefits === undefined
          ? undefined
          : true,
    safety: amount(raw.safetyExpenditures),
    safetyIncludesCapitalized: raw.safetyIncludesCapitalized === true,
    safetyCapitalized: amount(raw.capitalizedSafetyExpenditures),
    workforce: amount(raw.workforceExpenditures),
    throughSmllc: raw.throughDisregardedSmllc === true,
    deductedOn: deductedOnOf(inputs, raw.activityKey),
  };
}

const businessComplete = (form: HighRoadOwnForm) =>
  form.licenseName !== undefined &&
  form.licenseType !== undefined &&
  form.licenseNumber !== undefined &&
  form.qualified !== undefined &&
  (form.obtainedTcr !== true || form.tcrConfirmationNumber !== undefined) &&
  form.safety !== undefined &&
  // The capitalized part is asked only when line 2 includes capitalized equipment.
  (form.safetyIncludesCapitalized !== true || form.safetyCapitalized !== undefined) &&
  form.workforce !== undefined &&
  form.deductedOn !== undefined;

/* The rows of the business's full-time employees, in the order recorded. */
const compensationRowsOf = (inputs: ResolverInputs) =>
  getCaHighRoadCannabisCompensationFacts(inputs.facts).map(compensationRowOf);

/*
 * The business's own form: with the business fact, or with only a carryover
 * above 0 from the 2024 form (line 8). Undefined when neither.
 */
function ownFormOf(inputs: ResolverInputs): HighRoadOwnForm | undefined {
  const raw = businessOf(inputs);
  const carryover = num(inputs, CA_HIGH_ROAD_CANNABIS_KEYS.carryover);
  const rows = compensationRowsOf(inputs);
  const carry = carryover === undefined ? undefined : atLeast(0, carryover);
  if (raw !== undefined) return { ...businessFields(inputs, raw), rows, carryover: carry };
  if ((carry ?? 0) > 0)
    return { rows: [], throughSmllc: false, qualified: false, carryover: carry };
  return undefined;
}

function passThroughFormOf(
  fact: CaHighRoadCannabisFact<CaHighRoadCannabisPassThroughFactValue>,
): HighRoadPassThroughForm {
  const raw = fact.value ?? ({} as Partial<CaHighRoadCannabisPassThroughFactValue>);
  return {
    factKey: fact.key,
    entityName: filled(raw.entityName),
    licenseNumber: filled(raw.licenseNumber),
    tcrConfirmationNumber: filled(raw.tcrConfirmationNumber),
    credit: amount(raw.credit),
    carryover: amount(raw.carryover),
    passive: raw.passiveActivity === true,
  };
}

const passThroughComplete = (form: HighRoadPassThroughForm) =>
  form.entityName !== undefined &&
  form.licenseNumber !== undefined &&
  form.tcrConfirmationNumber !== undefined &&
  form.credit !== undefined &&
  form.carryover !== undefined;

/* A K-1 form with a credit or a carryover above 0, or one not stated yet. */
const passThroughCounts = (form: HighRoadPassThroughForm) =>
  form.credit === undefined || form.carryover === undefined || form.credit + form.carryover > 0;

const passThroughFormsOf = (inputs: ResolverInputs) =>
  getCaHighRoadCannabisPassThroughFacts(inputs.facts)
    .map(passThroughFormOf)
    .filter(passThroughCounts);

/* An own form that earns or carries a credit: qualified (or not answered yet), or a carryover above 0. */
const ownFormCounts = (form: HighRoadOwnForm | undefined) =>
  form !== undefined && (form.qualified !== false || (form.carryover ?? 0) > 0);

/*
 * The fact keys that put the credit on the return. Schedule P (540) reads
 * them: code 246 offsets tax in Section A2, which attaches it.
 */
export function highRoadCreditFactKeys(inputs: ResolverInputs): string[] {
  if (!creditYearOpen(TAX_YEAR)) return [];
  const own = ownFormOf(inputs);
  return [
    ...(ownFormCounts(own)
      ? [
          own?.factKey ?? CA_HIGH_ROAD_CANNABIS_KEYS.carryover,
          ...(own?.rows ?? []).map((row) => row.factKey),
        ]
      : []),
    ...passThroughFormsOf(inputs).map((form) => form.factKey),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 246 offsets tax in Section A2 (::credit-table::b01).
 */
export function highRoadSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = highRoadCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} high-road cannabis credit input(s) (FTB 3820, Section A2)`,
    value: files540 && keys.length > 0,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY],
  };
}

/* Each answer the forms still need; line 8 of the own form always, as it can file with a carryover alone. */
function missingOf(
  inputs: ResolverInputs,
  own: HighRoadOwnForm | undefined,
  forms: HighRoadPassThroughForm[],
) {
  const ownMissing =
    own?.factKey === undefined
      ? []
      : [
          ...(businessComplete(own) ? [] : [own.factKey]),
          ...own.rows.filter((row) => !rowComplete(row)).map((row) => row.factKey),
        ];
  const carryover = num(inputs, CA_HIGH_ROAD_CANNABIS_KEYS.carryover);
  return [
    ...ownMissing,
    ...(carryover === undefined ? [CA_HIGH_ROAD_CANNABIS_KEYS.carryover] : []),
    ...forms.filter((form) => !passThroughComplete(form)).map((form) => form.factKey),
  ];
}

/*
 * The own form files when it earns or carries a credit. With no form at all
 * (the decision files it with no credit input), the own form prints with
 * what is known, so its answers are asked.
 */
function ownFormFiled(own: HighRoadOwnForm | undefined, forms: HighRoadPassThroughForm[]) {
  if (ownFormCounts(own)) return own;
  return forms.length === 0 ? (own ?? { rows: [], throughSmllc: false }) : undefined;
}

/*
 * Who files: "Qualified taxpayers that obtain a TCR use form FTB 3820 ... to
 * calculate and report HRCTC", and owners use it "to claim HRCTC received as
 * pass-through credit" (ca-3820-inst-2025::sec::a-purpose::b01); a carryover
 * from 2024 is line 8. The form attaches to the California return (the
 * form's heading), so it files with a California return that has one of
 * these. A business with no TCR, or without the benefits a qualified
 * taxpayer gives, does "not qualify for the credit" (the form, item D;
 * ::b-qualified-taxpayer::b01). The explicit decision still wins.
 */
export function resolve3820Info(inputs: ResolverInputs): Form3820FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = highRoadCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} high-road cannabis credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3820": resolution }, missingInputs: { "form-3820": [] } };
  }
  const forms = passThroughFormsOf(inputs);
  const ownForm = ownFormFiled(ownFormOf(inputs), forms);
  return {
    mustFile: { "form-3820": resolution },
    missingInputs: { "form-3820": missingOf(inputs, ownForm, forms) },
    highRoadOwn: ownForm,
    highRoadPassThrough: forms,
  };
}
