/*
 * Schedule A (Form 5713), International Boycott Factor: the purchases, sales
 * and payroll that figure the factor, as the taxpayer states them. One fact
 * for the return.
 *
 * "Compute a separate boycott factor and a separate schedule for each
 * international boycott you participated in or cooperated with"
 * (irs-5713-scha-form-2025::sec::specific-instructions::b01), so the fact
 * holds one schedule per boycott, named by the country being boycotted (the
 * header's "Israel" or "Other (identify)" box). Each schedule attaches its
 * amounts to the operations of the boycott report (facts/kinds/internationalBoycott.ts)
 * by their ids: it never restates an operation.
 *
 * The denominator (line 2) is the taxpayer's purchases, sales and payroll in
 * or related to every country other than the United States, the rebutted
 * operations included (irs-5713-scha-form-2025::sec::line-2::b01). The report
 * lists only operations in or related to boycotting countries, so line 2 is
 * stated, once for every schedule.
 *
 * A partnership's or a grantor trust's amounts are the taxpayer's prorated
 * share: "You are deemed to have a prorated share of the purchases, sales, and
 * payroll of each partnership in which you are a partner and of each trust of
 * which you are treated as the owner under section 671"
 * (irs-5713-scha-form-2025::sec::international-boycott-factor::b01).
 *
 * No IRS document holds these amounts: every one is a stated answer.
 */

type FactRow = { key: string; value: unknown; category: string };

export const INTERNATIONAL_BOYCOTT_FACTOR_KEY = "international_boycott.factor_amounts";
const FACTOR_CATEGORY = "foreign";

/* The boycotted country of the header's "Israel" box. */
export const BOYCOTT_OF_ISRAEL = "Israel";

/* One operation's amounts on one schedule (columns (2) to (4); irs-5713-scha-form-2025::sec::columns-1-through-4::b01, b02). */
export interface BoycottOperationAmounts {
  /* The id of an operation in the boycott report. */
  operationId: string;
  /*
   * The taxpayer rebutted the presumption for this operation: it "is separate
   * from any participation in or cooperation with an international boycott"
   * (irs-5713-scha-form-2025::sec::boycott-operations::b01). It has no row and
   * no amount in line 1 (line-1::b01); its amounts stay in the stated line 2.
   */
  rebutted?: boolean;
  /* Column (2): purchases made from boycotting countries, attributable to the operation. Required unless rebutted. */
  purchases?: number;
  /* Column (3): sales made to or from boycotting countries. Required unless rebutted. */
  sales?: number;
  /* Column (4): payroll paid or accrued for services performed in boycotting countries. Required unless rebutted. */
  payroll?: number;
}

/* One Schedule A: one boycott the taxpayer took part in or cooperated with. */
export interface BoycottFactorSchedule {
  /* The country being boycotted: "Israel", or the country an "Other (identify)" boycott targets. */
  boycottedCountry: string;
  operations: BoycottOperationAmounts[];
}

export interface InternationalBoycottFactorValue {
  schedules: BoycottFactorSchedule[];
  /* Line 2a: total purchases from countries other than the United States. */
  foreignPurchases: number;
  /* Line 2b: total sales to or from countries other than the United States. */
  foreignSales: number;
  /* Line 2c: total payroll paid or accrued for services performed in countries other than the United States. */
  foreignPayroll: number;
}

export interface InternationalBoycottFactorFact {
  key: string;
  value: InternationalBoycottFactorValue;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isAmount = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const isOptionalAmount = (value: unknown): boolean => value === undefined || isAmount(value);

const isText = (value: unknown): boolean => typeof value === "string" && value.trim() !== "";

function isOperationAmounts(value: unknown): boolean {
  if (!isRecord(value) || !isText(value.operationId)) return false;
  if (value.rebutted !== undefined && typeof value.rebutted !== "boolean") return false;
  return (
    isOptionalAmount(value.purchases) &&
    isOptionalAmount(value.sales) &&
    isOptionalAmount(value.payroll)
  );
}

function isSchedule(value: unknown): boolean {
  return (
    isRecord(value) &&
    isText(value.boycottedCountry) &&
    Array.isArray(value.operations) &&
    value.operations.every(isOperationAmounts)
  );
}

function isFactorValue(value: unknown): value is InternationalBoycottFactorValue {
  return (
    isRecord(value) &&
    Array.isArray(value.schedules) &&
    value.schedules.length > 0 &&
    value.schedules.every(isSchedule) &&
    isAmount(value.foreignPurchases) &&
    isAmount(value.foreignSales) &&
    isAmount(value.foreignPayroll)
  );
}

/* The factor fact: absent, well formed, or malformed (Cade records it again). */
export function readInternationalBoycottFactor(facts: ReadonlyArray<FactRow>): {
  factor?: InternationalBoycottFactorFact;
  malformedKey?: string;
} {
  const row = facts.find(
    (each) => each.category === FACTOR_CATEGORY && each.key === INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  );
  if (row === undefined) return {};
  return isFactorValue(row.value)
    ? { factor: { key: row.key, value: row.value } }
    : { malformedKey: row.key };
}

/* The header's "Israel" box: the boycott of Israel, whatever the case or spacing. */
export const isBoycottOfIsrael = (boycottedCountry: string): boolean =>
  boycottedCountry.trim().toLowerCase() === BOYCOTT_OF_ISRAEL.toLowerCase();
