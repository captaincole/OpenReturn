import {
  CA_TRIBAL_MEMBER_KEYS,
  RETURN_HEADER_KEYS,
  getCaTribalMemberFacts,
  type CaTribalExemptIncome,
  type CaTribalIncomeType,
  type CaTribalMemberFact,
  type CaTribalMemberFactValue,
  type CaTribalProperty,
  type CaTribalResidence,
  type PrincipalResidenceFactValue,
} from "../../../facts/index.js";
import { resolveMustFile, type ResolverInputs } from "../../../resolverInputs.js";
import type { Form3504Copy, Form3504FilingInfo, Form3504Row } from "./filingInfo.js";
import { INCOME_TYPE_LABEL, rowIsExempt, scheduleCaAmounts } from "./lines.js";

const MUST_FILE_KEY = "decisions.scope.must_file_3504";
const FILING_STATUS_KEY = "decisions.scope.filing_status";
const INCOME_TYPES: readonly CaTribalIncomeType[] = ["wages", "military", "per_capita", "other"];

const filled = (value: unknown) =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

/* A YYYY-MM-DD date: three numeric parts of 4, 2 and 2 digits. */
function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parts = value.split("-");
  const lengths = [4, 2, 2];
  return (
    parts.length === 3 &&
    parts.every((part, index) => part.length === lengths[index] && Number.isFinite(Number(part)))
  );
}

const residenceIsComplete = (row: Partial<CaTribalResidence>) =>
  filled(row.reservation) !== undefined && isIsoDate(row.from) && isIsoDate(row.to);

const optionalDate = (value: unknown) => value === undefined || isIsoDate(value);

const propertyIsComplete = (row: Partial<CaTribalProperty>) =>
  [row.address, row.usage, row.whoResided].every((part) => filled(part) !== undefined) &&
  optionalDate(row.from) &&
  optionalDate(row.to) &&
  (row.from === undefined) === (row.to === undefined);

function rowIsComplete(row: Partial<CaTribalExemptIncome>): boolean {
  const type = row.type as CaTribalIncomeType;
  return (
    filled(row.source) !== undefined &&
    INCOME_TYPES.includes(type) &&
    (type !== "other" || filled(row.description) !== undefined) &&
    typeof row.amount === "number" &&
    Number.isFinite(row.amount) &&
    row.amount >= 0 &&
    federalAmountIsWellFormed(row)
  );
}

/* A federal amount is a per capita row's, and not below the part that qualifies. */
function federalAmountIsWellFormed(row: Partial<CaTribalExemptIncome>): boolean {
  const federal = row.federalAmount;
  if (federal === undefined) return true;
  return (
    row.type === "per_capita" &&
    typeof federal === "number" &&
    Number.isFinite(federal) &&
    federal >= (row.amount ?? 0)
  );
}

const listOf = <T>(value: unknown): Array<Partial<T>> | undefined =>
  Array.isArray(value) ? (value as Array<Partial<T>>) : undefined;

/* Line 4 waits: eligibility flags, residences, or exempt income rows are unstated or incomplete. */
function line4Waits(value: Partial<CaTribalMemberFactValue>): boolean {
  const residences = listOf<CaTribalResidence>(value.residences);
  const rows = listOf<CaTribalExemptIncome>(value.exemptIncome);
  return (
    value.federallyRecognizedCaliforniaTribe !== true ||
    typeof value.residesInOwnTribesIndianCountry !== "boolean" ||
    residences === undefined ||
    !residences.every(residenceIsComplete) ||
    rows === undefined ||
    !rows.every(rowIsComplete)
  );
}

/* Every answer of the certification is stated and well formed. */
function memberIsComplete(value: Partial<CaTribalMemberFactValue>): boolean {
  const residences = listOf<CaTribalResidence>(value.residences);
  const properties = listOf<CaTribalProperty>(value.propertiesOutsideIndianCountry);
  return (
    filled(value.tribeName) !== undefined &&
    filled(value.enrollmentNumber) !== undefined &&
    typeof value.residesInOwnTribesIndianCountry === "boolean" &&
    value.federallyRecognizedCaliforniaTribe === true &&
    residences !== undefined &&
    residences.length > 0 &&
    residences.every(residenceIsComplete) &&
    filled(value.designee?.name) !== undefined &&
    filled(value.designee?.title) !== undefined &&
    !line4Waits(value) &&
    properties !== undefined &&
    properties.every(propertyIsComplete)
  );
}

/* Line 4's exempt rows: complete rows that are exempt for an eligible member residing in CA Indian country. */
function exemptRowsOf(value: Partial<CaTribalMemberFactValue>): Form3504Row[] {
  if (value.federallyRecognizedCaliforniaTribe !== true) return [];
  const residences = listOf<CaTribalResidence>(value.residences);
  if (residences === undefined || !residences.some(residenceIsComplete)) return [];
  const resides = value.residesInOwnTribesIndianCountry === true;
  return (listOf<CaTribalExemptIncome>(value.exemptIncome) ?? [])
    .filter(rowIsComplete)
    .map((row) => row as CaTribalExemptIncome)
    .filter((row) => rowIsExempt(row, resides))
    .map((row) => ({
      source: row.source.trim(),
      workAddress: filled(row.workAddress),
      type: row.type,
      incomeType: row.type === "other" ? filled(row.description) : INCOME_TYPE_LABEL[row.type],
      amount: row.amount,
      federalAmount: row.federalAmount,
    }));
}

