import {
  MARKETPLACE_MONTHS,
  PREMIUM_TAX_CREDIT_KEYS,
  claimantOf,
  getClaimedDependentFacts,
  getMarketplaceCoverageFacts,
  isW2FactKey,
  readQsehraMonths,
  rowShowsCoverage,
  type MarketplaceCoverageAmounts,
  type MarketplaceCoverageFactValue,
  type W2FactValue,
} from "../../facts/index.js";
import { sum } from "../../money.js";
import {
  factsInCategory,
  filingStatusOf,
  missingInputs,
  num,
  resolveMustFile,
  text,
  type ResolverInputs,
} from "../../resolverInputs.js";
import { claimable } from "../1040/answers.js";
import type { Form8962FilingInfo } from "./filingInfo.js";

const COLUMNS = ["enrollmentPremium", "slcspPremium", "advancePayment"] as const;
const QSEHRA_CODE = "FF";

/* Resolvers see no tax year; the dependent tests read 2025 the way Schedule 8812's resolver does. */
const TAX_YEAR = 2025;

interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

/* Each column added over the rows; a column blank in every row stays blank. */
function addRows(
  rows: ReadonlyArray<MarketplaceCoverageAmounts | undefined>,
): MarketplaceCoverageAmounts {
  const out: MarketplaceCoverageAmounts = {};
  for (const column of COLUMNS) {
    const amounts = rows.map((row) => row?.[column]).filter((amount) => amount !== undefined);
    if (amounts.length > 0) out[column] = sum(...amounts);
  }
  return out;
}

/*
 * DECISION (2026-12-19, by the author, 8962-1): a Form 1095-A line 33 column
 * A or C left blank while a month of the same column shows an amount is a
 * misread form, not $0 and not the sum of the months. The instructions: "Use
 * the amounts shown on Form 1095-A, line 33 (columns A, B, and C), for
 * completing line 11. Do not use monthly amounts from Form 1095-A, lines 21
 * through 32" (irs-8962-inst-2025::sec::line-11::b01). The engine follows it:
 * the column is not added, and the form is asked again. Column B is left out:
 * a blank there is already a named gap on line 11 (b). A stated line 33
 * amount, $0 included, is used as stated.
 */
const LINE_33_COLUMNS = ["enrollmentPremium", "advancePayment"] as const;

const line33Unread = (
  statement: MarketplaceCoverageFactValue,
  column: (typeof LINE_33_COLUMNS)[number],
): boolean =>
  statement.annualTotals?.[column] === undefined &&
  statement.months.some((month) => (month?.[column] ?? 0) > 0);

const hasUnreadLine33 = (
  statement: MarketplaceCoverageFactValue,
  columns: ReadonlyArray<(typeof LINE_33_COLUMNS)[number]>,
): boolean => columns.some((column) => line33Unread(statement, column));

/* Line 33 added over every Form 1095-A, without a column that one of them leaves unread. */
function annualTotalsOf(
  statements: ReadonlyArray<MarketplaceCoverageFactValue>,
): MarketplaceCoverageAmounts {
  const added = addRows(statements.map((statement) => statement.annualTotals));
  for (const column of LINE_33_COLUMNS) {
    if (statements.some((statement) => line33Unread(statement, column))) delete added[column];
  }
  return added;
}

/* 26 CFR 1.36B-1(h): Alaska > Hawaii > other 48 states and DC. */
const povertyRank = (state: string): number => (state === "AK" ? 2 : state === "HI" ? 1 : 0);

export function highestPovertyLineState(
  candidates: ReadonlyArray<string | undefined>,
): string | undefined {
  const states = candidates
    .filter((state): state is string => typeof state === "string" && state.trim().length > 0)
    .map((state) => state.trim().toUpperCase());
  if (states.length === 0) return undefined;
  return states.reduce((best, state) => (povertyRank(state) > povertyRank(best) ? state : best));
}

function readMonthlySlcspOverride(raw: unknown): ReadonlyArray<number | undefined> | undefined {
  if (!Array.isArray(raw)) return undefined;
  const values = Array.from({ length: MARKETPLACE_MONTHS }, (_, index) => {
    const entry = raw[index];
    return typeof entry === "number" && Number.isFinite(entry) ? entry : undefined;
  });
  return values.some((value) => value !== undefined) ? values : undefined;
}

function hasQsehraBenefit(inputs: ResolverInputs): boolean {
  return factsInCategory(inputs, "wages")
    .filter((row) => isW2FactKey(row.key))
    .flatMap((row) => (row.value as W2FactValue).box12 ?? [])
    .some((entry) => entry.code.toUpperCase() === QSEHRA_CODE && entry.amount > 0);
}

