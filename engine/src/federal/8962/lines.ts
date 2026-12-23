/* MANUAL EDIT: Part II lines 9–29 and Parts IV–V, split from bindings.ts for the file-size cap. */

import type { BindingFn, FormAccessor } from "../../defineForm.js";
import {
  MARKETPLACE_MONTHS,
  rowShowsCoverage,
  type MarketplaceCoverageAmounts,
} from "../../facts/index.js";
import { atLeast, numberOrBlank, roundDollars, sum } from "../../money.js";
import { unsupported } from "../../types.js";
import { repaymentCap2025 } from "./core.js";
import type { Form8962FilingInfo } from "./filingInfo.js";
import { annualQsehraCredit, monthlyQsehraCredit } from "./qsehra.js";
import type { Form8962 } from "./types.js";

type Info = Form8962FilingInfo;
type Form = FormAccessor<Form8962>;
type Fn = (form: Form, info: Info) => unknown;
type Row = MarketplaceCoverageAmounts;
export type Bindings = Partial<{ [K in keyof Form8962]: BindingFn<Form8962, Info, K> }>;

/* Line 11 is the annual line; lines 12–23 are January through December. */
const ANNUAL_LINE = 11;
const FIRST_MONTH_LINE = 12;

const PARTS_IV_V =
  "Line 9 Yes needs Part IV (allocating policy amounts) or Part V (the year-of-marriage calculation), which the engine does not model.";
const SLCSP_LOOKUP =
  "A blank or zero SLCSP premium on Form 1095-A column B means the taxpayer must look up the applicable SLCSP premium, which the engine does not do.";
const NO_APTC_SLCSP =
  "When no APTC was paid for a coverage month, Form 1095-A column B may be wrong and the taxpayer must determine the applicable SLCSP premium (Pub. 974; set health_coverage.ptc.applicable_slcsp_monthly).";
const SEVERAL_STATEMENTS =
  "With more than one Form 1095-A covering the same month, column (b) depends on whether the policies are in the same state, which the engine does not ask.";
const UNPAID_PREMIUM =
  "A -0- enrollment premium on Form 1095-A needs to know whether the premium was paid by the return's due date, which the engine does not ask.";

function isFullyClaimable(info: Info): boolean {
  return info.filingStatus === "married_filing_jointly"
    ? info.claimableTaxpayer === true && info.claimableSpouse === true
    : info.claimableTaxpayer === true;
}

/*
 * An MFS filer without Exception 2 or a filer (or both MFJ spouses) claimable
 * as another's dependent is not an applicable taxpayer; undefined while unanswered.
 */
export function isApplicableTaxpayer(info: Info): boolean | undefined {
  if (info.filingStatus === undefined) return undefined;
  if (isFullyClaimable(info)) return false;
  if (info.filingStatus !== "married_filing_separately") return true;
  return info.ptcMfsException;
}

/* Lines 10–29 and Parts IV–V follow line 9: a Yes needs Part IV or V. */
const afterLine9 =
  (fn: Fn): Fn =>
  (form, info) => {
    const answer = info.ptcAllocatesPolicyOrMarriageCalc;
    if (answer === undefined) return undefined;
    return answer ? unsupported(PARTS_IV_V) : fn(form, info);
  };

function columnA(row: Row | undefined) {
  if (row?.enrollmentPremium === undefined) return undefined;
  if (row.enrollmentPremium === 0) return unsupported(UNPAID_PREMIUM);
  return roundDollars(row.enrollmentPremium);
}

interface ColumnBOptions {
  row: Row | undefined;
  statementCount: number | undefined;
  slcspOverride: number | undefined;
  noAptcNeedsSlcsp: boolean;
}

function columnB({ row, statementCount, slcspOverride, noAptcNeedsSlcsp }: ColumnBOptions) {
  if (!rowShowsCoverage(row)) return undefined;
  // An unpaid premium makes column (b) -0- (…::sec::lines-12-through-23-monthly-calculation::b04–b05).
  if (row?.enrollmentPremium === 0) return unsupported(UNPAID_PREMIUM);
  if (noAptcNeedsSlcsp) return unsupported(NO_APTC_SLCSP);
  if (slcspOverride !== undefined) return roundDollars(slcspOverride);
  if ((statementCount ?? 0) > 1) return unsupported(SEVERAL_STATEMENTS);
  if (!row?.slcspPremium) return unsupported(SLCSP_LOOKUP);
  return roundDollars(row.slcspPremium);
}

