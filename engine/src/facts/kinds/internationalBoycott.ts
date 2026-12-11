/*
 * Form 5713, the International Boycott Report: one fact for the return, the
 * answers the taxpayer states. "Use Form 5713 to report: Operations in or
 * related to boycotting countries ... and The receipt of boycott requests and
 * boycott agreements made" (irs-5713-inst-2025::sec::general-instructions::b01).
 *
 * The fact holds the operations and the requests as the taxpayer lists them,
 * one item each, and the entities on whose behalf the taxpayer reports: "any
 * foreign corporation in which you are a U.S. shareholder, any partnership in
 * which you are a partner, or any trust of which you are treated as the owner
 * under section 671" (irs-5713-inst-2025::sec::lines-8-through-13::b01, b02).
 * Form 5713 groups them into its table rows (federal/5713/lines.ts). Schedules
 * A, B and C (Form 5713) read the same operations and entities by their ids,
 * so an amount they need later attaches to an operation id, not to a row.
 *
 * No IRS document states any of this: every item is a stated answer.
 */

type FactRow = { key: string; value: unknown; category: string };

/* The fact's key and category: one report per return. */
export const INTERNATIONAL_BOYCOTT_REPORT_KEY = "international_boycott.report";
const BOYCOTT_CATEGORY = "foreign";

/*
 * Which table of Part I lists an operation:
 * - "listed_israel": line 8, a country on the Treasury's list of countries in
 *   the boycott of Israel (section 999(a)(3); irs-5713-inst-2025::sec::line-8::b01);
 * - "nonlisted_israel": line 9, a country not on the list that the taxpayer
 *   knows or has reason to know requires taking part in the boycott of Israel;
 * - "other_boycott": line 10, a country that requires taking part in another
 *   international boycott.
 */
export const BOYCOTT_TABLES = ["listed_israel", "nonlisted_israel", "other_boycott"] as const;
export type BoycottTable = (typeof BOYCOTT_TABLES)[number];

/* The line 13b codes (irs-5713-inst-2025::sec::line-13b::b02): 01–04 are line 13a(1)(a)–(d), 05 is line 13a(2). */
export const BOYCOTT_COOPERATION_CODES = ["01", "02", "03", "04", "05"] as const;
export type BoycottCooperationCode = (typeof BOYCOTT_COOPERATION_CODES)[number];

export type BoycottEntityKind = "foreign_corporation" | "partnership" | "trust";

/* Who on the return has the operation or got the request: column (2) prints that person's number. */
export type BoycottPerson = "taxpayer" | "spouse";

/* An entity whose boycott information the taxpayer reports (lines-8-through-13::b01, b02). */
export interface BoycottEntity {
  /* A slug the operations and requests name. */
  id: string;
  kind: BoycottEntityKind;
  name: string;
  /* Its EIN or foreign identifying number, "if available" (line-8::b01). */
  identifyingNumber?: string;
  /* A foreign corporation only: it is a controlled foreign corporation (section 957(a); line 7b). */
  controlledForeignCorporation?: boolean;
}

/* One operation in or related to a boycotting country (irs-5713-inst-2025::sec::boycott-request::b01, b02). */
export interface BoycottOperation {
  /* A slug; Schedules A and B attach their amounts to it. */
  id: string;
  table: BoycottTable;
  country: string;
  person: BoycottPerson;
  /* The entity that has the operation, when the taxpayer reports for one; absent for the taxpayer's own. */
  entityId?: string;
  /* Column (3): the principal business activity code of the person that has the operation (line-8::b02). */
  activityCode: string;
  /* Column (4): a brief description of that activity. */
  activityDescription: string;
  /*
   * Operation takes place outside boycotting countries and is merely related to
   * them: reportable on Form 5713 lines 8–10, but the Schedule A boycott
   * presumption does not apply (IRC § 999(b)(1); irs-5713-scha-form-2025::sec::boycott-operations::b01, b02).
   */
  outsideBoycottingCountry?: boolean;
}

