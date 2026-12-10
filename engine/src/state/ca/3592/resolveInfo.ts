import {
  CA_COLLEGE_ACCESS_KEYS,
  getCaCollegeAccessPassThroughFacts,
  type CaCollegeAccessCertificateFactValue,
  type CaCollegeAccessPassThroughFact,
} from "../../../facts/index.js";
import { num, resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import { LLC_TAX_KEY, llcTaxesOf, llcTaxMissing } from "../disregardedEntityCredit.js";
import type {
  CollegeAccessCertificate,
  CollegeAccessInputs,
  CollegeAccessPassThroughRow,
  Form3592FilingInfo,
} from "./filingInfo.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3592";
const MUST_FILE_540_KEY = "decisions.scope.must_file_ca_540";
const MUST_FILE_540NR_KEY = "decisions.scope.must_file_540nr";
const ID_TYPES = ["fein", "ca_corporation_number", "sos_file_number"];

const finite = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

function rowOf(fact: CaCollegeAccessPassThroughFact): CollegeAccessPassThroughRow {
  const value = fact.value ?? ({} as Partial<CaCollegeAccessPassThroughFact["value"]>);
  return {
    factKey: fact.key,
    entityName: filled(value.entityName),
    entityIdType: ID_TYPES.includes(value.entityIdType as string) ? value.entityIdType : undefined,
    entityId: filled(value.entityId),
    credit: finite(value.credit),
    throughDisregardedSmllc: value.throughDisregardedSmllc === true,
  };
}

const rowComplete = (row: CollegeAccessPassThroughRow) =>
  row.entityName !== undefined &&
  row.entityIdType !== undefined &&
  row.entityId !== undefined &&
  row.credit !== undefined;

/* The pass-through credits above 0, or not stated yet. A stated credit of 0 is no row. */
const passThroughRowsOf = (inputs: ResolverInputs) =>
  getCaCollegeAccessPassThroughFacts(inputs.facts)
    .map(rowOf)
    .filter((row) => row.credit === undefined || row.credit > 0);

/* The certificate, or undefined with none stated. A stated credit of 0 is no certificate. */
function certificateOf(inputs: ResolverInputs): CollegeAccessCertificate | undefined {
  const raw = inputs.factByKey.get(CA_COLLEGE_ACCESS_KEYS.certificate) as
    Partial<CaCollegeAccessCertificateFactValue> | undefined;
  if (raw === undefined) return undefined;
  const certificate = {
    credit: finite(raw.credit),
    certificateNumber: filled(raw.certificateNumber),
    throughDisregardedSmllc: raw.throughDisregardedSmllc === true,
  };
  return certificate.credit === 0 ? undefined : certificate;
}

const certificateComplete = (certificate: CollegeAccessCertificate) =>
  certificate.credit !== undefined && certificate.certificateNumber !== undefined;

/*
 * The fact keys that put a College Access Tax Credit on the return: a
 * certificate (above 0, or not complete), a pass-through credit row, or a
 * carryover above 0. Schedule P (540) counts the credit (creditCount.ts).
 */
export function collegeAccessCreditFactKeys(inputs: ResolverInputs): string[] {
  const carryover = (num(inputs, CA_COLLEGE_ACCESS_KEYS.carryover) ?? 0) > 0;
  return [
    ...(certificateOf(inputs) !== undefined ? [CA_COLLEGE_ACCESS_KEYS.certificate] : []),
    ...passThroughRowsOf(inputs).map((row) => row.factKey),
    ...(carryover ? [CA_COLLEGE_ACCESS_KEYS.carryover] : []),
  ];
}

/*
 * The deducted contribution is asked when the year has a credit of its own
 * (line 1a or line 2), and so a contribution, and the federal cash gifts hold
 * an amount: "If you deducted a charitable contribution amount for the College
 * Access Tax Credit Fund on your federal Schedule A ... and are claiming the
 * College Access Tax Credit" (ca-540-sched-ca-inst-2025::sec::line-11-gifts-by-cash-or-check::b01).
 */
function asksDeduction(inputs: ResolverInputs, college: CollegeAccessInputs): boolean {
  const hasCurrentCredit = college.certificate !== undefined || college.passThroughRows.length > 0;
  return hasCurrentCredit && (num(inputs, "charitable.cash") ?? 0) > 0;
}

/* The answers the form reads that are missing or not complete. */
function missingOf(inputs: ResolverInputs, college: CollegeAccessInputs): string[] {
  const certificate = college.certificate;
  return [
    ...(certificate !== undefined && !certificateComplete(certificate)
      ? [CA_COLLEGE_ACCESS_KEYS.certificate]
      : []),
    ...college.passThroughRows.filter((row) => !rowComplete(row)).map((row) => row.factKey),
    ...(college.carryover === undefined ? [CA_COLLEGE_ACCESS_KEYS.carryover] : []),
    ...(asksDeduction(inputs, college) && college.federalCashGiftDeducted === undefined
      ? [CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted]
      : []),
    ...llcTaxMissing(throughLlc(college), college.llcTaxes),
  ];
}

/* The certificate, a K-1 credit or the carryover came through a disregarded single member LLC. */
const throughLlc = (college: CollegeAccessInputs): boolean =>
  college.certificate?.throughDisregardedSmllc === true ||
  college.carryoverThroughDisregardedSmllc ||
  college.passThroughRows.some((row) => row.throughDisregardedSmllc);

/*
 * Who files: "Use form FTB 3592, College Access Tax Credit, to report the
 * credit amount earned and claimed for the current year and the amount to
 * carryover to future years. Also, use this form to claim pass-through
 * credits" (ca-3592-form-2025::sec::a-purpose::b01), attached to the California
 * return (the form's heading). The form files with a California return that
 * has a certificate, a pass-through credit or a carryover above 0 (one not
 * stated yet counts, so it is asked). The explicit decision still wins.
 */
export function resolve3592Info(inputs: ResolverInputs): Form3592FilingInfo {
  const filesCalifornia =
    inputs.decisionByKey.get(MUST_FILE_540_KEY) === true ||
    inputs.decisionByKey.get(MUST_FILE_540NR_KEY) === true;
  const keys = collegeAccessCreditFactKeys(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: a California return (${filesCalifornia}) with ${keys.length} College Access Tax Credit input(s) above 0`,
        value: filesCalifornia && keys.length > 0,
        triggeredByFactKeys: keys,
        triggeredByDecisionKeys: [MUST_FILE_540_KEY, MUST_FILE_540NR_KEY],
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3592": resolution }, missingInputs: { "form-3592": [] } };
  }
  const carryover = finite(num(inputs, CA_COLLEGE_ACCESS_KEYS.carryover));
  const collegeAccess: CollegeAccessInputs = {
    certificate: certificateOf(inputs),
    passThroughRows: passThroughRowsOf(inputs),
    carryover,
    carryoverThroughDisregardedSmllc:
      (carryover ?? 0) > 0 &&
      inputs.factByKey.get(CA_COLLEGE_ACCESS_KEYS.carryoverDisregardedSmllc) === true,
  };
  if (throughLlc(collegeAccess)) {
    collegeAccess.llcTaxes = llcTaxesOf(inputs.factByKey.get(LLC_TAX_KEY));
  }
  if (asksDeduction(inputs, collegeAccess)) {
    collegeAccess.federalCashGiftDeducted = finite(
      num(inputs, CA_COLLEGE_ACCESS_KEYS.federalCashGiftDeducted),
    );
  }
  return {
    mustFile: { "form-3592": resolution },
    missingInputs: { "form-3592": missingOf(inputs, collegeAccess) },
    collegeAccess,
  };
}
