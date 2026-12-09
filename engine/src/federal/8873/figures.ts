/*
 * Each Form 8873 from its fact (facts/kinds/extraterritorialIncome.ts): its
 * lines (lines.ts, exclusion.ts), why a line cannot be figured, and the
 * schedule line 52 goes to. This file reads only facts, so the facts layer
 * (facts/kinds/activitiesOnReturn.ts) can call it.
 */

import { statedBusinessesOnReturn } from "../../facts/kinds/business.js";
import {
  DATE_OF_DEATH_KEYS,
  readDateOfDeath,
  type DateOfDeath,
} from "../../facts/kinds/deceasedTaxpayer.js";
import {
  hasEligibleEtiTransactionDates,
  readExtraterritorialIncomeFacts,
  type ExtraterritorialIncomeFact,
} from "../../facts/kinds/extraterritorialIncome.js";
import {
  INTERNATIONAL_BOYCOTT_REPORT_KEY,
  agreesToBoycott,
  controlledCorporationCooperated,
  readInternationalBoycottReport,
} from "../../facts/kinds/internationalBoycott.js";
import {
  INTERNATIONAL_BOYCOTT_FACTOR_KEY,
  readInternationalBoycottFactor,
} from "../../facts/kinds/internationalBoycottFactor.js";
import { statedRentalsOnReturn } from "../../facts/kinds/rental.js";
import { roundToPlaces, sum, wholePart } from "../../money.js";
import { BOYCOTT_FACTOR_PLACES } from "../5713-schedule-a/lines.js";
import { scheduleACopies } from "../5713-schedule-a/schedules.js";
import { exclusionAmount, partIVLines, type PartIVLines } from "./exclusion.js";
import {
  partIIILines,
  partIILines,
  receiptLines,
  type PartIIILines,
  type PartIILines,
} from "./lines.js";

type FactRow = { key: string; value: unknown; category: string };

/* "The foreign economic process requirements do not apply to taxpayers whose foreign trading gross receipts for the tax year are $5 million or less" (foreign-economic::b03). */
export const ECONOMIC_PROCESS_EXCEPTION_LIMIT = 5_000_000;
/* Managerial services count only when "at least 50% of its foreign trading gross receipts" come from items 1, 2 and 3 (foreign-trading::b02). */
export const MANAGERIAL_SHARE_MINIMUM = 0.5;

export interface Form8873Copy {
  key: string;
  fact: ExtraterritorialIncomeFact["value"];
  /* Line 4a: the receipts of the return and its related persons are $5 million or less. */
  excepted: boolean;
  /* Lines 6–21; undefined while line 4b waits or with a gap. */
  part2?: PartIILines;
  /* Lines 22–36: only with marginal costing stated and line 20 above 0. */
  part3?: PartIIILines;
  /* Lines 37–52: only with line 20 above 0. */
  part4?: PartIVLines;
  /* Why the amount lines are unsupported. */
  gap?: string;
  /* Why lines 45–52 are unsupported (the alternative line is not figured, or boycott factor waits/is gapped). */
  part4Gap?: string;
  /* True when Part IV has positive qualifying foreign trade income and requires Schedule A (Form 5713) for line 50. */
  boycottReductionNeedsFactor?: boolean;
  /* Why line 52 has no schedule to go to. */
  placementGap?: string;
  /* Line 4b waits for the foreign direct cost test. */
  waits: boolean;
}

const NOT_BEFORE_2005 = (key: string) =>
  `${key} does not certify that its transactions were entered into before 2005: the exclusion was repealed "for transactions after 2004" (irs-8873-inst-2025::sec::eti-repeal::b01), and the binding contract exception ended "for tax years beginning after May 17, 2006" (binding-contract-exception::b01), so nothing on this form can qualify in 2025.`;
const NOT_AFTER_SEPT_30_2000 = (key: string) =>
  `${key} does not certify that its transactions occurred after September 30, 2000: the ETI exclusion applies only "with respect to transactions after September 30, 2000" (irs-8873-inst-2025::sec::eligible-transactions::b01), so nothing on this form can qualify.`;
