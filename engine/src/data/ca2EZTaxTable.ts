/*
 * The 2025 California 2EZ Tables (Form 540 2EZ line 17), one for each filing
 * status that may use the form: "There are three different tables. Make sure
 * you use the correct table" (ca-540-2ez-booklet-2025::sec::line-17-tax::b01).
 * Each row is [at least, but not over, tax with 0, 1, 2, 3 dependents]. Built
 * from the FTB's three PDFs by `npm run form-engine -- ingest-ca-2ez-tax-table`.
 */

import type { FilingStatus } from "../values.js";
import table2025 from "./ca-2ez-tax-table-2025.json" with { type: "json" };

type Row = [number, number, number, number, number, number];

interface Loaded2EZTable {
  taxYear: number;
  filingStatusTables: Record<string, string>;
  tables: Record<string, Row[]>;
}

const TABLE_2025 = table2025 as unknown as Loaded2EZTable;

/* The most dependents a table has a column for (line 8: "0 – 3 allowed"). */
export const CA_2EZ_MAX_DEPENDENTS = 3;

/* The top of each table: "IF YOUR INCOME IS OVER $100,000 USE FORM 540" ($200,000 joint). */
export function ca2EZTableTop(filingStatus: FilingStatus): number | undefined {
  const name = TABLE_2025.filingStatusTables[filingStatus];
  const rows = name === undefined ? undefined : TABLE_2025.tables[name];
  return rows?.[rows.length - 1]?.[1];
}

/*
 * The tax for the whole-dollar income on line 16 and the number of dependents
 * on line 8. Undefined when the filing status has no table (married filing
 * separately), the income is above the table, or the count is not 0 to 3.
 */
export function lookupCa2EZTax(
  income: number,
  filingStatus: FilingStatus,
  dependents: number,
): number | undefined {
  const name = TABLE_2025.filingStatusTables[filingStatus];
  const rows = name === undefined ? undefined : TABLE_2025.tables[name];
  if (rows === undefined || dependents < 0 || dependents > CA_2EZ_MAX_DEPENDENTS) return undefined;
  const row = rows.find(([low, high]) => income >= low && income <= high);
  return row?.[2 + dependents];
}