function copyOf(member: CaTribalMemberFact): Form3504Copy {
  const { value } = member;
  const designee =
    filled(value.designee?.name) && filled(value.designee?.title)
      ? { name: value.designee!.name.trim(), title: value.designee!.title.trim() }
      : undefined;
  return {
    person: member.person,
    tribeName: filled(value.tribeName),
    enrollmentNumber: filled(value.enrollmentNumber),
    residences: (listOf<CaTribalResidence>(value.residences) ?? [])
      .filter(residenceIsComplete)
      .map((row) => row as CaTribalResidence),
    designee,
    rows: exemptRowsOf(value),
    properties: (listOf<CaTribalProperty>(value.propertiesOutsideIndianCountry) ?? [])
      .filter(propertyIsComplete)
      .map((row) => row as CaTribalProperty),
  };
}

/*
 * The members on this return: the taxpayer's fact, and the spouse's on a joint
 * return. A member of a tribe that is not a federally recognized California
 * tribe is left out: none of their income is exempt
 * (ca-3504-inst-2025::sec::b-who-can-file::b01).
 */
function membersOf(inputs: ResolverInputs): CaTribalMemberFact[] {
  const joint = inputs.decisionByKey.get(FILING_STATUS_KEY) === "married_filing_jointly";
  return getCaTribalMemberFacts(inputs.facts).filter(
    (member) =>
      (member.person === "taxpayer" || joint) &&
      member.value.federallyRecognizedCaliforniaTribe !== false,
  );
}

function principalResidenceOf(inputs: ResolverInputs): PrincipalResidenceFactValue | undefined {
  const raw = inputs.factByKey.get(RETURN_HEADER_KEYS.principalResidence);
  if (typeof raw !== "object" || raw === null) return undefined;
  const record = raw as Partial<PrincipalResidenceFactValue>;
  const street = filled(record.street);
  const city = filled(record.city);
  if (street === undefined || city === undefined) return undefined;
  return {
    street,
    apt: filled(record.apt),
    city,
    state: filled(record.state),
    zip: filled(record.zip),
  };
}

/*
 * Who files: "File form FTB 3504 with your California Form 540 ... or 540NR
 * ... if you meet the exemption requirements and also have income from other
 * non-reservation sources", and with no other income "file form FTB 3504 as an
 * information return" (ca-3504-inst-2025::sec::b-who-can-file::b01, ::b02).
 *
 * DECISION (2026-11-28, by the author): the purpose says "This form is
 * optional" (ca-3504-inst-2025::sec::a-purpose::b01), and the Schedule CA (540)
 * instructions say, for the same exemption, "Attach form FTB 3504, Enrolled
 * Tribal Member Certification, to Form 540"
 * (ca-540-sched-ca-inst-2025::sec::line-1a-through-line-1i-and-line-1z::b02).
 * The engine files the form whenever a member's certification is stated, and
 * Schedule CA takes the exempt amounts only when it files: the subtraction is
 * claimed with the certification the Schedule CA instructions attach.
 */
export function resolve3504Info(inputs: ResolverInputs): Form3504FilingInfo {
  const members = membersOf(inputs);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: MUST_FILE_KEY,
    fallbacks: [
      {
        rule: `fallback: ${members.length} enrolled tribal member certification(s) stated`,
        value: members.length > 0,
        triggeredByFactKeys: members.map((member) => member.key),
      },
    ],
  });
  if (resolution.value !== true) {
    return { mustFile: { "form-3504": resolution }, missingInputs: { "form-3504": [] } };
  }
  const mailingSame = inputs.decisionByKey.get(
    "decisions.scope.mailing_same_as_principal_residence",
  );
  const form3504MailingSameAsResidence = typeof mailingSame === "boolean" ? mailingSame : undefined;
  const form3504PrincipalResidence =
    form3504MailingSameAsResidence === false ? principalResidenceOf(inputs) : undefined;
  const waits = members.some((member) => line4Waits(member.value));
  const rows = members.flatMap((member) => exemptRowsOf(member.value));
  const missingMembers =
    members.length === 0
      ? [CA_TRIBAL_MEMBER_KEYS.taxpayer]
      : members.filter((member) => !memberIsComplete(member.value)).map((each) => each.key);
  const missingResidence =
    form3504MailingSameAsResidence === false && form3504PrincipalResidence === undefined
      ? [RETURN_HEADER_KEYS.principalResidence]
      : [];
  return {
    mustFile: { "form-3504": resolution },
    /* Each member whose certification is not complete, plus principal residence when mailing differs. */
    missingInputs: {
      "form-3504": [...missingMembers, ...missingResidence],
    },
    form3504Copies: members.map(copyOf),
    tribalExemptIncome: waits
      ? { kind: "waits" }
      : { kind: "figured", amounts: scheduleCaAmounts(rows) },
    form3504MailingSameAsResidence,
    form3504PrincipalResidence,
  };
}
