/*
 * IRC §§ 1291 to 1298, stock in a passive foreign investment company (PFIC): checks each 2025 scenario that
 * has a fund fact with IRC_1291_1296_PFIC compiled to JavaScript.
 *
 *   npx tsx formal/dafny/irs/sweeps/sweep1291.ts
 *
 * What is checked: each fund's Form 8621 (which forms file, Part I line 5, Parts III to VI), and what the funds
 * send to the return: Schedule 1 line 8z, Schedule D line 11, Form 1040 line 3b, the "1291TAX" amount on Form 1040
 * line 16, Schedule 2 lines 17p, 17q and 17z, and Form 1116 line 8.
 *
 * Every field of `Facts` comes from the scenario's own facts and decisions, but for the calendar and one constant:
 *   - calendar: the days are the calendar's. The underpayment rates are copied here from Rev. Rul. 2024-18 (its
 *     tables for 1987 to 2024) and from the rulings for 2025 and 2026. The engine has a table of its own, and this
 *     script compares the two, quarter by quarter.
 *   - claimsForeignTaxCredit: always true. The engine has no fact for a taxpayer who deducts the foreign tax.
 * No field comes from an engine line.
 *
 * How a fund fact is read:
 *   - A mark-to-market fund with no Election C on the 2025 form: § 1296 also applied in 2024.
 *   - No `firstPficYear`: a PFIC for the whole holding period. No `qefFirstYear` on a QEF: a QEF for the whole
 *     holding period. The engine asks for that year only when a sale or a distribution needs it.
 *   - A company with a fiscal year: its year Y starts in calendar year Y. Election A on the 2025 form covers the
 *     company's year that ends in 2025 (26 CFR § 1.1295-1(c)(2)(i)).
 *   - No fact says that a purging election (D to H) was made in an earlier year. The engine does not ask, so a
 *     holding period that started again is not seen, here or there. The run prints it as an intake gap.
 *
 * These are inputs here and in the engine, so nothing checks them: which companies are PFICs, the basis of the
 * stock, the unreversed inclusions of earlier years, line 15b (already reduced under the last sentence of
 * § 1291(b)(2)(A)), a QEF's annual statement, the earnings that an event of § 1294 distributes, and the exchange rates.
 *
 * The part of the foreign tax that is not creditable comes from `foreign_tax_credit.tax_not_creditable.<fund>`.
 *
 * Not compared: Form 8621 Part I lines 1 to 4, Part II, lines 9a to 9c, 17, 20, 21 and 26 (the engine leaves 9, 20
 * and 26 open), the § 1(h) category of line 7c, Form 1040 line 3a, and Form 8960.
 *
 * Lines 6a, 6b, 7a, 7b, 8b, 8c, 10a, 10b, 11, 13a, 13b, 14a, 15a, 15b, 18, 19 and 22 only repeat an input (rounded,
 * converted to dollars, or a sum). Their check shows that the engine copies the fact to the right line.
 *
 * Only two scenarios have a fund, and they reach few rules. So made cases run through the engine too. They are
 * printed apart and do not count as passed returns. Known differences between the engine and the law are listed
 * in KNOWN_DIFFERENCES. Each run prints them with both amounts. They do not count as passed. An amount that
 * changes, a difference that goes away, and any other difference fail.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

import ratesMod from "../../../../engine/src/data/underpaymentRates.js";
import engineMod from "../../../../engine/src/engine.js";
import type { PficFundFactValue } from "../../../../engine/src/facts/index.js";
import factsMod from "../../../../engine/src/facts/index.js";
import registryMod from "../../../../engine/src/registry.js";
import scenariosMod from "../../../../engine/tests/scenarios/index.js";
import type { EvaluatedReturn } from "../../scripts/savedReturns.js";
import { evaluateScenarioForms, savedEngineResult } from "../../scripts/savedReturns.js";
import {
  assertCatalogFieldId,
  bool,
  hasField,
  num,
  str,
  SweepTracker,
} from "../../scripts/sweepHelpers.js";

const { UNDERPAYMENT_RATES_BY_YEAR } =
  ratesMod as typeof import("../../../../engine/src/data/underpaymentRates.js");
const { FOREIGN_TAX_CREDIT_KEYS, getPficFundFacts, makeTaxNotCreditableKey } =
  factsMod as typeof import("../../../../engine/src/facts/index.js");
const { evaluateForm } = engineMod as typeof import("../../../../engine/src/engine.js");
const { getFormSpec } = registryMod as typeof import("../../../../engine/src/registry.js");
const { loadScenarios } =
  scenariosMod as typeof import("../../../../engine/tests/scenarios/index.js");

type Scenario = Awaited<ReturnType<typeof loadScenarios>>[number];
type Evaluated = EvaluatedReturn;
type EvaluatedForm = ReturnType<typeof evaluateForm>;
type Fields = Record<string, unknown>;

const TAX_YEAR = 2025;
const FORM = "form-8621";

/* === The compiled module === */

const here = dirname(fileURLToPath(import.meta.url));
const bundle = readFileSync(resolve(here, "../../generated/IrsChecker.js"), "utf8");
const dafny = vm.runInNewContext(`${bundle}\n;({ _dafny, BigNumber, IRC__1291__1296__PFIC })`, {
  require: createRequire(resolve(here, "../../../package.json")),
  console,
  process,
  Buffer,
});
const pfic = dafny.IRC__1291__1296__PFIC;
const checks = pfic.__default;

const big = (value: number | string): unknown => new dafny.BigNumber(value);
const cents = (amount: number | undefined): unknown => big(Math.round((amount ?? 0) * 100));
const seqOf = (values: unknown[]): unknown => dafny._dafny.Seq.of(...values);

/* A decimal as the fraction it prints: 1.174 is 1174 / 1000. */
function fraction(value: number): unknown {
  const [whole, decimals = ""] = (
    String(value).includes("e") ? value.toFixed(20) : String(value)
  ).split(".");
  return pfic.Fraction.create_Fraction(
    big(whole + decimals),
    big(`1${"0".repeat(decimals.length)}`),
  );
}

/* === The calendar === */

const MS_PER_DAY = 86_400_000;
const dayOf = (iso: string): number => Date.parse(`${iso}T00:00:00Z`) / MS_PER_DAY;
const firstOfMonth = (year: number, month: number): number => Date.UTC(year, month, 1) / MS_PER_DAY;

/*
 * The underpayment rate for a person, in percent, for the four quarters of each year.
 *   1987 to 2024: Rev. Rul. 2024-18, tables of interest rates (https://www.irs.gov/pub/irs-drop/rr-24-18.pdf).
 *   2025: Rev. Rul. 2024-25 and 2025-7, and Internal Revenue Bulletins 2025-23 and 2025-37.
 *   2026: Rev. Rul. 2025-22 (7 percent), and Internal Revenue Bulletin 2026-8 (6 percent from April 1).
 * No amount of a 2025 return has interest after April 15, 2026. The 0s after June 2026 are never used.
 */
const RATES: Record<number, string> = {
  ...{ 1987: "9 9 9 10", 1988: "11 10 10 11", 1989: "11 12 12 11", 1990: "11 11 11 11" },
  ...{ 1991: "11 10 10 10", 1992: "9 8 8 7", 1993: "7 7 7 7", 1994: "7 7 8 9" },
  ...{ 1995: "9 10 9 9", 1996: "9 8 9 9", 1997: "9 9 9 9", 1998: "9 8 8 8" },
  ...{ 1999: "7 8 8 8", 2000: "8 9 9 9", 2001: "9 8 7 7", 2002: "6 6 6 6" },
  ...{ 2003: "5 5 5 4", 2004: "4 5 4 5", 2005: "5 6 6 7", 2006: "7 7 8 8" },
  ...{ 2007: "8 8 8 8", 2008: "7 6 5 6", 2009: "5 4 4 4", 2010: "4 4 4 4" },
  ...{ 2011: "3 4 4 3", 2012: "3 3 3 3", 2013: "3 3 3 3", 2014: "3 3 3 3" },
  ...{ 2015: "3 3 3 3", 2016: "3 4 4 4", 2017: "4 4 4 4", 2018: "4 5 5 5" },
  ...{ 2019: "6 6 5 5", 2020: "5 5 3 3", 2021: "3 3 3 3", 2022: "3 4 5 6" },
  ...{ 2023: "7 7 7 8", 2024: "8 8 8 8", 2025: "7 7 7 7", 2026: "7 6 0 0" },
};

const quarters = Object.entries(RATES).flatMap(([year, rates]) =>
  rates.split(" ").map((rate, index) => {
    const first = firstOfMonth(Number(year), index * 3);
    const days = firstOfMonth(Number(year), index * 3 + 3) - first;
    return pfic.Quarter.create_Quarter(big(year), big(first), big(days), big(rate));
  }),
);
const calendar = seqOf(quarters);

/* === A fund fact as a Dafny Fund === */

/* The fund's fact, and what is not in it. */
type HeldFund = PficFundFactValue & {
  /* The part of its foreign tax that another fact says is not creditable, in U.S. dollars. */
  taxNotCreditable?: number;
  /* For the examples. No fact of the engine states these. */
  purgedOn?: string;
  stoppedBeingPfic?: boolean;
  deemedDividend2025?: number;
  /* January 1 when it is not stated. */
  deemedDividendOn?: string;
};

/* The first day of the company's year that starts in `year`. */
function companyYearStart(fund: PficFundFactValue, year: number): number {
  const monthAndDay = fund.fundTaxYearBegin?.slice(5) ?? "01-01";
  return dayOf(`${year}-${monthAndDay}`);
}

const pficHistory = (fund: PficFundFactValue): unknown => {
  const year = fund.section1291?.firstPficYear;
  if (year !== undefined)
    return pfic.PficHistory.create_PficFrom(big(companyYearStart(fund, year)));
  if (fund.qualifyingInsuranceElection === true) return pfic.PficHistory.create_NeverPfic();
  return pfic.PficHistory.create_PficFrom(big(dayOf(fund.acquiredDate)));
};

/*
 * 26 CFR § 1.1295-1(c)(2)(i): Election A on the 2025 form makes the company a QEF from its year "ending with or
 * within" 2025. For a fiscal company that year started in 2024.
 */
