/*
 * One fund's Form 8621: the parts it takes, and what it sends to the rest of
 * the return. Part III for a QEF, Part IV for marked stock, Part V for a
 * section 1291 fund (and the first year of a mark-to-market election), Part VI
 * for outstanding section 1294 elections.
 */

import type { PficFundFact, PficFundFactValue, PficPrior1294Election } from "../../facts/index.js";
import { sum } from "../../money.js";
import { currencyGap, saleInDollars, yearEndValueUsd } from "./currency.js";
import { holdingStartOf } from "./line15.js";
import {
  markToMarketOrdinary,
  partIIILines,
  partIVDisposition,
  partIVYearEnd,
  type PartIIILines,
  type PartIVDisposition,
  type PartIVYearEnd,
} from "./lines.js";
import { markToMarketFirstYear, partVOf, takesPartV, type PartV } from "./partV.js";
import { PART_VI_COLUMNS, partVIColumn, type PartVIColumn } from "./partVI.js";
import { unpedigreedQef } from "./pedigree.js";
import { qefTotals } from "./qef.js";
import { qefNotIncluded } from "./qefDistributions.js";
import { fundResults, type FundResults } from "./results.js";
import { section301Dividend } from "./section301.js";

export interface Form8621Fund {
  key: string;
  fact: PficFundFactValue;
  /* Why this fund's form cannot be figured: then its lines are unsupported. */
  gap?: string;
  partIII?: PartIIILines;
  partIV?: { yearEnd?: PartIVYearEnd; sale?: PartIVDisposition };
  partV?: PartV;
  partVI?: PartVIColumn[];
  /* A QEF's distribution beyond its inclusions and the earnings included before: a dividend (qefDistributions.ts). */
  qefDividendUsd?: number;
  results: FundResults;
}

const NO_YEAR_END_BASIS =
  "The fund fact does not state the adjusted basis at the end of the year (line 10b).";
const MORE_THAN_SIX =
  "More than six outstanding section 1294 elections: Part VI has six columns, and the engine prints no continuation.";

function partIVOf(fund: PficFundFactValue): Form8621Fund["partIV"] | string {
  const held = fund.sharesAtYearEnd > 0;
  const basis = fund.markToMarket?.adjustedBasisAtYearEnd;
  if (held && basis === undefined) return NO_YEAR_END_BASIS;
  return {
    yearEnd:
      held && basis !== undefined
        ? partIVYearEnd(yearEndValueUsd(fund), {
            adjustedBasis: basis,
            unreversedInclusions: fund.markToMarket?.unreversedInclusions,
          })
        : undefined,
    sale: fund.disposition ? partIVDisposition(saleInDollars(fund.disposition)) : undefined,
  };
}

/*
 * "Earnings are treated as distributed out of the most recently accumulated
 * earnings and profits. Accordingly, an event will first terminate the most
 * recently made election" (irs-8621-inst-2025::sec::line-22::b01). An event
 * that ends an election while a later one is left untouched contradicts that
 * order: the fact is a gap, not a guess. (A disposition ends every election
 * for the shares sold, so each column then names an event.)
 */
function outOfOrder(elections: PficPrior1294Election[]): string | undefined {
  const byYear = [...elections].sort((first, second) => first.taxYear - second.taxYear);
  for (const [index, each] of byYear.entries()) {
    if (each.terminatingEvent === undefined) continue;
    const later = byYear.slice(index + 1).find((other) => other.terminatingEvent === undefined);
    if (later !== undefined)
      return `An event ends the ${each.taxYear} section 1294 election while the later ${later.taxYear} election is untouched; an event first ends the most recent election (Part VI, line 22).`;
  }
  return undefined;
}

function partVIOf(fund: PficFundFactValue): PartVIColumn[] | string | undefined {
  const elections = fund.prior1294Elections ?? [];
  if (elections.length === 0) return undefined;
  if (elections.length > PART_VI_COLUMNS) return MORE_THAN_SIX;
  const order = outOfOrder(elections);
  if (order !== undefined) return order;
  const columns = elections.map(partVIColumn);
  const gap = columns.find((column): column is string => typeof column === "string");
  return gap ?? (columns as PartVIColumn[]);
}

const UNPEDIGREED_DISTRIBUTION =
  "An unpedigreed QEF distributed more than the earnings included under section 1293: that part is a section 1291 distribution, and the fact does not state the fund's section 1291 distributions (Part V line 15a; section 1291(b)(3)(F)).";

/*
 * The dividend of a QEF's distribution not paid out of included earnings
 * (qefDistributions.ts): a section 301 dividend for a pedigreed QEF; for an
 * unpedigreed QEF a section 1291 distribution, stated in section1291 and
 * figured in Part V.
 */
function qefDividendOf(fund: PficFundFactValue, notIncluded: number, unpedigreed: boolean) {
  if (notIncluded === 0) return 0;
  if (unpedigreed)
    return (fund.section1291?.distributions ?? []).length > 0 ? 0 : UNPEDIGREED_DISTRIBUTION;
  return section301Dividend(notIncluded, {
    returnOfBasis: fund.qef?.distributionsReturnOfBasis,
    gainBeyondBasis: fund.qef?.distributionsGainBeyondBasis,
  });
}

