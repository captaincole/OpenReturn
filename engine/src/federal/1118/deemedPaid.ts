/*
 * Schedules C, D and E: the taxes deemed paid under section 960(a), (d) and
 * (b), and the taxes paid on PTEP distributions. Each line is a Row keyed by
 * its column ("1a", "8b", "10"); bindings.ts prints it.
 */

import { yearlyAverageRate } from "../../currency/rates.js";
import type {
  Form1118FilerValue,
  Form1118ScheduleCRow,
  Form1118ScheduleD,
  Form1118ScheduleE,
  Form1118ScheduleEDistribution,
  Form1118ScheduleETier,
} from "../../facts/index.js";
import { dollarsFromForeign, roundDollars } from "../../money.js";
import { unsupported } from "../../types.js";
import {
  SECTION_960D_PERCENTAGE,
  columnTotal,
  dollars,
  ratioText,
  threePlaceRatio,
  timesRatio,
  type Cell,
  type Row,
} from "./lines.js";

/* Column 8(b): the inclusion at "the appropriate exchange rate specified in section 989(b)" (irs-1118-inst-2025::sec::schedule-c::b06). */
const CALENDAR_2025_END = "202512";
const RATE_YEAR = 2025;
const FISCAL_YEAR_GAP =
  "Column 8(b) translates the inclusion at the average rate of the foreign corporation's tax year (section 989(b)); the engine has the IRS yearly average for calendar 2025 only, and this tax year ends in another month.";

/*
 * Section 989(b)(3): an inclusion under section 951(a)(1)(A) translates at the
 * average rate for the foreign corporation's tax year. A calendar 2025 year
 * takes the IRS yearly average for 2025 (currency/rates.ts); a U.S. dollar
 * functional currency needs no rate.
 */
export function inclusionInDollars(row: Form1118ScheduleCRow): Cell {
  if (row.currency === "USD") return dollars(row.inclusion);
  if (row.taxYearEnd !== CALENDAR_2025_END) return unsupported(FISCAL_YEAR_GAP);
  const rate = yearlyAverageRate(row.currency, RATE_YEAR);
  if (!rate.ok) return unsupported(rate.gap);
  return roundDollars(dollarsFromForeign(row.inclusion, rate.rate));
}

const identityCells = (corporation: {
  name: string;
  identifyingNumber: string;
  taxYearEnd: string;
  country: string;
}) => ({
  "1a": corporation.name,
  "1b": corporation.identifyingNumber,
  "2": corporation.taxYearEnd,
  "3": corporation.country,
});

/* One Schedule C line: column 9 is 8(a) over 6, column 10 is 7 times 9 (irs-1118-inst-2025::sec::schedule-c::b06; examples in ::column-entry-3::b01 to ::column-entry-7::b02). */
export function scheduleCLine(row: Form1118ScheduleCRow): { row: Row; deemedPaid: number } {
  const ratio = threePlaceRatio(row.inclusion, row.netIncome);
  const deemedPaid = timesRatio(row.eligibleTaxes, ratio) ?? 0;
  return {
    deemedPaid,
    row: {
      ...identityCells(row),
      "1c": row.testedUnitId,
      "4": row.currency,
      "5a": row.subpartFGroup,
      "5b": row.passiveGroup,
      "5c": row.testedUnitName,
      "6": dollars(row.netIncome),
      "7": dollars(row.eligibleTaxes),
      "8a": dollars(row.inclusion),
      "8b": inclusionInDollars(row),
      "9": ratioText(ratio),
      "10": deemedPaid,
    },
  };
}

export interface ScheduleDLines {
  partI: Row[];
  partITotals: Row;
  partII: Row[];
  /* Part II column 4, added: the tax deemed paid on the "951A" line of Schedule B (irs-1118-inst-2025::sec::column-entry-7::b03). */
  deemedPaid: number;
  /* Part II column 3, added: the section 78 gross-up of Schedule A column 3(b) (::part-ii-foreign-income-tax-deemed-paid::b02). */
  grossUp: number;
}