const electedFrom = (fund: PficFundFactValue): number => {
  const inThisYear = companyYearStart(fund, TAX_YEAR);
  return inThisYear === firstOfMonth(TAX_YEAR, 0)
    ? inThisYear
    : companyYearStart(fund, TAX_YEAR - 1);
};

const qefHistory = (fund: PficFundFactValue): unknown => {
  const { qefFirstYear: year } = fund;
  if (year !== undefined) return pfic.QefHistory.create_QefFrom(big(companyYearStart(fund, year)));
  if (fund.elections?.qef === true) return pfic.QefHistory.create_QefFrom(big(electedFrom(fund)));
  if (fund.regime === "qef") return pfic.QefHistory.create_QefFrom(big(dayOf(fund.acquiredDate)));
  return pfic.QefHistory.create_NeverQef();
};

function electionOf(fund: PficFundFactValue): unknown {
  if (fund.regime === "qef") return pfic.Election.create_QefElection();
  if (fund.regime === "mark_to_market") return pfic.Election.create_MarkToMarket();
  return pfic.Election.create_NoElection();
}

const continuesFrom2024 = (fund: PficFundFactValue): boolean =>
  fund.regime === "mark_to_market" && fund.elections?.markToMarket !== true;

type SaleFact = NonNullable<PficFundFactValue["disposition"]>;

const saleOf = (sale: SaleFact): unknown =>
  pfic.Sale.create_Sale(
    big(dayOf(sale.date)),
    cents(sale.amountRealized),
    fraction(sale.usdPerUnit ?? 1),
    cents(sale.adjustedBasis),
    cents(sale.unreversedInclusions),
  );

const isDeemedSale = (fund: PficFundFactValue): boolean =>
  fund.elections?.deemedSale === true || fund.elections?.formerPficDeemedSale === true;

/*
 * Election F serves a company that stops being a PFIC and a holder of a controlled company. The fact does not say
 * which one. They differ only for the day of the sale itself.
 */
function purgeOf(fund: HeldFund): unknown {
  if (fund.deemedDividend2025 !== undefined)
    return pfic.Purge.create_DeemedDividend(
      pfic.PurgeKind.create_BecomesQef(),
      big(dayOf(fund.deemedDividendOn ?? "2025-01-01")),
      cents(fund.deemedDividend2025),
    );
  if (!isDeemedSale(fund) || fund.disposition === undefined) return pfic.Purge.create_NoPurge();
  const kind =
    fund.elections?.deemedSale === true
      ? pfic.PurgeKind.create_BecomesQef()
      : pfic.PurgeKind.create_StopsBeingPfic();
  return pfic.Purge.create_DeemedSale(kind, saleOf(fund.disposition));
}

const total = (amount: number | undefined): unknown => pfic.Stated.create_Total(cents(amount));
const perUnit = (each: number, units: number): unknown =>
  pfic.Stated.create_PerUnit(fraction(each), fraction(units));

function qefAmounts(fund: PficFundFactValue): unknown {
  const qef = fund.qef ?? {};
  const perDay = qef.perUnitPerDay;
  const share = (day: number | undefined, stated: number | undefined): unknown =>
    perDay === undefined ? total(stated) : perUnit(day ?? 0, qef.unitDays ?? 0);
  const paid =
    qef.distributions === undefined && qef.distributionsPerUnit !== undefined
      ? qef.distributionsPerUnit.map((each) => perUnit(each.amountPerUnit, each.units))
      : [total(qef.distributions)];
  return pfic.QefAmounts.create_QefAmounts(
    share(perDay?.ordinaryEarnings, qef.ordinaryEarnings),
    share(perDay?.netCapitalGain, qef.netCapitalGain),
    share(perDay?.ordinaryEarningsExcluded, qef.ordinaryEarningsExcluded),
    share(perDay?.netCapitalGainExcluded, qef.netCapitalGainExcluded),
    seqOf(paid),
    cents(qef.previouslyIncludedDistributions),
    cents(qef.distributionsReturnOfBasis),
    cents(qef.disposedSharesIncome),
    fund.elections?.extendTime === true,
  );
}

type ExtensionFact = NonNullable<PficFundFactValue["prior1294Elections"]>[number];

/* An event that distributes no earnings can only end the extension in full. */
function extensionOf(extension: ExtensionFact): unknown {
  const earnings = cents(extension.earningsDistributed);
  const inFull = extension.completeTermination ?? (extension.earningsDistributed ?? 0) <= 0;
  const end =
    extension.terminatingEvent === undefined
      ? pfic.EndOfExtension.create_Continues()
      : inFull
        ? pfic.EndOfExtension.create_EndsInFull(earnings)
        : pfic.EndOfExtension.create_EndsFor(earnings);
  return pfic.Extension.create_Extension(
    big(extension.taxYear),
    cents(extension.undistributedEarnings),
    cents(extension.deferredTax),
    end,
  );
}

/* The part of the withheld tax that is creditable (§ 1291(g)(2)(A)): the same part of each distribution's tax. */
function creditablePart(fund: HeldFund): number {
  const withheld = (fund.section1291?.distributions ?? [])
    .map((paid) => (paid.foreignTaxWithheld ?? 0) * (paid.usdPerUnit ?? 1))
    .reduce((sum, tax) => sum + tax, 0);
  return withheld === 0 ? 1 : Math.max(0, 1 - (fund.taxNotCreditable ?? 0) / withheld);
}

const distributionsOf = (fund: HeldFund): unknown[] =>
  (fund.section1291?.distributions ?? []).map((paid) =>
    pfic.Distribution.create_Distribution(
      big(dayOf(paid.date)),
      cents(paid.amount),
      fraction(paid.usdPerUnit ?? 1),
      cents((paid.foreignTaxWithheld ?? 0) * creditablePart(fund)),
      cents(paid.returnOfBasis),
    ),
  );

function fundOf(fund: HeldFund): unknown {
  const sold = fund.disposition !== undefined && !isDeemedSale(fund);
  return pfic.Fund.create_Fund(
    big(dayOf(fund.acquiredDate)),
    fund.purgedOn === undefined
      ? pfic.PeriodStart.create_AtPurchase()
      : pfic.PeriodStart.create_AfterEarlierPurge(big(dayOf(fund.purgedOn))),
    big(continuesFrom2024(fund) ? TAX_YEAR - 1 : (fund.lastMarkToMarketYear ?? 0)),
    pficHistory(fund),
    fund.qualifyingInsuranceElection !== true && fund.stoppedBeingPfic !== true,
    electionOf(fund),
    qefHistory(fund),
    fund.qualifyingInsuranceElection === true ||
      Object.values(fund.elections ?? {}).some((checked) => checked === true),
    purgeOf(fund),
    pfic.YearEnd.create_YearEnd(
      fund.sharesAtYearEnd > 0,
      cents(fund.valueAtYearEnd),
      fraction(fund.yearEndUsdPerUnit ?? 1),
      cents(fund.markToMarket?.adjustedBasisAtYearEnd),
      cents(fund.markToMarket?.unreversedInclusions),
    ),
    sold
      ? pfic.PossibleSale.create_Sold(saleOf(fund.disposition as SaleFact))
      : pfic.PossibleSale.create_NoSale(),
    qefAmounts(fund),
    seqOf(distributionsOf(fund)),
    cents(fund.section1291?.precedingDistributions),
    seqOf((fund.prior1294Elections ?? []).map(extensionOf)),
  );
}

const factsOf = (joint: boolean, funds: HeldFund[], claimsCredit = true): unknown =>
  pfic.Facts.create_Facts(calendar, joint, claimsCredit, seqOf(funds.map(fundOf)));

/* === Form 8621 as a snapshot === */

/* The lines of a form by short name. A part that the form leaves blank has no names. */
type Lines = Record<string, number>;

const LINES: Record<string, string> = {
  "5a": "0.line.5a_section_1291_amount",
  "5b": "0.line.5b_section_1293_amount",
  "5c": "0.line.5c_section_1296_amount",
  "6a": "1.line.6a_qef_ordinary_earnings_share",
  "6b": "1.line.6b_ordinary_earnings_section_951_portion",
  "6c": "1.line.6c_qef_ordinary_income",
  "7a": "1.line.7a_qef_net_capital_gain_share",
  "7b": "1.line.7b_capital_gain_section_951_portion",
  "7c": "1.line.7c_qef_net_long_term_gain",
  "8a": "1.line.8a_total_qef_income",
  "8b": "1.line.8b_qef_distributions",
  "8c": "1.line.8c_income_from_shares_disposed",
  "8d": "1.line.8d_distributions_and_dispositions_total",
  "8e": "1.line.8e_undistributed_qef_earnings",
  "10a": "1.line.10a_pfic_stock_fmv_year_end",
  "10b": "1.line.10b_adjusted_basis_year_end",
  "10c": "1.line.10c_mark_to_market_gain_loss",
  "11": "1.line.11_unreversed_inclusions",
  "12": "1.line.12_mark_to_market_ordinary_loss",
  "13a": "1.line.13a_stock_fmv_at_disposition",
  "13b": "1.line.13b_adjusted_basis_at_disposition",
  "13c": "1.line.13c_disposition_gain_loss",
  "14a": "1.line.14a_unreversed_inclusions_at_disposition",
  "14b": "1.line.14b_disposition_ordinary_loss",
  "14c": "1.line.14c_disposition_loss_over_inclusions",
  "15a": "2.line.15a_total_distributions_current_year",
  "15b": "2.line.15b_total_distributions_preceding_3_years",
  "15c": "2.line.15c_average_preceding_distributions",
  "15d": "2.line.15d_125_percent_of_average",
  "15e1": "2.line.15e1_excess_distribution",
  "15e2": "2.line.15e2_excess_distribution_us_dollars",
  "15f": "2.line.15f_gain_or_loss_disposition",
  "16b": "2.line.16b_current_year_and_pre_pfic_amounts",
  "16c": "2.line.16c_aggregate_increases_in_tax",
  "16d": "2.line.16d_foreign_tax_credit",
  "16e": "2.line.16e_additional_tax",
  "16f": "2.line.16f_interest_on_tax_increases",
};
const BOXES = ["5a_section_1291_box", "5b_section_1293_box", "5c_section_1296_box"] as const;
const COLUMNS = ["i", "ii", "iii", "iv", "v", "vi"];
const COLUMN_LINES: Record<string, string> = {
  "18": "3.line.18_undistributed_earnings_col_",
  "19": "3.line.19_deferred_tax_col_",
  "22": "3.line.22_earnings_distributed_col_",
  "23": "3.line.23_deferred_tax_due_col_",
  "24": "3.line.24_accrued_interest_due_col_",
  "25": "3.line.25_deferred_tax_outstanding_col_",
};

