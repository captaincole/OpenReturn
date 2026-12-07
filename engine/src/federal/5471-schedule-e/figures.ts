/*
 * One printed Schedule E: a separate category of income, or the TOTAL
 * schedule that aggregates them. Pure: the rows' figures (lines.ts), the
 * totals of Parts I and III, and Schedule E-1 (earnings.ts).
 */

import type { ScheduleECategory } from "../../facts/index.js";
import { unsupported, type Unsupported } from "../../types.js";
import { combine, isWaiting, opposite, total, type Cell } from "./cells.js";
import {
  addTo,
  earningsTable,
  INCOME_GROUPS,
  totalTable,
  type E1Row,
  type E1Table,
} from "./earnings.js";
import {
  deemedPaidFigures,
  directTaxFigures,
  disallowedFigures,
  dollarsAtAverage,
  type CorporationTerms,
  type DeemedPaidFigures,
  type DirectTaxFigures,
  type DisallowedFigures,
} from "./lines.js";
import { averageRate } from "./rates.js";

/* "Important. ... complete and file a separate Schedule E (including Schedule E-1) using code 'TOTAL'" (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b04). */
export const TOTAL_CODE = "TOTAL";

export interface ScheduleEFigures {
  directTaxes: DirectTaxFigures[];
  deemedPaidTaxes: DeemedPaidFigures[];
  disallowedTaxes: DisallowedFigures[];
  section1Line5: Cell; // column (l)
  section1Line6: Cell; // column (m)
  section2Line5: Cell; // column (i)
  part3Line3: Cell; // in functional currency
  part3Line4: Cell; // in U.S. dollars
  earnings: E1Table;
  /* An answer the figures wait for: the fact key is a missing input. */
  waits: boolean;
}

/*
 * What the Section 1 and Section 2 rows put on Schedule E-1 lines 3a, 4 and 6.
 * Line 6: "The total reported on Schedule E, Part I, Section 2, line 5,
 * column (i), should be broken out on Schedule E-1, line 6, columns (e)(i)
 * through (e)(x), based on the type of PTEP" (::line-6-4::b01).
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-e-1): a Section 1 tax
 * with column (c) checked goes to line 3a only, not to line 4. Line 4 says
 * "The total reported on line 5, column (l) of Schedule E, Part I, Section 1,
 * should be separated into columns (a) through (e)" (::line-4-3::b01); line
 * 3a says the same tax "should be included as a positive amount in column (a),
 * (b), (c), or (e), as appropriate. Such tax should also be reflected as a
 * negative amount in column (d)" (::line-3a::b01). The engine follows line 3a,
 * because counting the tax on both lines would put it twice in line 8.
 */
function rowsOnEarnings(direct: DirectTaxFigures[], deemedPaid: DeemedPaidFigures[]) {
  const unsuspended: E1Row = {};
  const directTaxes: E1Row = {};
  const deemedPaidRow: E1Row = {};
  for (const figures of direct) {
    const { row, taxInDollars } = figures;
    if (row.unsuspended === true) {
      addTo(unsuspended, row.group, taxInDollars);
      addTo(unsuspended, "suspended", opposite(taxInDollars));
    } else {
      addTo(directTaxes, row.group, taxInDollars);
    }
  }
  for (const figures of deemedPaid) {
    addTo(deemedPaidRow, figures.row.ptepGroup, figures.taxesDeemedPaid);
  }
  return { unsuspended, directTaxes, deemedPaid: deemedPaidRow };
}

const anyWaits = (cells: readonly Cell[]) => cells.some(isWaiting);

/* "A foreign corporation may accrue or pay taxes properly attributable to an income group within the general category, passive category, or section 901(j) category" (::instructions-for-separate-schedules::b03; 26 CFR 1.960-1(d)(2)(ii)). */
export const INCOME_GROUP_CATEGORY_CODES: readonly string[] = ["GEN", "PAS", "901j"];

function incomeGroupGapFor(code: string): Unsupported | undefined {
  if (INCOME_GROUP_CATEGORY_CODES.includes(code)) return undefined;
  return unsupported(
    `Category "${code}" cannot hold non-PTEP income-group taxes (subpart F, tested, or residual): a foreign corporation may report income-group taxes only on GEN, PAS, or 901j Schedules E (irs-5471-inst-2025::sec::instructions-for-separate-schedules::b03; 26 CFR 1.960-1(d)(2)(ii)).`,
  );
}

