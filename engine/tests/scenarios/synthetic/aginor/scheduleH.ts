/*
 * The separate Schedule H and Schedule R (Form 5471) answers for Fjellvik
 * Survey Instruments AS, in Norwegian kroner, from the company's accounts and
 * its E&P schedules (made up). Schedule J reads both: line 3 is Schedule H
 * line 5c of its category (irs-5471-inst-2025::sec::line-3-4::b01), and line 9
 * column (f) of the TOTAL copy must equal Schedule R's column (d) total
 * (::line-9-3::b01).
 */

import type {
  ForeignCorporationDistributionsFactValue,
  ForeignCorporationEarningsAndProfitsValue,
} from "../../../../src/facts/index.js";

/* Line 1 612,000 + 2b 28,000 − 2g 5,000 = 5c 635,000: 225,000 passive (5c(ii)), 410,000 general (5c(i)). */
export const FJELLVIK_SCHEDULE_H: ForeignCorporationEarningsAndProfitsValue = {
  netIncomePerForeignBooks: 612000,
  adjustments: { depreciation: 28000, incomeTaxes: -5000 },
  passiveCategory: 225000,
};

/*
 * One cash distribution to both shareholders on June 30: 90,000 out of PTEP
 * (Schedule J line 9 columns (e)(vi), (e)(viii) and (e)(x)) and 80,000 out of
 * section 959(c)(3) E&P (columns (a)). Column (d) adds to 170,000.
 */
export const FJELLVIK_SCHEDULE_R: ForeignCorporationDistributionsFactValue = {
  distributions: [
    {
      date: "2025-06-30",
      money: 170000,
      parts: [
        { treatment: "ptep_section_959a", amount: 90000 },
        { treatment: "dividend_section_301c1", amount: 80000 },
      ],
    },
  ],
};