/* When the first line of a part is there, the others must be too. */
const PARTS: string[][] = [
  ["6a", "6b", "6c", "7a", "7b", "7c"],
  ["8a", "8b", "8c", "8d", "8e"],
  ["10a", "10b", "10c"],
  ["13a", "13b", "13c"],
  ["15b", "15a", "15c", "15d", "15e1", "15e2"],
  ["16b", "16c", "16d", "16e", "16f"],
];

const field = (suffix: string): string => `${FORM}.${suffix}`;

interface FormRead {
  lines: Lines;
  boxes: boolean[];
  columns: Lines[];
  blank: string[];
}

function readColumns(fields: Fields): Lines[] {
  return COLUMNS.filter((name) => hasField(fields, field(`${COLUMN_LINES["18"]}${name}`))).map(
    (name) =>
      Object.fromEntries(
        Object.entries(COLUMN_LINES)
          .filter(([, suffix]) => hasField(fields, field(suffix + name)))
          .map(([line, suffix]) => [line, num(fields, field(suffix + name))]),
      ),
  );
}

function readForm(fields: Fields): FormRead {
  const lines = Object.fromEntries(
    Object.entries(LINES)
      .filter(([, suffix]) => hasField(fields, field(suffix)))
      .map(([name, suffix]) => [name, num(fields, field(suffix))]),
  );
  const columns = readColumns(fields);
  const needed = [
    ...PARTS.filter(([first]) => first in lines).flat(),
    ...((lines["10c"] ?? 0) < 0 ? ["11", "12"] : []),
    ...((lines["13c"] ?? 0) < 0 ? ["14a", "14b"] : []),
  ];
  const blankInColumns = columns.flatMap((column) => [
    ...("19" in column ? [] : ["19"]),
    ...("22" in column ? ["23", "24"].filter((line) => !(line in column)) : []),
  ]);
  return {
    lines,
    boxes: BOXES.map((box) => bool(fields, field(`0.line.${box}`))),
    columns,
    blank: [...needed.filter((name) => !(name in lines)), ...blankInColumns],
  };
}

function partIII(lines: Lines, pick: (names: string[]) => unknown[]): unknown {
  if (!("6a" in lines)) return pfic.PartIII.create_NoPartIII();
  const electionB =
    "8a" in lines
      ? pfic.ElectionB.create_ElectionB(...pick(["8a", "8b", "8c", "8d", "8e"]))
      : pfic.ElectionB.create_NoElectionB();
  return pfic.PartIII.create_PartIII(...pick(["6a", "6b", "6c", "7a", "7b", "7c"]), electionB);
}

function line15(lines: Lines, pick: (names: string[]) => unknown[]): unknown {
  if ("15b" in lines)
    return pfic.Line15.create_LaterYear(...pick(["15a", "15b", "15c", "15d", "15e1", "15e2"]));
  if ("15a" in lines) return pfic.Line15.create_FirstYear(...pick(["15a"]));
  if ("15e2" in lines) return pfic.Line15.create_ElectedDividend(...pick(["15e2"]));
  return pfic.Line15.create_NoDistributions();
}

const columnOf = (column: Lines): unknown =>
  pfic.Column.create_Column(
    big(column["18"]),
    big(column["19"]),
    "22" in column
      ? pfic.EndLines.create_EndLines(
          ...["22", "23", "24", "25"].map((line) => big(column[line] ?? 0)),
        )
      : pfic.EndLines.create_NoEnd(),
  );

function snapshotOf(form: FormRead | undefined): unknown {
  if (form === undefined) return pfic.Form8621.create_NotFiled();
  const { lines, boxes, columns } = form;
  const pick = (names: string[]): unknown[] => names.map((name) => big(lines[name] ?? 0));
  const [box5a, box5b, box5c] = boxes;
  const [amount5a, amount5b, amount5c] = pick(["5a", "5b", "5c"]);
  return pfic.Form8621.create_Filed(
    ...[box5a, amount5a, box5b, amount5b, box5c, amount5c],
    partIII(lines, pick),
    "10a" in lines
      ? pfic.MarkedStock.create_HeldStock(...pick(["10a", "10b", "10c", "11", "12"]))
      : pfic.MarkedStock.create_NoMarkedStock(),
    "13a" in lines
      ? pfic.MarkedSale.create_SoldStock(...pick(["13a", "13b", "13c", "14a", "14b", "14c"]))
      : pfic.MarkedSale.create_NoMarkedSale(),
    line15(lines, pick),
    "15f" in lines
      ? pfic.Line15f.create_Disposition(...pick(["15f"]))
      : pfic.Line15f.create_NoDisposition(),
    "16b" in lines
      ? pfic.Line16.create_Line16(...pick(["16b", "16c", "16d", "16e", "16f"]))
      : pfic.Line16.create_NoLine16(),
    seqOf(columns.map(columnOf)),
  );
}

/* What the funds send to the return, by the names of the Dafny fields. */
const RETURN_LINES = [
  ...["otherIncome", "longTermGain", "dividends", "tax", "interest"],
  ...["extendedTaxDue", "extendedInterest", "foreignTaxForCredit", "otherSales"],
];

interface ReturnRead {
  forms: Array<FormRead | undefined>;
  /* Undefined when the engine leaves the return open behind a gap. */
  lines?: Lines;
}

/* === Violations === */

interface Violation {
  clause: string;
  law: number;
  engine: number;
}

const textOf = (found: Violation[]): string =>
  found.map(({ clause, law, engine }) => `${clause}: law ${law}, return ${engine}`).join("; ");

const violationsOf = (found: { length: number; [index: number]: any }): Violation[] =>
  Array.from({ length: found.length }, (_unused, index) => {
    const each = found[index];
    return {
      clause: each.dtor_clause.toVerbatimString(false),
      law: each.dtor_expected.toNumber(),
      engine: each.dtor_actual.toNumber(),
    };
  });

const returnLinesOf = (lines: Lines): unknown =>
  pfic.ReturnLines.create_ReturnLines(...RETURN_LINES.map((name) => big(lines[name] ?? 0)));

/* The whole return. Behind a gap of the engine, only the forms. */
function checkReturn(facts: unknown, read: ReturnRead): Violation[] {
  const forms = seqOf(read.forms.map(snapshotOf));
  if (!checks.ValidFacts(facts)) return [{ clause: "facts", law: 0, engine: 0 }];
  if (read.lines === undefined) return violationsOf(checks.CheckForms(facts, forms, big(0)));
  const snapshot = pfic.ReturnSnapshot.create_ReturnSnapshot(forms, returnLinesOf(read.lines));
  return violationsOf(checks.Check__IRC__1291(facts, snapshot));
}

/* === Readers of the engine's return === */

const fieldsOf = (form: EvaluatedForm | undefined): Fields =>
  Object.fromEntries(
    (form?.fields ?? []).flatMap((each) =>
      each.result?.ok ? [[each.fieldId, each.result.value]] : [],
    ),
  );

const filedOn = (result: Evaluated, formId: string): boolean => {
  const mustFile = result.forms.get(formId)?.mustFile;
  return mustFile?.ok === true && mustFile.value === true;
};

/* The reason the engine gives for leaving a line open. */
function gapOf(
  form: EvaluatedForm | undefined,
  isRead: (id: string) => boolean,
): string | undefined {
  for (const { fieldId, result } of form?.fields ?? []) {
    if (!isRead(fieldId) || result === undefined || result.ok) continue;
    const gap = result as { unsupported?: boolean; behindGap?: unknown; reason?: string };
    if (gap.unsupported === true || gap.behindGap !== undefined) return gap.reason ?? "no reason";
  }
  return undefined;
}

const READ_SUFFIXES = [
  ...Object.values(LINES),
  ...Object.values(COLUMN_LINES).flatMap((suffix) => COLUMNS.map((name) => suffix + name)),
];
const READ_IDS = new Set(READ_SUFFIXES.map(field));

/* Every Form 8621 that files. The first is on the return; the others are made as renderCopies does. */
function copiesOf(scenario: Scenario, formIds: string[], result: Evaluated): EvaluatedForm[] {
  const first = result.forms.get(FORM);
  if (first === undefined || !filedOn(result, FORM)) return [];
  const spec = getFormSpec(FORM);
  const count = spec.copies?.count(result.ctx.filingInfo) ?? 1;
  const { taxYear, preparer, facts, decisions } = scenario;
  const input = { taxYear, preparer, facts, decisions, formIds };
  const others = savedEngineResult("Form 8621, copies after the first", input, () => {
    const { catalog } = result;
    const shared = {
      fieldResults: new Map(
        [...result.forms].flatMap(([formId, form]) =>
          formId === FORM ? [] : form.fields.map((each) => [each.fieldId, each.result] as const),
        ),
      ),
      formMustFiles: new Map([...result.forms].map(([formId, form]) => [formId, form.mustFile])),
      settling: true,
    };
    return Array.from({ length: count - 1 }, (_unused, index) => {
      const filingInfo = spec.copies?.select(result.ctx.filingInfo, index + 1);
      return evaluateForm(FORM, { ...result.ctx, filingInfo }, catalog, shared);
    });
  });
  return [first, ...others];
}

/* The lines that take a fund's amounts, for a gap. */
const RETURN_FIELDS: Array<[formId: string, suffix: string]> = [
  ["schedule-1", "0.line.8z"],
  ["schedule-d", "0.line.11_long_term_gain_other_forms"],
  ["form-1040", "line.3b"],
  ["form-1040", "line.16"],
  ["form-1040", "line.16_other_form_number"],
  ["schedule-2", "1.line.17p_interest_form8621_line16f_section_1291_fund"],
  ["schedule-2", "1.line.17q_interest_form8621_line24"],
  ["schedule-2", "1.line.17z_other_taxes_amount"],
];