function annualSlcspOverride(info: Info): number | undefined {
  const override = info.applicableSlcspMonthly;
  if (!override) return undefined;
  const monthly = info.marketplaceMonthlyTotals;
  const values = Array.from(
    { length: MARKETPLACE_MONTHS },
    (_, index) => override[index] ?? monthly?.[index]?.slcspPremium,
  );
  return values.every((value) => value !== undefined) ? sum(...values) : undefined;
}

function annualNoAptcNeedsSlcsp(info: Info): boolean {
  const monthly = info.marketplaceMonthlyTotals;
  if (monthly) {
    return monthly.some(
      (month, index) =>
        rowShowsCoverage(month) &&
        (month.advancePayment ?? 0) === 0 &&
        info.applicableSlcspMonthly?.[index] === undefined,
    );
  }
  return (
    rowShowsCoverage(info.marketplaceAnnualTotals) &&
    (info.marketplaceAnnualTotals?.advancePayment ?? 0) === 0 &&
    annualSlcspOverride(info) === undefined
  );
}

const monthsShowAdvance = (info: Info): boolean =>
  info.marketplaceMonthlyTotals?.some((month) => (month.advancePayment ?? 0) > 0) === true;

interface RowSpec {
  line: number;
  row: (form: Form, info: Info) => Row | undefined;
  statementCount: (info: Info) => number | undefined;
  slcspOverride: (info: Info) => number | undefined;
  noAptcNeedsSlcsp: (form: Form, info: Info) => boolean;
  startedAfterFirst: (info: Info) => boolean;
  contribution: keyof Form8962;
  blankAdvanceIsZero: boolean;
}

/*
 * A month whose Form 1095-A coverage began after the 1st. "To qualify for a
 * monthly credit amount, at least one individual in your tax family must be
 * enrolled in a qualified health plan on the first day of that month"; an
 * enrollment "effective on the date of the individual's birth, adoption, or
 * placement for adoption or in foster care, or on the effective date of a court
 * order" counts as of the 1st (irs-8962-inst-2025::sec::terms-you-may-need-to-know::b04,
 * b05; cfr-26-2025::sec::s1.36b-3::c-1, c-2). The stated answer
 * (PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate) decides: true, the month is a
 * coverage month as Form 1095-A reports it; false, it is not, and columns (a)
 * and (b) take -0-, as the instructions enter for the other month with no
 * monthly credit amount (lines-12-through-23-monthly-calculation::b02, b05),
 * so column (e) is 0 (QUESTIONS.md); missing, columns (a), (b) and (e) wait.
 */
type LateStart = "waits" | "not_coverage" | undefined;

function lateStartOf(spec: RowSpec, row: Row | undefined, info: Info): LateStart {
  if (!spec.startedAfterFirst(info)) return undefined;
  const effectiveSlcsp = spec.slcspOverride(info) ?? row?.slcspPremium;
  if ((row?.enrollmentPremium ?? 0) <= 0 || (effectiveSlcsp ?? 0) <= 0) return undefined;
  if (info.ptcEnrolledOnEventDate === true) return undefined;
  return info.ptcEnrolledOnEventDate === false ? "not_coverage" : "waits";
}

/* Column (a) or (b): blank while the answer waits, -0- when the month is not a coverage month. */
const zeroWhenNotCoverage =
  (late: (form: Form, info: Info) => LateStart, column: Fn): Fn =>
  (form, info) => {
    const state = late(form, info);
    if (state === "waits") return undefined;
    return state === "not_coverage" ? 0 : column(form, info);
  };

/*
 * Column (e) with a QSEHRA (W-2 box 12 code FF): line 11 by Worksheet Q over
 * the stated months, a month of lines 12–23 by its own entry, and a month the
 * QSEHRA was not provided as before (qsehra.ts). Blank while the answer or line
 * 3 (Worksheet N line 1) waits.
 */
function qsehraColumnE(line: number, smaller: number, form: Form, info: Info) {
  const months = info.qsehraMonths;
  const householdIncome = numberOrBlank(form["0.line.3_household_income"]);
  if (months === undefined || householdIncome === undefined) return undefined;
  if (line === ANNUAL_LINE) return annualQsehraCredit(months, smaller, householdIncome);
  const entry = months.find((each) => each.month === line - FIRST_MONTH_LINE + 1);
  return entry ? monthlyQsehraCredit(entry, smaller, householdIncome) : smaller;
}