function parseCoverageDate(raw: string | undefined): CalendarDate | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  const slash = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (slash) {
    const month = Number(slash[1]);
    const day = Number(slash[2]);
    const year = Number(slash[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return { year, month, day };
  }
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) return { year, month, day };
  }
  return undefined;
}

/* Prefer Part II coveredIndividuals[].startDate; fall back to policyStartDate; ignore undated records. */
function startDatesOf(statement: MarketplaceCoverageFactValue): CalendarDate[] {
  const individualDates = statement.coveredIndividuals
    .map((person) => parseCoverageDate(person.startDate))
    .filter((date): date is CalendarDate => date !== undefined);
  if (individualDates.length > 0) return individualDates;
  const policyStart = parseCoverageDate(statement.policyStartDate);
  return policyStart ? [policyStart] : [];
}

function onOrBeforeFirstOfMonth(date: CalendarDate, monthIndex: number): boolean {
  const month = monthIndex + 1;
  if (date.year !== TAX_YEAR) return date.year < TAX_YEAR;
  return date.month < month || (date.month === month && date.day <= 1);
}

/*
 * True when at least one Form 1095-A covers `monthIndex`, every covering
 * statement has start dates, and no covered individual began on or before the
 * 1st of that 2025 month (irs-8962-inst-2025::sec::terms-you-may-need-to-know::b05).
 */
function coverageStartedAfterFirst(
  statements: ReadonlyArray<MarketplaceCoverageFactValue>,
  monthIndex: number,
): boolean {
  const covering = statements.filter((statement) => rowShowsCoverage(statement.months[monthIndex]));
  if (covering.length === 0) return false;
  const datedSets = covering.map(startDatesOf);
  if (datedSets.some((dates) => dates.length === 0)) return false;
  return !datedSets.flat().some((date) => onOrBeforeFirstOfMonth(date, monthIndex));
}

/* A month whose coverage began after the 1st and whose Form 1095-A reports premiums: lines 12–23 ask the event-date answer. */
const lateMonthWithPremiums = (
  startedAfterFirst: ReadonlyArray<boolean>,
  monthly: ReadonlyArray<MarketplaceCoverageAmounts>,
): boolean =>
  startedAfterFirst.some((late, index) => late && (monthly[index]?.enrollmentPremium ?? 0) > 0);

function sameEveryMonth(
  statement: MarketplaceCoverageFactValue,
  slcspOverride: ReadonlyArray<number | undefined> | undefined,
): boolean {
  if (statement.months.length !== MARKETPLACE_MONTHS) return false;
  const firstEnrollment = statement.months[0].enrollmentPremium;
  const firstSlcsp = slcspOverride?.[0] ?? statement.months[0].slcspPremium;
  return statement.months.every(
    (month, index) =>
      month.enrollmentPremium !== undefined &&
      month.enrollmentPremium === firstEnrollment &&
      (slcspOverride?.[index] ?? month.slcspPremium) === firstSlcsp,
  );
}

/*
 * irs-8962-inst-2025::sec::who-must-file::b01: file Form 8962 when APTC was
 * paid (any Form 1095-A column C amount) or when taking the PTC. A taxpayer
 * (or both MFJ spouses) claimable as another's dependent does not file Form 8962
 * (::who-must-file::b02). Taking the PTC with no APTC is decisions.scope.must_file_8962.
 */