const SHORT_YEAR_ANNUALIZATION =
  'A decedent\'s 2025 return includes a short tax year of less than 12 months (IRC § 443(a)(2); 26 CFR §§ 1.443-1(a)(2), 1.6013-1(d)(1)), and the $5 million foreign economic process exception "is determined on an annualized basis" (irs-8873-inst-2025::sec::foreign-economic::b03). Because annualized receipts could exceed $5,000,000 and the 2025 Form 8873 instructions omit a days-vs-months and related-person annualization formula, the engine cannot determine line 4a or the exclusion.';
const PART_OF_LINE = (key: string, part: number, whole: number) =>
  `${key} states more on line ${part} than on line ${whole}: line ${part} is "the amount from line ${whole}, column (a), attributable to the sale of property formerly leased" (irs-8873-face-2025::sec::face-part-ii::b01).`;
const LINE_14_OVER = (key: string) =>
  `${key} states more on line 14 than lines 6, 9, 12 and 13 hold after lines 7 and 10: "Do not include any amounts already included on lines 7, 8, 10, or 11 in column (b)" (irs-8873-face-2025::sec::face-part-ii::b02).`;
const MANAGERIAL_SHARE = (share: number) =>
  `Managerial services (line 13) count only when at least 50% of the year's foreign trading gross receipts come from sales, leases and their related services (irs-8873-inst-2025::sec::foreign-trading::b02); this return's share is ${share}%. Record the forms without the managerial receipts and their costs.`;
const GROUP_OVER_LIMIT =
  'A grouping election files a tabular schedule; "If your foreign trading gross receipts are $5 million or less for the tax year, you may file a separate Form 8873 for each group" (irs-8873-inst-2025::sec::line-5c::b04). These receipts are over $5 million, and the engine writes no tabular schedule.';
const GROUP_LEASING = (key: string) =>
  `${key} groups its transactions and states column (b) amounts: "you may not report foreign sale and leasing income in column (b) of Part II of the form on the basis of groups" (irs-8873-inst-2025::sec::reporting-of-transactions::b01).`;
const UNPLACED = (key: string, activity: string) =>
  `${key} names ${activity}, which is not on this return: line 52 goes on the "Other" expense line of that activity's Schedule C or Schedule E (irs-8873-inst-2025::sec::line-52::b01).`;

const TAX_YEAR = 2025;
const DAYS_IN_TAX_YEAR = 365;
const MONTHS_IN_YEAR = 12;
const DAYS_IN_MONTH_2025 = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

interface ShortPeriod {
  days: number;
  completedMonths: number;
}

function deathDateOf(facts: ReadonlyArray<FactRow>, key: string): DateOfDeath | undefined {
  const row = facts.filter((fact) => fact.key === key).slice(-1)[0];
  return readDateOfDeath(row?.value);
}

function shortPeriod2025(death: DateOfDeath | undefined): ShortPeriod | undefined {
  if (death === undefined || death.year !== TAX_YEAR) return undefined;
  const monthLength = DAYS_IN_MONTH_2025[death.month - 1];
  if (monthLength === undefined) return undefined;
  const day = Math.min(death.day, monthLength);
  const priorDays = DAYS_IN_MONTH_2025.slice(0, death.month - 1).reduce(
    (sum, monthDays) => sum + monthDays,
    0,
  );
  const days = priorDays + day;
  if (days >= DAYS_IN_TAX_YEAR) return undefined;
  const completedMonths = death.month - 1 + (day === monthLength ? 1 : 0);
  return { days, completedMonths };
}

/*
 * IRC § 443(a)(2), 26 CFR § 1.443-1(a)(2), and 26 CFR § 1.6013-1(d)(1):
 * a decedent's final taxable year ends on the date of death (< 12 months).
 * On a non-joint return, inspect the taxpayer; on MFJ, inspect either/both spouses.
 */