/*
 * Columns (a)–(f) of line 11 or one of lines 12–23. Not an applicable
 * taxpayer: only (f). Not-lawfully-present entries are not modeled; a QSEHRA
 * reduces column (e) (qsehraColumnE).
 */
function columnBindings(spec: RowSpec): Record<string, Fn> {
  const key = `0.line.${spec.line}_col_`;
  const taking = (form: Form, info: Info) =>
    isApplicableTaxpayer(info) === true ? spec.row(form, info) : undefined;
  const late = (form: Form, info: Info) => lateStartOf(spec, taking(form, info), info);
  return {
    [`${key}a`]: zeroWhenNotCoverage(late, (form, info) => columnA(taking(form, info))),
    [`${key}b`]: zeroWhenNotCoverage(late, (form, info) =>
      columnB({
        row: taking(form, info),
        statementCount: spec.statementCount(info),
        slcspOverride: spec.slcspOverride(info),
        noAptcNeedsSlcsp: spec.noAptcNeedsSlcsp(form, info),
      }),
    ),
    [`${key}c`]: (form, info) =>
      rowShowsCoverage(taking(form, info)) ? numberOrBlank(form[spec.contribution]) : undefined,
    [`${key}d`]: (form) => {
      const slcsp = numberOrBlank(form[`${key}b`]);
      const contributed = numberOrBlank(form[`${key}c`]);
      return slcsp === undefined || contributed === undefined
        ? undefined
        : atLeast(0, slcsp - contributed);
    },
    [`${key}e`]: (form, info) => {
      if (late(form, info) === "waits") return undefined;
      const premiums = numberOrBlank(form[`${key}a`]);
      const maximum = numberOrBlank(form[`${key}d`]);
      if (premiums === undefined || maximum === undefined) return undefined;
      const smaller = Math.min(premiums, maximum);
      if (info.hasQsehra === true && isApplicableTaxpayer(info) === true) {
        return qsehraColumnE(spec.line, smaller, form, info);
      }
      return smaller;
    },
    [`${key}f`]: (form, info) => {
      const amounts = spec.row(form, info);
      if (amounts === undefined) return undefined;
      // A blank line 33 column C is $0 only when no month shows one; else the 1095-A is asked again (8962-1, resolveInfo.ts).
      const blankIsZero = spec.blankAdvanceIsZero && !monthsShowAdvance(info);
      return roundDollars(blankIsZero ? sum(amounts.advancePayment) : amounts.advancePayment);
    },
  };
}

/*
 * Line 11 when line 10 is Yes; lines 12–23 when it is No, January first.
 * Line 11's policies cover all 12 months, so its count is the year's.
 */
function calculationBindings(): Record<string, Fn> {
  const out = columnBindings({
    line: ANNUAL_LINE,
    row: (form, info) =>
      form["0.line.10_use_annual_calc_yes"] === true ? info.marketplaceAnnualTotals : undefined,
    statementCount: (info) => info.marketplaceStatementCount,
    slcspOverride: annualSlcspOverride,
    noAptcNeedsSlcsp: (_, info) => annualNoAptcNeedsSlcsp(info),
    startedAfterFirst: () => false,
    contribution: "0.line.8a_annual_contribution_amount",
    blankAdvanceIsZero: true,
  });
  for (let index = 0; index < MARKETPLACE_MONTHS; index++) {
    const month = (form: Form, info: Info) =>
      form["0.line.10_use_annual_calc_no"] === true
        ? info.marketplaceMonthlyTotals?.[index]
        : undefined;
    Object.assign(
      out,
      columnBindings({
        line: FIRST_MONTH_LINE + index,
        row: month,
        statementCount: (info) => info.marketplaceMonthlyStatementCounts?.[index],
        slcspOverride: (info) => info.applicableSlcspMonthly?.[index],
        noAptcNeedsSlcsp: (form, info) => {
          const row = month(form, info);
          return (
            rowShowsCoverage(row) &&
            (row?.advancePayment ?? 0) === 0 &&
            info.applicableSlcspMonthly?.[index] === undefined
          );
        },
        startedAfterFirst: (info) => info.marketplaceMonthStartedAfterFirst?.[index] === true,
        contribution: "0.line.8b_monthly_contribution_amount",
        blankAdvanceIsZero: false,
      }),
    );
  }
  return out;
}

