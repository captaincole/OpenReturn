/*
 * Schedule A (Form 8992): one controlled foreign corporation (CFC) of a U.S.
 * shareholder, with the shareholder's pro rata shares of its tested items.
 * "The U.S. shareholder files Schedule A (Form 8992), to report its pro rata
 * share of amounts for each CFC (the tax year of which ends with or within the
 * U.S. shareholder's tax year) from each CFC's Schedule I-1 (Form 5471)"
 * (irs-8992-inst-2025::sec::schedule-a::b01). Also when the shareholder does
 * not file that Schedule I-1 itself (::b02).
 *
 * One fact per CFC, keyed by a slug for the corporation. The order the facts
 * were recorded is the order of the rows. Every amount is in U.S. dollars:
 * Schedule I-1 lines 6 to 10c "must be converted to U.S. dollars"
 * (irs-5471-inst-2025::sec::schedule-i-1::b01), so the engine converts nothing.
 *
 * A CFC whose Form 5471 is on this return under the same slug
 * (foreign_corporation.<slug>) with its Schedule I-1 answers stated: the
 * engine reads the name, the EIN or reference ID and line 6 from there
 * (federal/8992-schedule-a/sources.ts), so this fact states only the owner's
 * pro rata shares. A line 6 stated here too must agree with Schedule I-1 to
 * the dollar, or the schedule is a gap. Any other CFC states every field.
 */

type FactRow = { key: string; value: unknown; category: string };

export type CfcStockOwner = "taxpayer" | "spouse";

export interface CfcTestedItemValue {
  /* Column (a): the CFC's name (schedule-a::b02). Absent when its Form 5471 gives it. */
  name?: string;
  /* Column (a): names it had within the past 3 years, printed in parentheses after the name (::b02). Absent: none. */
  priorNames?: string[];
  /* Column (b): the CFC's EIN, when it has one: "you must enter that EIN" (::b02). */
  ein?: string;
  /* Column (b) with no EIN: "a reference ID number that uniquely identifies the CFC", never "FOREIGNUS" (::b02, ::b03). */
  referenceId?: string;
  /* Whose stock it is on a joint return: the spouse who is the U.S. shareholder. Absent: the taxpayer. */
  owner?: CfcStockOwner;
  /*
   * Columns (c) and (d): Schedule I-1 line 6, "The line 6 result can be positive
   * or negative" (irs-5471-inst-2025::sec::line-6-5::b01). Above 0 is tested
   * income, below 0 a tested loss (irs-8992-inst-2025::sec::schedule-a::b03).
   * Absent when the CFC's Schedule I-1 answers are stated on this return.
   */
  testedIncomeOrLoss?: number;
  /*
   * Column (e) or (f): the shareholder's pro rata share of that tested income or
   * tested loss (Regulations section 1.951A-1(d)(2) and (d)(4), ::b03), as a
   * positive amount. Required unless line 6 is 0.
   */
  proRataShare?: number;
  /* Column (g): pro rata share of the QBAI of Schedule I-1 line 8; a tested income CFC only (::b04). Absent: none. */
  proRataShareOfQbai?: number;
  /* Column (h): pro rata share of the tested loss QBAI amount, Schedule I-1 line 9c; a tested loss CFC only (::b04). Absent: none. */
  proRataShareOfTestedLossQbai?: number;
  /* Column (i): pro rata share of tested interest income, Schedule I-1 line 10c (::b05). Absent: none. */
  proRataShareOfTestedInterestIncome?: number;
  /* Column (j): pro rata share of tested interest expense, Schedule I-1 line 9d (::b05). Absent: none. */
  proRataShareOfTestedInterestExpense?: number;
}

export interface CfcTestedItemFact {
  key: string;
  value: CfcTestedItemValue;
}

const CFC_TESTED_ITEM_CATEGORY = "foreign";
const CFC_TESTED_ITEM_PREFIX = "cfc_tested_item.";

/* The slug names the corporation: the slug of its Form 5471 fact, foreign_corporation.<slug>, when it has one. */
export function makeCfcTestedItemFactKey(cfcSlug: string): string {
  return `${CFC_TESTED_ITEM_PREFIX}${cfcSlug}`;
}

export function isCfcTestedItemFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && key.startsWith(CFC_TESTED_ITEM_PREFIX) && parts[1] !== "";
}

/*
 * Every CFC, in the order its key was first recorded: the order of the rows.
 * A key recorded again keeps its row and takes the later value.
 */
export function getCfcTestedItemFacts(facts: ReadonlyArray<FactRow>): CfcTestedItemFact[] {
  const latest = new Map<string, CfcTestedItemValue>();
  facts
    .filter((row) => row.category === CFC_TESTED_ITEM_CATEGORY)
    .filter((row) => isCfcTestedItemFactKey(row.key))
    .forEach((row) => latest.set(row.key, row.value as CfcTestedItemValue));
  return [...latest].map(([key, value]) => ({ key, value }));
}