/* One kind of request or agreement, by one person in one country (irs-5713-inst-2025::sec::line-13b::b01). */
export interface BoycottRequest {
  country: string;
  person: BoycottPerson;
  entityId?: string;
  activityCode: string;
  activityDescription: string;
  /* The type of participation or cooperation requested or agreed to (line-13b::b02). */
  code: BoycottCooperationCode;
  /* Column (6): requests of this type received in the year; 0 with none. */
  requests: number;
  /* Column (8): agreements of this type entered into or in effect in the year; 0 with none (line-12::b01). */
  agreements: number;
}

export interface InternationalBoycottReportValue {
  /*
   * The header line "Address of service center where your tax return is filed":
   * "If the return was e-filed, enter 'e-file'" (irs-5713-inst-2025::sec::address-of-service-center::b01).
   */
  serviceCenter?: string;
  /* Line 7c: the taxpayer owns stock of an IC-DISC. */
  ownsIcDiscStock?: boolean;
  /* Line 7e: the taxpayer controls (section 304(c)) a corporation not in this report that has reportable operations. */
  controlsCorporation?: boolean;
  /* Line 7e, the second question: that corporation took part in or cooperated with a boycott. Asked only after a Yes. */
  controlledCorporationCooperated?: boolean;
  /* Line 6b: the pro rata share of the earnings of the controlled foreign corporations (irs-5713-inst-2025::sec::line-6b::b01). */
  cfcEarningsShare?: number;
  /* Line 6c: the pro rata share of Form 1120-IC-DISC, Schedule J, Part I, line 8 (irs-5713-inst-2025::sec::line-6c::b01). */
  icDiscDeferralShare?: number;
  entities: BoycottEntity[];
  operations: BoycottOperation[];
  requests: BoycottRequest[];
}

