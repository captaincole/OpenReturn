/*
 * One fact per early distribution (a 1099-R with box 7 code 1 or S) that the
 * taxpayer says an exception covers: the exception's number from the Form 5329
 * instructions and the amount it excludes (Form 5329 line 2,
 * irs-5329-inst-2025::sec::line-2::b01). No 1099-R prints it: the payer's code 1
 * means "no known exception". Absent, the code stands and no part is excluded.
 */

export interface EarlyDistributionExceptionFactValue extends EarlyDistributionExceptionAnswers {
  /* "01" to "23", as the Form 5329 instructions number the exceptions ("01" to "25" in the California fact). */
  number: string;
  /* The part of the distribution's taxable amount that the exception excludes. */
  amount: number;
  /* With number "99": each exception that covers a part of this distribution (`amount` is then not read). */
  parts?: EarlyDistributionExceptionPart[];
}

const numbersUpTo = (last: number): string[] =>
  Array.from({ length: last }, (_, index) => String(index + 1).padStart(2, "0"));

/* irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b01–b05: exceptions 01 to 23. */
const LAST_EXCEPTION = 23;
export const EARLY_DISTRIBUTION_EXCEPTION_NUMBERS: readonly string[] = numbersUpTo(LAST_EXCEPTION);

/*
 * FTB 3805P line 2: "enter the applicable exception number (01 – 25)"
 * (ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b01).
 * The list keeps the federal numbers, marks 13, 17 and 18 "Not applicable"
 * (::b03, ::b04) and adds "24: Qualified disaster distributions of up to
 * $22,000 from qualified retirement accounts" and "25: Distributions due to an
 * FTB notice to withhold on a qualified retirement plan" (::b05).
 */
const CA_LAST_EXCEPTION = 25;
export const CA_EXCEPTIONS_NOT_APPLICABLE: readonly string[] = ["13", "17", "18"];
export const CA_EARLY_DISTRIBUTION_EXCEPTION_NUMBERS: readonly string[] = numbersUpTo(
  CA_LAST_EXCEPTION,
).filter((number) => !CA_EXCEPTIONS_NOT_APPLICABLE.includes(number));
export const CA_EXCEPTION_QUALIFIED_DISASTER = "24";

/* Exception 12: a code 1, J or S distribution received at age 59½ or older (::b02–b03). */
export const EXCEPTION_AGE_59_AND_A_HALF = "12";

/* ::b01–b02: "doesn't apply to IRAs" (01, 06); "IRA distributions" only (07, 08, 09). */
export const EXCEPTIONS_NOT_FOR_IRAS: readonly string[] = ["01", "06"];
export const EXCEPTIONS_FOR_IRAS_ONLY: readonly string[] = ["07", "08", "09"];

const PREFIX = "retirement.early_distribution_exception.";
/*
 * The California fact: the exception FTB 3805P takes when it is not the
 * federal one, such as 25, which Form 5329 has no number for. Present, FTB
 * 3805P reads it instead of the federal fact; Form 5329 never reads it.
 */
const CA_PREFIX = "retirement.ca_early_distribution_exception.";

/* The key names the 1099-R fact it belongs to (makeRetirementDistributionFactKey's two ids). */
export function makeEarlyDistributionExceptionKey(
  payerSlug: string,
  distributionId: string,
): string {
  return `${PREFIX}${payerSlug}.${distributionId}`;
}

export function makeCaliforniaEarlyDistributionExceptionKey(
  payerSlug: string,
  distributionId: string,
): string {
  return `${CA_PREFIX}${payerSlug}.${distributionId}`;
}

export function isEarlyDistributionExceptionNumber(value: unknown): boolean {
  return typeof value === "string" && EARLY_DISTRIBUTION_EXCEPTION_NUMBERS.includes(value);
}

function readException(
  value: unknown,
  numbers: readonly string[],
): EarlyDistributionExceptionFactValue | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const { number, amount } = value as Record<string, unknown>;
  const isAmount = typeof amount === "number" && Number.isFinite(amount) && amount >= 0;
  return typeof number === "string" && numbers.includes(number) && isAmount
    ? { number, amount: amount as number }
    : undefined;
}

/* The stated exception, or undefined when none is stated or the value is not one (Cade asks again). */
export function readEarlyDistributionException(
  factByKey: ReadonlyMap<string, unknown>,
  payerSlug: string,
  distributionId: string,
): EarlyDistributionExceptionFactValue | undefined {
  const value = factByKey.get(makeEarlyDistributionExceptionKey(payerSlug, distributionId));
  return readException(value, EARLY_DISTRIBUTION_EXCEPTION_NUMBERS);
}

