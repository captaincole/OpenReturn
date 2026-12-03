/*
 * Form 8621: one fact per passive foreign investment company (PFIC) the
 * taxpayer holds directly: "A separate Form 8621 must be filed for each PFIC"
 * (irs-8621-inst-2025::sec::passive-foreign-investment-corporation-pfic::b01).
 * The common case is a foreign mutual fund or ETF held in a foreign or U.S.
 * account. A fund held in an IRA or another tax-exempt account is not a fact
 * here: its owner "is not treated as a shareholder of the PFIC" (::b03).
 *
 * A fund's distributions are stated only here, never also as a Form 1099-DIV
 * fact: the engine sends the part that is a dividend to Form 1040 line 3b
 * and Schedule B line 5 itself. The fund's statement (the PFIC Annual
 * Information Statement for a QEF; account statements otherwise) gives the
 * amounts.
 *
 * One fact holds one block of shares with one holding period. Part V is
 * figured "separately for each block of shares that has the same holding
 * period" (irs-8621-inst-2025::sec::part-v::b01): a fund bought in several
 * lots with distributions or a sale is two or more blocks, which this fact
 * cannot state.
 */

type FactRow = { key: string; value: unknown; category: string };

/*
 * The fund's regime for the year: a section 1291 fund (no QEF or
 * mark-to-market election), a QEF (Election A, this year or before), or
 * marked to market (Election C, this year or before).
 */
export type PficRegime = "section_1291" | "qef" | "mark_to_market";

/* The Part II boxes checked on this year's form: the elections made this year. */
export interface PficElections {
  /* A: treat the PFIC as a QEF. */
  qef?: boolean;
  /* B: extend the time to pay the tax on the undistributed QEF earnings. */
  extendTime?: boolean;
  /* C: mark the stock to market. */
  markToMarket?: boolean;
  /* D: deemed sale on the first day of the fund's first QEF year. */
  deemedSale?: boolean;
  /* E: deemed dividend in connection with a QEF election (a CFC). */
  deemedDividend?: boolean;
  /* F: deemed sale of a former PFIC or a section 1297(e) PFIC. */
  formerPficDeemedSale?: boolean;
  /* G: deemed dividend of a section 1297(e) PFIC. */
  section1297eDeemedDividend?: boolean;
  /* H: deemed dividend of a former PFIC. */
  formerPficDeemedDividend?: boolean;
}

/* One distribution of the year, in the fund's currency (currencyCode), as the fund prints it. */
export interface PficDistribution {
  date: string;
  amount: number;
  /* U.S. dollars for one unit of the currency on the distribution date (the holder's rate). Absent: 1 (U.S. dollars). */
  usdPerUnit?: number;
  /* Foreign tax withheld from this distribution, in the fund's currency. Absent: none. */
  foreignTaxWithheld?: number;
  /*
   * Of the part taxed under section 301 (the nonexcess part, or the whole
   * distribution in the first year of the holding period), the part that is
   * not out of the fund's earnings and profits, in the fund's currency: a
   * return of basis (section 301(c)(2)) and a gain beyond the basis
   * (301(c)(3)). Absent: none (all of it a dividend, 301(c)(1)).
   */
  returnOfBasis?: number;
  gainBeyondBasis?: number;
}

/*
 * A sale or other disposition (or a deemed sale) of the block. The amount
 * realized is in the fund's currency, as the fund prints it; the basis is the
 * holder's record, in U.S. dollars.
 */
export interface PficDisposition {
  date: string;
  amountRealized: number;
  /* U.S. dollars for one unit of the fund's currency on the sale date (the holder's rate). Absent: 1. */
  usdPerUnit?: number;
  adjustedBasis: number;
  /* Mark-to-market stock: the unreversed inclusions for the shares sold (line 14a). */
  unreversedInclusions?: number;
}

/*
 * The amounts a PFIC Annual Information Statement prints for one unit held
 * for one day, in U.S. dollars, as fund companies publish them: "multiply the
 * number of unit days you held the fund series by the pro-rata amounts".
 */
export interface PficQefPerUnitPerDay {
  ordinaryEarnings: number;
  netCapitalGain: number;
  /* The parts excludable under section 1293(g) (lines 6b and 7b). Absent: none. */
  ordinaryEarningsExcluded?: number;
  netCapitalGainExcluded?: number;
  /* The section 1(h) categories of the net capital gain (PficQefAmounts). Absent: none. */
  netCapitalGainRate28?: number;
  netCapitalGainUnrecaptured1250?: number;
}