function shortestDecedentPeriod(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): ShortPeriod | undefined {
  const keys = joint
    ? [DATE_OF_DEATH_KEYS.taxpayer, DATE_OF_DEATH_KEYS.spouse]
    : [DATE_OF_DEATH_KEYS.taxpayer];
  const periods = keys
    .map((key) => shortPeriod2025(deathDateOf(facts, key)))
    .filter((period): period is ShortPeriod => period !== undefined);
  if (periods.length === 0) return undefined;
  return periods.reduce((shortest, next) => (next.days < shortest.days ? next : shortest));
}

function couldExceedLimitWhenAnnualized(total: number, period: ShortPeriod): boolean {
  if (total <= 0) return false;
  if (total * DAYS_IN_TAX_YEAR > ECONOMIC_PROCESS_EXCEPTION_LIMIT * period.days) return true;
  if (
    period.completedMonths > 0 &&
    total * MONTHS_IN_YEAR > ECONOMIC_PROCESS_EXCEPTION_LIMIT * period.completedMonths
  ) {
    return true;
  }
  return false;
}

function shortYearGapOf(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
  unannualizedTotal: number,
): string | undefined {
  if (unannualizedTotal > ECONOMIC_PROCESS_EXCEPTION_LIMIT) return undefined;
  const period = shortestDecedentPeriod(facts, joint);
  if (period === undefined) return undefined;
  return couldExceedLimitWhenAnnualized(unannualizedTotal, period)
    ? SHORT_YEAR_ANNUALIZATION
    : undefined;
}

function dateGap(form: ExtraterritorialIncomeFact): string | undefined {
  if (!form.value.transactionsBefore2005) return NOT_BEFORE_2005(form.key);
  if (!form.value.transactionsAfterSept302000) return NOT_AFTER_SEPT_30_2000(form.key);
  return undefined;
}

/* The facts that claim receipts this year: certified as transactions after September 30, 2000 and before 2005. */
function certified(forms: ReadonlyArray<ExtraterritorialIncomeFact>) {
  return forms.filter((form) => hasEligibleEtiTransactionDates(form.value));
}

/* The return's totals for the tests that read the whole tax year. */
function yearTotals(forms: ReadonlyArray<ExtraterritorialIncomeFact>) {
  const lines = certified(forms).map((form) => receiptLines(form.value.receipts));
  const receipts = sum(...lines.map((line) => line.line15));
  const fromProperty = sum(
    ...lines.map((line) => sum(line.line6, line.line8, line.line9, line.line11)),
  );
  const related = Math.max(0, ...forms.map((form) => form.value.relatedPersonsReceipts ?? 0));
  return { receipts, fromProperty, related };
}

/* Why one form's stated receipts break the form's own lines; undefined when they fit. */
function receiptsGap(form: ExtraterritorialIncomeFact): string | undefined {
  const lines = receiptLines(form.value.receipts);
  if (sum(lines.line7) > sum(lines.line6)) return PART_OF_LINE(form.key, 7, 6);
  if (sum(lines.line10) > sum(lines.line9)) return PART_OF_LINE(form.key, 10, 9);
  const room =
    sum(lines.line6) -
    sum(lines.line7) +
    sum(lines.line9) -
    sum(lines.line10) +
    sum(lines.line12, lines.line13);
  return sum(lines.line14) > room ? LINE_14_OVER(form.key) : undefined;
}

function groupGap(form: ExtraterritorialIncomeFact, receipts: number): string | undefined {
  if (form.value.reportingBasis !== "group_of_transactions") return undefined;
  if (receiptLines(form.value.receipts).line16 !== undefined) return GROUP_LEASING(form.key);
  return receipts > ECONOMIC_PROCESS_EXCEPTION_LIMIT ? GROUP_OVER_LIMIT : undefined;
}

function managerialGap(form: ExtraterritorialIncomeFact, totals: ReturnType<typeof yearTotals>) {
  if (!(sum(form.value.receipts.managerial) > 0) || totals.receipts === 0) return undefined;
  const share = totals.fromProperty / totals.receipts;
  return share < MANAGERIAL_SHARE_MINIMUM ? MANAGERIAL_SHARE(wholePart(share * 100)) : undefined;
}

