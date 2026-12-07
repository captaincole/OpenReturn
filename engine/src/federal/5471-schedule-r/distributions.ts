/*
 * One Schedule R for each Form 5471 copy whose categories complete it
 * (lines.ts SCHEDULE_R_CATEGORIES), with its answers from the corporation's
 * Schedule R fact (foreign_corporation.<slug>.schedule_r). More rows than one
 * page holds print on more pages of the same corporation (lines.ts scheduleRPages).
 */

import {
  getForeignCorporationDistributionsFacts,
  makeForeignCorporationDistributionsFactKey,
  type ForeignCorporationDistributionsFactValue,
} from "../../facts/index.js";
import type { ResolverInputs } from "../../resolverInputs.js";
import { unsupported, type Unsupported } from "../../types.js";
import { form5471Totals, type Form5471Copy } from "../5471/corporations.js";
import {
  completesScheduleR,
  earningsAndProfitsDistributed,
  partsGapReason,
  ptepDistributed,
  scheduleRPages,
  scheduleRRows,
  unsettledRow,
  type ScheduleRRow,
} from "./lines.js";

/* A corporation whose Form 5471 completes Schedule R, and its answers when stated. */
export interface ScheduleRCorporation {
  corporation: Form5471Copy;
  factKey: string;
  rows: ScheduleRRow[] | undefined;
}

/* One printed page: the corporation's header and up to 24 rows; rows undefined while the answers are missing. */
export interface ScheduleRPage {
  corporation: Form5471Copy;
  rows: ScheduleRRow[] | undefined;
}

export interface Form5471ScheduleRTotals {
  corporations: ScheduleRCorporation[];
  /* The pages, corporation by corporation, in the order of the Forms 5471: one printed copy each. */
  pages: ScheduleRPage[];
}

/* "Attach to Form 5471" (the form face): no Schedule R when the Form 5471 decision says no. */
const FORM_5471_DECISION = "decisions.scope.must_file_5471";

/*
 * A dormant corporation's summary filing completes page 1 of Form 5471 only
 * (irs-5471-inst-2025::sec::dormant-foreign-corporations::b01).
 */
const completes = (copy: Form5471Copy) =>
  copy.fact.dormantSummaryFiling !== true && completesScheduleR(copy.fact.categories);

function pagesOf(entry: ScheduleRCorporation): ScheduleRPage[] {
  if (entry.rows === undefined) return [{ corporation: entry.corporation, rows: undefined }];
  return scheduleRPages(entry.rows).map((rows) => ({ corporation: entry.corporation, rows }));
}

/* Every Schedule R from the facts, or undefined with no foreign corporation fact. */
export function form5471ScheduleRTotals(
  inputs: ResolverInputs,
): Form5471ScheduleRTotals | undefined {
  const form5471 = form5471Totals(inputs);
  if (form5471 === undefined) return undefined;
  const declined = inputs.decisionByKey.get(FORM_5471_DECISION) === false;
  const facts = getForeignCorporationDistributionsFacts(inputs.facts);
  const copies = declined ? [] : form5471.copies.filter(completes);
  const corporations = copies.map((corporation) => {
    const factKey = makeForeignCorporationDistributionsFactKey(corporation.slug);
    const fact = facts.find((each) => each.key === factKey);
    return { corporation, factKey, rows: fact && scheduleRRows(fact.value) };
  });
  return { corporations, pages: corporations.flatMap(pagesOf) };
}

/*
 * For separate Schedule J: the total of column (d) of a corporation's
 * Schedule R, in its functional currency, which Schedule J line 9 column (f)
 * reports as a negative number (irs-5471-inst-2025::sec::line-9-3::b01).
 * Undefined when the corporation has no Schedule R fact; a gap when the parts
 * of a distribution do not settle its amount, so column (d) is not known.
 */
export function scheduleREarningsAndProfitsDistributed(
  value: ForeignCorporationDistributionsFactValue | undefined,
): number | Unsupported | undefined {
  if (value === undefined) return undefined;
  return columnDTotal(scheduleRRows(value));
}

/* Column (d) of the rows added, or the gap of a distribution whose parts do not settle its amount. */
function columnDTotal(rows: readonly ScheduleRRow[]): number | Unsupported {
  const unsettled = unsettledRow(rows)?.partsDifference;
  if (unsettled) return unsupported(partsGapReason(unsettled));
  return earningsAndProfitsDistributed(rows);
}

/* Column (d) of the PTEP rows added, or the gap of a distribution whose parts do not settle its amount. */
function ptepTotal(rows: readonly ScheduleRRow[]): number | Unsupported {
  const unsettled = unsettledRow(rows)?.partsDifference;
  if (unsettled) return unsupported(partsGapReason(unsettled));
  return ptepDistributed(rows);
}

/* Schedule R's own decision: an explicit no files no Schedule R, so Schedule J keeps its own line 9. */
const SCHEDULE_R_DECISION = "decisions.scope.must_file_5471_schedule_r";

/*
 * Schedule J's source for line 9 column (f) of one corporation (separate
 * Schedule J's copies.ts): undefined when no Schedule R files for it, else
 * its column (d) total. The total is undefined while the Schedule R fact is
 * missing (the reader waits), and a gap while a distribution's parts do not
 * settle its amount.
 */
export function scheduleRColumnDFor(
  inputs: ResolverInputs,
  slug: string,
): { total: number | Unsupported | undefined } | undefined {
  if (inputs.decisionByKey.get(SCHEDULE_R_DECISION) === false) return undefined;
  const entry = form5471ScheduleRTotals(inputs)?.corporations.find(
    (each) => each.corporation.slug === slug,
  );
  if (entry === undefined) return undefined;
  return { total: entry.rows === undefined ? undefined : columnDTotal(entry.rows) };
}

/*
 * Schedule P's source for Part I line 8 PTEP reconciliation of one corporation
 * (separate Schedule P's copies.ts): undefined when no Schedule R files for it,
 * else its column (d) PTEP total (including section 959(a) and other PTEP rows).
 * Undefined while the Schedule R fact is missing; a gap while a distribution's
 * parts do not settle its amount.
 */
export function scheduleRPtepFor(
  inputs: ResolverInputs,
  slug: string,
): { total: number | Unsupported | undefined } | undefined {
  if (inputs.decisionByKey.get(SCHEDULE_R_DECISION) === false) return undefined;
  const entry = form5471ScheduleRTotals(inputs)?.corporations.find(
    (each) => each.corporation.slug === slug,
  );
  if (entry === undefined) return undefined;
  return { total: entry.rows === undefined ? undefined : ptepTotal(entry.rows) };
}