export interface InternationalBoycottReportFact {
  key: string;
  value: InternationalBoycottReportValue;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

const isOptionalText = (value: unknown): boolean => value === undefined || isText(value);

const isOptionalBoolean = (value: unknown): boolean =>
  value === undefined || typeof value === "boolean";

const isOptionalAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

const isCount = (value: unknown): boolean => Number.isInteger(value) && (value as number) >= 0;

const isOneOf = <T extends string>(choices: readonly T[], value: unknown): value is T =>
  typeof value === "string" && (choices as readonly string[]).includes(value);

const isPerson = (value: unknown): boolean => value === "taxpayer" || value === "spouse";

function isEntity(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const kinds: readonly BoycottEntityKind[] = ["foreign_corporation", "partnership", "trust"];
  return (
    isText(value.id) &&
    isOneOf(kinds, value.kind) &&
    isText(value.name) &&
    isOptionalText(value.identifyingNumber) &&
    isOptionalBoolean(value.controlledForeignCorporation)
  );
}

/* The fields an operation and a request share: the country, the person, the entity, the activity. */
function isActivity(value: Record<string, unknown>, entityIds: Set<unknown>): boolean {
  return (
    isText(value.country) &&
    isPerson(value.person) &&
    (value.entityId === undefined || entityIds.has(value.entityId)) &&
    isText(value.activityCode) &&
    isText(value.activityDescription)
  );
}

function isOperation(value: unknown, entityIds: Set<unknown>): boolean {
  return (
    isRecord(value) &&
    isText(value.id) &&
    isOneOf(BOYCOTT_TABLES, value.table) &&
    isActivity(value, entityIds) &&
    isOptionalBoolean(value.outsideBoycottingCountry)
  );
}

function isRequest(value: unknown, entityIds: Set<unknown>): boolean {
  return (
    isRecord(value) &&
    isActivity(value, entityIds) &&
    isOneOf(BOYCOTT_COOPERATION_CODES, value.code) &&
    isCount(value.requests) &&
    isCount(value.agreements)
  );
}

function isReport(value: unknown): value is InternationalBoycottReportValue {
  if (!isRecord(value)) return false;
  const { entities, operations, requests } = value;
  if (!Array.isArray(entities) || !Array.isArray(operations) || !Array.isArray(requests)) {
    return false;
  }
  const entityIds = new Set(entities.map((entity) => (isRecord(entity) ? entity.id : undefined)));
  return (
    entities.every(isEntity) &&
    entityIds.size === entities.length &&
    operations.every((operation) => isOperation(operation, entityIds)) &&
    requests.every((request) => isRequest(request, entityIds)) &&
    isOptionalText(value.serviceCenter) &&
    isOptionalBoolean(value.ownsIcDiscStock) &&
    isOptionalBoolean(value.controlsCorporation) &&
    isOptionalBoolean(value.controlledCorporationCooperated) &&
    isOptionalAmount(value.cfcEarningsShare) &&
    isOptionalAmount(value.icDiscDeferralShare)
  );
}

/* The report fact: absent, well formed, or malformed (Cade records it again). */
export function readInternationalBoycottReport(facts: ReadonlyArray<FactRow>): {
  report?: InternationalBoycottReportFact;
  malformedKey?: string;
} {
  const row = facts.find(
    (each) => each.category === BOYCOTT_CATEGORY && each.key === INTERNATIONAL_BOYCOTT_REPORT_KEY,
  );
  if (row === undefined) return {};
  return isReport(row.value)
    ? { report: { key: row.key, value: row.value } }
    : { malformedKey: row.key };
}

/* The entity an operation or a request names, if any. */
export function boycottEntityOf(
  report: InternationalBoycottReportValue,
  entityId: string | undefined,
): BoycottEntity | undefined {
  return entityId === undefined
    ? undefined
    : report.entities.find((entity) => entity.id === entityId);
}

/*
 * Requests that report at least one request received or agreement made
 * (Form 5713 line 13b; zero-count entries report nothing).
 */
export function activeBoycottRequests(report: InternationalBoycottReportValue): BoycottRequest[] {
  return report.requests.filter((request) => request.requests > 0 || request.agreements > 0);
}

/*
 * An agreement to take part in or cooperate with a boycott, entered into or in
 * effect in the year (Form 5713 line 12; irs-5713-inst-2025::sec::line-12::b01).
 * It reduces the foreign tax credit (irs-1116-inst-2025::sec::line-12-2::b04).
 */
export const agreesToBoycott = (report: InternationalBoycottReportValue): boolean =>
  report.requests.some((request) => request.agreements > 0);

/*
 * Line 7e (IRC § 999(e)(1)): a section 304(c)-controlled corporation outside
 * this report participated in or cooperated with an international boycott,
 * presumed to be participation or cooperation by the controlling person.
 */
export const controlledCorporationCooperated = (report: InternationalBoycottReportValue): boolean =>
  report.controlsCorporation === true && report.controlledCorporationCooperated === true;

/*
 * The taxpayer participates in or cooperates with a boycott (Form 5713 line
 * 12; irs-5713-face-2025::sec::face-part-i::b03): an agreement of the
 * taxpayer's own, or the participation of a corporation the taxpayer controls,
 * which "shall be presumed to be such participation or cooperation by such
 * person" (usc-26-2025::sec::s999::e). Either one costs tax benefits on
 * Schedules A or B and C (Form 5713). No rebuttal of the presumption is
 * recorded (decision 5713-2, federal/5713/tables.ts).
 */
export const participatesInBoycott = (report: InternationalBoycottReportValue): boolean =>
  agreesToBoycott(report) || controlledCorporationCooperated(report);

/* The operations of one Part I table, in the order recorded. */
export function boycottOperationsIn(
  report: InternationalBoycottReportValue,
  table: BoycottTable,
): BoycottOperation[] {
  return report.operations.filter((operation) => operation.table === table);
}
