/*
 * The MACRS percentage tables of Publication 946 Appendix A, for a later
 * recovery year of listed property placed in service before 2025 (Form 4562
 * line 26 or 27 column (h)). A first year uses the rate of assets.ts, which
 * line 19 uses too; a later year has no simple formula once the declining
 * balance method switches to straight line, so it reads the table
 * (irs-pub-946-2025::sec::using-the-macrs-percentage-tables).
 */

import type { DepreciationConvention, DepreciationMethod } from "../../facts/index.js";
import { stepsOf } from "../../money.js";
import percentages from "./macrsPercentages.json" with { type: "json" };

const TABLES = percentages.tables as Record<string, Record<string, number[]>>;
const PERCENT = 100;
const MONTHS_PER_QUARTER = 3;

/* Chart 1 (irs-pub-946-2025::sec::recovery-period-convention-class::b01): 200% DB tables A-1 to A-5, straight line A-8 to A-12. */
const DECLINING_BALANCE_TABLES = { HY: "A-1", MQ: ["A-2", "A-3", "A-4", "A-5"] } as const;
const STRAIGHT_LINE_TABLES = { HY: "A-8", MQ: ["A-9", "A-10", "A-11", "A-12"] } as const;

/* The table name for the method and convention; undefined for one the engine does not copy (150% DB, mid-month). */
function tableName(
  method: DepreciationMethod,
  convention: DepreciationConvention,
  placedMonth: number,
): string | undefined {
  if (convention === "MM" || method === "150DB") return undefined;
  const tables = method === "SL" ? STRAIGHT_LINE_TABLES : DECLINING_BALANCE_TABLES;
  if (convention === "HY") return tables.HY;
  return tables.MQ[stepsOf(placedMonth, MONTHS_PER_QUARTER) - 1];
}

export type TableRate =
  { kind: "rate"; rate: number } | { kind: "after_recovery" } | { kind: "not_copied" };

/*
 * The rate of the given recovery year (1 is the year placed in service), as a
 * decimal. After the table's last year the property is past its recovery
 * period. A table or recovery period the engine does not copy is not_copied.
 */
export function tableRate(
  method: DepreciationMethod,
  convention: DepreciationConvention,
  placedMonth: number,
  years: number,
  recoveryYear: number,
): TableRate {
  const name = tableName(method, convention, placedMonth);
  const column = name === undefined ? undefined : TABLES[name]?.[String(years)];
  if (column === undefined) return { kind: "not_copied" };
  const percent = column[recoveryYear - 1];
  if (percent === undefined) return { kind: "after_recovery" };
  return { kind: "rate", rate: percent / PERCENT };
}