function returnGap(result: Evaluated): string | undefined {
  for (const [formId, suffix] of RETURN_FIELDS) {
    const id = `${formId}.${suffix}`;
    assertCatalogFieldId(id);
    const gap = gapOf(result.forms.get(formId), (fieldId) => fieldId === id);
    if (gap !== undefined) return gap;
  }
  return undefined;
}

/* The lines of a form that files; nothing for a form that does not. */
const filedFields = (result: Evaluated, formId: string): Fields =>
  filedOn(result, formId) ? fieldsOf(result.forms.get(formId)) : {};

const statedDividends = (scenario: Scenario): number =>
  scenario.facts
    .map(({ value }) => (value as { box1a?: unknown } | null)?.box1a)
    .reduce((sum: number, box) => sum + (typeof box === "number" ? box : 0), 0);

/*
 * The lines of the return. The other forms of the scenario must not write on them: Schedule 1 line 8z and Schedule
 * 2 line 17z name what they hold, and Schedule D takes what no line for a PFIC has.
 */
function readReturnLines(scenario: Scenario, result: Evaluated): Lines {
  const schedule1 = filedFields(result, "schedule-1");
  const schedule2 = filedFields(result, "schedule-2");
  const scheduleD = filedFields(result, "schedule-d");
  const form1040 = fieldsOf(result.forms.get("form-1040"));
  const only = (text: string, name: string): number => (text === name || text === "" ? 1 : NaN);
  const entry = /1291TAX ([\d,]+)/.exec(str(form1040, "form-1040.line.16_other_form_number"));
  const gain = num(scheduleD, "schedule-d.0.line.11_long_term_gain_other_forms");
  return {
    otherIncome:
      num(schedule1, "schedule-1.0.line.8z") *
      only(str(schedule1, "schedule-1.0.line.8z_type"), "Form 8621"),
    longTermGain: gain,
    dividends: num(form1040, "form-1040.line.3b") - statedDividends(scenario),
    tax: Number((entry?.[1] ?? "0").replaceAll(",", "")),
    interest: num(schedule2, "schedule-2.1.line.17p_interest_form8621_line16f_section_1291_fund"),
    extendedTaxDue:
      num(schedule2, "schedule-2.1.line.17z_other_taxes_amount") *
      only(str(schedule2, "schedule-2.1.line.17z_other_taxes_description"), "1294DT"),
    extendedInterest: num(schedule2, "schedule-2.1.line.17q_interest_form8621_line24"),
    foreignTaxForCredit: num(
      filedFields(result, "form-1116"),
      "form-1116.0.line.8_total_foreign_taxes_paid",
    ),
    otherSales:
      num(scheduleD, "schedule-d.0.line.7_net_short_term_gain_loss") +
      num(scheduleD, "schedule-d.0.line.15_net_long_term_gain_loss") -
      gain,
  };
}

/* === The sweep === */

const tracker = new SweepTracker();
const leftOut: string[] = [];
const counts = { scenarios: 0, noFund: 0, returns: 0, forms: 0, funds: 0 };

interface Checked {
  name: string;
  joint: boolean;
  funds: HeldFund[];
  read: ReturnRead;
}
const passing = new Map<string, Checked>();

/* === Known differences between the engine and the law === */

interface KnownDifference {
  why: string;
  /* Each line that differs: what the law gives, and what the engine gives. */
  lines: Record<string, [law: number, engine: number]>;
}

const KNOWN_DIFFERENCES: Record<string, KnownDifference> = {
  "case marked stock with a distribution": {
    why: "26 CFR § 1.1291-1(c)(3): section 1291 does not tax a distribution on marked stock, so section 301 does. The fact states a $5,000 distribution, and the engine leaves it off the return and says nothing (8621/fund.ts partsOf: only Part V reads the distributions)",
    lines: { "1040 line 3b": [5_000, 0] },
  },
  "case QEF from its first PFIC year, sold": {
    why: "§ 1291(d)(1): the sale of a pedigreed QEF is an ordinary sale of stock, § 1001. The fact states a $20,000 gain, and the engine leaves it off the return and says nothing (8621/fund.ts partsOf: only Parts IV and V read the sale)",
    lines: { "Schedule D sales": [20_000, 0] },
  },
  "case distribution after the deemed sale": {
    why: "§ 1291(d)(2)(C)(ii) and 26 CFR § 1.1291-9(e)(3) Example 1: after the deemed sale of January 1 a distribution is no longer taxed under section 1291. The engine puts it in Part V with the deemed sale (8621/partV.ts partVOf)",
    lines: {
      "8621 line 5a": [20_000, 25_000],
      "8621 lines 15a to 15e": [0, 2],
      "8621 line 16b": [18, 727],
      "8621 line 16c": [7_393, 8_981],
      "8621 line 16e": [7_393, 8_981],
      "8621 line 16f": [1_179, 1_432],
      "Schedule 1 line 8z": [1_018, 1_727],
      "1040 line 3b": [5_000, 0],
      "1040 line 16 1291TAX": [7_393, 8_981],
      "Schedule 2 line 17p": [1_179, 1_432],
    },
  },
  "case distributions before and after the deemed sale of a fiscal company": {
    why: "§ 1291(b)(2)(A)(i) and (d)(1): the same rule for a purge in the middle of the year. The distribution of September 30 is outside section 1291, so the total of the year is $10,000 and not $20,000. The engine puts both in Part V (8621/partV.ts partVOf)",
    lines: {
      "8621 line 5a": [5_000, 15_000],
      "8621 line 15a": [10_000, 20_000],
      "8621 line 15e(1)": [5_000, 15_000],
      "8621 line 15e(2)": [5_000, 15_000],
      "8621 line 16b": [379, 2_065],
      "8621 line 16c": [1_710, 4_786],
      "8621 line 16e": [1_710, 4_786],
      "8621 line 16f": [273, 763],
      "Schedule 1 line 8z": [379, 2_065],
      "1040 line 3b": [15_000, 5_000],
      "1040 line 16 1291TAX": [1_710, 4_786],
      "Schedule 2 line 17p": [273, 763],
    },
  },
  "case foreign tax that is not creditable": {
    why: "§ 1291(g)(2)(A): only a tax that is creditable under section 901 reduces the increase in tax. The facts say that the $1,500 withheld is not. The engine takes it off Form 1116 and still credits it on line 16d (8621/line15.ts reads the fund's fact alone)",
    lines: {
      "8621 line 16d": [0, 801],
      "8621 line 16e": [1_976, 1_175],
      "8621 line 16f": [382, 227],
      "1040 line 16 1291TAX": [1_976, 1_175],
      "Schedule 2 line 17p": [382, 227],
    },
  },
  "case interest that ends in 49.95 cents": {
    why: "the known rounding difference (pull request #1176): the interest is $1,133.4995, under 50 cents. The engine rounds to $1,133.50 first and then up (money.ts roundDollars). Any line of Form 8621 can differ by $1 this way",
    lines: { "8621 line 16f": [1_133, 1_134], "Schedule 2 line 17p": [1_133, 1_134] },
  },
  "case Election A for a company with a fiscal year": {
    why: "26 CFR § 1.1295-1(c)(2)(i): the company is a QEF for its year ending with or within 2025, so from July 1, 2024, before the purchase. It is a QEF for each PFIC year, and section 1291 does not tax the sale. The engine takes 2025 as the first QEF year and 2024 as the first PFIC year (8621/pedigree.ts qefFirstYearOf). It then leaves a sale outside section 1291 off the return",
    lines: {
      "8621 line 5a box": [0, 1],
      "8621 line 5a": [0, 20_000],
      "8621 line 15f present": [0, 1],
      "8621 line 16": [0, 1],
      "Schedule 1 line 8z": [1_000, 14_758],
      "1040 line 16 1291TAX": [0, 2_310],
      "Schedule 2 line 17p": [0, 166],
      "Schedule D sales": [20_000, 0],
    },
  },
  "case company with a fiscal year": {
    why: "1291A1B-FISCAL-COMPANY: the first PFIC year of the company starts on July 1, 2022. The days of 2022 before it are ordinary income. The engine puts all of 2022 in the PFIC years, and does not read the dates of the company's year (8621/line16.ts line16Of)",
    lines: {
      "8621 line 16b": [9_446, 7_359],
      "8621 line 16c": [3_905, 4_677],
      "8621 line 16e": [3_905, 4_677],
      "8621 line 16f": [554, 746],
      "Schedule 1 line 8z": [9_446, 7_359],
      "1040 line 16 1291TAX": [3_905, 4_677],
      "Schedule 2 line 17p": [554, 746],
    },
  },
  "case insurer election after PFIC years": {
    why: "§ 1298(b)(1): the election of § 1297(f)(2) makes the company an insurer for 2025 only. It was a PFIC from 2022, so the gain of $20,000 stays under section 1291. The engine drops every part of the form, the stated sale too (8621/fund.ts partsOf)",
    lines: {
      "8621 line 5a box": [1, 0],
      "8621 line 5a": [20_000, 0],
      "8621 line 15f present": [1, 0],
      "8621 line 16": [1, 0],
      "Schedule 1 line 8z": [3_988, 0],
      "1040 line 16 1291TAX": [5_924, 0],
      "Schedule 2 line 17p": [945, 0],
    },
  },
};
const met = new Set<string>();
/* True while the made cases run: what is right there does not count as a passed return. */
const made = { running: false };

function settleKnown(name: string, known: KnownDifference, found: Violation[]): void {
  met.add(name);
  console.log(`KNOWN DIFFERENCE ${name}: ${textOf(found)}. ${known.why}.`);
  const isListed = ({ clause, law, engine }: Violation): boolean =>
    known.lines[clause]?.[0] === law && known.lines[clause]?.[1] === engine;
  const others = found.filter((each) => !isListed(each));
  const gone = Object.keys(known.lines).filter(
    (clause) => !found.some((each) => each.clause === clause),
  );
  if (others.length > 0) tracker.recordFail(`${name}: not a known difference: ${textOf(others)}`);
  if (gone.length > 0)
    tracker.recordFail(`${name}: the difference is gone, remove it: ${gone.join(", ")}`);
}

