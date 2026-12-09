/*
 * Form 8997: one fact per qualified opportunity fund (QOF) investment that the
 * taxpayer held at any time during the tax year
 * (irs-8997-form-2025::sec::c-straddle-s::b01, "Who Must File"). The taxpayer
 * states each value from the fund's statement and last year's Form 8997: the
 * fund's EIN, the date of the investment, the deferred gain it holds and the
 * events of the year. A sale of the fund interest is also a trade fact when a
 * Form 1099-B reports it; this fact holds only what Form 8997 prints.
 *
 * A second fact, keyed next to the investment, holds the deferred gain that
 * remains at the end of the year when an event of the year changed it
 * (qofYearEndGainKeyOf). Form 8997 asks for it; with no event the deferred gain
 * at the end is the gain at the start (or the gain deferred this year).
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * Deferred gain by its character: column (e) short-term, column (f) long-term
 * (irs-8997-form-2025::sec::part-i::b01, "use the appropriate column (either (e)
 * or (f)) depending on whether the remaining deferred capital gain in the fund
 * was a short-term or a long-term capital gain"). Absent: none in that column.
 * One investment can defer both (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02).
 */
export interface QofGainAmounts {
  shortTerm?: number;
  longTerm?: number;
}

/*
 * Column (d), the special gain code of where the deferred gain came from
 * (irs-8997-form-2025::sec::purpose-of-form::b02, c-straddle-s::b01): A section
 * 1256 gain, B Form 4797 (section 1231), C straddle(s), D collectibles, E exempt
 * by treaty, F deferred gain relating to a noninclusion transfer (an investment
 * received from another taxpayer). Absent: a gain with no special code (a sale
 * on Form 8949). G and H are not origins: the engine prints them on the basis
 * adjustment rows of Part III. An investment the taxpayer transferred to
 * another taxpayer keeps its own code here: its event names the transferee
 * (QofEventValue.transferee), and the engine prints code F on its row.
 */
export type QofOriginCode = "A" | "B" | "C" | "D" | "E" | "F";

export const QOF_ORIGIN_CODES: readonly QofOriginCode[] = ["A", "B", "C", "D", "E", "F"];

/* The 5-year (code G) or 7-year (code H) basis increase (irs-8997-form-2025::sec::part-iii::b02). */
export type QofHoldingPeriod = "5_year" | "7_year";

/*
 * One event of the tax year in Part III (irs-8997-form-2025::sec::part-iii::b01):
 * a sale or other transfer, a distribution, a worthless interest, a fund that
 * ceased to be a QOF, or a transfer that is an exception.
 */
export interface QofEventValue {
  /* Column (b), YYYY-MM-DD, in the tax year. */
  date: string;
  /*
   * Column (c), as the taxpayer words it: "Sale of 100 shares", "Gift of 25%
   * interest", "Distribution of $1,000". For an exception, the word "Exception"
   * and the paragraph of Regulations section 1.1400Z2(b)-1(c) it cites.
   */
  description: string;
  /*
   * Columns (e) and (f): the previously deferred gain now included in income.
   * Absent: the event is an exception and no deferred gain is included, so
   * columns (d) to (f) stay blank (part-iii::b01).
   */
  includedGain?: QofGainAmounts;
  /*
   * The basis increase for a 5-year or 7-year holding period, reported on its
   * own row with "Adjustment to basis 5-year" or "7-year" in column (c) and
   * code G or H in column (d) (part-iii::b02). Absent: none.
   */
  basisAdjustment?: { holdingPeriod: QofHoldingPeriod; amount: QofGainAmounts };
  /*
   * Present when the event disposed of all or part of the investment (a sale,
   * an exchange, a gift): whether the fund or another third party sent a Form
   * 1099-B for it (the Part III box, part-iii::b02; Schedule D's question,
   * irs-1040sd-inst-2025::sec::disposal-of-qof::b01). Absent: not a disposition
   * (a distribution, a fund that ceased to be a QOF).
   */
  disposition?: { form1099BReceived: boolean };
  /*
   * Present when the event transferred the investment to another taxpayer in a
   * transaction that was, in whole or in part, not an inclusion event (a
   * transfer to a grantor trust, a contribution to a partnership): the
   * transferee's name and TIN. Part I or Part II then prints them and the date
   * in column (c), and code F in column (d)
   * (irs-8997-form-2025::sec::part-i::b02, part-ii::b02). Absent: none.
   */
  transferee?: { name: string; tin: string };
}

