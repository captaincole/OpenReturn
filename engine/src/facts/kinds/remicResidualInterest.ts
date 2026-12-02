/*
 * Schedule E Part IV: a residual interest in a real estate mortgage investment
 * conduit (REMIC). "If you are the holder of a residual interest in a REMIC, use
 * Part IV to report your total share of the REMIC's taxable income or loss for
 * each quarter included in your tax year. You should receive Schedule Q (Form
 * 1066) and instructions from the REMIC for each quarter. Do not attach
 * Schedule(s) Q to your return" (irs-1040se-inst-2025::sec::part-iv::b01).
 *
 * One fact per REMIC. Each amount is the year's total of the four quarterly
 * Schedules Q, as the taxpayer states it from them: the engine does not read a
 * Schedule Q. A holder of a regular interest reports interest on Form 1040 line
 * 2b instead (part-iv-2::b01), so a regular interest is never this fact.
 */

type FactRow = { key: string; value: unknown; category: string };

export type RemicOwner = "taxpayer" | "spouse";

export interface RemicResidualInterestFactValue {
  /* Whose interest it is. Absent: the taxpayer. A spouse's is on a joint return only. */
  owner?: RemicOwner;
  /* Line 38 column (a): the REMIC's name. */
  remicName: string;
  /* Line 38 column (b): the REMIC's employer identification number, "00-0000000". */
  remicEin: string;
  /*
   * Line 38 column (c): "the total of the amounts shown on Schedule(s) Q (Form
   * 1066), line 2c" (part-iv-2::b01), the excess inclusion. 0 when every line 2c is 0.
   */
  excessInclusion: number;
  /*
   * Line 38 column (d): the total of the Schedules Q line 1b, taxable income; a
   * net loss is negative. A quarter's net loss counts only up to the holder's
   * basis in the interest (section 860C(e)(2)): the taxpayer states the amount
   * after that limit; the engine holds no basis (QUESTIONS.md of schedule-e).
   */
  taxableIncomeOrNetLoss: number;
  /* Line 38 column (e): "the amount(s) shown on Schedule(s) Q (Form 1066), line 3b" (part-iv-2::b02). */
  line3bIncome: number;
}

/* The answers as recorded; an answer of the wrong type is left out. */
export type ParsedRemicResidualInterest = Partial<RemicResidualInterestFactValue>;

export interface RemicResidualInterestFact {
  key: string;
  owner: RemicOwner;
  value: ParsedRemicResidualInterest;
  /* The answers line 38 needs that the fact does not hold. */
  missing: string[];
}

const REMIC_CATEGORY = "investment_income";
const REMIC_PREFIX = "remic_residual.";

export function makeRemicResidualInterestFactKey(remicSlug: string): string {
  return `${REMIC_PREFIX}${remicSlug}`;
}

export function isRemicResidualInterestFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === REMIC_PREFIX && parts[1] !== "";
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string | undefined =>
  typeof value === "string" && value.trim() !== "" ? value.trim() : undefined;

const amountOf = (value: unknown): number | undefined =>
  typeof value === "number" && Number.isFinite(value) ? value : undefined;

const ownerOf = (value: unknown): RemicOwner | undefined =>
  value === "taxpayer" || value === "spouse" ? value : undefined;

function answersOf(row: Record<string, unknown>): ParsedRemicResidualInterest {
  return {
    owner: ownerOf(row.owner),
    remicName: textOf(row.remicName),
    remicEin: textOf(row.remicEin),
    excessInclusion: amountOf(row.excessInclusion),
    taxableIncomeOrNetLoss: amountOf(row.taxableIncomeOrNetLoss),
    line3bIncome: amountOf(row.line3bIncome),
  };
}

/* Every column of line 38 is printed: each answer is needed. An excess inclusion below 0 is not one. */
export function missingRemicAnswers(value: ParsedRemicResidualInterest): string[] {
  const needed: Array<[string, unknown]> = [
    ["remicName", value.remicName],
    ["remicEin", value.remicEin],
    ["excessInclusion", (value.excessInclusion ?? -1) >= 0 ? value.excessInclusion : undefined],
    ["taxableIncomeOrNetLoss", value.taxableIncomeOrNetLoss],
    ["line3bIncome", value.line3bIncome],
  ];
  return needed.filter(([, answer]) => answer === undefined).map(([name]) => name);
}

/* Every REMIC residual interest fact, in the order recorded. */
export function getRemicResidualInterestFacts(
  facts: ReadonlyArray<FactRow>,
): RemicResidualInterestFact[] {
  return facts
    .filter((row) => row.category === REMIC_CATEGORY && isRemicResidualInterestFactKey(row.key))
    .map((row) => {
      const value = isRecord(row.value) ? answersOf(row.value) : {};
      return {
        key: row.key,
        owner: value.owner ?? "taxpayer",
        value,
        missing: missingRemicAnswers(value),
      };
    });
}