function record(name: string, violations: Violation[]): boolean {
  const known = KNOWN_DIFFERENCES[name];
  if (known !== undefined) settleKnown(name, known, violations);
  else if (violations.length > 0) tracker.recordFail(`${name}: ${textOf(violations)}`);
  else if (made.running) console.log(`AGREES ${name}`);
  else tracker.recordPass();
  return known === undefined && violations.length === 0;
}

/* Which rules the checked funds reach. A rule with 0 scenarios is checked by made cases and examples only. */
type Reach = (fund: PficFundFactValue, form: FormRead | undefined) => boolean;
const has =
  (line: string): Reach =>
  (_fund, form) =>
    line in (form?.lines ?? {});
const above0 =
  (line: string): Reach =>
  (_fund, form) =>
    (form?.lines[line] ?? 0) > 0;
const RULES: ReadonlyArray<[rule: string, reached: Reach]> = [
  ["§ 1291(b)(2)(A): distributions above 125 percent of the average", above0("15e1")],
  [
    "§ 1291(b)(2)(A): distributions within the limit",
    (_fund, form) => form?.lines["15e1"] === 0 && has("15b")(_fund, form),
  ],
  [
    "§ 1291(b)(2)(A)(ii): fewer than 3 years before 2025",
    (fund, form) => has("15b")(fund, form) && Number(fund.acquiredDate.slice(0, 4)) > TAX_YEAR - 4,
  ],
  [
    "§ 1291(b)(2)(B): distributions in the first year",
    (fund, form) => has("15a")(fund, form) && !has("15b")(fund, form),
  ],
  [
    "§ 1291(b)(3)(E): more than one exchange rate",
    (fund) =>
      new Set((fund.section1291?.distributions ?? []).map((paid) => paid.usdPerUnit)).size > 1,
  ],
  [
    "1291B3C-SHORT-YEAR: distributions in the year of a sale",
    (fund, form) => has("15b")(fund, form) && fund.disposition !== undefined,
  ],
  ["§ 1291(a)(2): a gain", (fund, form) => above0("15f")(fund, form)],
  ["§ 1291: a loss is not taken", (_fund, form) => (form?.lines["15f"] ?? 0) < 0],
  [
    "§ 1291(a)(1)(B)(ii): days before the first PFIC year",
    (fund) => (fund.section1291?.firstPficYear ?? 0) > Number(fund.acquiredDate.slice(0, 4)),
  ],
  ["§ 1291(c)(3): interest", above0("16f")],
  ["§ 1291(g): foreign tax reduces the increase", above0("16d")],
  [
    "§ 1291(d)(1): a QEF that section 1291 still taxes",
    (fund, form) => fund.regime === "qef" && has("16b")(fund, form),
  ],
  ["§ 1291(d)(2): a deemed sale", (fund) => isDeemedSale(fund)],
  [
    "§ 1291(a)(3)(A)(ii): the holding period starts after a marked year",
    (fund, form) => fund.lastMarkToMarketYear !== undefined && form !== undefined,
  ],
  [
    "§ 1296(j)(1): the first year of the election under section 1291",
    (fund, form) => fund.regime === "mark_to_market" && has("16b")(fund, form),
  ],
  ["§ 1293(a): a QEF inclusion", has("6a")],
  ["§ 1293(g)(1): an amount left out", above0("6b")],
  ["§ 1296(a)(1): a gain", above0("10c")],
  [
    "§ 1296(a)(2): the unreversed inclusions limit the deduction",
    (_fund, form) => -(form?.lines["10c"] ?? 0) > (form?.lines["11"] ?? Infinity),
  ],
  [
    "§ 1296(c)(1)(B)(ii): an ordinary loss on a sale",
    (_fund, form) => (form?.lines["14b"] ?? 0) < 0,
  ],
  [
    "26 CFR § 1.1296-1(c)(4)(ii): a loss above the inclusions",
    (_fund, form) => (form?.lines["14c"] ?? 0) < 0,
  ],
  ["§ 1294(b)(2): Election B", has("8a")],
  [
    "§ 1294(c)(1): an extension ends in part",
    (_fund, form) => (form?.columns ?? []).some((column) => (column["25"] ?? 0) > 0),
  ],
  [
    "§ 1294(c)(2): an extension ends in full",
    (_fund, form) => (form?.columns ?? []).some((column) => "22" in column && !column["25"]),
  ],
  ["§ 1298(f): a small holding needs no form", (_fund, form) => form === undefined],
];
const newReach = (): Map<string, number> => new Map(RULES.map(([rule]) => [rule, 0]));
const reached = { scenarios: newReach(), made: newReach() };

function countRules(funds: PficFundFactValue[], forms: Array<FormRead | undefined>): void {
  const counter = made.running ? reached.made : reached.scenarios;
  for (const [rule, isReached] of RULES)
    funds.forEach((fund, index) => {
      if (isReached(fund, forms[index])) counter.set(rule, (counter.get(rule) ?? 0) + 1);
    });
}

/* The engine's form for each fund, by the name printed on it; or why the return is left out. */
function formsOf(
  funds: PficFundFactValue[],
  copies: EvaluatedForm[],
): Array<FormRead | undefined> | string {
  const byName = new Map(
    copies.map((copy) => [str(fieldsOf(copy), field("0.header.pfic_name")), copy]),
  );
  const names = new Set(funds.map(({ fundName }) => fundName));
  if (names.size !== funds.length) return "two funds have the same name";
  const strange = [...byName.keys()].filter((name) => !names.has(name));
  if (strange.length > 0 || byName.size !== copies.length)
    return `a Form 8621 for no fund of the facts: ${strange.join(", ")}`;
  return funds.map(({ fundName }) => {
    const copy = byName.get(fundName);
    return copy === undefined ? undefined : readForm(fieldsOf(copy));
  });
}

function heldFunds(scenario: Scenario): HeldFund[] {
  const answer = (key: string): unknown => scenario.facts.find((fact) => fact.key === key)?.value;
  const someNot = answer(FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable) === true;
  return getPficFundFacts(scenario.facts).map(({ key, value }) => ({
    ...value,
    taxNotCreditable: someNot ? Number(answer(makeTaxNotCreditableKey(key)) ?? 0) : 0,
  }));
}

const isJoint = (scenario: Scenario): boolean =>
  scenario.decisions.find(({ decisionKey }) => decisionKey === "decisions.scope.filing_status")
    ?.decision === "married_filing_jointly";

const FORM_IDS = [
  ...[FORM, "form-1040", "schedule-1", "schedule-2", "schedule-b", "schedule-d", "form-1116"],
];

async function sweepScenario(scenario: Scenario): Promise<void> {
  const funds = heldFunds(scenario);
  if (funds.length === 0) {
    counts.noFund += 1;
    const forced = scenario.decisions.some(
      ({ decisionKey, decision }) =>
        decisionKey === "decisions.scope.must_file_8621" && decision === true,
    );
    if (forced) tracker.recordFail(`${scenario.name}: Form 8621 files with no fund fact`);
    return;
  }
  const formIds = [...new Set([...scenario.forms.map(({ formId }) => formId), ...FORM_IDS])];
  const result = await evaluateScenarioForms(scenario, formIds);
  const copies = copiesOf(scenario, formIds, result);
  const formGap = copies.map((copy) => gapOf(copy, (id) => READ_IDS.has(id))).find((gap) => gap);
  if (formGap !== undefined) {
    leftOut.push(`${scenario.name}: engine gap on Form 8621: ${formGap}`);
    return;
  }
  const forms = formsOf(funds, copies);
  if (typeof forms === "string") {
    tracker.recordFail(`${scenario.name}: ${forms}`);
    return;
  }
  const blank = forms.flatMap((form) => form?.blank ?? []);
  if (blank.length > 0) {
    tracker.recordFail(`${scenario.name}: blank lines: ${blank.join(", ")}`);
    return;
  }
  const gap = returnGap(result);
  if (gap !== undefined)
    leftOut.push(`${scenario.name}: the return lines, behind an engine gap: ${gap}`);
  const read: ReturnRead = {
    forms,
    lines: gap === undefined ? readReturnLines(scenario, result) : undefined,
  };
  if (!made.running) {
    counts.returns += 1;
    counts.funds += funds.length;
    counts.forms += forms.filter((form) => form !== undefined).length;
  }
  countRules(funds, forms);
  const joint = isJoint(scenario);
  if (record(scenario.name, checkReturn(factsOf(joint, funds), read)))
    passing.set(scenario.name, { name: scenario.name, joint, funds, read });
}

/* === Made cases, through the engine === */

const DEFAULTS: PficFundFactValue = {
  fundName: "Made Case Fund",
  fundAddress: "1 Test Street, Dublin, Ireland",
  country: "Ireland",
  shareClass: "A",
  acquiredDate: "2021-12-31",
  sharesAtYearEnd: 100,
  valueAtYearEnd: 50_000,
  regime: "section_1291",
};
const SOLD_OUT = { sharesAtYearEnd: 0, valueAtYearEnd: 0 };
const QEF_YEAR = { ordinaryEarnings: 1_000, netCapitalGain: 500 };
const SALE = { date: "2025-09-30", amountRealized: 50_000, adjustedBasis: 30_000 };
const paidOut = (date: string, amount: number) => ({ date, amount });

const PURGED_IN_2023: Partial<PficFundFactValue> = {
  ...{ ...SOLD_OUT, acquiredDate: "2019-01-15", regime: "qef", qefFirstYear: 2023, qef: QEF_YEAR },
  disposition: SALE,
};

/*
 * The company's year starts on July 1. The holder makes it a QEF from July 1, 2025, with a deemed sale on that day.
 * Over the three years before, $4,000 a year: a limit of $5,000.
 */
const PURGED_IN_JULY: Partial<PficFundFactValue> = {
  ...{ fundTaxYearBegin: "2025-07-01", fundTaxYearEnd: "2026-06-30" },
  ...{ regime: "qef", qefFirstYear: 2025, elections: { qef: true, deemedSale: true } },
  qef: { ordinaryEarnings: 0, netCapitalGain: 0 },
  disposition: { date: "2025-07-01", amountRealized: 50_000, adjustedBasis: 50_000 },
  section1291: {
    distributions: [paidOut("2025-03-31", 10_000), paidOut("2025-09-30", 10_000)],
    precedingDistributions: 12_000,
  },
};