/* One distribution on the statement: the amount per unit in U.S. dollars, and the units held that day. */
export interface PficQefDistribution {
  date: string;
  amountPerUnit: number;
  units: number;
}

/*
 * Part III: the QEF's PFIC Annual Information Statement, in U.S. dollars. The
 * statement gives either the holder's pro rata shares (the totals below) or
 * "sufficient information to enable the shareholder to calculate" them
 * (irs-8621-inst-2025::sec::annual-election-requirements-of-the-pfic-or::b01):
 * the amounts per unit per day, which the engine multiplies by the unit days.
 */
export interface PficQefAmounts {
  /* Line 6a: the pro rata share of the ordinary earnings, when the statement gives it. */
  ordinaryEarnings?: number;
  /* Line 7a: the pro rata share of the net capital gain, when the statement gives it. */
  netCapitalGain?: number;
  /* Lines 6b and 7b: the parts included under section 951 or excluded under section 1293(g). Absent: none. */
  ordinaryEarningsExcluded?: number;
  netCapitalGainExcluded?: number;
  /*
   * The section 1(h) categories the statement reports in the net capital gain
   * (Regulations section 1.1293-1(a)(2)(i)(A)): the 28% rate gain
   * (collectibles) and the unrecaptured section 1250 gain. Absent: none.
   */
  netCapitalGainRate28?: number;
  netCapitalGainUnrecaptured1250?: number;
  /*
   * The statement reports the net capital gain as "subject to the highest
   * capital gain rate of tax applicable to the shareholder" (section
   * 1.1293-1(a)(2)(i)(B)): all of it is 28% rate gain. Absent: no.
   */
  netCapitalGainAtHighestRate?: boolean;
  /* Or the statement's amounts per unit per day; then unitDays is required. */
  perUnitPerDay?: PficQefPerUnitPerDay;
  /* The units held times the days each was held in the fund's year, from the holder's account. */
  unitDays?: number;
  /* Line 8b: cash and the fair market value of property distributed during the QEF's year. */
  distributions?: number;
  /* Or the statement's distributions per unit, with the units held (line 8b is their sum). */
  distributionsPerUnit?: PficQefDistribution[];
  /*
   * The part of the distributions beyond this year's inclusions (lines 6c and
   * 7c) that the holder shows was paid out of earnings included in income
   * before, the holder's or another U.S. person's (section 1293(c)); a
   * statement goes with the form (irs-8621-inst-2025::sec::line-8::b02). Asked
   * only when the distributions pass the inclusions.
   */
  previouslyIncludedDistributions?: number;
  /*
   * Of the rest, the part that is not a dividend under section 301(c): a
   * return of basis (301(c)(2)), and a gain beyond the basis (301(c)(3)).
   * Absent: none (all of it a dividend, 301(c)(1)).
   */
  distributionsReturnOfBasis?: number;
  distributionsGainBeyondBasis?: number;
  /* Line 8c: the part of line 8a for shares disposed of, pledged or transferred. */
  disposedSharesIncome?: number;
  /* A section 1.1411-10(g) election in effect for the QEF (Form 8960). Absent: none. */
  section1411gElection?: boolean;
}

/* Part IV: mark-to-market stock held at the end of the year, in U.S. dollars. */
export interface PficMarkToMarketAmounts {
  /* Line 10b: the adjusted basis at the end of the year (line 10a is valueAtYearEnd). */
  adjustedBasisAtYearEnd?: number;
  /* Line 11: the unreversed inclusions (section 1296(d)) before this year. Absent: none. */
  unreversedInclusions?: number;
}

/* Part V: a section 1291 fund's distributions and disposition. */
export interface PficSection1291Amounts {
  distributions?: PficDistribution[];
  /* Line 15b, as reduced, in the fund's currency: the distributions of the 3 years before 2025 (or the shorter holding period). */
  precedingDistributions?: number;
  /* The first tax year the fund was a PFIC in the holding period. Absent: the year of acquiredDate. */
  firstPficYear?: number;
  /* Elections E, G and H: the deemed dividend that line 15e(2) takes, in U.S. dollars. */
  deemedDividend?: number;
}

