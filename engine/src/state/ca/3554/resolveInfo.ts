import {
  CA_NEW_EMPLOYMENT_KEYS,
  getCaNewEmploymentPassThroughFacts,
  type CaNewEmploymentBusinessFactValue,
  type CaNewEmploymentEmployee,
  type CaNewEmploymentHeadCount,
  type CaNewEmploymentPassThroughFact,
  type CaNewEmploymentWagePeriod,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import { isSealCode, needsGrossReceiptsForExclusion } from "./creditLines.js";
import type {
  Form3554FilingInfo,
  NewEmploymentBusiness,
  NewEmploymentPassThroughRow,
} from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3554";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";

/* "YYYY-MM-DD". */
const DATE_LENGTH = 10;
/* Section A's base year: four digits. */
const YEAR_LENGTH = 4;

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;
const allFinite = (values: unknown): values is number[] =>
  Array.isArray(values) && values.every((each) => finite(each) !== undefined);
const isDate = (value: unknown): value is string =>
  typeof value === "string" && value.length === DATE_LENGTH && !Number.isNaN(Date.parse(value));

/* A Part I head count with every number stated, else undefined. */
function headCountOf(raw: unknown): CaNewEmploymentHeadCount | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaNewEmploymentHeadCount>;
  const fullYear = finite(value.fullYearEmployees);
  if (fullYear === undefined) return undefined;
  if (!allFinite(value.partYearHourlyHours) || !allFinite(value.partYearSalariedWeeks)) {
    return undefined;
  }
  return {
    fullYearEmployees: fullYear,
    partYearHourlyHours: [...value.partYearHourlyHours],
    partYearSalariedWeeks: [...value.partYearSalariedWeeks],
  };
}

/* A rate of pay: hours and an hourly wage or an annual salary. */
function periodOf(raw: unknown): CaNewEmploymentWagePeriod | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaNewEmploymentWagePeriod>;
  const hours = finite(value.hours);
  const hourlyWage = finite(value.hourlyWage);
  const annualSalary = finite(value.annualSalary);
  if (hours === undefined || (hourlyWage === undefined) === (annualSalary === undefined)) {
    return undefined;
  }
  return hourlyWage !== undefined ? { hourlyWage, hours } : { annualSalary, hours };
}

/* A Worksheet 1 employee with a name, a hire date and at least one rate of pay. */
function employeeOf(raw: unknown): CaNewEmploymentEmployee | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaNewEmploymentEmployee>;
  const name = filled(value.name);
  if (name === undefined || !isDate(value.hireDate) || !Array.isArray(value.wagePeriods)) {
    return undefined;
  }
  const periods = value.wagePeriods.map(periodOf);
  if (periods.length === 0 || periods.some((period) => period === undefined)) return undefined;
  return { name, hireDate: value.hireDate, wagePeriods: periods as CaNewEmploymentWagePeriod[] };
}

/* The employees, or undefined while one row is not complete. */
function employeesOf(raw: unknown): CaNewEmploymentEmployee[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const employees = raw.map(employeeOf);
  return employees.every((each) => each !== undefined)
    ? (employees as CaNewEmploymentEmployee[])
    : undefined;
}

/* Items A to C and the base year, or undefined while one waits. */
function itemsOf(value: Partial<CaNewEmploymentBusinessFactValue>) {
  const code = filled(value.principalBusinessActivityCode);
  const baseYear = filled(value.baseYear);
  const ownerOk = value.owner === "taxpayer" || value.owner === "spouse";
  const answered =
    typeof value.tentativeCreditReservationForAll === "boolean" &&
    typeof value.sealIndustry === "boolean";
  if (!ownerOk || !answered || code === undefined || baseYear?.length !== YEAR_LENGTH) {
    return undefined;
  }
  const naicsCode = filled(value.naicsCode);
  const sexuallyOriented = value.sexuallyOrientedBusiness === true;
  const relocatedWithoutOffers = value.relocatedToDgaWithoutComparableOffers === true;
  const seal = value.sealIndustry === true && isSealCode(code);
  const receipts = finite(value.priorYearGrossReceipts);
  const needsReceipts =
    !sexuallyOriented &&
    (needsGrossReceiptsForExclusion(code, naicsCode) || (relocatedWithoutOffers && !seal));
  if (needsReceipts && receipts === undefined) return undefined;
  return { code, naicsCode, baseYear, receipts, sexuallyOriented, relocatedWithoutOffers };
}

/* The business with every answer stated, else undefined (it waits). */
function businessOf(raw: unknown): NewEmploymentBusiness | undefined {
  if (typeof raw !== "object" || raw === null) return undefined;
  const value = raw as Partial<CaNewEmploymentBusinessFactValue>;
  const items = itemsOf(value);
  const firstCommenced = value.firstCommencedInCaliforniaThisYear === true;
  const base = firstCommenced ? undefined : headCountOf(value.baseYearHeadCount);
  const current = headCountOf(value.currentYearHeadCount);
  const employees = employeesOf(value.qualifiedEmployees);
  if (items === undefined || current === undefined || employees === undefined) return undefined;
  if (!firstCommenced && base === undefined) return undefined;
  return {
    owner: value.owner as NewEmploymentBusiness["owner"],
    tentativeCreditReservationForAll: value.tentativeCreditReservationForAll === true,
    sealIndustry: value.sealIndustry === true,
    principalBusinessActivityCode: items.code,
    naicsCode: items.naicsCode,
    priorYearGrossReceipts: items.receipts,
    sexuallyOrientedBusiness: items.sexuallyOriented,
    relocatedToDgaWithoutComparableOffers: items.relocatedWithoutOffers,
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
    baseYear: items.baseYear,
    firstCommencedInCaliforniaThisYear: firstCommenced,
    baseYearHeadCount: base,
    currentYearHeadCount: current,
    qualifiedEmployees: employees,
  };
}