/* Line 24 (column e) or 25 (column f): line 11, or lines 12–23 with a blank month left out. */
function columnTotal(form: Form, info: Info, column: "e" | "f"): number | undefined {
  if (form["0.line.10_use_annual_calc_yes"] === true)
    return numberOrBlank(form[`0.line.11_col_${column}`]);
  if (form["0.line.10_use_annual_calc_no"] !== true) return undefined;
  const amounts: number[] = [];
  for (let index = 0; index < MARKETPLACE_MONTHS; index++) {
    const month = info.marketplaceMonthlyTotals?.[index];
    const filled = column === "e" ? rowShowsCoverage(month) : month?.advancePayment !== undefined;
    if (!filled) continue;
    const amount = numberOrBlank(form[`0.line.${FIRST_MONTH_LINE + index}_col_${column}`]);
    if (amount === undefined) return undefined;
    amounts.push(amount);
  }
  return sum(...amounts);
}

/* Line 27: the excess APTC; null when line 25 is not above line 24 (lines 27–29 skipped). */
function excessAdvance(form: Form): number | null | undefined {
  const line24 = form["0.line.24_total_ptc"];
  const line25 = form["0.line.25_advance_payment_ptc"];
  if (line24 === undefined || line25 === undefined) return undefined;
  return line25 > line24 ? line25 - line24 : null;
}

/* Line 28, Table 5; null when it stays blank. The self-employed health insurance case (Pub. 974) is not modeled. */
function repaymentLimit(form: Form, info: Info): number | null | undefined {
  const excess = excessAdvance(form);
  if (excess === null) return null;
  const line5 = form["0.line.5_household_income_percent_fpl"];
  if (excess === undefined || line5 === undefined || info.filingStatus === undefined)
    return undefined;
  const cap = repaymentCap2025(info.filingStatus, line5);
  return cap < 0 ? null : cap;
}

function reconciliationBindings(): Record<string, Fn> {
  return {
    "0.line.24_total_ptc": (form, info) => {
      const applicable = isApplicableTaxpayer(info);
      if (applicable === undefined) return undefined;
      return applicable ? columnTotal(form, info, "e") : 0;
    },
    "0.line.25_advance_payment_ptc": (form, info) => columnTotal(form, info, "f"),
    "0.line.26_net_ptc": (form) => {
      const line24 = form["0.line.24_total_ptc"];
      const line25 = form["0.line.25_advance_payment_ptc"];
      if (line24 === undefined || line25 === undefined || line24 < line25) return undefined;
      return line24 - line25;
    },
    "0.line.27_excess_advance_ptc": (form) => excessAdvance(form) ?? undefined,
    "0.line.28_repayment_limitation": (form, info) => repaymentLimit(form, info) ?? undefined,
    "0.line.29_excess_advance_ptc_repayment": (form, info) => {
      const excess = excessAdvance(form);
      const limit = repaymentLimit(form, info);
      if (excess === null || excess === undefined || limit === undefined) return undefined;
      return limit === null ? excess : Math.min(excess, limit);
    },
  };
}

const gated = (bindings: Record<string, Fn>): Record<string, Fn> =>
  Object.fromEntries(Object.entries(bindings).map(([key, fn]) => [key, afterLine9(fn)]));

/* Lines 9–29. */
export function partTwoBindings(): Bindings {
  const answer = (info: Info) => info.ptcAllocatesPolicyOrMarriageCalc;
  const sameEveryMonth = (info: Info) => info.marketplaceSameEveryMonth;
  return {
    "0.line.9_allocate_or_alt_calc_yes": (_, info) => answer(info),
    "0.line.9_allocate_or_alt_calc_no": (_, info) =>
      answer(info) === undefined ? undefined : !answer(info),
    ...gated({
      "0.line.10_use_annual_calc_yes": (_, info) => sameEveryMonth(info),
      "0.line.10_use_annual_calc_no": (_, info) =>
        sameEveryMonth(info) === undefined ? undefined : !sameEveryMonth(info),
      ...calculationBindings(),
      ...reconciliationBindings(),
    }),
  } as Bindings;
}

/* Parts IV and V: blank after a line 9 No; a Yes is not modeled. */
export function partsFourFiveBindings(): Bindings {
  const columns = (lines: number[], letters: string) =>
    lines.flatMap((line) => [...letters].map((letter) => `1.line.${line}_col_${letter}`));
  const keys = [
    ...columns([30, 31, 32, 33], "abcdefg"),
    "1.line.34_allocations_complete_yes",
    "1.line.34_allocations_complete_no",
    ...columns([35, 36], "abcd"),
  ];
  return gated(Object.fromEntries(keys.map((key) => [key, () => undefined]))) as Bindings;
}