type EtiBoycottState =
  | { kind: "none" }
  | { kind: "factor"; factor: number }
  | { kind: "gap"; reason: string; needsFactor: boolean };

const BOYCOTT_REPORT_MALFORMED = `The ${INTERNATIONAL_BOYCOTT_REPORT_KEY} fact is malformed, so Form 8873 cannot determine whether an international boycott reduction applies on line 50 (irs-5713-schc-form-2025::sec::face-page-2::b01).`;
const BOYCOTT_CONTROLLED_CORP_GAP =
  "Form 5713 line 7e reports that a section 304(c)-controlled corporation participated in or cooperated with an international boycott, presumed to be participation or cooperation by the controlling person under IRC § 999(e)(1), which reduces qualifying foreign trade income on Form 8873 line 50; the engine has no fact for rebuttal or that corporation's boycott operations.";
const BOYCOTT_FACTOR_MISSING = `The return has an international boycott agreement (Form 5713 line 12), which requires reducing Form 8873 qualifying foreign trade income on line 50 using Schedule A (Form 5713) (irs-5713-schc-form-2025::sec::face-page-2::b01); Form 8873 waits for ${INTERNATIONAL_BOYCOTT_FACTOR_KEY}.`;
const BOYCOTT_FACTOR_MALFORMED = `The ${INTERNATIONAL_BOYCOTT_FACTOR_KEY} fact is malformed, so Form 8873 cannot figure the international boycott reduction on line 50 (irs-5713-schc-form-2025::sec::face-page-2::b01).`;
const BOYCOTT_FACTOR_WAITING = (ids: readonly string[]) =>
  `Schedule A (Form 5713) waits for boycott operation amounts (${ids.join(", ")}) in ${INTERNATIONAL_BOYCOTT_FACTOR_KEY}, so Form 8873 cannot figure the international boycott reduction on line 50 (irs-5713-schc-form-2025::sec::face-page-2::b01).`;

/*
 * Direct fact-level read of Schedule A (Form 5713)'s combined boycott factor
 * (5713-schedule-c-F5) without importing resolvers, keeping activitiesOnReturn.ts
 * free of import cycles.
 */
function boycottFactorForEti(facts: ReadonlyArray<FactRow>): EtiBoycottState {
  const { report, malformedKey } = readInternationalBoycottReport(facts);
  if (malformedKey !== undefined) {
    return { kind: "gap", reason: BOYCOTT_REPORT_MALFORMED, needsFactor: false };
  }
  if (report === undefined) return { kind: "none" };
  if (!agreesToBoycott(report.value)) {
    return controlledCorporationCooperated(report.value)
      ? { kind: "gap", reason: BOYCOTT_CONTROLLED_CORP_GAP, needsFactor: false }
      : { kind: "none" };
  }
  const { factor, malformedKey: factorMalformed } = readInternationalBoycottFactor(facts);
  if (factorMalformed !== undefined) {
    return { kind: "gap", reason: BOYCOTT_FACTOR_MALFORMED, needsFactor: true };
  }
  if (factor === undefined) {
    return { kind: "gap", reason: BOYCOTT_FACTOR_MISSING, needsFactor: true };
  }
  const outcome = scheduleACopies(report.value, factor.value);
  if ("gap" in outcome) return { kind: "gap", reason: outcome.gap, needsFactor: true };
  if ("waitingFor" in outcome) {
    return { kind: "gap", reason: BOYCOTT_FACTOR_WAITING(outcome.waitingFor), needsFactor: true };
  }
  const each: number[] = [];
  for (const copy of outcome.copies) {
    if (typeof copy.lines.line3 === "string") {
      return { kind: "gap", reason: copy.lines.line3, needsFactor: true };
    }
    each.push(copy.lines.line3);
  }
  return { kind: "factor", factor: roundToPlaces(sum(...each), BOYCOTT_FACTOR_PLACES) };
}