/* The figures of one separate category. */
export function categoryFigures(
  category: ScheduleECategory,
  terms: CorporationTerms,
): ScheduleEFigures {
  const incomeGroupGap = incomeGroupGapFor(category.code);
  const directTaxes = (category.directTaxes ?? []).map((row) => {
    const figured = directTaxFigures(row, terms);
    if (incomeGroupGap !== undefined && INCOME_GROUPS.includes(row.group)) {
      return {
        ...figured,
        taxInDollars: incomeGroupGap,
        taxInFunctionalCurrency: incomeGroupGap,
      };
    }
    return figured;
  });
  const deemedPaidTaxes = (category.deemedPaidTaxes ?? []).map(deemedPaidFigures);
  const disallowedTaxes = (category.disallowedTaxes ?? []).map(disallowedFigures);
  const averageOfYear = averageRate(terms.functionalCurrency, terms.period);
  const part3Line3 = combine(...disallowedTaxes.map((figures) => figures.total));
  const suspended = combine(...disallowedTaxes.map((figures) => figures.amounts.suspended));
  const earnings = earningsTable(
    category.earningsTaxes ?? {},
    {
      ...rowsOnEarnings(directTaxes, deemedPaidTaxes),
      // Line 3b column (d): "Such taxes are also reported on Schedule E, Part III, column (g)" (::line-3b::b01).
      suspendedThisYear: dollarsAtAverage(suspended, averageOfYear),
    },
    incomeGroupGap,
  );
  const section1Line5 = total(...directTaxes.map((figures) => figures.taxInDollars));
  const section1Line6 = total(...directTaxes.map((figures) => figures.taxInFunctionalCurrency));
  return {
    directTaxes,
    deemedPaidTaxes,
    disallowedTaxes,
    section1Line5,
    section1Line6,
    section2Line5: combine(...deemedPaidTaxes.map((figures) => figures.taxesDeemedPaid)),
    part3Line3,
    part3Line4: dollarsAtAverage(part3Line3, averageOfYear),
    earnings,
    waits: anyWaits([section1Line5, section1Line6]),
  };
}

/*
 * The TOTAL schedule: "aggregates all amounts listed for each line and column
 * of all other Schedules E and E-1" (::instructions-for-separate-schedules::b04).
 *
 * DECISION (2026-11-29, by the author, 5471-schedule-e-2): the TOTAL schedule
 * lists the rows of Parts I and III of every category one after another, and
 * each total and each Schedule E-1 box adds the same box of every category.
 * The instruction says to aggregate "for each line and column"
 * (::instructions-for-separate-schedules::b04); the form's rows are single
 * taxes, each with its own payor, country and currency ("Use a separate line
 * for each", and line 5 "Total (combine lines 1 through 4 of column (l))",
 * irs-5471-sche-face-2025::sec::face-part-i::b01), so a row 1 of one category
 * and a row 1 of another are not one amount. The engine lists the rows
 * because the totals then still add the rows printed above them and no
 * amount in one currency is added to an amount in another.
 */
export function totalFigures(categories: readonly ScheduleEFigures[]): ScheduleEFigures {
  const all = <T>(pick: (figures: ScheduleEFigures) => T[]) => categories.flatMap(pick);
  const each = (pick: (figures: ScheduleEFigures) => Cell) => categories.map(pick);
  return {
    directTaxes: all((figures) => figures.directTaxes),
    deemedPaidTaxes: all((figures) => figures.deemedPaidTaxes),
    disallowedTaxes: all((figures) => figures.disallowedTaxes),
    section1Line5: total(...each((figures) => figures.section1Line5)),
    section1Line6: total(...each((figures) => figures.section1Line6)),
    section2Line5: combine(...each((figures) => figures.section2Line5)),
    part3Line3: combine(...each((figures) => figures.part3Line3)),
    part3Line4: combine(...each((figures) => figures.part3Line4)),
    earnings: totalTable(categories.map((figures) => figures.earnings)),
    waits: categories.some((figures) => figures.waits),
  };
}
