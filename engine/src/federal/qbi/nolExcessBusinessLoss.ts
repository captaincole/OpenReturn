/*
 * An NOL carried from an excess business loss. "An excess business loss under
 * section 461(l) is treated as a net operating loss carryforward to the
 * following tax year and is taken into account for purposes of computing QBI
 * in the subsequent tax year in which it is deducted"
 * (irs-8995a-inst-2025::sec::coordination-with-other-code::b01;
 * cfr-26-2025::sec::s1.199a-3::b-1-v). Its QBI part deducted this year is a
 * qualified loss carryforward: Schedule C (Form 8995-A) line 2 adds "the QBI
 * portion of losses or deductions suspended from use in calculating taxable
 * income in the year generated that are included in taxable income in the
 * current year" (irs-8995a-inst-2025::sec::line-2::b01).
 *
 * Section 461(l) limits losses of taxable years from 2021 on (the CARES Act
 * set it aside for 2018 to 2020), so only a carryover row from 2021 on can
 * hold one; the owner states its QBI part (NolCarryoverRow.excessBusinessLossQbi).
 */

import { getNolCarryoverRows, NOL_KEYS, type NolCarryoverRow } from "../../facts/index.js";
import { atLeast, sum } from "../../money.js";
import type { ResolverInputs } from "../../resolverInputs.js";

const FIRST_EXCESS_BUSINESS_LOSS_YEAR = 2021;

const mayHoldExcessBusinessLoss = (row: NolCarryoverRow) =>
  row.yearOfLoss >= FIRST_EXCESS_BUSINESS_LOSS_YEAR;

/* The carryover fact, when a row from 2021 on does not say its excess business loss part. */
export function nolWithoutExcessBusinessLossAnswer(inputs: ResolverInputs): string[] {
  const rows = getNolCarryoverRows(inputs.facts) ?? [];
  const open = rows.some(
    (row) => mayHoldExcessBusinessLoss(row) && row.excessBusinessLossQbi === undefined,
  );
  return open ? [NOL_KEYS.carryovers] : [];
}

/* A row carries the QBI part of an excess business loss. */
export function hasExcessBusinessLossQbi(rows: readonly NolCarryoverRow[] | undefined): boolean {
  return (rows ?? []).some(
    (row) => mayHoldExcessBusinessLoss(row) && (row.excessBusinessLossQbi ?? 0) > 0,
  );
}

/*
 * The QBI part of the excess business losses that Schedule 1 line 8a deducts
 * this year, unrounded. NOLs are used oldest first, so line 8a takes the rows
 * in order of their year; each row's QBI part counts in proportion to the
 * part of the row deducted.
 */
export function deductedExcessBusinessLossQbi(
  line8a: number,
  rows: readonly NolCarryoverRow[],
): number {
  const ordered = [...rows].sort((first, second) => first.yearOfLoss - second.yearOfLoss);
  const parts = ordered.map((row, index) => {
    const usedBefore = sum(...ordered.slice(0, index).map((each) => each.carryoverTo2025));
    const deducted = Math.min(row.carryoverTo2025, atLeast(0, line8a - usedBefore));
    const qbi = mayHoldExcessBusinessLoss(row) ? (row.excessBusinessLossQbi ?? 0) : 0;
    return row.carryoverTo2025 > 0 ? (qbi * deducted) / row.carryoverTo2025 : 0;
  });
  return sum(...parts);
}