/* Each takes the place of all the funds of a scenario: leane, a single person, or sheriam for a "joint" case. */
const MADE_CASES: Record<string, Partial<PficFundFactValue>> = {
  "late QEF election, sold": {
    ...{ ...SOLD_OUT, regime: "qef", elections: { qef: true }, qef: QEF_YEAR, disposition: SALE },
  },
  "late QEF election, distribution": {
    ...{ regime: "qef", qefFirstYear: 2024 },
    qef: { ...QEF_YEAR, distributions: 9_500, previouslyIncludedDistributions: 1_000 },
    section1291: { distributions: [paidOut("2025-06-30", 7_000)], precedingDistributions: 3_000 },
  },
  "QEF from its first PFIC year": {
    ...{ regime: "qef", qefFirstYear: 2022, acquiredDate: "2020-05-01" },
    qef: { ...QEF_YEAR, distributions: 4_000, previouslyIncludedDistributions: 1_000 },
    section1291: { firstPficYear: 2022 },
  },
  "first year of mark-to-market": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true } },
    markToMarket: { adjustedBasisAtYearEnd: 30_000 },
  },
  "first year of mark-to-market, sale at a gain and distribution": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true }, valueAtYearEnd: 20_000 },
    markToMarket: { adjustedBasisAtYearEnd: 25_000 },
    section1291: { distributions: [paidOut("2025-03-31", 4_000)], precedingDistributions: 3_000 },
    disposition: { date: "2025-05-15", amountRealized: 26_000, adjustedBasis: 25_000 },
  },
  "mark-to-market after a QEF of one year too few": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true }, qefFirstYear: 2023 },
    markToMarket: { adjustedBasisAtYearEnd: 30_000 },
  },
  "mark-to-market after a QEF of each year": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true }, qefFirstYear: 2021 },
    markToMarket: { adjustedBasisAtYearEnd: 30_000 },
  },
  "mark-to-market in the first PFIC year": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true } },
    markToMarket: { adjustedBasisAtYearEnd: 30_000 },
    section1291: { firstPficYear: 2025 },
  },
  "mark-to-market elected again after a gap": {
    ...{ regime: "mark_to_market", elections: { markToMarket: true }, lastMarkToMarketYear: 2023 },
    markToMarket: { adjustedBasisAtYearEnd: 30_000 },
  },
  "marked stock sold at a large loss": {
    regime: "mark_to_market",
    markToMarket: { adjustedBasisAtYearEnd: 48_000 },
    disposition: { ...SALE, amountRealized: 20_000, unreversedInclusions: 6_000 },
  },
  "after mark-to-market, first year": {
    lastMarkToMarketYear: 2024,
    section1291: { distributions: [paidOut("2025-06-30", 9_000)] },
  },
  "after mark-to-market, third year": {
    ...{ ...SOLD_OUT, acquiredDate: "2012-04-02", lastMarkToMarketYear: 2022, disposition: SALE },
  },
  "a holding period since 1985": {
    ...{ ...SOLD_OUT, acquiredDate: "1985-06-15" },
    section1291: { firstPficYear: 1987 },
    disposition: { ...SALE, amountRealized: 400_000 },
  },
  "one year before 2025": {
    acquiredDate: "2024-07-01",
    section1291: { distributions: [paidOut("2025-12-01", 2_000)], precedingDistributions: 800 },
  },
  "distributions, then a sale in the same year": {
    ...{ ...SOLD_OUT, disposition: { ...SALE, date: "2025-06-30" } },
    section1291: { distributions: [paidOut("2025-03-31", 5_000)], precedingDistributions: 12_000 },
  },
  "an average that ends in 50 cents": {
    acquiredDate: "2018-01-31",
    section1291: { distributions: [paidOut("2025-12-01", 3_000)], precedingDistributions: 1_350 },
  },
  "section 1291 fund sold at a loss": {
    ...{ ...SOLD_OUT, disposition: { ...SALE, amountRealized: 20_000 } },
  },
  "deemed sale of a new QEF": {
    ...{ regime: "qef", elections: { qef: true, deemedSale: true }, qef: QEF_YEAR },
    disposition: { ...SALE, date: "2025-01-01" },
  },
  "deemed sale at a loss": {
    ...{ regime: "qef", elections: { qef: true, deemedSale: true }, qef: QEF_YEAR },
    disposition: { ...SALE, date: "2025-01-01", amountRealized: 20_000 },
  },
  "deemed sale of a company that stops being a PFIC": {
    ...{ elections: { formerPficDeemedSale: true }, disposition: { ...SALE, date: "2025-12-31" } },
  },
  "Election B and two extensions that end": {
    ...{ regime: "qef", elections: { extendTime: true }, qefFirstYear: 2021 },
    qef: { ...QEF_YEAR, ordinaryEarnings: 9_000, distributions: 2_000, disposedSharesIncome: 500 },
    prior1294Elections: [
      {
        ...{ taxYear: 2019, undistributedEarnings: 4_000, deferredTax: 1_480 },
        ...{ terminatingEvent: "Sale", earningsDistributed: 1_000, completeTermination: true },
      },
      {
        ...{ taxYear: 2022, undistributedEarnings: 3_000, deferredTax: 1_110 },
        ...{ terminatingEvent: "Distribution", earningsDistributed: 1_000 },
      },
    ],
  },
  "small holding": {
    valueAtYearEnd: 25_000,
    section1291: { distributions: [paidOut("2025-06-30", 1_000)], precedingDistributions: 3_000 },
  },
  "bought on the last day of the year": { acquiredDate: "2025-12-31" },
  "bought on the last day of the year, small": {
    ...{ acquiredDate: "2025-12-31", valueAtYearEnd: 25_000 },
  },
  "bought and marked on the last day of the year": {
    ...{ acquiredDate: "2025-12-31", regime: "mark_to_market", elections: { markToMarket: true } },
    markToMarket: { adjustedBasisAtYearEnd: 49_000 },
  },
  "holding of one dollar more": {
    valueAtYearEnd: 25_001,
    section1291: { distributions: [paidOut("2025-06-30", 1_000)], precedingDistributions: 3_000 },
  },
  "joint holding of $50,000": {},
  "joint holding of one dollar more": { valueAtYearEnd: 50_001 },
  "marked stock with a distribution": {
    regime: "mark_to_market",
    markToMarket: { adjustedBasisAtYearEnd: 45_000 },
    section1291: { distributions: [paidOut("2025-06-30", 5_000)] },
  },
  "QEF from its first PFIC year, sold": {
    ...{ ...SOLD_OUT, regime: "qef", qefFirstYear: 2021, qef: QEF_YEAR, disposition: SALE },
  },
  "distribution after the deemed sale": {
    ...{ regime: "qef", elections: { qef: true, deemedSale: true }, qef: QEF_YEAR },
    disposition: { ...SALE, date: "2025-01-01" },
    section1291: { distributions: [paidOut("2025-06-30", 5_000)], precedingDistributions: 0 },
  },
  "distributions before and after the deemed sale of a fiscal company": PURGED_IN_JULY,
  "foreign tax that is not creditable": {
    acquiredDate: "2021-03-15",
    section1291: {
      distributions: [{ ...paidOut("2025-06-20", 10_000), foreignTaxWithheld: 1_500 }],
      precedingDistributions: 9_600,
    },
  },
  "QEF purged in an earlier year, which no fact states": PURGED_IN_2023,
  "interest that ends in 49.95 cents": {
    ...{ ...SOLD_OUT, disposition: { ...SALE, amountRealized: 54_000 } },
  },
  "Election A for a company with a fiscal year": {
    ...{ ...SOLD_OUT, acquiredDate: "2024-08-01", regime: "qef", elections: { qef: true } },
    ...{ fundTaxYearBegin: "2024-07-01", fundTaxYearEnd: "2025-06-30", qef: QEF_YEAR },
    disposition: { ...SALE, date: "2025-12-01" },
  },
  "company with a fiscal year": {
    ...{ ...SOLD_OUT, acquiredDate: "2020-12-31", disposition: SALE },
    ...{ fundTaxYearBegin: "2024-07-01", fundTaxYearEnd: "2025-06-30" },
    section1291: { firstPficYear: 2022 },
  },
  "insurer election after PFIC years": {
    ...{ ...SOLD_OUT, qualifyingInsuranceElection: true, disposition: SALE },
    section1291: { firstPficYear: 2022 },
  },
};

/* Other facts of a made case. */
const OTHER_FACTS: Record<string, Record<string, unknown>> = {
  "foreign tax that is not creditable": {
    [FOREIGN_TAX_CREDIT_KEYS.someTaxNotCreditable]: true,
    [makeTaxNotCreditableKey("pfic_fund.made-case")]: 1_500,
  },
};

function madeScenario(name: string, base: Scenario): Scenario {
  const fund = { ...DEFAULTS, ...MADE_CASES[name] };
  const others = OTHER_FACTS[name] ?? {};
  const kept = base.facts.filter(
    ({ key }) =>
      !key.startsWith("pfic_fund.") && !key.startsWith("investment_income.") && !(key in others),
  );
  const row = { ...base.facts[0], id: name, category: "foreign", key: "pfic_fund.made-case" };
  const added = Object.entries(others).map(([key, value]) => ({ ...row, id: key, key, value }));
  return { ...base, name: `case ${name}`, facts: [...kept, { ...row, value: fund }, ...added] };
}

async function runMadeCases(scenarios: Scenario[]): Promise<void> {
  const baseOf = (name: string): Scenario => {
    const wanted = name.startsWith("joint") ? "sheriam" : "leane";
    const base = scenarios.find((scenario) => scenario.name === wanted);
    if (base === undefined) throw new Error(`No scenario ${wanted}`);
    return base;
  };
  made.running = true;
  const before = leftOut.length;
  for (const name of Object.keys(MADE_CASES)) await sweepScenario(madeScenario(name, baseOf(name)));
  console.log("Lines the engine leaves open in the made cases:");
  for (const each of leftOut.splice(before)) console.log(`  - ${each}`);
  for (const name of Object.keys(KNOWN_DIFFERENCES))
    if (!met.has(name)) tracker.recordFail(`${name}: a known difference that no check reached`);
}