function rowOf(fact: CaNewEmploymentPassThroughFact): NewEmploymentPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaNewEmploymentPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityId: filled(value.entityId),
    entitySosFileNumber: filled(value.entitySosFileNumber),
    credit: finite(value.credit),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const complete = (row: NewEmploymentPassThroughRow) =>
  row.entityName !== undefined && row.entityId !== undefined && row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaNewEmploymentPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

const businessStatedOf = (inputs: ResolverInputs) =>
  inputs.factByKey.get(CA_NEW_EMPLOYMENT_KEYS.business) !== undefined;

/*
 * The fact keys that put a credit to use on the return: the business that
 * generates it, a pass-through credit row, or a 2024 carryover above 0.
 * Schedule P (540) reads them: a Section A2 credit attaches it.
 */
export function newEmploymentCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_NEW_EMPLOYMENT_KEYS.carryover) ?? 0) > 0;
  return [
    ...(businessStatedOf(inputs) ? [CA_NEW_EMPLOYMENT_KEYS.business] : []),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_NEW_EMPLOYMENT_KEYS.carryover] : []),
  ];
}

/* The keys that file the form: the credit's keys and a recapture above 0 (Part III). */
function filingFactKeys(inputs: ResolverInputs): string[] {
  const recapture = (num(inputs, CA_NEW_EMPLOYMENT_KEYS.recapture) ?? 0) > 0;
  return [
    ...newEmploymentCreditFactKeys(inputs),
    ...(recapture ? [CA_NEW_EMPLOYMENT_KEYS.recapture] : []),
  ];
}

/*
 * Schedule P (540) attaches with "credits that are reported in Part III,
 * Section A1, Section A2, or Section C" (ca-540-sched-p-inst-2025::sec::b-who-must-file::b01),
 * and code 234 offsets tax in Section A2 (::credit-table::b02).
 */
export function newEmploymentSectionA2Fallback(inputs: ResolverInputs, files540: boolean) {
  const keys = newEmploymentCreditFactKeys(inputs);
  return {
    rule: `fallback: Form 540 files (${files540}) with ${keys.length} New Employment Credit input(s) (FTB 3554, Section A2)`,
    value:
      files540 &&
      keys.length > 0 &&
      resolve3554Info(inputs).mustFile?.["form-3554"]?.value === true,
    triggeredByFactKeys: keys,
    triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_KEY],
  };
}

/*
 * Who files: a business that hires a qualified full-time employee, pays
 * qualified wages and receives a TCR (ca-3554-booklet-2025::sec::purpose::b01);
 * an investor of a pass-through entity, who starts on line 22
 * (::questions-a-through-c::b01); a taxpayer with a carryover from 2024 (line
 * 23); and one that must recapture the credit (line 27, ::part-iii-credit-recapture::b01),
 * attached to the California return (the form's heading). One that is not
 * stated yet counts, so it is asked. The explicit decision still wins.
 */
export function resolve3554Info(inputs: ResolverInputs): Form3554FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = filingFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} New Employment Credit input(s)`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3554": resolution }, missingInputs: { "form-3554": [] } };
  }
  const businessStated = businessStatedOf(inputs);
  const business = businessOf(inputs.factByKey.get(CA_NEW_EMPLOYMENT_KEYS.business));
  const rows = passThroughRowsOf(inputs);
  const carryover = num(inputs, CA_NEW_EMPLOYMENT_KEYS.carryover);
  const recapture = num(inputs, CA_NEW_EMPLOYMENT_KEYS.recapture);
  const carryoverThroughSmllc =
    (carryover ?? 0) > 0 &&
    inputs.factByKey.get(CA_NEW_EMPLOYMENT_KEYS.carryoverDisregardedSmllc) === true;
  const rawBusiness = inputs.factByKey.get(CA_NEW_EMPLOYMENT_KEYS.business) as
    { throughDisregardedSmllc?: unknown } | undefined;
  const throughLlc =
    rawBusiness?.throughDisregardedSmllc === true ||
    carryoverThroughSmllc ||
    rows.some((row) => row.throughDisregardedSmllc);
  const llcTaxes = throughLlc ? llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY)) : undefined;
  return {
    mustFile: { "form-3554": resolution },
    /*
     * The business while an answer in it waits, each row while one waits,
     * lines 23 and 27 always, and the tax on the LLC's income when a credit
     * came through one.
     */
    missingInputs: {
      "form-3554": [
        ...(businessStated && business === undefined ? [CA_NEW_EMPLOYMENT_KEYS.business] : []),
        ...rows.filter((row) => !complete(row)).map((row) => row.factKey),
        ...(carryover === undefined ? [CA_NEW_EMPLOYMENT_KEYS.carryover] : []),
        ...(recapture === undefined ? [CA_NEW_EMPLOYMENT_KEYS.recapture] : []),
        ...llcTaxMissing(throughLlc, llcTaxes),
      ],
    },
    form3554: {
      businessStated,
      business,
      passThroughRows: rows,
      carryover: carryover === undefined ? undefined : Math.max(0, carryover),
      carryoverThroughSmllc,
      llcTaxes,
      recapture: recapture === undefined ? undefined : Math.max(0, recapture),
    },
  };
}
