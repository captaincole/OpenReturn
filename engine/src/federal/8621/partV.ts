/*
 * When one fund's form takes Part V, and its lines 15 and 16. Part V is for a
 * section 1291 fund (irs-8621-inst-2025::sec::part-v::b01), for the first year
 * of a mark-to-market election on stock held before (::how-to-make-the-election-3::b01),
 * and for the deemed sale and deemed dividend elections D to H.
 */

import type { PficFundFactValue } from "../../facts/index.js";
import { currencyOf, saleInDollars, yearEndValueUsd } from "./currency.js";
import { line15Of, TAX_YEAR, type Line15, type Line15Sale } from "./line15.js";
import { line16Of, type Line16 } from "./line16.js";
import { firstPficYearOf, pficBeforeThisYear, qefForEveryPficYear } from "./pedigree.js";

export interface PartV {
  line15: Line15;
  /* Elections E, G and H: the deemed dividend on line 15e(2) (::how-to-make-the-election-5::b01). */
  deemedDividend?: number;
  line16?: Line16;
  /* Why lines 16b–16f cannot be figured while lines 15a–15f can. */
  line16Gap?: string;
}

const LAST_DAY_OF_YEAR = `${TAX_YEAR}-12-31`;

/*
 * The first year of Election C on stock held before 2025, when the fund was
 * a PFIC and not a QEF in an earlier year of the holding period: section 1291
 * applies "to any distributions with respect to, or disposition of, section
 * 1296 stock" and to the year-end gain "as if such amount were gain recognized
 * from the disposition of stock on the last day of the taxpayer's taxable
 * year" (cfr-26-2025::sec::s1.1296-1::i-1, ::i-2; usc-26-2025::sec::s1296::j-1;
 * ::how-to-make-the-election-3::b01).
 */
export function markToMarketFirstYear(fund: PficFundFactValue, holdingStart: Date): boolean {
  return (
    fund.regime === "mark_to_market" &&
    fund.elections?.markToMarket === true &&
    holdingStart.getUTCFullYear() < TAX_YEAR &&
    pficBeforeThisYear(fund, holdingStart) &&
    qefForEveryPficYear(fund, holdingStart) !== true
  );
}

const DEEMED_DIVIDEND_ELECTIONS = (fund: PficFundFactValue) =>
  fund.elections?.deemedDividend === true ||
  fund.elections?.section1297eDeemedDividend === true ||
  fund.elections?.formerPficDeemedDividend === true;

const DEEMED_SALE_ELECTIONS = (fund: PficFundFactValue) =>
  fund.elections?.deemedSale === true || fund.elections?.formerPficDeemedSale === true;

/* Whether this fund's form takes Part V at all: an unpedigreed QEF does too (pedigree.ts). */
export function takesPartV(
  fund: PficFundFactValue,
  holdingStart: Date,
  unpedigreed: boolean,
): boolean {
  return (
    fund.regime === "section_1291" ||
    unpedigreed ||
    markToMarketFirstYear(fund, holdingStart) ||
    DEEMED_SALE_ELECTIONS(fund) ||
    DEEMED_DIVIDEND_ELECTIONS(fund)
  );
}

const DEEMED_DIVIDEND_HOLDING_PERIOD =
  "Elections E, G and H allocate the deemed dividend only to PFIC days, with a holding period that ends before the qualification or termination date; the engine does not figure lines 16b to 16f for them.";
const NO_YEAR_END_BASIS =
  "The fund fact does not state the adjusted basis at the end of the year (the deemed sale of Election C, line 15f).";

/*
 * The sales line 15f takes, in U.S. dollars: an actual sale, the deemed sale
 * of D or F (the fact's disposition), and in Election C's first year the
 * actual sale and the year-end deemed sale of the shares still held.
 */
function salesOf(fund: PficFundFactValue, holdingStart: Date): Line15Sale[] | string {
  const stated = fund.disposition === undefined ? undefined : saleInDollars(fund.disposition);
  const statedSale = stated && { sale: stated, deemed: DEEMED_SALE_ELECTIONS(fund) };
  const sales = statedSale ? [statedSale] : [];
  if (!markToMarketFirstYear(fund, holdingStart) || fund.sharesAtYearEnd <= 0) return sales;
  const basis = fund.markToMarket?.adjustedBasisAtYearEnd;
  if (basis === undefined) return NO_YEAR_END_BASIS;
  const yearEnd = {
    date: LAST_DAY_OF_YEAR,
    amountRealized: yearEndValueUsd(fund),
    adjustedBasis: basis,
  };
  return [...sales, { sale: yearEnd, deemed: true, gainOnly: true }];
}

/* Part V of one fund, or why it cannot be figured. */
export function partVOf(fund: PficFundFactValue, holdingStart: Date): PartV | string {
  if (DEEMED_DIVIDEND_ELECTIONS(fund)) {
    const deemedDividend = fund.section1291?.deemedDividend;
    if (deemedDividend === undefined)
      return "Election E, G or H is checked, and the fund fact states no deemed dividend (line 15e(2)).";
    const empty = { dividendsUsd: 0, dividendForeignTaxUsd: 0, dividendForeignTax: 0, events: [] };
    return { line15: empty, deemedDividend, line16Gap: DEEMED_DIVIDEND_HOLDING_PERIOD };
  }
  const sales = salesOf(fund, holdingStart);
  if (typeof sales === "string") return sales;
  const line15 = line15Of({
    holdingStart,
    currencyCode: currencyOf(fund),
    distributions: fund.section1291?.distributions ?? [],
    precedingDistributions: fund.section1291?.precedingDistributions,
    sales,
  });
  if (typeof line15 === "string") return line15;
  if (line15.events.length === 0) return { line15 };
  const line16 = line16Of(line15.events, holdingStart, firstPficYearOf(fund, holdingStart));
  return typeof line16 === "string" ? { line15, line16Gap: line16 } : { line15, line16 };
}