/* The stated California exception (01 to 25, not 13, 17 or 18), or undefined. */
export function readCaliforniaEarlyDistributionException(
  factByKey: ReadonlyMap<string, unknown>,
  payerSlug: string,
  distributionId: string,
): EarlyDistributionExceptionFactValue | undefined {
  const value = factByKey.get(
    makeCaliforniaEarlyDistributionExceptionKey(payerSlug, distributionId),
  );
  return readException(value, CA_EARLY_DISTRIBUTION_EXCEPTION_NUMBERS);
}

/* irs-5329-inst-2025::sec::exceptions-to-the-additional-tax-on-early::b05: "99 Enter this exception number if more than one exception applies." */
export const EXCEPTION_MORE_THAN_ONE = "99";

/*
 * The answers some exceptions need, because the law limits them
 * (usc-26-2025::sec::s72::t-8-B, ::t-2-H-ii, ::t-2-H-vi, ::t-2-I-ii to ::t-2-I-vii,
 * ::t-2-K-ii, ::v). Each is read only for the exception named.
 */
export interface EarlyDistributionExceptionAnswers {
  /* Exception 09: qualified first-time homebuyer distributions treated so in earlier years ($10,000 for life). Absent: none. */
  priorFirstTimeHomebuyerDistributions?: number;
  /* Exception 22: distributions treated as domestic abuse victim distributions in earlier years. Absent: none. */
  priorDomesticAbuseDistributions?: number;
  /*
   * Exceptions 22 and 23 (needed): the person's total nonforfeitable accrued
   * benefit in the plan on the date of the distribution; for an IRA, its value.
   */
  accountValue?: number;
  /*
   * Exception 23: the part of an emergency personal expense distribution from
   * the same plan in 2024 that was neither repaid nor made up by later
   * contributions to the plan. Absent: none.
   */
  unrepaidEarlierEmergencyDistribution?: number;
  /* Exception 19 (needed): the child's or eligible adoptee's name, age and TIN, which the return must include. */
  childName?: string;
  childAge?: number;
  childTin?: string;
  /* Exception 19: the child died before a TIN was obtained (the statement says so instead). */
  childDiedBeforeTin?: boolean;
  /* Exception 04 on a code D distribution (needed): the contract is a modified endowment contract, where death is no exception. */
  modifiedEndowmentContract?: boolean;
}

/* One exception of a "99" answer and the part of the distribution it covers. */
export interface EarlyDistributionExceptionPart extends EarlyDistributionExceptionAnswers {
  number: string;
  amount: number;
}

const ANSWER_AMOUNTS: Array<keyof EarlyDistributionExceptionAnswers> = [
  "priorFirstTimeHomebuyerDistributions",
  "priorDomesticAbuseDistributions",
  "accountValue",
  "unrepaidEarlierEmergencyDistribution",
  "childAge",
];
const ANSWER_TEXTS: Array<keyof EarlyDistributionExceptionAnswers> = ["childName", "childTin"];
const ANSWER_YES_NO: Array<keyof EarlyDistributionExceptionAnswers> = [
  "childDiedBeforeTin",
  "modifiedEndowmentContract",
];

const isNonNegative = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

function readPart(value: unknown): EarlyDistributionExceptionPart | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const fields = value as Record<string, unknown>;
  const optional = (names: string[], check: (field: unknown) => boolean) =>
    names.every((name) => fields[name] === undefined || check(fields[name]));
  const valid =
    isEarlyDistributionExceptionNumber(fields.number) &&
    isNonNegative(fields.amount) &&
    optional(ANSWER_AMOUNTS, isNonNegative) &&
    optional(ANSWER_TEXTS, (field) => typeof field === "string") &&
    optional(ANSWER_YES_NO, (field) => typeof field === "boolean");
  return valid ? (value as EarlyDistributionExceptionPart) : undefined;
}

/*
 * Every exception stated for one 1099-R: the one exception, or with "99" each
 * of its parts. Undefined when none is stated or a part is unreadable (Cade asks again).
 */
export function readEarlyDistributionExceptionParts(
  factByKey: ReadonlyMap<string, unknown>,
  payerSlug: string,
  distributionId: string,
): EarlyDistributionExceptionPart[] | undefined {
  const value = factByKey.get(makeEarlyDistributionExceptionKey(payerSlug, distributionId));
  if (typeof value !== "object" || value === null) return undefined;
  const { number, parts } = value as Record<string, unknown>;
  if (number !== EXCEPTION_MORE_THAN_ONE) {
    const one = readPart(value);
    return one ? [one] : undefined;
  }
  if (!Array.isArray(parts) || parts.length === 0) return undefined;
  const read = parts.map(readPart);
  return read.every((part) => part !== undefined)
    ? (read as EarlyDistributionExceptionPart[])
    : undefined;
}