/* === Negative tests === */

function expectClause(name: string, found: Violation[], clause: string): void {
  tracker.recordNeg(
    found.some((each) => each.clause === clause),
    `${name}: no violation from ${clause}: ${textOf(found) || "none at all"}`,
  );
}

function expectAccepted(name: string, found: Violation[]): void {
  tracker.recordNeg(found.length === 0, `${name}: ${textOf(found)}`);
}

const clauseOf = (line: string): string => `8621 line ${line.replace(/^15e([12])$/, "15e($1)")}`;

const RETURN_CLAUSES: Record<string, string> = {
  otherIncome: "Schedule 1 line 8z",
  longTermGain: "Schedule D line 11",
  dividends: "1040 line 3b",
  tax: "1040 line 16 1291TAX",
  interest: "Schedule 2 line 17p",
  extendedTaxDue: "Schedule 2 line 17z",
  extendedInterest: "Schedule 2 line 17q",
  foreignTaxForCredit: "1116 line 8",
  otherSales: "Schedule D sales",
};

/* Every line of a right return, changed by $1,000 and by $1. */
function changeEachLine({ name, joint, funds, read }: Checked): void {
  const facts = factsOf(joint, funds);
  read.forms.forEach((form, index) => {
    if (form === undefined) return;
    const put = (changed: FormRead): ReturnRead => ({
      ...read,
      forms: read.forms.map((each, at) => (at === index ? changed : each)),
    });
    for (const change of [1_000, 1]) {
      for (const [line, amount] of Object.entries(form.lines)) {
        const wrong = put({ ...form, lines: { ...form.lines, [line]: amount + change } });
        expectClause(`${name} line ${line} + ${change}`, checkReturn(facts, wrong), clauseOf(line));
      }
      form.columns.forEach((column, at) => {
        for (const [line, amount] of Object.entries(column)) {
          const columns = form.columns.map((each, i) =>
            i === at ? { ...each, [line]: amount + change } : each,
          );
          const found = checkReturn(facts, put({ ...form, columns }));
          expectClause(`${name} column ${at + 1} line ${line} + ${change}`, found, clauseOf(line));
        }
      });
    }
    form.boxes.forEach((box, at) => {
      const boxes = form.boxes.map((each, i) => (i === at ? !each : each));
      const clause = `8621 line ${["5a", "5b", "5c"][at]} box`;
      expectClause(`${name} box ${at}`, checkReturn(facts, put({ ...form, boxes })), clause);
    });
  });
  for (const [line, clause] of Object.entries(RETURN_CLAUSES))
    for (const change of [1_000, 1]) {
      const lines = { ...read.lines, [line]: (read.lines?.[line] ?? 0) + change };
      expectClause(`${name} ${line} + ${change}`, checkReturn(facts, { ...read, lines }), clause);
    }
  const unfiled = { ...read, forms: read.forms.map(() => undefined) };
  expectClause(`${name} no form`, checkReturn(facts, unfiled), "8621 filed");
}

/* One fact of a right return, changed. */
function changeFacts(): void {
  const leane = passing.get("leane");
  const sheriam = passing.get("sheriam");
  if (leane === undefined || sheriam === undefined) {
    tracker.recordNeg(false, "a sample return for the negative tests did not pass");
    return;
  }
  changeEachLine(leane);
  changeEachLine(sheriam);
  const change = (from: Checked, name: string, to: Partial<PficFundFactValue>): Violation[] => {
    const funds = from.funds.map((fund) =>
      fund.fundName.includes(name) ? { ...fund, ...to } : fund,
    );
    return checkReturn(factsOf(from.joint, funds), from.read);
  };
  const noCredit = checkReturn(factsOf(leane.joint, leane.funds, false), leane.read);
  expectClause("the foreign tax is deducted", noCredit, "8621 line 16d");
  expectClause("the foreign tax is deducted", noCredit, "1040 line 16 1291TAX");
  const earlier = change(leane, "Rhine", { acquiredDate: "2020-03-15" });
  expectClause("bought a year earlier", earlier, "8621 line 16b");
  expectClause("bought a year earlier", earlier, "8621 line 16f");
  const marked = change(leane, "Nordic", { elections: { markToMarket: true } });
  expectClause("first year of the election", marked, "8621 line 10");
  const lateQef = change(leane, "Pacific", { qefFirstYear: 2022 });
  expectClause("a QEF only since 2022", lateQef, "8621 line 5a box");
  const cape = change(sheriam, "Cape", { section1291: { firstPficYear: 2024 } });
  expectClause("a PFIC only since 2024", cape, "8621 line 16b");
  const early = change(sheriam, "Baltic", { elections: { markToMarket: true } });
  expectClause("first year of the election, a loss", early, "8621 line 10");
}

/* === Worked examples, by the module alone === */

/* The form and the return lines that the module expects. */
function expectedForm(fund: Partial<HeldFund>): any {
  const facts: any = factsOf(false, [{ ...DEFAULTS, ...fund }]);
  if (!checks.ValidFacts(facts)) throw new Error("The facts of an example are not valid");
  return { form: checks.FormOf(facts, facts.dtor_funds[0]), lines: checks.LinesOf(facts) };
}

function expectAmount(name: string, actual: { toNumber(): number }, expected: number): void {
  const amount = actual.toNumber();
  tracker.recordNeg(amount === expected, `${name}: the module gives ${amount}, not ${expected}`);
}

const FINE_DOLLAR = 10_000_000_000;

/* 26 CFR § 1.1296-1, moved so that the year of the example is 2025. */
function markToMarketExamples(): void {
  const elect = { markToMarket: true };
  const marked = { regime: "mark_to_market" as const, sharesAtYearEnd: 1 };
  // (a)(3)(iii): bought for $150, $240 at the end of the first election year. $90 is taxed under § 1291.
  const stockX = { ...marked, acquiredDate: "2022-12-31", valueAtYearEnd: 240, elections: elect };
  const first = expectedForm({ ...stockX, markToMarket: { adjustedBasisAtYearEnd: 150 } });
  expectAmount("26 CFR 1.1296-1(a)(3)(iii)", first.form.dtor_line15f.dtor_line15f, 90);
  tracker.recordNeg(first.form.dtor_held.is_NoMarkedStock, "(a)(3)(iii): Part IV is not empty");
  // (c)(7) Example 1: a PFIC from this year. $1,200 less $1,000 is ordinary income under § 1296.
  const fx = { ...marked, acquiredDate: "2010-06-30", section1291: { firstPficYear: 2025 } };
  const one = expectedForm({
    ...{ ...fx, elections: elect, valueAtYearEnd: 1_200 },
    markToMarket: { adjustedBasisAtYearEnd: 1_000 },
  });
  expectAmount("26 CFR 1.1296-1(c)(7) Example 1", one.lines.dtor_otherIncome, 200);
  tracker.recordNeg(one.form.dtor_line16.is_NoLine16, "Example 1: section 1291 taxes it");
  // Examples 2 to 5: the next year. Basis $1,200, unreversed inclusions $200.
  const sold = (price: number) => ({
    ...{ ...marked, ...SOLD_OUT, acquiredDate: "2010-06-30", section1291: { firstPficYear: 2024 } },
    disposition: {
      ...{ date: "2025-12-01", amountRealized: price, adjustedBasis: 1_200 },
      unreversedInclusions: 200,
    },
  });
  const two = expectedForm({ ...sold(1_500), stoppedBeingPfic: true }).lines;
  expectAmount("Example 2: $300 is a capital gain", two.dtor_otherSales, 300);
  expectAmount("Example 2: none is ordinary", two.dtor_otherIncome, 0);
  const three = expectedForm(sold(1_100)).lines;
  expectAmount("Example 3: the $100 is ordinary", three.dtor_otherIncome, -100);
  const four = expectedForm({ ...sold(1_100), stoppedBeingPfic: true }).lines;
  expectAmount("Example 4: the $100 is a capital loss", four.dtor_otherSales, -100);
  const five = expectedForm(sold(900)).lines;
  expectAmount("Example 5: $200 is ordinary", five.dtor_otherIncome, -200);
  expectAmount("Example 5: $100 is a capital loss", five.dtor_otherSales, -100);
  /*
   * (h)(4) Example 1: the election ends when the stock is no longer marketable. Section 1291 then applies, and by
   * paragraph (f) the holding period starts that year.
   */
  const ended = expectedForm({ ...SOLD_OUT, lastMarkToMarketYear: 2024, disposition: SALE });
  expectAmount("(h)(4) Example 1", ended.form.dtor_line16.dtor_line16b, 20_000);
  expectAmount("(h)(4) Example 1, no earlier year", ended.form.dtor_line16.dtor_line16c, 0);
  // (h)(4) Example 2: elected again after a year without: the coordination rules apply.
  const again = { ...marked, elections: elect, lastMarkToMarketYear: 2023, valueAtYearEnd: 240 };
  const second = expectedForm({ ...again, markToMarket: { adjustedBasisAtYearEnd: 150 } });
  tracker.recordNeg(second.form.dtor_line16.is_Line16, "(h)(4) Example 2: not under § 1291");
}

/* 26 CFR § 1.1291-9(e)(3) Example 1, with dates in 2025: a $100 distribution after the QEF election. */
function purgingExample(): void {
  const stockM = {
    ...{ acquiredDate: "2023-01-02", regime: "qef" as const, qef: { ordinaryEarnings: 0 } },
    section1291: { distributions: [paidOut("2025-12-03", 100)], precedingDistributions: 0 },
  };
  const both = expectedForm({ ...stockM, elections: { qef: true } });
  tracker.recordNeg(both.form.dtor_line16.is_Line16, "A is not subject to both sections");
  const purged = expectedForm({
    ...{ ...stockM, elections: { qef: true, deemedSale: true } },
    disposition: { date: "2025-01-01", amountRealized: 1_000, adjustedBasis: 1_000 },
  });
  tracker.recordNeg(
    purged.form.dtor_line16.is_NoLine16,
    "The purge does not free the distribution",
  );
  expectAmount("The $100 after the purge", purged.lines.dtor_dividends, 100);
}