/* Schedule D (irs-1118-inst-2025::sec::part-i-foreign-corporation-s-tested-income::b01–b02, ::part-ii-foreign-income-tax-deemed-paid::b02). */
export function scheduleDLines(schedule: Form1118ScheduleD): ScheduleDLines {
  const partI: Row[] = schedule.corporations.map((corporation) => {
    const ratio = threePlaceRatio(corporation.proRataTestedIncome, corporation.testedIncome);
    return {
      ...identityCells(corporation),
      "4": corporation.currency,
      "5": dollars(corporation.proRataTestedIncome),
      "6": dollars(corporation.testedIncome),
      "7": ratioText(ratio),
      "8": dollars(corporation.testedForeignIncomeTaxes),
      "9": timesRatio(corporation.testedForeignIncomeTaxes, ratio),
    };
  });
  const totalProRata = columnTotal(partI, "5") as number | undefined;
  const totalTaxes = columnTotal(partI, "9") as number | undefined;
  // "the same denominator ... (the Part I, column 5 total)" and "the same multiplication factor ... (the Part I, column 9 total)" (::column-entry-7::b02).
  const partII: Row[] = schedule.inclusions.map((inclusion) => {
    const percentage = threePlaceRatio(inclusion, totalProRata);
    const taxes = timesRatio(totalTaxes, percentage);
    return {
      "1": dollars(inclusion),
      "2": ratioText(percentage),
      "3": taxes,
      "4": timesRatio(taxes, SECTION_960D_PERCENTAGE),
    };
  });
  return {
    partI,
    partITotals: { "5": totalProRata, "9": totalTaxes },
    partII,
    deemedPaid: (columnTotal(partII, "4") as number | undefined) ?? 0,
    grossUp: (columnTotal(partII, "3") as number | undefined) ?? 0,
  };
}

/*
 * Section 960(d)(4) disallows 10% of foreign income taxes paid, accrued, or
 * deemed paid under section 960(b)(1) on distributions of section 951A PTEP
 * (groups "951A" and "R951A") from U.S. shareholder inclusion years ending
 * after June 28, 2025 (usc-26-2025::sec::s960::d-4;
 * irs-1118-inst-2025::sec::what-s-new::b01).
 */
const SECTION_960D4_GROUPS = new Set(["951A", "R951A"]);
const SECTION_960D4_RATE = 0.1;
const SECTION_960D4_CUTOFF = "2025-06-28";

function inclusionYearEnd(
  annualAccount: string,
  fiscalYear: Form1118FilerValue["fiscalYear"],
): string | undefined {
  const trimmed = annualAccount.trim();
  if (!/^\d{4}$/.test(trimmed)) return undefined;
  const accountYear = Number(trimmed);
  if (fiscalYear === undefined) return `${trimmed}-12-31`;
  const beginYear = Number(fiscalYear.beginning.slice(0, 4));
  const endYear = Number(fiscalYear.ending.slice(0, 4));
  const endMonthDay = fiscalYear.ending.slice(5, 10);
  if (
    !Number.isInteger(beginYear) ||
    !Number.isInteger(endYear) ||
    !/^\d{2}-\d{2}$/.test(endMonthDay)
  ) {
    return undefined;
  }
  return `${String(accountYear + (endYear - beginYear)).padStart(4, "0")}-${endMonthDay}`;
}

function appliesSection960d4(
  row: Form1118ScheduleEDistribution,
  fiscalYear: Form1118FilerValue["fiscalYear"],
): boolean {
  if (!SECTION_960D4_GROUPS.has(row.ptepGroup.trim())) return false;
  const end = inclusionYearEnd(row.annualAccount, fiscalYear);
  return end !== undefined && end > SECTION_960D4_CUTOFF;
}

