/*
 * The 2025 EIC Table and Worksheet A (Worksheet B lines 6 to 11) for Form 1040
 * line 27a (irs-1040-inst-2025, line 27a): the credit for an amount of earned
 * income or AGI and the number of qualifying children with valid SSNs.
 */

import eicTable2025 from "../../data/eic-table-2025.json" with { type: "json" };
import { eicPhaseoutThreshold2025, eicTableFormula2025, eicWorksheetFormula2025 } from "./core.js";
import { eicIncomeLimit } from "./limits.js";

interface EicTable {
  // [at least, but less than, single/HOH/QSS 0–3 children, married filing jointly 0–3 children]
  rows: number[][];
}

const TABLE = eicTable2025 as EicTable;
const JOINT_COLUMNS_OFFSET = 4;
const FIRST_CREDIT_COLUMN = 2;

/*
 * The 2025 EIC Table (irs-1040-inst-2025::sec::line-9). At or above the
 * Step 1 limit "you can't take the credit": 0. The footnoted rows that straddle
 * a limit carry their footnote's credit for the part below it.
 */
export function eicTableCredit(amount: number, childrenWithSsn: number, joint: boolean): number {
  if (Number.isInteger(amount) && childrenWithSsn >= 0) {
    return eicTableFormula2025(childrenWithSsn, joint, amount);
  }
  if (amount >= eicIncomeLimit(childrenWithSsn, joint)) return 0;
  const row = TABLE.rows.find(([atLeast, lessThan]) => amount >= atLeast! && amount < lessThan!);
  if (row === undefined) return 0;
  const column = Math.min(childrenWithSsn, 3) + (joint ? JOINT_COLUMNS_OFFSET : 0);
  return row[FIRST_CREDIT_COLUMN + column]!;
}

/*
 * Worksheet A lines 1–6, which are Worksheet B lines 6–11. 0 when the first
 * lookup is zero ("You can't take the credit. Check the box on … line 27c").
 */
export function worksheetCredit(
  earnedIncome: number,
  agi: number,
  childrenWithSsn: number,
  joint: boolean,
): number {
  if (Number.isInteger(earnedIncome) && Number.isInteger(agi) && childrenWithSsn >= 0) {
    return eicWorksheetFormula2025(childrenWithSsn, joint, earnedIncome, agi);
  }
  const line2 = eicTableCredit(earnedIncome, childrenWithSsn, joint);
  if (line2 === 0 || agi === earnedIncome) return line2;
  const threshold = eicPhaseoutThreshold2025(childrenWithSsn, joint);
  if (agi < threshold) return line2;
  return Math.min(eicTableCredit(agi, childrenWithSsn, joint), line2);
}