/*
 * §§ 1291(b)(2)(A)(i) and (d)(1): the distribution of September 30 is outside section 1291, so it is not in the total
 * of the year either. The excess of the one of March 31 is $10,000 less $5,000, not half of $20,000 less $5,000.
 */
function midYearPurge(): void {
  const { form, lines } = expectedForm(PURGED_IN_JULY);
  expectAmount("mid-year purge, line 15a", form.dtor_line15.dtor_line15a, 10_000);
  expectAmount("mid-year purge, line 15e(2)", form.dtor_line15.dtor_line15e2, 5_000);
  expectAmount("mid-year purge, dividends", lines.dtor_dividends, 15_000);
  const alone = expectedForm({
    ...PURGED_IN_JULY,
    section1291: {
      distributions: [paidOut("2025-03-31", 10_000)],
      precedingDistributions: 12_000,
    },
  }).form;
  const same = alone.dtor_line16.dtor_line16c.eq(form.dtor_line16.dtor_line16c);
  tracker.recordNeg(same, "the tax on the first distribution changes with the one after the purge");
}

/*
 * Bought and sold on one day. No day is in the holding period, so all of the gain is income of 2025. The engine
 * reports a gap ("dated before the holding period starts").
 */
function sameDaySale(): void {
  const { form, lines } = expectedForm({ ...SOLD_OUT, acquiredDate: SALE.date, disposition: SALE });
  expectAmount("sold on the day of the purchase", lines.dtor_otherIncome, 20_000);
  expectAmount("the same, no earlier year", form.dtor_line16.dtor_line16c, 0);
}

/* The method of the interest, by the examples of the regulations and the published factors. */
function interestExamples(): void {
  // 26 CFR § 301.6622-1(c)(2): $1,424.66 at 16 percent from December 31, 1982 to March 1, 1983 is $1,462.62.
  const grown = checks.Clause__6622__a__Compound(big(142_466 * 1e8), big(16), big(365), big(60));
  const inCents = Math.round(grown.toNumber() / 1e8);
  tracker.recordNeg(inCents === 146_262, `301.6622-1(c)(2): ${inCents} cents`);
  /*
   * 26 CFR § 301.6621-1(d) Example 1: April 15 to June 30 is 76 days, and to September 1 is 63 more. In 1989 all
   * of them have 12 percent.
   */
  const from = dayOf("1989-04-15");
  const until = (day: string): number =>
    checks
      .Clause__6621__a__2__WithInterest(
        calendar,
        big(0),
        big(FINE_DOLLAR),
        big(from),
        big(dayOf(day)),
      )
      .toNumber();
  const factor = (days: number): number => Math.round(FINE_DOLLAR * (1 + 0.12 / 365) ** days);
  const isClose = (day: string, days: number): boolean =>
    Math.abs(until(day) - factor(days)) < 1_000;
  tracker.recordNeg(isClose("1989-06-30", 76), "April 15 to June 30 is not 76 days");
  tracker.recordNeg(isClose("1989-09-01", 139), "April 15 to September 1 is not 139 days");
  // Rev. Proc. 95-17 publishes such factors. Rev. Rul. 2024-18 prints 0.002523710 for 0.5 percent and 184 days.
  const half = checks.Clause__6622__a__Compound(big(FINE_DOLLAR), big(5), big(3_650), big(184));
  const published = Math.round((half.toNumber() - FINE_DOLLAR) / 10) / 1e9;
  tracker.recordNeg(published === 0.00252371, `Rev. Rul. 2024-18, 184 days: ${published}`);
}

/*
 * Not law: section 1.1291-2(e)(4) Example 3, Block #1, as proposed in 1992 (57 Fed. Reg. 11024, 11040), with 1987
 * to 1989 moved to 2023 to 2025, which have the same days. $35,000 over 912 days: $6,946.20 is of the current year.
 * The example rounds to a cent for each day; the exact share is $6,946.27.
 */
function proposedExample(): void {
  const { form, lines } = expectedForm({
    ...{ acquiredDate: "2022-12-31", valueAtYearEnd: 90_000 },
    section1291: { distributions: [paidOut("2025-06-30", 60_000)], precedingDistributions: 40_000 },
  });
  expectAmount("the nonexcess distribution", lines.dtor_dividends, 25_000);
  expectAmount("the excess distribution", form.dtor_line15.dtor_line15e1, 35_000);
  expectAmount("the current year", form.dtor_line16.dtor_line16b, 6_946);
  expectAmount("the years before, at 37 percent", form.dtor_line16.dtor_line16c, 10_380);
}

/* 26 CFR § 1.1291-9(a)(1): a deemed dividend goes only to days before the QEF year. The engine leaves it open. */
function deemedDividendExample(): void {
  const { form } = expectedForm({
    ...{ regime: "qef", elections: { qef: true }, qef: QEF_YEAR, deemedDividend2025: 10_000 },
  });
  expectAmount("deemed dividend, line 15e(2)", form.dtor_line15.dtor_line15e2, 10_000);
  expectAmount("deemed dividend, nothing in 2025", form.dtor_line16.dtor_line16b, 0);
  expectAmount("deemed dividend, 37 percent", form.dtor_line16.dtor_line16c, 3_700);
  const both = expectedForm({
    ...PURGED_IN_JULY,
    ...{ elections: { qef: true }, deemedDividend2025: 10_000, deemedDividendOn: "2025-07-01" },
  }).form;
  expectAmount("deemed dividend and a distribution", both.dtor_line15.dtor_line15e2, 15_000);
  expectAmount("the same on line 5a", both.dtor_line5a, 15_000);
}

/*
 * 26 CFR § 1.1291-10(g): Election D on the 2023 return. The holding period starts on January 1, 2023, so the sale of
 * 2025 is free of § 1291. The engine has no fact for it and does not ask, so it taxes the sale (the made case).
 */
function earlierPurge(): void {
  const { form, lines } = expectedForm({ ...PURGED_IN_2023, purgedOn: "2023-01-01" });
  tracker.recordNeg(form.dtor_line16.is_NoLine16, "the earlier purge does not free the sale");
  expectAmount("the sale after an earlier purge", lines.dtor_otherSales, 20_000);
  const without = expectedForm(PURGED_IN_2023).form.dtor_line16;
  console.log(
    "INTAKE GAP, not an engine difference: whether a purging election (D to H) was made in an earlier year. " +
      "Bought in 2019, a QEF since 2023 with Election D on the 2023 return, sold in 2025 with a gain of $20,000: " +
      `$0 of tax. Without the question, here and in the engine: $${without.dtor_line16e.toNumber()} of tax and ` +
      `$${without.dtor_line16f.toNumber()} of interest.`,
  );
}

/* 26 CFR § 1.1294-1T(e)(3) and (h): the company is no longer a PFIC, which ends the extension. A form files. */
function extensionOfFormerPfic(): void {
  const { form, lines } = expectedForm({
    ...{ regime: "qef", qefFirstYear: 2021, stoppedBeingPfic: true },
    prior1294Elections: [
      {
        ...{ taxYear: 2022, undistributedEarnings: 3_000, deferredTax: 1_110 },
        ...{ terminatingEvent: "No longer a PFIC", completeTermination: true },
      },
    ],
  });
  tracker.recordNeg(form.is_Filed, "no form for an extension that ends");
  expectAmount("the extended tax on Schedule 2 line 17z", lines.dtor_extendedTaxDue, 1_110);
  if (form.is_Filed)
    expectAmount("and on line 23", form.dtor_partVI[0].dtor_end.dtor_line23, 1_110);
}

/* § 1297(a): 75 percent of the income, or half of the assets. */
function pficTests(): void {
  const claim = (amounts: number[], claimed: boolean): Violation[] =>
    violationsOf(checks.Check__1297__a(...amounts.map(big), claimed));
  expectAccepted("75 percent of the income", claim([75, 100, 0, 100], true));
  expectAccepted("half of the assets", claim([0, 100, 50, 100], true));
  expectClause("74 and 49 percent", claim([74, 100, 49, 100], true), "1297(a)");
}

/* The engine's rate table against the published one. */
function compareRates(): void {
  const wrong = Object.entries(UNDERPAYMENT_RATES_BY_YEAR).filter(
    ([year, rates]) => !(RATES[Number(year)] ?? "").startsWith(rates.join(" ")),
  );
  const missing = Object.keys(RATES).filter((year) => !(year in UNDERPAYMENT_RATES_BY_YEAR));
  if (wrong.length > 0 || missing.length > 0)
    tracker.recordFail(
      `the engine's underpayment rates differ: ${[...wrong, ...missing].join("; ")}`,
    );
}

async function main(): Promise<void> {
  const scenarios = (await loadScenarios()).filter(({ taxYear }) => taxYear === TAX_YEAR);
  counts.scenarios = scenarios.length;
  compareRates();
  for (const scenario of scenarios) {
    if (scenario.skip) leftOut.push(`${scenario.name}: the scenario is marked skip`);
    else await sweepScenario(scenario);
  }
  changeFacts();
  markToMarketExamples();
  purgingExample();
  midYearPurge();
  sameDaySale();
  interestExamples();
  proposedExample();
  deemedDividendExample();
  earlierPurge();
  extensionOfFormerPfic();
  pficTests();
  console.log(`2025 scenarios: ${counts.scenarios}`);
  console.log(`With no fund fact, and no Form 8621: ${counts.noFund}`);
  console.log(
    `Returns checked: ${counts.returns}, with ${counts.funds} funds, ${counts.forms} forms`,
  );
  console.log(`Left out (${leftOut.length}):`);
  for (const each of leftOut) console.log(`  - ${each}`);
  await runMadeCases(scenarios);
  console.log("Funds that reach each rule, in scenarios and in made cases:");
  for (const [rule, count] of reached.scenarios)
    console.log(
      `  ${String(count).padStart(3)} ${String(reached.made.get(rule)).padStart(3)}  ${rule}`,
    );
  console.log(`Known differences, not counted as passed: ${met.size}`);
  tracker.finish("IRC-1291");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