/* One Schedule E, Part I line: column 10 is 9 over 7, column 11 is 8 times 10 (irs-1118-inst-2025::sec::part-i-taxes-paid-accrued-and-deemed-paid::b04; examples in ::column-entry-8::b01 and later). */
function distributionLine(
  row: Form1118ScheduleEDistribution,
  fiscalYear?: Form1118FilerValue["fiscalYear"],
): Row {
  const ratio = threePlaceRatio(row.distribution, row.groupPtep);
  const col11 = timesRatio(row.groupTaxes, ratio);
  const col14 = dollars(row.withholdingTaxes);
  const subjectTo960d4 = appliesSection960d4(row, fiscalYear);
  const col13 =
    row.section960d4DeemedPaid !== undefined
      ? dollars(row.section960d4DeemedPaid)
      : subjectTo960d4 && col11 !== undefined && col11 > 0
        ? roundDollars(col11 * SECTION_960D4_RATE)
        : undefined;
  const col16 =
    row.section960d4Paid !== undefined
      ? dollars(row.section960d4Paid)
      : subjectTo960d4 && col14 !== undefined && col14 > 0
        ? roundDollars(col14 * SECTION_960D4_RATE)
        : undefined;
  return {
    ...identityCells(row),
    "4": row.currency,
    "5": row.ptepGroup,
    "6": row.annualAccount,
    "7": dollars(row.groupPtep),
    "8": dollars(row.groupTaxes),
    "9": dollars(row.distribution),
    "10": ratioText(ratio),
    "11": col11,
    "12": dollars(row.section965gDeemedPaid),
    "13": col13,
    "14": col14,
    "15": dollars(row.section965gPaid),
    "16": col16,
  };
}

/* One Schedule E, Part II line: column 13 is 12 over 10, column 14 is 11 times 13 (irs-1118-face-2025::sec::face-part-ii-3::b01; ::column-entry-11::b01). */
function tierLine(row: Form1118ScheduleETier): Row {
  const ratio = threePlaceRatio(row.distributed, row.groupPtep);
  return {
    "1a": row.distributor.name,
    "1b": row.distributor.identifyingNumber,
    "2": row.distributor.taxYearEnd,
    "3": row.distributor.country,
    "4a": row.recipient.name,
    "4b": row.recipient.identifyingNumber,
    "5": row.recipient.taxYearEnd,
    "6": row.recipient.country,
    "7": row.currency,
    "8": row.ptepGroup,
    "9": row.annualAccount,
    "10": dollars(row.groupPtep),
    "11": dollars(row.groupTaxes),
    "12": dollars(row.distributed),
    "13": ratioText(ratio),
    "14": timesRatio(row.groupTaxes, ratio),
  };
}

export interface ScheduleELines {
  partI: Row[];
  totals: Row;
  partII: Row[];
}

/*
 * DECISION (2026-11-29, by the author, 1118-2): the box on the last line of
 * Schedule E, Part I, "Total (add amounts in each of columns 11 through 16)"
 * (irs-1118-face-2025::sec::face-part-i-3::b03), holds the total of column
 * 11. Its words could add columns 11 to 16 into one amount, but the "Totals"
 * line just above it already holds the totals of columns 12 to 16, column 11
 * has no other total, and the box sits under column 11; a sum of taxes
 * deemed paid and the amounts disallowed from them is no amount any other
 * line reads.
 */
export function scheduleELines(
  schedule: Form1118ScheduleE,
  fiscalYear?: Form1118FilerValue["fiscalYear"],
): ScheduleELines {
  const partI = schedule.distributions.map((row) => distributionLine(row, fiscalYear));
  const totals: Row = { cols_11_through_16: columnTotal(partI, "11") };
  for (const column of ["12", "13", "14", "15", "16"]) totals[column] = columnTotal(partI, column);
  return { partI, totals, partII: (schedule.tiers ?? []).map(tierLine) };
}