/* A section 1294 election made in an earlier year and still outstanding (Part VI). */
export interface PficPrior1294Election {
  /* The tax year the election was made for (line 17 prints its last day). */
  taxYear: number;
  /* Line 18: the undistributed earnings the election still covers. */
  undistributedEarnings: number;
  /* Line 19: the tax still deferred (last year's line 25 after a partial termination). */
  deferredTax: number;
  /* Line 21: the event of 2025 that ended the election, in words. Absent: none. */
  terminatingEvent?: string;
  /* Line 22: the earnings distributed or deemed distributed by that event. */
  earningsDistributed?: number;
  /*
   * The event ends the election in full: a disposition of all the stock, a
   * revocation of the QEF election, the fund no longer a QEF or a PFIC, or a
   * voluntary termination (irs-8621-inst-2025::sec::line-22::b01;
   * Regulations section 1.1294-1T(e)). Absent: in full when line 22 is at
   * least line 18 or is 0, in part otherwise.
   */
  completeTermination?: boolean;
}

export interface PficFundFactValue {
  fundName: string;
  /* Number, street, city and country, as one line. */
  fundAddress: string;
  /* The fund's country, for the foreign tax credit (Form 1116 line i). */
  country?: string;
  fundEin?: string;
  /* The taxpayer's own reference ID for the fund (alphanumeric, up to 50). */
  referenceId?: string;
  /* The fund's tax year when it is not the calendar year: ISO dates. */
  fundTaxYearBegin?: string;
  fundTaxYearEnd?: string;
  /* Line 1. */
  shareClass: string;
  jointlyOwnedWithSpouse?: boolean;
  /* The date the block was acquired (line 2 when in 2025; the holding period starts the next day). */
  acquiredDate: string;
  /*
   * The currency the fund prints its amounts in (a three-letter ISO 4217
   * code): the year-end value, the distributions and their tax, the sale
   * proceeds, and Part V lines 15a to 15e(1). Absent: USD.
   */
  currencyCode?: string;
  /* Line 3. */
  sharesAtYearEnd: number;
  /* Line 4, and line 10a for marked stock: the value at the end of 2025, in the fund's currency. */
  valueAtYearEnd: number;
  /* U.S. dollars for one unit of the fund's currency on December 31, 2025 (the holder's rate). Absent: 1. */
  yearEndUsdPerUnit?: number;
  regime: PficRegime;
  elections?: PficElections;
  /*
   * The first tax year of the fund for which a QEF election (Election A) was
   * in effect for the holder, when the fund was ever a QEF. A QEF that was not
   * a QEF for every PFIC year of the holding period is unpedigreed: section
   * 1291 still reaches its sales and distributions (Regulations section
   * 1.1291-9(j)(2)(iii)). Absent: 2025 when Election A is checked this year;
   * otherwise not stated (never a QEF, for marked stock).
   */
  qefFirstYear?: number;
  /*
   * The last tax year a mark-to-market election (section 1296) applied to
   * this block, when it no longer applies in 2025. For sections 1291 to 1298
   * the holding period then starts on January 1 of the next year (section
   * 1291(a)(3)(A)(ii); Regulations section 1.1296-1(f)). Absent: none.
   */
  lastMarkToMarketYear?: number;
  /* The page 1 election under section 1297(f)(2): then the form carries only the names and numbers. */
  qualifyingInsuranceElection?: boolean;
  qef?: PficQefAmounts;
  markToMarket?: PficMarkToMarketAmounts;
  section1291?: PficSection1291Amounts;
  /* A sale of the block in 2025 (line 13 or 15f), or the deemed sale of Election C, D or F. */
  disposition?: PficDisposition;
  prior1294Elections?: PficPrior1294Election[];
}

export interface PficFundFact {
  key: string;
  value: PficFundFactValue;
}

const PFIC_CATEGORY = "foreign";
const PFIC_PREFIX = "pfic_fund";

export function makePficFundFactKey(fundSlug: string): string {
  return `${PFIC_PREFIX}.${fundSlug}`;
}

export function isPficFundFactKey(key: string): boolean {
  const parts = key.split(".");
  return parts.length === 2 && parts[0] === PFIC_PREFIX && parts[1] !== "";
}

/* Every fund fact, in the order recorded: the order of the Forms 8621. */
export function getPficFundFacts(facts: ReadonlyArray<FactRow>): PficFundFact[] {
  return facts
    .filter((row) => row.category === PFIC_CATEGORY && isPficFundFactKey(row.key))
    .map((row) => ({ key: row.key, value: row.value as PficFundFactValue }));
}