/* Part III and the dividend of a QEF's distribution beyond its inclusions. */
function qefPartsOf(fund: PficFundFactValue) {
  if (fund.regime !== "qef") return { notIncluded: 0 };
  const qef = qefTotals(fund.qef ?? {});
  if (typeof qef === "string") return qef;
  const partIII = partIIILines(qef, fund.elections?.extendTime === true);
  const notIncluded = qefNotIncluded(qef, partIII, fund.qef ?? {});
  if (typeof notIncluded === "string") return notIncluded;
  return { partIII, notIncluded };
}

/* The parts of one fund, or the first reason one cannot be figured. */
function partsOf(fund: PficFundFactValue, holdingStart: Date) {
  if (fund.qualifyingInsuranceElection === true) return {};
  const partVI = partVIOf(fund);
  if (typeof partVI === "string") return partVI;
  const qef = qefPartsOf(fund);
  if (typeof qef === "string") return qef;
  const marked = fund.regime === "mark_to_market" && !markToMarketFirstYear(fund, holdingStart);
  const partIV = marked ? partIVOf(fund) : undefined;
  if (typeof partIV === "string") return partIV;
  const unpedigreed = unpedigreedQef(fund, holdingStart, qef.notIncluded > 0);
  if (typeof unpedigreed === "string") return unpedigreed;
  const qefDividendUsd = qefDividendOf(fund, qef.notIncluded, unpedigreed);
  if (typeof qefDividendUsd === "string") return qefDividendUsd;
  const partV = takesPartV(fund, holdingStart, unpedigreed)
    ? partVOf(fund, holdingStart)
    : undefined;
  if (typeof partV === "string") return partV;
  return { partIII: qef.partIII, partIV, partV, partVI, qefDividendUsd };
}

/* A fund that cannot be figured: its lines and every line that takes its amounts carry the reason. */
const withGap = (base: { key: string; fact: PficFundFactValue }, gap: string): Form8621Fund => ({
  ...base,
  gap,
  results: { ...fundResults({}, false), gap },
});

/*
 * The holding period for sections 1291 to 1298: the day after the purchase
 * (line15.ts), or "if section 1296 applied to such stock with respect to the
 * taxpayer for any prior taxable year, ... the first day of the first taxable
 * year beginning after the last taxable year for which section 1296 so
 * applied" (usc-26-2025::sec::s1291::a-3; cfr-26-2025::sec::s1.1296-1::f;
 * irs-8621-inst-2025::sec::lines-16a-and-16b::b01).
 */
function pficHoldingStart(fund: PficFundFactValue): Date | undefined {
  const acquired = holdingStartOf(fund.acquiredDate);
  const lastMarked = fund.lastMarkToMarketYear;
  if (acquired === undefined || lastMarked === undefined) return acquired;
  const restart = new Date(Date.UTC(lastMarked + 1, 0, 1));
  return restart > acquired ? restart : acquired;
}

function figureFund(fact: PficFundFact): Form8621Fund {
  const base = { key: fact.key, fact: fact.value };
  const holdingStart = pficHoldingStart(fact.value);
  if (holdingStart === undefined)
    return withGap(base, `The acquisition date (${fact.value.acquiredDate}) is not a date.`);
  const noRate = currencyGap(fact.value);
  if (noRate !== undefined) return withGap(base, noRate);
  const parts = partsOf(fact.value, holdingStart);
  if (typeof parts === "string") return withGap(base, parts);
  return {
    ...base,
    ...parts,
    results: fundResults(parts, fact.value.qef?.section1411gElection === true),
  };
}

/*
 * A fund's form depends on its fact alone, and many resolvers read it in each
 * pass: each fact value is figured once.
 */
const figuredByFact = new WeakMap<PficFundFactValue, Form8621Fund>();

/* One fund's form from its fact. */
export function form8621Fund(fact: PficFundFact): Form8621Fund {
  const known = figuredByFact.get(fact.value);
  if (known !== undefined && known.key === fact.key) return known;
  const figured = figureFund(fact);
  figuredByFact.set(fact.value, figured);
  return figured;
}

/*
 * Part I line 5 amounts (irs-8621-inst-2025::sec::line-5::b01): (a) the excess
 * distributions and the gain treated as one; (b) the section 1293 inclusion;
 * (c) the section 1296 inclusion or deduction.
 */
export function section1291Amount(partV: PartV | undefined): number | undefined {
  if (partV === undefined) return undefined;
  return sum(partV.line15.line15e2, partV.deemedDividend, partV.line15.gainsUsd);
}

export function section1293Amount(partIII: PartIIILines | undefined): number | undefined {
  return partIII === undefined ? undefined : partIII.line6c + partIII.line7c;
}

export function section1296Amount(partIV: Form8621Fund["partIV"]): number | undefined {
  return partIV === undefined ? undefined : markToMarketOrdinary(partIV.yearEnd, partIV.sale);
}
