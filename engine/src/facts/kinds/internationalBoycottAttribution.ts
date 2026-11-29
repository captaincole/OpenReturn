/*
 * The loss of tax benefits after a boycott agreement: the method the filer
 * chooses, and the taxes and income that belong to each boycott operation.
 * Two facts, both stated answers: no IRS document states either.
 *
 * The method: "To figure the loss of all other tax benefits, you can use
 * either the international boycott factor (Schedule A) or determine taxes and
 * income specifically attributable to boycott operations (Schedule B)"
 * (irs-5713-inst-2025::sec::schedules-a-b-and-c::b01). One method covers the
 * whole year: "A person who identifies specifically attributable taxes and
 * income under section 999(c)(2) must use that method for all that tax year's
 * operations" (irs-5713-schc-form-2025::sec::other-requirements::b01).
 * Schedule C (Form 5713) line 1 prints the same choice (box 1a or 1b).
 *
 * The amounts: Schedule B (Form 5713) lists each boycott operation on its own
 * line (irs-5713-schb-form-2025::sec::face-page-1::b01). Each entry attaches
 * to an operation of the boycott report (internationalBoycott.ts) by its id,
 * so it never restates the country, the person or the activity.
 */

type FactRow = { key: string; value: unknown; category: string };

const BOYCOTT_CATEGORY = "foreign";

/* The method: Schedule A's boycott factor, or Schedule B's specifically attributable taxes and income. */
export const INTERNATIONAL_BOYCOTT_METHOD_KEY = "international_boycott.loss_method";
export const BOYCOTT_LOSS_METHODS = ["boycott_factor", "specifically_attributable"] as const;
export type BoycottLossMethod = (typeof BOYCOTT_LOSS_METHODS)[number];

/* The amounts of Schedule B (Form 5713), one entry for each operation of the report. */
export const INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY = "international_boycott.attributed_amounts";

/*
 * Column (6) for a shareholder of an IC-DISC (irs-5713-schb-form-2025::sec::columns-1-through-7::b03):
 * the IC-DISC's figures for this operation and the shareholder's share.
 */
export interface IcDiscAttribution {
  /* Step 2: the IC-DISC's taxable income attributable to the operation, before reduction for any distributions. */
  taxableIncome: number;
  /* Step 1: the part of Form 1120-IC-DISC, Schedule J, Part I, line 7, attributable to the operation. */
  scheduleJLine7Portion: number;
  /* Step 3: the shareholder's pro rata share, as a decimal above 0 and at most 1 (0.25 is 25%). */
  proRataShare: number;
}

/* One operation of the report, as Schedule B (Form 5713) needs it. Amounts are U.S. dollars. */
export interface AttributedOperation {
  /* The id of an operation in the international_boycott.report fact. */
  operationId: string;
  /*
   * A boycott operation: "All of your operations in a boycotting country are
   * considered to be boycott operations, unless you rebut the presumption ...
   * your operations that are not in a boycotting country are boycott
   * operations if they are connected to your participation in or cooperation
   * with the boycott" (irs-5713-schb-form-2025::sec::boycott-operations::b01).
   * false: the presumption is rebutted, or the operation outside the country
   * is not connected. Such an entry holds no amount.
   */
  boycottOperation: boolean;
  /*
   * The country being boycotted, for an operation on Form 5713 line 10
   * (another boycott than the boycott of Israel): the schedule's header
   * "Other (identify)", and one schedule for each boycott (face-page-1::b01).
   */
  boycottedCountry?: string;
  /*
   * Columns (2) and (3): "the principal business activity code of the boycott
   * operation" (irs-5713-schb-form-2025::sec::columns-1-through-7::b01), when
   * it differs from the code of the person that Form 5713 prints for it.
   * Absent: the report's code and description (DECISIONS.md, 5713-schedule-b-1).
   */
  activityCode?: string;
  activityDescription?: string;
  /* Column (4): foreign taxes paid, accrued or deemed paid that are attributable to the operation. */
  foreignTaxes?: number;
  /* Column (5): the prorated share of the controlled foreign corporation's income attributable to the operation. */
  subpartFIncome?: number;
  /* Column (6): the IC-DISC's figures. */
  icDisc?: IcDiscAttribution;
}

export interface InternationalBoycottAttributedValue {
  operations: AttributedOperation[];
}

export interface InternationalBoycottAttributedFact {
  key: string;
  value: InternationalBoycottAttributedValue;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

const isAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);

function isIcDisc(value: unknown): boolean {
  if (value === undefined) return true;
  if (!isRecord(value)) return false;
  const share = value.proRataShare;
  return (
    isAmount(value.taxableIncome) &&
    isAmount(value.scheduleJLine7Portion) &&
    typeof share === "number" &&
    share > 0 &&
    share <= 1
  );
}

/* An operation that is not a boycott operation is not on the schedule, so it holds no amount. */
const holdsAmount = (value: Record<string, unknown>): boolean =>
  value.foreignTaxes !== undefined ||
  value.subpartFIncome !== undefined ||
  value.icDisc !== undefined;

function isAttributedOperation(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isText(value.operationId) &&
    typeof value.boycottOperation === "boolean" &&
    (value.boycottedCountry === undefined || isText(value.boycottedCountry)) &&
    (value.activityCode === undefined || isText(value.activityCode)) &&
    (value.activityDescription === undefined || isText(value.activityDescription)) &&
    isOptionalAmount(value.foreignTaxes) &&
    isOptionalAmount(value.subpartFIncome) &&
    isIcDisc(value.icDisc) &&
    (value.boycottOperation || !holdsAmount(value))
  );
}

function isAttributed(value: unknown): value is InternationalBoycottAttributedValue {
  if (!isRecord(value) || !Array.isArray(value.operations)) return false;
  const ids = value.operations.map((each) => (isRecord(each) ? each.operationId : undefined));
  return value.operations.every(isAttributedOperation) && new Set(ids).size === ids.length;
}

const findRow = (facts: ReadonlyArray<FactRow>, key: string) =>
  facts.find((each) => each.category === BOYCOTT_CATEGORY && each.key === key);

/* The method fact: absent, one of the two methods, or malformed. */
export function readBoycottLossMethod(facts: ReadonlyArray<FactRow>): {
  method?: BoycottLossMethod;
  malformedKey?: string;
} {
  const row = findRow(facts, INTERNATIONAL_BOYCOTT_METHOD_KEY);
  if (row === undefined) return {};
  const value = row.value;
  const known = BOYCOTT_LOSS_METHODS.find((method) => method === value);
  return known === undefined ? { malformedKey: row.key } : { method: known };
}

/* The amounts fact: absent, well formed, or malformed (Cade records it again). */
export function readInternationalBoycottAttributed(facts: ReadonlyArray<FactRow>): {
  attributed?: InternationalBoycottAttributedFact;
  malformedKey?: string;
} {
  const row = findRow(facts, INTERNATIONAL_BOYCOTT_ATTRIBUTED_KEY);
  if (row === undefined) return {};
  return isAttributed(row.value)
    ? { attributed: { key: row.key, value: row.value } }
    : { malformedKey: row.key };
}