/* Lines 6–52 of one form, its gaps set aside. */
function figured(form: ExtraterritorialIncomeFact, boycott: EtiBoycottState) {
  const { value } = form;
  const part2 = partIILines({
    receipts: value.receipts,
    costA: value.costOfGoodsSold?.foreignTrade,
    costB: value.costOfGoodsSold?.foreignSaleAndLeasing,
    otherA: value.otherExpenses?.foreignTrade,
    otherB: value.otherExpenses?.foreignSaleAndLeasing,
  });
  if (part2.line20 <= 0) return { part2 };
  const part3 = value.marginalCosting ? partIIILines(part2, value.marginalCosting) : undefined;
  if (boycott.kind === "gap") {
    const basePart4 = partIVLines(part2, part3, { alternativeLine: value.alternativeLine });
    if (typeof basePart4 === "string") return { part2, part3, part4Gap: basePart4 };
    if (basePart4.line45 <= 0) return { part2, part3, part4: basePart4 };
    return {
      part2,
      part3,
      part4Gap: boycott.reason,
      boycottReductionNeedsFactor: boycott.needsFactor,
    };
  }
  const part4 = partIVLines(part2, part3, {
    alternativeLine: value.alternativeLine,
    reduction: value.boycottAndBribesReduction,
    boycottFactor: boycott.kind === "factor" ? boycott.factor : undefined,
  });
  if (typeof part4 === "string") {
    const basePart4 =
      boycott.kind === "factor"
        ? partIVLines(part2, part3, { alternativeLine: value.alternativeLine })
        : part4;
    return {
      part2,
      part3,
      part4Gap: part4,
      boycottReductionNeedsFactor: typeof basePart4 !== "string" && basePart4.line45 > 0,
    };
  }
  return { part2, part3, part4 };
}

function placementGapOf(
  form: ExtraterritorialIncomeFact,
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
) {
  const { activity } = form.value;
  const keys =
    activity.kind === "business"
      ? statedBusinessesOnReturn(facts, joint).businesses.map((each) => each.key)
      : statedRentalsOnReturn(facts, joint).properties.map((each) => each.key);
  const named = activity.kind === "business" ? activity.businessKey : activity.rentalKey;
  return keys.includes(named) ? undefined : UNPLACED(form.key, named);
}

/* One copy of Form 8873 for each fact, in the order recorded, and the keys Cade must record again. */
export function form8873Copies(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): { copies: Form8873Copy[]; malformedKeys: string[] } {
  const { forms, malformedKeys } = readExtraterritorialIncomeFacts(facts);
  const totals = yearTotals(forms);
  const unannualizedTotal = totals.receipts + totals.related;
  const excepted = unannualizedTotal <= ECONOMIC_PROCESS_EXCEPTION_LIMIT;
  const shortYearGap = shortYearGapOf(facts, joint, unannualizedTotal);
  const boycott = boycottFactorForEti(facts);
  const copies = forms.map((form): Form8873Copy => {
    const base = { key: form.key, fact: form.value, excepted, waits: false };
    const gap =
      dateGap(form) ??
      shortYearGap ??
      receiptsGap(form) ??
      groupGap(form, totals.receipts) ??
      managerialGap(form, totals);
    if (gap !== undefined) return { ...base, gap };
    if (!excepted && form.value.foreignDirectCostTest === undefined)
      return { ...base, waits: true };
    return { ...base, ...figured(form, boycott), placementGap: placementGapOf(form, facts, joint) };
  });
  return { copies, malformedKeys };
}

/* The line 52 exclusion that reaches each activity's schedule, by its fact key; a copy with a gap places nothing. */
export function exclusionsByActivity(
  facts: ReadonlyArray<FactRow>,
  joint: boolean,
): Map<string, number> {
  const placed = new Map<string, number>();
  for (const copy of form8873Copies(facts, joint).copies) {
    if (copy.gap || copy.part4Gap || copy.placementGap || copy.waits) continue;
    const amount = exclusionAmount(copy.part4);
    if (amount <= 0) continue;
    const { activity } = copy.fact;
    const key = activity.kind === "business" ? activity.businessKey : activity.rentalKey;
    placed.set(key, sum(placed.get(key), amount));
  }
  return placed;
}