export function resolve8962Info(inputs: ResolverInputs): Form8962FilingInfo {
  const coverageFacts = getMarketplaceCoverageFacts(inputs.facts);
  const statements = coverageFacts.map((fact) => fact.value);
  const annual = annualTotalsOf(statements);
  const monthly = Array.from({ length: MARKETPLACE_MONTHS }, (_, index) =>
    addRows(statements.map((statement) => statement.months[index])),
  );
  const monthlyCounts = Array.from(
    { length: MARKETPLACE_MONTHS },
    // The column (b) rules are per month (lines 12–23).
    (_, index) =>
      statements.filter((statement) => rowShowsCoverage(statement.months[index])).length,
  );
  const { claimableTaxpayer, claimableSpouse } = claimable(inputs);
  const status = filingStatusOf(inputs);
  const fullyClaimable =
    status === "married_filing_jointly"
      ? claimableTaxpayer === true && claimableSpouse === true
      : claimableTaxpayer === true;
  const aptcPaid =
    (annual.advancePayment ?? 0) > 0 || monthly.some((month) => (month.advancePayment ?? 0) > 0);
  const resolution = resolveMustFile(inputs.decisionByKey, {
    explicitKey: "decisions.scope.must_file_8962",
    fallbacks: [
      {
        rule: "fallback: Form 1095-A column C shows APTC",
        value: aptcPaid && !fullyClaimable,
      },
    ],
  });
  const mfsException = inputs.factByKey.get(PREMIUM_TAX_CREDIT_KEYS.mfsException);
  const allocates = inputs.factByKey.get(PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc);
  const slcspOverride = readMonthlySlcspOverride(
    inputs.factByKey.get(PREMIUM_TAX_CREDIT_KEYS.applicableSlcspMonthly),
  );
  const startedAfterFirst = Array.from({ length: MARKETPLACE_MONTHS }, (_, index) =>
    coverageStartedAfterFirst(statements, index),
  );
  const eventDate = inputs.factByKey.get(PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate);
  const takesPtc =
    !fullyClaimable && (status !== "married_filing_separately" || mfsException === true);
  const asksEventDate = takesPtc && lateMonthWithPremiums(startedAfterFirst, monthly);
  const povertyLineState = highestPovertyLineState([
    text(inputs, "identity.address.state"),
    ...statements.map((statement) => statement.address?.state),
    text(inputs, PREMIUM_TAX_CREDIT_KEYS.povertyLineState),
  ]);
  // Line 1, the tax family: a child released to the other parent on Form 8332 is not claimed.
  const dependentCount = getClaimedDependentFacts(
    inputs.facts,
    TAX_YEAR,
    claimantOf(inputs),
  ).length;
  // Line 2b: asked once a dependent is claimed; with none there is nothing to add.
  const dependentsModifiedAgi =
    dependentCount > 0 ? num(inputs, PREMIUM_TAX_CREDIT_KEYS.dependentsModifiedAgi) : 0;
  const files = resolution.value === true;
  const mfs = status === "married_filing_separately";
  // Column (e) with a QSEHRA needs its months and amounts (qsehra.ts).
  const hasQsehra = hasQsehraBenefit(inputs);
  const qsehraMonths = readQsehraMonths(inputs.factByKey.get(PREMIUM_TAX_CREDIT_KEYS.qsehra));
  const asksQsehra = takesPtc && hasQsehra;
  const annualCalculation =
    statements.length > 0
      ? statements.every((statement) => sameEveryMonth(statement, slcspOverride)) &&
        !startedAfterFirst[0]
      : undefined;
  /*
   * Line 11 reads line 33; lines 12–23 do not (irs-8962-inst-2025::sec::lines-12-through-23::b01).
   * A filer who does not take the credit completes only column (f) (::line-11-annual-totals::b01).
   */
  const readColumns = takesPtc ? LINE_33_COLUMNS : (["advancePayment"] as const);
  const unreadLine33 =
    annualCalculation === true
      ? coverageFacts
          .filter((fact) => hasUnreadLine33(fact.value, readColumns))
          .map((fact) => fact.key)
      : [];
  return {
    mustFile: { "form-8962": resolution },
    missingInputs: {
      "form-8962": files
        ? [
            ...missingInputs({
              [PREMIUM_TAX_CREDIT_KEYS.allocatesPolicyOrMarriageCalc]: allocates,
              [PREMIUM_TAX_CREDIT_KEYS.dependentsModifiedAgi]: dependentsModifiedAgi,
              ...(mfs ? { [PREMIUM_TAX_CREDIT_KEYS.mfsException]: mfsException } : {}),
              ...(asksEventDate
                ? { [PREMIUM_TAX_CREDIT_KEYS.enrolledOnEventDate]: eventDate }
                : {}),
              ...(asksQsehra ? { [PREMIUM_TAX_CREDIT_KEYS.qsehra]: qsehraMonths } : {}),
            }),
            ...unreadLine33,
          ]
        : [],
    },
    ptcMfsException: typeof mfsException === "boolean" ? mfsException : undefined,
    ptcAllocatesPolicyOrMarriageCalc: typeof allocates === "boolean" ? allocates : undefined,
    marketplaceStatementCount: statements.length,
    marketplaceAnnualTotals: statements.length > 0 ? annual : undefined,
    marketplaceMonthlyTotals: statements.length > 0 ? monthly : undefined,
    marketplaceMonthlyStatementCounts: statements.length > 0 ? monthlyCounts : undefined,
    marketplaceSameEveryMonth: annualCalculation,
    marketplaceMonthStartedAfterFirst: startedAfterFirst.some(Boolean)
      ? startedAfterFirst
      : undefined,
    ptcEnrolledOnEventDate: typeof eventDate === "boolean" ? eventDate : undefined,
    applicableSlcspMonthly: slcspOverride,
    ptcPovertyLineState: povertyLineState,
    hasQsehra,
    qsehraMonths,
    claimableTaxpayer,
    claimableSpouse,
    dependentCount,
    dependentsModifiedAgi,
  };
}