export interface QofInvestmentFactValue {
  /* Column (a): the fund's employer identification number, "12-3456789". */
  qofEin: string;
  /* Column (b), YYYY-MM-DD. */
  dateAcquired: string;
  /*
   * The tax year of the sale whose gain this investment deferred. The 180-day
   * window can start in the year before the investment
   * (irs-8997-form-2025::sec::purpose-of-form::b02), and the deferral belongs
   * to the return of the gain's year: "Part I ... Due to Deferrals Prior to
   * Beginning of Tax Year", "Part II Current Tax Year Capital Gains Deferred"
   * (face-part-i::b01, face-part-ii::b01). Absent: the year of dateAcquired.
   * Not used with code F, where the date of the transfer decides (part-ii::b01).
   */
  gainYear?: number;
  /*
   * Column (c): "100 shares", "25% interest". For an investment received from
   * another taxpayer in a noninclusion transfer, the transferor's name, TIN and
   * the date of the transfer (part-i::b01), with code F.
   */
  description: string;
  specialGainCode?: QofOriginCode;
  /*
   * For a deferral of an earlier year: the deferred gain that remained in the
   * fund at the start of the year (last year's Form 8997 Part IV). For a
   * deferral of a gain of the tax year: the eligible gain deferred by it, the
   * amount the Form 8949 code Z row removes.
   */
  deferredGain: QofGainAmounts;
  /*
   * The investment continues an investment in another QOF (a reorganization):
   * that fund's EIN, printed in Part IV column (c) after "Formerly"
   * (irs-8997-form-2025::sec::part-iv::b01). Absent: none.
   */
  formerQofEin?: string;
  /* Part III: the events of the tax year, in date order. Absent or empty: none. */
  events?: QofEventValue[];
  /* Part IV lists the investment only when the taxpayer still holds it at the end of the year. */
  heldAtYearEnd: boolean;
  /*
   * California taxed the gain this investment deferred, in the year it was
   * realized: California does not allow the deferral, so a California resident
   * then was taxed on it (ca-540-sched-d-inst-2025::sec::line-1::b05). False
   * when the taxpayer was not a California resident then. Asked of an
   * investment whose deferred gain is included in 2025 on a return with
   * Schedule D (540) (state/ca/schedule-d-ca/qof.ts). Absent: not asked.
   */
  californiaTaxedGain?: boolean;
}

export interface QofInvestmentFact {
  key: string;
  value: QofInvestmentFactValue;
}

/*
 * The first day of the 180-day period of the gain deferred in each column, by
 * the investment's key: "the investment in the QOF must have occurred within
 * the 180-day period beginning on the date the deferred gain was realized"
 * (irs-8949-inst-2025::sec::how-to-report-an-election-to-defer-tax-on::b02;
 * 26 U.S.C. 1400Z-2(a)(1)(A)). The period "begins on the day on which the gain
 * would be recognized" (26 CFR 1.1400Z2(a)-1(b)(7)(i)): the date of the sale,
 * or for a gain of a partnership, an S corporation, an estate or a trust, an
 * installment sale or a capital gain dividend, the day the regulations name
 * (1.1400Z2(a)-1(c)). A column that groups the gains of several sales states
 * the earliest. YYYY-MM-DD; asked for a deferral of the tax year.
 */
export interface QofPeriodStarts {
  shortTerm?: string;
  longTerm?: string;
}

const QOF_CATEGORY = "capital_gains";
const QOF_PREFIX = "qof_investment.";
const YEAR_END_SUFFIX = ".deferred_gain_at_year_end";
const PERIOD_START_SUFFIX = ".period_start";

export function makeQofInvestmentFactKey(investmentSlug: string): string {
  return `${QOF_PREFIX}${investmentSlug}`;
}

export function isQofInvestmentFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && `${parts[0]}.` === QOF_PREFIX && parts[1] !== "";
}

/* The answer Part IV asks for an investment that an event of the year changed: a QofGainAmounts. */
export function qofYearEndGainKeyOf(investmentKey: string): string {
  return `${investmentKey}${YEAR_END_SUFFIX}`;
}

/* The answer that dates the 180-day period of a deferral of the tax year: a QofPeriodStarts. */
export function qofPeriodStartKeyOf(investmentKey: string): string {
  return `${investmentKey}${PERIOD_START_SUFFIX}`;
}

/* The stated period starts, by the investment's key. */
export function getQofPeriodStarts(facts: ReadonlyArray<FactRow>): Map<string, QofPeriodStarts> {
  const out = new Map<string, QofPeriodStarts>();
  for (const row of facts) {
    if (row.category !== QOF_CATEGORY || !row.key.endsWith(PERIOD_START_SUFFIX)) continue;
    const investmentKey = row.key.slice(0, row.key.length - PERIOD_START_SUFFIX.length);
    if (isQofInvestmentFactKey(investmentKey)) out.set(investmentKey, row.value as QofPeriodStarts);
  }
  return out;
}

/* Every investment fact, in the order recorded: the order of the rows. */
export function getQofInvestmentFacts(facts: ReadonlyArray<FactRow>): QofInvestmentFact[] {
  return facts
    .filter((row) => row.category === QOF_CATEGORY && isQofInvestmentFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as QofInvestmentFactValue }));
}

/* The stated year-end amounts, by the investment's key. */
export function getQofYearEndGains(facts: ReadonlyArray<FactRow>): Map<string, QofGainAmounts> {
  const out = new Map<string, QofGainAmounts>();
  for (const row of facts) {
    if (row.category !== QOF_CATEGORY || !row.key.endsWith(YEAR_END_SUFFIX)) continue;
    const investmentKey = row.key.slice(0, row.key.length - YEAR_END_SUFFIX.length);
    if (isQofInvestmentFactKey(investmentKey)) out.set(investmentKey, row.value as QofGainAmounts);
  }
  return out;
}

const isAmount = (value: unknown): boolean =>
  value === undefined || (typeof value === "number" && Number.isFinite(value) && value >= 0);

/* Both columns are amounts of 0 or more, and at least one is present when `needsOne`. */
export function isQofGainAmounts(value: unknown, needsOne: boolean): value is QofGainAmounts {
  if (typeof value !== "object" || value === null) return false;
  const { shortTerm, longTerm } = value as QofGainAmounts;
  if (!isAmount(shortTerm) || !isAmount(longTerm)) return false;
  return !needsOne || shortTerm !== undefined || longTerm !== undefined;
}
