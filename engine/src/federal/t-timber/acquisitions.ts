/*
 * Part I, Acquisitions: one acquisition of timber, a timber-cutting contract
 * or forest land in 2025 (irs-t-timber-inst-2025::sec::specific-instructions::b01),
 * by purchase, exchange, gift or inheritance.
 */

import type { TimberAcquisitionFactValue } from "../../facts/index.js";
import { roundDollars, sum } from "../../money.js";
import { basisRows, PART_I_CAPACITY, statedBasis, type BasisRows } from "./basisRows.js";

/* "Report separately each acquisition of $10,000 or more" (how-to-report-acquisitions::b01). */
export const SEPARATE_REPORT_THRESHOLD = 10_000;

/* A cent: line 9 adds to line 8 when the stated amounts agree to the cent. */
const CENT = 0.005;

export interface AcquisitionLines {
  account: string;
  location?: string;
  seller?: string;
  dateAcquired?: string;
  line4a?: number;
  line4b?: number;
  line4c?: number;
  line5a?: number;
  /* Line 5b: the explanation, or a pay-as-cut right's provisions. */
  explanation: string[];
  line6?: number;
  line7?: number;
  line8?: number;
  /* Line 9; undefined for a pay-as-cut right. */
  rows?: BasisRows;
}

const MISSING_DETAILS =
  "An acquisition of $10,000 or more is reported on its own, with its location (line 2), its seller (line 3a) and its date (line 3b) (irs-t-timber-inst-2025::sec::how-to-report-acquisitions::b01); the fact leaves one out.";
const ALLOCATION_OFF =
  "Part I line 9 does not add to line 8: the allocation of the cost on the books must total the cost (line 9h, 'same amount as line 8').";

/* Lines 4-8: what was paid, or the stated basis of a gift or an inheritance. */
function costLines(value: TimberAcquisitionFactValue) {
  if (value.method === "gift" || value.method === "inheritance") {
    // "For an acquisition by gift or inheritance, skip lines 4 through 7."
    return {
      stated: value.giftOrInheritanceBasis ?? 0,
      line8: roundDollars(value.giftOrInheritanceBasis ?? 0),
    };
  }
  const line4a = roundDollars(value.paid?.cash);
  const line4b = roundDollars(value.paid?.interestBearingNotes);
  const line4c = roundDollars(value.paid?.nonInterestBearingNotes);
  const line5a = roundDollars(value.otherConsideration);
  const line6 = roundDollars(value.legalExpenses);
  const line7 = roundDollars(value.acquisitionExpenses);
  const stated = sum(
    value.paid?.cash,
    value.paid?.interestBearingNotes,
    value.paid?.nonInterestBearingNotes,
    value.otherConsideration,
    value.legalExpenses,
    value.acquisitionExpenses,
  );
  // Line 8: "Add lines 4a through 7."
  const line8 = sum(line4a, line4b, line4c, line5a, line6, line7);
  return { line4a, line4b, line4c, line5a, line6, line7, stated, line8 };
}

/* One acquisition's Part I, or why it cannot be figured. */
export function acquisitionLines(value: TimberAcquisitionFactValue): AcquisitionLines | string {
  const head = {
    account: value.account,
    location: value.location,
    seller: value.seller,
    dateAcquired: value.dateAcquired,
  };
  // A pay-as-cut right: "do not complete lines 4 through 8. Instead, list the provisions."
  if (value.payAsCutProvisions !== undefined) {
    return { ...head, explanation: value.payAsCutProvisions };
  }
  const { stated, ...cost } = costLines(value);
  const separate = cost.line8 >= SEPARATE_REPORT_THRESHOLD;
  if (separate && (!value.location || !value.seller || !value.dateAcquired)) return MISSING_DETAILS;
  const allocation = value.allocation ?? {};
  if (Math.abs(statedBasis(allocation) - stated) > CENT) return ALLOCATION_OFF;
  // Every acquisition row states its basis, so no row reads an account's rate.
  const rows = basisRows(allocation, PART_I_CAPACITY, () => 0);
  if ("gap" in rows) return rows.gap;
  return { ...head, ...cost, explanation: value.otherConsiderationExplanation ?? [], rows };
}

/* The merchantable timber rows that join a timber account: Part II line 5. */
export function acquiredFor(
  accountSlug: string,
  acquisitions: ReadonlyArray<TimberAcquisitionFactValue>,
): { quantity: number; basis: number } | undefined {
  const rows = acquisitions
    .flatMap((acquisition) => acquisition.allocation?.merchantableTimber ?? [])
    .filter((row) => row.timberAccount === accountSlug);
  if (rows.length === 0) return undefined;
  return {
    quantity: sum(...rows.map((row) => row.quantity)),
    basis: sum(...rows.map((row) => roundDollars(row.basis ?? 0))),
  };
}
