/*
 * Sections 1291 to 1298: an individual's stock in a passive foreign investment company (PFIC).
 * Form 8621 for tax year 2025, and what it sends to Form 1040.
 *
 * One `Fund` value is one block of shares of one company, with one holding period: section 1291(b)(3)(A)
 * and Form 8621 Part V figure each block by itself. `Facts` holds the funds of a return.
 *
 * Three rules can tax the holder. The module decides for each fund and each day which one applies:
 *   - section 1293: the holder's share of the earnings of a qualified electing fund (QEF). Part III.
 *   - section 1296: the change in value of stock that is marked to market. Part IV.
 *   - section 1291: the tax and interest on an excess distribution or a gain. Part V. It applies unless the
 *     company was a QEF in EACH of its PFIC years of the holding period, or section 1296 applies.
 * So a QEF can take Parts III and V, and the first year of a section 1296 election can take Part V.
 *
 * The interest of section 1291(c)(3) is figured here day by day. The quarterly underpayment rates are an
 * input: the IRS publishes them in revenue rulings, which are not in the library.
 *
 * What the module does not cover:
 *   - Ownership through another company, a partnership, a trust or an option (section 1298(a), (b)(5)). The
 *     engine has no fact for it.
 *   - Stock that a trader or dealer marks to market under section 475 (section 1291(d)(1), last sentence). The
 *     engine has no fact for it.
 *   - The smaller exceptions from the annual report, such as stock held 30 days or less (26 CFR
 *     § 1.1298-1(c)(3) to (c)(8)). The engine files the form in these cases. No amount changes.
 *   - Whether the company is a PFIC, whether stock is marketable, and the company's own earnings: the engine
 *     takes them as given. `Check_1297_a` holds the two tests for intake.
 *   - The deferred tax of a new section 1294 election (Form 8621 lines 9a to 9c): it needs the tax of the
 *     return without the income. The engine leaves these lines, and Form 1040 line 16, open.
 *   - Lines 20 and 26: interest to the day the return is filed. The engine leaves them open.
 *   - The section 1(h) category of a QEF's gain (28 percent or section 1250 gain). Schedule D takes it.
 *   - A distribution above the stock's basis (section 301(c)(3)). The engine leaves such a return open.
 *
 * Most rules proposed under section 1291 in 1992 (57 Fed. Reg. 11024) were never made final. They are not
 * law. This module uses them only to show how the Treasury read the statute, and says so at each place.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1291_1296_PFIC {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Section 1291(b)(2)(A): the excess distribution.
  const PRECEDING_YEARS_b2A := StatuteNumber(3, "during the 3 preceding taxable years", IrsSourceIds.USC_s1291__b_2)
  const PERCENT_OF_AVERAGE_b2A := StatuteNumber(125, "125 percent of the average amount received", IrsSourceIds.USC_s1291__b_2)

  // Section 1291(a)(1)(B)(ii): no year of the company that began before 1987 is a PFIC year.
  const LAST_YEAR_BEFORE_PFICS := StatuteNumber(1986, "which begins after December 31, 1986", IrsSourceIds.USC_s1291__a_1)

  // Section 1291(c)(2): the highest rate under section 1. The IRS prints it for each year.
  const RATE_FROM_2018 := StatuteNumber(37, "2018–2025 37%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_2018 := StatuteNumber(2018, "2018–2025 37%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_2013 := StatuteNumber(39, "2013–2017 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_2013_TENTHS := StatuteNumber(6, "2013–2017 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_2013 := StatuteNumber(2013, "2013–2017 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_2003 := StatuteNumber(35, "2003–2012 35%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_2003 := StatuteNumber(2003, "2003–2012 35%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_2002 := StatuteNumber(38, "2002 38.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_2002_TENTHS := StatuteNumber(6, "2002 38.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_2002 := StatuteNumber(2002, "2002 38.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_2001 := StatuteNumber(39, "2001 39.1%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_2001_TENTHS := StatuteNumber(1, "2001 39.1%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_2001 := StatuteNumber(2001, "2001 39.1%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_1993 := StatuteNumber(39, "1993–2000 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_1993_TENTHS := StatuteNumber(6, "1993–2000 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_1993 := StatuteNumber(1993, "1993–2000 39.6%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_1991 := StatuteNumber(31, "1991–1992 31%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_1991 := StatuteNumber(1991, "1991–1992 31%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_FROM_1988 := StatuteNumber(28, "1988–1990 28%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const YEAR_1988 := StatuteNumber(1988, "1988–1990 28%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_1987 := StatuteNumber(38, "1987 38.5%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)
  const RATE_1987_TENTHS := StatuteNumber(5, "1987 38.5%", IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01)

  // Section 1291(c)(3): the due date, and the method of section 6622.
  const DUE_DAY_OF_APRIL := StatuteNumber(15, "on or before the 15th day of April following the close of the calendar year", IrsSourceIds.USC_s6072__a)
  const DAYS_OF_A_YEAR := StatuteNumber(365, "by 365 (366 in a leap year)", IrsSourceIds.CFR_s301_6622_1__a)
  const DAYS_OF_A_LEAP_YEAR := StatuteNumber(366, "by 365 (366 in a leap year)", IrsSourceIds.CFR_s301_6622_1__a)

  // Section 1298(f): the annual report.
  const NO_REPORT_UP_TO := StatuteNumber(25000, "by the shareholder is $25,000 or less; or", IrsSourceIds.CFR_s1_1298_1__c_2_i)
  const NO_REPORT_UP_TO_JOINT := StatuteNumber(50000, "by both spouses is $50,000 or less", IrsSourceIds.CFR_s1_1298_1__c_2_iii)

  // Section 1297(a): the tests of a PFIC.
  const INCOME_TEST_a1 := StatuteNumber(75, "75 percent or more of the gross income", IrsSourceIds.USC_s1297__a)
  const ASSET_TEST_a2 := StatuteNumber(50, "is at least 50 percent", IrsSourceIds.USC_s1297__a)

  // Worked examples of the final regulations, for lemmas.
  const EX1_BASIS := StatuteNumber(1000, "over A's adjusted basis ($1,000)", IrsSourceIds.CFR_s1_1296_1__c_7_ex1)
  const EX1_VALUE := StatuteNumber(1200, "the excess of the fair market value of FX stock ($1,200)", IrsSourceIds.CFR_s1_1296_1__c_7_ex1)
  const EX1_GAIN := StatuteNumber(200, "A includes $200 of mark to market gain", IrsSourceIds.CFR_s1_1296_1__c_7_ex1)
  const EX3_PRICE := StatuteNumber(1100, "the fair market value of the FX stock ($1,100)", IrsSourceIds.CFR_s1_1296_1__c_7_ex3)
  const EX3_LOSS := StatuteNumber(100, "a loss on the sale of the FX stock of $100", IrsSourceIds.CFR_s1_1296_1__c_7_ex3)
  const EX5_PRICE := StatuteNumber(900, "A sells his FX stock for $900", IrsSourceIds.CFR_s1_1296_1__c_7_ex5)
  const EX5_ORDINARY := StatuteNumber(200, "to the extent of his unreversed inclusions ($200)", IrsSourceIds.CFR_s1_1296_1__c_7_ex5)
  const EX5_CAPITAL := StatuteNumber(100, "in excess of A's unreversed inclusions ($100)", IrsSourceIds.CFR_s1_1296_1__c_7_ex5)
  const EX6_COST := StatuteNumber(1000, "(second lot) of FX stock for $1,000", IrsSourceIds.CFR_s1_1296_1__c_7_ex6)
  const EX6_EXCESS := StatuteNumber(200, "adjusted basis in that stock exceeds its fair market value by $200", IrsSourceIds.CFR_s1_1296_1__c_7_ex6)
  const DEFERRAL_SHARE := StatuteNumber(47484, "$45,004x ($47,484x less $2,480x)", IrsSourceIds.CFR_s1_1294_1t__b_3_ii_ex1_p3)
  const DEFERRAL_SOLD := StatuteNumber(2480, "$45,004x ($47,484x less $2,480x)", IrsSourceIds.CFR_s1_1294_1t__b_3_ii_ex1_p3)
  const DEFERRAL_LEFT := StatuteNumber(45004, "$45,004x ($47,484x less $2,480x)", IrsSourceIds.CFR_s1_1294_1t__b_3_ii_ex1_p3)

  // ---------------------------------------------------------------------------
  // Units
  // ---------------------------------------------------------------------------

  // Facts are in cents. The module figures in ten-billionths of a dollar (`Fine`), so that a share of an
  // amount, an exchange rate or a day of interest is not rounded where the law does not round it.
  type Fine = int
  const FINE_CENT: Fine := PERCENT * PERCENT * PERCENT * PERCENT
  const FINE_DOLLAR: Fine := PERCENT * FINE_CENT
  const TENTHS: int := 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1

  datatype Fraction = Fraction(top: int, bottom: int)

  // An amount as a statement prints it: a total, or an amount for one unit times a number of units.
  datatype Stated = Total(amount: Cents) | PerUnit(each: Fraction, units: Fraction)

  function Share(amount: Fine, part: int, whole: int): Fine {
    if whole <= 0 then 0 else RoundRatio(amount * part, whole)
  }

  function Exact(amount: Stated): Fine {
    match amount
    case Total(cents) => cents * FINE_CENT
    case PerUnit(each, units) => Share(FINE_DOLLAR, each.top * units.top, each.bottom * units.bottom)
  }

  // Cents of the company's currency, in U.S. dollars at the holder's rate for the day.
  function InDollars(cents: Cents, rate: Fraction): Fine {
    Share(cents * FINE_CENT, rate.top, rate.bottom)
  }

  // "drop amounts under 50 cents and increase amounts from 50 to 99 cents to the next dollar"
  function Dollar(amount: Fine): Dollars {
    if amount < 0 then -RoundRatio(-amount, FINE_DOLLAR) else RoundRatio(amount, FINE_DOLLAR)
  }

  // ---------------------------------------------------------------------------
  // Conflicts between the official texts
  // ---------------------------------------------------------------------------

  // § 1291(b)(3)(C): distributions of a year in which the taxpayer does not hold the stock all year.
  datatype ShortYearReading = NoAdjustmentWithoutRegulations | ExtrapolateToAYear

  const ACTIVE_SHORT_YEAR_RULE: RuleChoice<ShortYearReading> := RuleChoice(
    "1291B3C-SHORT-YEAR",
    NoAdjustmentWithoutRegulations,
    ExtrapolateToAYear,
    IrsSourceIds.USC_s1291__b_3,
    IrsSourceIds.USC_s1291__b_3_C,
    "Subparagraph (C) says that distributions of a year in which the stock is not held all year shall be annualized. Its paragraph opens with 'Under regulations prescribed by the Secretary', and no regulation was ever made final. So nothing says how, and the module makes no adjustment. The Form 8621 instructions, line 15c, divide by the number of tax years, a part year included. The regulation proposed in 1992 (section 1.1291-2(d)(1)) also has no adjustment for the year of a sale, and rejects extrapolation because it 'tended to produce distorted results'. It would let the holder state what the fund paid in the whole year of purchase."
  )

  // § 6102: whole dollars on each line, or cents until the last amount.
  datatype RoundingReading = WholeDollarsOnEachLine | CentsUntilTheLastAmount

  const ACTIVE_ROUNDING_RULE: RuleChoice<RoundingReading> := RuleChoice(
    "8621-WHOLE-DOLLAR-LINES",
    WholeDollarsOnEachLine,
    CentsUntilTheLastAmount,
    IrsSourceIds.USC_s6102__a + "; " + IrsSourceIds.CFR_s301_6102_1__a,
    IrsSourceIds.USC_s6102__c + "; " + IrsSourceIds.CFR_s301_6102_1__c,
    "Section 6102(a) and the regulation round each amount shown on a form as the instructions of the form say. Those of Form 8621 say to round all amounts to whole dollars or none, and lines 15c to 16e are figured from the lines above them. Section 6102(c), and paragraph (c) of the same regulation, keep cents in the items of a computation. The two differ by a dollar or two: an average of $450 gives a limit of $563 or $562.50. A holder may use cents on the whole form (section 6102(b)); the engine does not."
  )

  // § 1296(j)(1)(B): whether the election year itself is a year that must be a QEF year.
  datatype ElectionYearReading = OnlyYearsBeforeTheElection | AlsoTheElectionYear

  const ACTIVE_ELECTION_YEAR_RULE: RuleChoice<ElectionYearReading> := RuleChoice(
    "1296J1B-ELECTION-YEAR",
    OnlyYearsBeforeTheElection,
    AlsoTheElectionYear,
    IrsSourceIds.CFR_s1_1296_1__i_1,
    IrsSourceIds.USC_s1296__j_1,
    "The statute asks for a QEF in each PFIC year that includes any part of the holding period. The election year is one, and stock that is marked to market is not a QEF then (26 CFR 1.1295-1(i)(3)). Read word for word, every election after the first day of the holding period would come under section 1291. The regulation asks only about years prior to the first election year, and its Example 1 of paragraph (c)(7) taxes the gain of a first PFIC year under section 1296. The gain is ordinary income of the year in both readings, so the total tax is the same."
  )

  // § 1296(j)(1)(B): a QEF in each PFIC year, or a QEF election in effect when the holder elects section 1296.
  datatype QefYearsReading = QefInEachPficYear | QefElectionInEffect

  const ACTIVE_QEF_YEARS_RULE: RuleChoice<QefYearsReading> := RuleChoice(
    "1296J1B-EACH-PFIC-YEAR",
    QefInEachPficYear,
    QefElectionInEffect,
    IrsSourceIds.USC_s1296__j_1 + "; " + IrsSourceIds.CFR_s1_1296_1__i_1,
    IrsSourceIds.CORPUS_irs_8621_inst_2025__how_to_make_the_election_3__b01,
    "The Form 8621 instructions send the first year of the election to section 1291 when 'no QEF election is in effect'. The statute and the regulation look at each PFIC year of the holding period. They differ for stock with one PFIC year before the QEF election: section 1291 still applies."
  )

  // § 1291(a)(1)(B)(ii): where the PFIC years start when the company's year is not the calendar year.
  datatype FirstPficYearReading = FirstDayOfTheCompanysYear | WholeYearOfTheHolder

  const ACTIVE_FIRST_PFIC_YEAR_RULE: RuleChoice<FirstPficYearReading> := RuleChoice(
    "1291A1B-FISCAL-COMPANY",
    FirstDayOfTheCompanysYear,
    WholeYearOfTheHolder,
    IrsSourceIds.USC_s1291__a_1,
    IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_consequences_for_shareholders_of_a_section__b02,
    "The statute taxes as ordinary income the part for any period before the first day of the company's first PFIC year. The Form 8621 instructions speak of the holder's tax years before the company was a PFIC. They differ when the company's year starts in the middle of the holder's year: the days before it are ordinary income under the statute, and carry the deferred tax under the instructions."
  )

  function Conflict<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, scope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "IRC_1291_1296_PFIC", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, scope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_SHORT_YEAR_RULE, "choice",
        "No adjustment without regulations", "Extrapolate the distributions to a whole year",
        "Distributions in a year when the stock is sold, or bought within the 3 years before"),
      Conflict(ACTIVE_ROUNDING_RULE, "choice",
        "Whole dollars on each line", "Cents until the last amount",
        "A line that is figured from a line with cents"),
      Conflict(ACTIVE_ELECTION_YEAR_RULE, "partial_conflict",
        "Only the PFIC years before the election", "Also the election year",
        "Stock marked to market in the first year the company is a PFIC, or in the year of purchase"),
      Conflict(ACTIVE_QEF_YEARS_RULE, "partial_conflict",
        "A QEF in each PFIC year", "A QEF election in effect",
        "A first section 1296 election for stock that became a QEF after its first PFIC year"),
      Conflict(ACTIVE_FIRST_PFIC_YEAR_RULE, "partial_conflict",
        "The first day of the company's first PFIC year", "The whole year of the holder",
        "A company with a fiscal year that became a PFIC while the holder had the stock")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and return
  // ---------------------------------------------------------------------------

  // A day is a number: the next day is one more. Where the numbers start does not matter.
  type Day = int

  // A calendar quarter, with its underpayment rate in percent a year (§ 6621(a)(2), revenue rulings).
  datatype Quarter = Quarter(year: int, firstDay: Day, days: int, rate: int)

  // Whether the company ever met § 1297(a) before or in 2025, and the first day of its first PFIC year. After an
  // earlier purge that ended its PFIC status, only a later PFIC year counts. A day on which the holder was not a United States person is not a PFIC day (26 CFR § 1.1291-9(j)(1)).
  datatype PficHistory = NeverPfic | PficFrom(day: Day)

  // §§ 1291(d)(2)(C)(ii) and 1298(b)(1): whether a purging election of an earlier year started the holding period again.
  datatype PeriodStart = AtPurchase | AfterEarlierPurge(day: Day)

  // § 1295: the first day of the company's first year as a QEF for this holder. No year is missing after it. An
  // election for the holder's year covers the company's year "ending with or within" it (26 CFR § 1.1295-1(c)(2)(i)).
  datatype QefHistory = NeverQef | QefFrom(day: Day)

  // The election in effect for 2025.
  datatype Election = NoElection | QefElection | MarkToMarket

  datatype Distribution = Distribution(
    day: Day,
    amount: Cents,                 // In the company's currency, like the tax and the return of basis
    rate: Fraction,                // U.S. dollars for one unit of the currency on that day
    foreignTax: Cents,             // Creditable tax withheld (§ 1291(g)(2)(A))
    returnOfBasis: Cents           // § 301(c)(2): the part of the nonexcess distribution not out of earnings
  )

  datatype Sale = Sale(
    day: Day,
    realized: Cents,               // In the company's currency
    rate: Fraction,
    basis: Cents,                  // In U.S. dollars. A 2025 inclusion raises it before the sale (§ 1293(d))
    unreversed: Cents              // § 1296(d), for the shares sold
  )

  datatype PossibleSale = NoSale | Sold(sale: Sale)

  // The elections that end section 1291 for the years before them (§§ 1291(d)(2), 1298(b)(1)).
  datatype PurgeKind =
    | BecomesQef                   // On the first day of its first year as a QEF
    | StopsBeingPfic               // On the last day of its last PFIC year (26 CFR § 1.1298-3(d))
    | HolderOfControlledCompany    // On the first day as a United States shareholder (26 CFR § 1.1297-3(d))

  datatype Purge =
    | NoPurge
    | DeemedSale(kind: PurgeKind, at: Sale)
    | DeemedDividend(kind: PurgeKind, day: Day, amount: Cents)

  // Part III, from the company's statement, in U.S. dollars.
  datatype QefAmounts = QefAmounts(
    ordinaryEarnings: Stated,
    netCapitalGain: Stated,
    earningsLeftOut: Stated,       // Included under § 951, or left out under § 1293(g)
    gainLeftOut: Stated,
    distributions: seq<Stated>,
    includedEarlier: Cents,        // Of the distributions: out of earnings included in an earlier year
    returnOfBasis: Cents,          // Of the rest: § 301(c)(2)
    onSharesSold: Cents,           // Of the inclusion: for shares sold or pledged in the year
    extendTime: bool               // § 1294: Election B
  )

  // The stock held at the end of 2025.
  datatype YearEnd = YearEnd(
    held: bool,
    value: Cents,                  // In the company's currency
    rate: Fraction,
    basis: Cents,                  // Before the adjustment of § 1296(b)
    unreversed: Cents              // § 1296(d), from earlier years
  )

  // What ends a § 1294 extension in 2025.
  datatype EndOfExtension =
    | Continues
    | EndsFor(earnings: Cents)     // The earnings distributed, or of the shares sold
    | EndsInFull(earnings: Cents)  // All stock sold, the QEF election revoked, no longer a PFIC

  datatype Extension = Extension(year: int, undistributed: Cents, deferredTax: Cents, end: EndOfExtension)

  datatype Fund = Fund(
    acquired: Day,
    periodStart: PeriodStart,
    lastYearMarked: int,           // The last year before 2025 that § 1296 applied; 0 for never
    pfic: PficHistory,
    pficThisYear: bool,            // The company meets § 1297(a) for its 2025 year
    election: Election,
    qef: QefHistory,
    formElection: bool,            // An election box on the 2025 form is checked
    purge: Purge,
    yearEnd: YearEnd,
    sale: PossibleSale,
    qefAmounts: QefAmounts,
    distributions: seq<Distribution>,   // For a QEF: only the part that is not out of included earnings
    precedingDistributions: Cents,      // § 1291(b)(2)(A)(ii) and its last sentence, in the company's currency
    extensions: seq<Extension>
  )

  datatype Facts = Facts(
    calendar: seq<Quarter>,        // From 1987 to the end of 2026
    joint: bool,
    claimsForeignTaxCredit: bool,  // § 1291(g)(2)(A): "chooses the benefits of section 901"
    funds: seq<Fund>
  )

  datatype ElectionB = NoElectionB | ElectionB(line8a: Dollars, line8b: Dollars, line8c: Dollars, line8d: Dollars, line8e: Dollars)

  datatype PartIII =
    | NoPartIII
    | PartIII(line6a: Dollars, line6b: Dollars, line6c: Dollars, line7a: Dollars, line7b: Dollars, line7c: Dollars, electionB: ElectionB)

  // Lines 11 and 12, or 14a to 14c: only after a loss. A loss is below 0.
  datatype MarkedStock = NoMarkedStock | HeldStock(line10a: Dollars, line10b: Dollars, line10c: Dollars, line11: Dollars, line12: Dollars)
  datatype MarkedSale = NoMarkedSale | SoldStock(line13a: Dollars, line13b: Dollars, line13c: Dollars, line14a: Dollars, line14b: Dollars, line14c: Dollars)

  datatype Line15 =
    | NoDistributions
    | FirstYear(line15a: Dollars)
    | LaterYear(line15a: Dollars, line15b: Dollars, line15c: Dollars, line15d: Dollars, line15e1: Dollars, line15e2: Dollars)
    | ElectedDividend(line15e2: Dollars)

  datatype Line15f = NoDisposition | Disposition(line15f: Dollars)
  datatype Line16 = NoLine16 | Line16(line16b: Dollars, line16c: Dollars, line16d: Dollars, line16e: Dollars, line16f: Dollars)

  datatype EndLines = NoEnd | EndLines(line22: Dollars, line23: Dollars, line24: Dollars, line25: Dollars)
  datatype Column = Column(line18: Dollars, line19: Dollars, end: EndLines)

  datatype Form8621 =
    | NotFiled
    | Filed(
        section1291: bool, line5a: Dollars,
        section1293: bool, line5b: Dollars,
        section1296: bool, line5c: Dollars,
        partIII: PartIII,
        held: MarkedStock,
        sold: MarkedSale,
        line15: Line15,
        line15f: Line15f,
        line16: Line16,
        partVI: seq<Column>)

  // What the funds send to the rest of the return.
  datatype ReturnLines = ReturnLines(
    otherIncome: Dollars,          // Schedule 1 line 8z
    longTermGain: Dollars,         // Schedule D line 11
    dividends: Dollars,            // Form 1040 line 3b
    tax: Dollars,                  // Form 1040 line 16, "1291TAX"
    interest: Dollars,             // Schedule 2 line 17p
    extendedTaxDue: Dollars,       // Schedule 2 line 17z, "1294DT"
    extendedInterest: Dollars,     // Schedule 2 line 17q
    foreignTaxForCredit: Dollars,  // Form 1116 line 8
    otherSales: Dollars            // Schedule D: a gain or loss that no PFIC rule taxes
  )

  datatype ReturnSnapshot = ReturnSnapshot(forms: seq<Form8621>, lines: ReturnLines)

  // ---------------------------------------------------------------------------
  // The calendar
  // ---------------------------------------------------------------------------

  const QUARTERS_OF_A_YEAR: int := 1 + 1 + 1 + 1
  const FIRST_PFIC_YEAR: int := LAST_YEAR_BEFORE_PFICS.value + 1

  function QuarterAt(c: seq<Quarter>, i: int): Quarter {
    if 0 <= i < |c| then c[i] else Quarter(0, 0, 0, 0)
  }

  function FirstQuarterOf(year: int): int {
    (year - FIRST_PFIC_YEAR) * QUARTERS_OF_A_YEAR
  }

  function YearStart(c: seq<Quarter>, year: int): Day {
    QuarterAt(c, FirstQuarterOf(year)).firstDay
  }

  function DaysOfYear(c: seq<Quarter>, year: int): int {
    var first := FirstQuarterOf(year);
    QuarterAt(c, first).days + QuarterAt(c, first + 1).days
    + QuarterAt(c, first + 1 + 1).days + QuarterAt(c, first + 1 + 1 + 1).days
  }

  function LastDayOf(c: seq<Quarter>, year: int): Day {
    YearStart(c, year) + DaysOfYear(c, year) - 1
  }

  predicate ValidCalendar(c: seq<Quarter>) {
    && |c| == FirstQuarterOf(TAX_YEAR + 1 + 1)
    && (forall i :: 0 <= i < |c| ==>
          && c[i].year == FIRST_PFIC_YEAR + i / QUARTERS_OF_A_YEAR
          && c[i].days > 0 && c[i].rate >= 0
          && DaysOfYear(c, c[i].year) in {DAYS_OF_A_YEAR.value, DAYS_OF_A_LEAP_YEAR.value})
    && (forall i :: 0 < i < |c| ==> c[i].firstDay == c[i - 1].firstDay + c[i - 1].days)
  }

  // The days from `from` to `through` that are in the year.
  function DaysInYear(c: seq<Quarter>, year: int, from: Day, through: Day): int {
    Pos(Min(through, LastDayOf(c, year)) - Max(from, YearStart(c, year)) + 1)
  }

  // The year of a day, at most `year`. A day before 1987 gives 1986.
  function YearOf(c: seq<Quarter>, day: Day, year: int): int
    decreases Pos(year - FIRST_PFIC_YEAR + 1)
  {
    if year < FIRST_PFIC_YEAR || YearStart(c, year) <= day then year else YearOf(c, day, year - 1)
  }

  // ---------------------------------------------------------------------------
  // Which rule taxes the stock
  // ---------------------------------------------------------------------------

  // § 1291(a)(3)(A): the holding period of § 1223, which starts the day after the purchase. When § 1296 applied in
  // an earlier year, it starts on the first day of the year after the last such year. After a purging election it
  // starts on the day that the election frees.
  function Clause_1291_a_3_HoldingStart(f: Facts, fund: Fund): Day {
    var purchased := match fund.periodStart
      case AtPurchase => fund.acquired + 1
      case AfterEarlierPurge(day) => Max(fund.acquired + 1, day);
    if fund.lastYearMarked == 0 then purchased
    else Max(purchased, YearStart(f.calendar, fund.lastYearMarked + 1))
  }

  // The first day of the holding period on which the company was a PFIC.
  function FirstPficDayHeld(f: Facts, fund: Fund): Day
    requires fund.pfic.PficFrom?
  {
    Max(Clause_1291_a_3_HoldingStart(f, fund), fund.pfic.day)
  }

  // A PFIC in a part of the holding period before 2025.
  predicate PficBeforeThisYear(f: Facts, fund: Fund) {
    fund.pfic.PficFrom? && FirstPficDayHeld(f, fund) < YearStart(f.calendar, TAX_YEAR)
  }

  // A QEF from the first PFIC year of the holding period. "Each of its taxable years ... for which such company
  // is a passive foreign investment company, and which includes any portion of the taxpayer's holding period."
  predicate QefFromFirstPficYear(f: Facts, fund: Fund) {
    fund.qef.QefFrom? && fund.pfic.PficFrom? && fund.qef.day <= FirstPficDayHeld(f, fund)
  }

  // § 1298(b)(1): stock is PFIC stock when, at any time of the holding period, the company "was a passive foreign
  // investment company which was not a qualified electing fund", also when it passes no test this year.
  predicate Clause_1298_b_1_TreatedAsPfic(f: Facts, fund: Fund) {
    fund.pficThisYear || (PficBeforeThisYear(f, fund) && !QefFromFirstPficYear(f, fund))
  }

  // § 1296(j)(1): the first year of a section 1296 election comes under section 1291, unless the company was a QEF
  // for the holder in each PFIC year. The holding period starts again after a marked year, so in the second year
  // of an election no earlier PFIC year is left.
  predicate Clause_1296_j_1_FirstYearUnder1291(f: Facts, fund: Fund) {
    && fund.election.MarkToMarket?
    && (match ACTIVE_ELECTION_YEAR_RULE.chosen
        case OnlyYearsBeforeTheElection => PficBeforeThisYear(f, fund)
        case AlsoTheElectionYear => fund.lastYearMarked != TAX_YEAR - 1)
    && !(match ACTIVE_QEF_YEARS_RULE.chosen
         case QefInEachPficYear => QefFromFirstPficYear(f, fund)
         case QefElectionInEffect => fund.qef.QefFrom? && fund.qef.day < YearStart(f.calendar, TAX_YEAR))
  }

  // §§ 1291(d)(2)(C)(ii) and 1298(b)(1): the first day that a purging election frees from section 1291. The holding
  // period starts again there, or the stock is no longer PFIC stock.
  function Clause_1291_d_2_C_FreeFrom(kind: PurgeKind, day: Day): Day {
    if kind.StopsBeingPfic? then day + 1 else day
  }

  predicate FreedByPurge(fund: Fund, day: Day) {
    match fund.purge
    case NoPurge => false
    case DeemedSale(kind, at) => day >= Clause_1291_d_2_C_FreeFrom(kind, at.day)
    case DeemedDividend(kind, elected, _) => day >= Clause_1291_d_2_C_FreeFrom(kind, elected)
  }

  /*
   * § 1291(d)(1): whether section 1291 taxes a distribution or a disposition on this day.
   *   - No election in effect: it does. 2025 is then a PFIC year in which the company is not a QEF.
   *   - A QEF: only when an earlier PFIC year of the holding period was not a QEF year (an unpedigreed QEF).
   *   - § 1296 in effect: only as § 1296(j) says.
   * The last sentence, for stock marked under section 475, is not here: no fact states such stock.
   */
  predicate Clause_1291_d_1_Applies(f: Facts, fund: Fund, day: Day) {
    && Clause_1298_b_1_TreatedAsPfic(f, fund)
    && !FreedByPurge(fund, day)
    && match fund.election
       case NoElection => true
       case QefElection => !QefFromFirstPficYear(f, fund)
       case MarkToMarket => Clause_1296_j_1_FirstYearUnder1291(f, fund)
  }

  // § 1296(a) and (k): the election is in effect, the company is a PFIC or treated as one (26 CFR
  // § 1.1296-1(h)(2)(ii)), and the year is not the first one.
  predicate Clause_1296_a_Applies(f: Facts, fund: Fund) {
    fund.election.MarkToMarket? && Clause_1298_b_1_TreatedAsPfic(f, fund) && !Clause_1296_j_1_FirstYearUnder1291(f, fund)
  }

  // § 1295(a) and 26 CFR § 1.1295-1(c)(2)(ii): a QEF only in a year when it is a PFIC or treated as one.
  predicate Clause_1295_a_IsQef(f: Facts, fund: Fund) {
    fund.election.QefElection? && Clause_1298_b_1_TreatedAsPfic(f, fund)
  }

  // ---------------------------------------------------------------------------
  // Whole dollars
  // ---------------------------------------------------------------------------

  // § 6102: the amount that the next line of the form takes from this one.
  function Clause_6102_Line(amount: Fine): Fine {
    match ACTIVE_ROUNDING_RULE.chosen
    case WholeDollarsOnEachLine => Dollar(amount) * FINE_DOLLAR
    case CentsUntilTheLastAmount => amount
  }

  // ---------------------------------------------------------------------------
  // Section 1291(b): the excess distribution
  // ---------------------------------------------------------------------------

  // § 1291(b)(2)(A)(i): "the amount of the distributions in respect of the stock received by the taxpayer during the
  // taxable year". Paragraph (d)(1) says that section 1291 "shall not apply with respect to any distribution" of a
  // QEF from the first PFIC year, so a distribution after a purging election is not one of them. Line 15a asks for
  // the distributions "from the section 1291 fund", which the company is no more (26 CFR § 1.1291-1(b)(2)(v)).
  function Clause_1291_b_2_A_i_Distributions(f: Facts, fund: Fund): Fine {
    SumSeq(seq(|fund.distributions|, i requires 0 <= i < |fund.distributions| =>
      var paid := fund.distributions[i];
      if Clause_1291_d_1_Applies(f, fund, paid.day) then paid.amount else 0)) * FINE_CENT
  }

  // § 1291(b)(2)(B): no excess "for the taxable year in which the taxpayer's holding period in such stock begins".
  predicate Clause_1291_b_2_B_FirstYear(f: Facts, fund: Fund) {
    Clause_1291_a_3_HoldingStart(f, fund) >= YearStart(f.calendar, TAX_YEAR)
  }

  // The tax years of the holding period, back from `year`, at most `most`.
  function YearsHeld(c: seq<Quarter>, start: Day, year: int, most: nat): nat
    decreases most
  {
    if most == 0 || LastDayOf(c, year) < start then 0 else 1 + YearsHeld(c, start, year - 1, most - 1)
  }

  // § 1291(b)(2)(A)(ii): "the average amount received ... during the 3 preceding taxable years (or, if shorter, the
  // portion of the taxpayer's holding period before the taxable year)". Form 8621 line 15c.
  function Clause_1291_b_2_A_Average(f: Facts, fund: Fund): Fine {
    var start := Clause_1291_a_3_HoldingStart(f, fund);
    var received := Clause_6102_Line(fund.precedingDistributions * FINE_CENT);
    var years := YearsHeld(f.calendar, start, TAX_YEAR - 1, PRECEDING_YEARS_b2A.value);
    var threeYearsBefore := YearStart(f.calendar, TAX_YEAR - PRECEDING_YEARS_b2A.value);
    match ACTIVE_SHORT_YEAR_RULE.chosen
    case NoAdjustmentWithoutRegulations => Share(received, 1, years)
    case ExtrapolateToAYear =>
      if start <= threeYearsBefore then Share(received, 1, years)
      else Share(received, DAYS_OF_A_YEAR.value, YearStart(f.calendar, TAX_YEAR) - start)
  }

  // § 1291(b)(3)(C): to compare a part year at its yearly rate with the limit is to compare the part year with the
  // same part of the limit.
  function Clause_1291_b_3_C_LimitForPartYear(f: Facts, fund: Fund, limit: Fine): Fine {
    match ACTIVE_SHORT_YEAR_RULE.chosen
    case NoAdjustmentWithoutRegulations => limit
    case ExtrapolateToAYear =>
      if fund.sale.NoSale? then limit
      else Share(limit, fund.sale.sale.day - YearStart(f.calendar, TAX_YEAR) + 1, DaysOfYear(f.calendar, TAX_YEAR))
  }

  // Form 8621 line 15d.
  function Clause_1291_b_2_A_Limit(f: Facts, fund: Fund): Fine {
    var average := Clause_6102_Line(Clause_1291_b_2_A_Average(f, fund));
    Clause_1291_b_3_C_LimitForPartYear(f, fund, Share(average, PERCENT_OF_AVERAGE_b2A.value, PERCENT))
  }

  // § 1291(b)(2): "the total excess distribution", in the currency of the distributions (§ 1291(b)(3)(E)). Line 15e(1).
  function Clause_1291_b_2_TotalExcess(f: Facts, fund: Fund): Fine {
    if Clause_1291_b_2_B_FirstYear(f, fund) then 0
    else Pos(Clause_6102_Line(Clause_1291_b_2_A_i_Distributions(f, fund)) - Clause_6102_Line(Clause_1291_b_2_A_Limit(f, fund)))
  }

  // § 1291(b)(1): one distribution's "ratable portion of the total excess distribution". 0 when section 1291 does not
  // tax the distribution.
  function Clause_1291_b_1_Excess(f: Facts, fund: Fund, paid: Distribution): Fine {
    if !Clause_1291_d_1_Applies(f, fund, paid.day) then 0
    else Share(Clause_1291_b_2_TotalExcess(f, fund), paid.amount * FINE_CENT, Clause_1291_b_2_A_i_Distributions(f, fund))
  }

  // § 301(c)(1): what is not an excess distribution is taxed "according to the general rules", a dividend up to the
  // earnings. In U.S. dollars. It is not a qualified dividend when the company was a PFIC this year or the year
  // before (section 1(h)(11)(C)(iii)).
  function Clause_301_c_1_Dividend(f: Facts, fund: Fund, paid: Distribution): Fine {
    Share(Pos((paid.amount - paid.returnOfBasis) * FINE_CENT - Clause_1291_b_1_Excess(f, fund, paid)), paid.rate.top, paid.rate.bottom)
  }

  // § 1291(b)(3)(E): "the amount of any excess distribution determined in such currency shall be translated into
  // dollars", at the rate of its day.
  function Clause_1291_b_3_E_InDollars(amount: Fine, paid: Distribution): Fine {
    Share(amount, paid.rate.top, paid.rate.bottom)
  }

  // ---------------------------------------------------------------------------
  // Section 1291(a) and (c): the deferred tax amount
  // ---------------------------------------------------------------------------

  // An amount that is spread over the days `from` to `through`, with its foreign tax, in U.S. dollars.
  datatype Event = Event(amount: Fine, foreignTax: Fine, from: Day, through: Day)

  // What the tax years before 2025 take of an event.
  datatype Deferred = Deferred(spread: Fine, foreignTax: Fine, increase: Fine, credit: Fine, interest: Fine)

  function Add(a: Deferred, b: Deferred): Deferred {
    Deferred(a.spread + b.spread, a.foreignTax + b.foreignTax, a.increase + b.increase, a.credit + b.credit, a.interest + b.interest)
  }

  const NOTHING: Deferred := Deferred(0, 0, 0, 0, 0)

  // § 1291(a)(1)(B)(ii): the first day that takes a deferred tax. The days before it are ordinary income. No year
  // that began before 1987 is a PFIC year.
  function Clause_1291_a_1_B_FirstDeferredDay(f: Facts, fund: Fund): Day
    requires fund.pfic.PficFrom?
  {
    var first := Max(fund.pfic.day, YearStart(f.calendar, FIRST_PFIC_YEAR));
    match ACTIVE_FIRST_PFIC_YEAR_RULE.chosen
    case FirstDayOfTheCompanysYear => first
    case WholeYearOfTheHolder => YearStart(f.calendar, YearOf(f.calendar, first, TAX_YEAR))
  }

  // § 1291(c)(2): "the highest rate of tax in effect for such taxable year under section 1", in tenths of a percent.
  function Clause_1291_c_2_HighestRate(year: int): int {
    if year >= YEAR_2018.value then RATE_FROM_2018.value * TENTHS
    else if year >= YEAR_2013.value then RATE_FROM_2013.value * TENTHS + RATE_FROM_2013_TENTHS.value
    else if year >= YEAR_2003.value then RATE_FROM_2003.value * TENTHS
    else if year == YEAR_2002.value then RATE_2002.value * TENTHS + RATE_2002_TENTHS.value
    else if year == YEAR_2001.value then RATE_2001.value * TENTHS + RATE_2001_TENTHS.value
    else if year >= YEAR_1993.value then RATE_FROM_1993.value * TENTHS + RATE_FROM_1993_TENTHS.value
    else if year >= YEAR_1991.value then RATE_FROM_1991.value * TENTHS
    else if year >= YEAR_1988.value then RATE_FROM_1988.value * TENTHS
    else RATE_1987.value * TENTHS + RATE_1987_TENTHS.value
  }

  // § 1291(c)(3)(B): "the date prescribed by law (determined without regard to extensions) for filing the return".
  // A weekend does not move it: section 7503 makes a later act timely, and changes no date.
  function Clause_1291_c_3_B_DueDate(c: seq<Quarter>, year: int): Day {
    QuarterAt(c, FirstQuarterOf(year + 1) + 1).firstDay + DUE_DAY_OF_APRIL.value - 1
  }

  // § 6622(a) and 26 CFR § 301.6622-1(a): "compounded daily by dividing such rate of interest by 365 (366 in a leap
  // year) and compounding such daily interest rate each day".
  function Clause_6622_a_Compound(balance: Fine, rate: int, daysOfYear: int, days: int): Fine
    decreases Pos(days)
  {
    if days <= 0 then balance
    else Clause_6622_a_Compound(balance + Share(balance, rate, PERCENT * daysOfYear), rate, daysOfYear, days - 1)
  }

  // 26 CFR § 301.6621-1(c)(1): each day has the rate of its quarter. The first day is the one after `from`
  // (Example 1 of paragraph (d) counts April 15 to June 30 as 76 days).
  function Clause_6621_a_2_WithInterest(c: seq<Quarter>, i: nat, balance: Fine, from: Day, through: Day): Fine
    decreases Pos(|c| - i)
  {
    if i >= |c| then balance
    else
      var q := c[i];
      var days := Min(through, q.firstDay + q.days - 1) - Max(from + 1, q.firstDay) + 1;
      Clause_6621_a_2_WithInterest(c, i + 1, Clause_6622_a_Compound(balance, q.rate, DaysOfYear(c, q.year), days), from, through)
  }

  // § 1291(c)(3)(A): interest on the increase in tax for `year`, from the due date of that year to the due date of
  // 2025, "the taxable year with or within which the distribution or disposition occurs".
  function Clause_1291_c_3_Interest(c: seq<Quarter>, tax: Fine, year: int): Fine {
    Clause_6621_a_2_WithInterest(c, 0, tax, Clause_1291_c_3_B_DueDate(c, year), Clause_1291_c_3_B_DueDate(c, TAX_YEAR)) - tax
  }

  // § 1291(g)(1)(C)(ii): the excess distribution taxes of a year "shall reduce (... not below zero) the increase in tax".
  function Clause_1291_g_1_C_Credit(foreignTax: Fine, increase: Fine): Fine {
    Min(foreignTax, increase)
  }

  // One tax year: § 1291(a)(1)(A) gives it the same amount for each of its days.
  function Clause_1291_a_1_A_Year(f: Facts, fund: Fund, event: Event, year: int): Deferred
    requires fund.pfic.PficFrom?
  {
    var days := DaysInYear(f.calendar, year, Max(event.from, Clause_1291_a_1_B_FirstDeferredDay(f, fund)), event.through);
    if days == 0 then NOTHING
    else
      var held := event.through - event.from + 1;
      var spread := Share(event.amount, days, held);
      var increase := Share(spread, Clause_1291_c_2_HighestRate(year), PERCENT * TENTHS);
      var foreignTax := Share(event.foreignTax, days, held);
      var credit := Clause_1291_g_1_C_Credit(foreignTax, increase);
      Deferred(spread, foreignTax, increase, credit, Clause_1291_c_3_Interest(f.calendar, increase - credit, year))
  }

  // § 1291(c)(1) and (2): the years before the current year.
  function Clause_1291_c_1_DeferredTax(f: Facts, fund: Fund, event: Event, year: int): Deferred
    requires fund.pfic.PficFrom?
    decreases Pos(TAX_YEAR - year)
  {
    if year >= TAX_YEAR then NOTHING
    else Add(Clause_1291_a_1_A_Year(f, fund, event, year), Clause_1291_c_1_DeferredTax(f, fund, event, year + 1))
  }

  // ---------------------------------------------------------------------------
  // The events of 2025 that section 1291 taxes
  // ---------------------------------------------------------------------------

  // The gain or loss of a sale, in U.S. dollars (Form 8621 lines 13c and 15f).
  function Gain(sale: Sale): Fine {
    Clause_6102_Line(InDollars(sale.realized, sale.rate)) - Clause_6102_Line(sale.basis * FINE_CENT)
  }

  function YearEndGain(fund: Fund): Fine {
    Clause_6102_Line(InDollars(fund.yearEnd.value, fund.yearEnd.rate)) - Clause_6102_Line(fund.yearEnd.basis * FINE_CENT)
  }

  // § 1291(a)(2): "any gain recognized on such disposition". A loss is not an excess distribution.
  function Clause_1291_a_2_GainEvent(f: Facts, fund: Fund, gain: Fine, day: Day): seq<Event> {
    if gain > 0 then [Event(gain, 0, Clause_1291_a_3_HoldingStart(f, fund), day)] else []
  }

  // § 1296(j)(1)(A)(ii): what section 1296(a) would have included in the first year, "in the same manner as if such
  // amount were gain on the disposition of such stock", on the last day of the year (26 CFR § 1.1296-1(i)(2)(ii)).
  function Clause_1296_j_1_A_YearEndGain(f: Facts, fund: Fund): Fine {
    if Clause_1296_j_1_FirstYearUnder1291(f, fund) && fund.yearEnd.held then Pos(YearEndGain(fund)) else 0
  }

  // § 1291(d)(2)(A) and (B): the gain of a deemed sale, or a deemed dividend. The dividend goes only to PFIC days
  // before the day the purge frees (26 CFR §§ 1.1291-9(a)(1), 1.1297-3(c)(2), 1.1298-3(c)(2)).
  function Clause_1291_d_2_PurgeEvent(f: Facts, fund: Fund): seq<Event> {
    match fund.purge
    case NoPurge => []
    case DeemedSale(_, at) => Clause_1291_a_2_GainEvent(f, fund, Gain(at), at.day)
    case DeemedDividend(kind, day, amount) =>
      if amount <= 0 || fund.pfic.NeverPfic? then []
      else [Event(Clause_6102_Line(amount * FINE_CENT), 0,
              Max(Clause_1291_a_3_HoldingStart(f, fund), Clause_1291_a_1_B_FirstDeferredDay(f, fund)),
              Clause_1291_d_2_C_FreeFrom(kind, day) - 1)]
  }

  predicate SaleUnder1291(f: Facts, fund: Fund) {
    fund.sale.Sold? && Clause_1291_d_1_Applies(f, fund, fund.sale.sale.day)
  }

  // § 1291(g)(2)(B): the part of the tax "attributable (on a pro rata basis)" to the excess distribution.
  function Clause_1291_g_2_B_ExcessTax(f: Facts, fund: Fund, paid: Distribution): Fine {
    if !f.claimsForeignTaxCredit then 0
    else Clause_1291_b_3_E_InDollars(Share(paid.foreignTax * FINE_CENT, Clause_1291_b_1_Excess(f, fund, paid), paid.amount * FINE_CENT), paid)
  }

  function DistributionEvents(f: Facts, fund: Fund, i: nat): seq<Event>
    requires i <= |fund.distributions|
    decreases |fund.distributions| - i
  {
    if i == |fund.distributions| then []
    else
      var paid := fund.distributions[i];
      var excess := Clause_1291_b_1_Excess(f, fund, paid);
      (if excess > 0 then
         [Event(Clause_1291_b_3_E_InDollars(excess, paid), Clause_1291_g_2_B_ExcessTax(f, fund, paid),
            Clause_1291_a_3_HoldingStart(f, fund), paid.day)]
       else [])
      + DistributionEvents(f, fund, i + 1)
  }

  function GainEvents(f: Facts, fund: Fund): seq<Event> {
    Clause_1291_d_2_PurgeEvent(f, fund)
    + (if SaleUnder1291(f, fund) then Clause_1291_a_2_GainEvent(f, fund, Gain(fund.sale.sale), fund.sale.sale.day) else [])
    + Clause_1291_a_2_GainEvent(f, fund, Clause_1296_j_1_A_YearEndGain(f, fund), LastDayOf(f.calendar, TAX_YEAR))
  }

  function Events(f: Facts, fund: Fund): seq<Event> {
    DistributionEvents(f, fund, 0) + GainEvents(f, fund)
  }

  function AmountOf(events: seq<Event>): Fine {
    SumSeq(seq(|events|, i requires 0 <= i < |events| => events[i].amount))
  }

  function ForeignTaxOf(events: seq<Event>): Fine {
    SumSeq(seq(|events|, i requires 0 <= i < |events| => events[i].foreignTax))
  }

  function DeferredOf(f: Facts, fund: Fund, events: seq<Event>): Deferred
    requires fund.pfic.PficFrom?
  {
    if |events| == 0 then NOTHING
    else Add(Clause_1291_c_1_DeferredTax(f, fund, events[0], FIRST_PFIC_YEAR), DeferredOf(f, fund, events[1..]))
  }

  // ---------------------------------------------------------------------------
  // The lines of Form 8621
  // ---------------------------------------------------------------------------

  // § 1293(a)(1): the holder's share, less what § 951 or § 1293(g)(1) leaves out. Lines 6c and 7c.
  function Clause_1293_a_1_Included(share: Stated, leftOut: Stated): Dollars {
    Dollar(Clause_6102_Line(Exact(share)) - Clause_6102_Line(Exact(leftOut)))
  }

  function QefPaid(q: QefAmounts): Fine {
    SumSeq(seq(|q.distributions|, i requires 0 <= i < |q.distributions| => Exact(q.distributions[i])))
  }

  // § 1294(b)(2) and 26 CFR § 1.1294-1T(b)(3)(i): the inclusion, less the distributions and the part for stock that
  // was sold. Line 8e. Below 0 there is nothing to extend.
  function Clause_1294_b_2_Undistributed(included: Dollars, paid: Dollars, onSharesSold: Dollars): Dollars {
    included - (paid + onSharesSold)
  }

  function QefLines(f: Facts, fund: Fund): PartIII {
    if !Clause_1295_a_IsQef(f, fund) then NoPartIII
    else
      var q := fund.qefAmounts;
      var earnings := Clause_1293_a_1_Included(q.ordinaryEarnings, q.earningsLeftOut);
      var gain := Clause_1293_a_1_Included(q.netCapitalGain, q.gainLeftOut);
      var paid := Dollar(QefPaid(q));
      var sold := Dollar(q.onSharesSold * FINE_CENT);
      PartIII(Dollar(Exact(q.ordinaryEarnings)), Dollar(Exact(q.earningsLeftOut)), earnings,
              Dollar(Exact(q.netCapitalGain)), Dollar(Exact(q.gainLeftOut)), gain,
              if q.extendTime
              then ElectionB(earnings + gain, paid, sold, paid + sold, Clause_1294_b_2_Undistributed(earnings + gain, paid, sold))
              else NoElectionB)
  }

  // § 1293(c): a distribution out of earnings that were included is not a dividend. It comes first out of this
  // year's inclusion, then out of the most recent earnings (Form 8621 instructions, line 8). The rest is a dividend,
  // or for an unpedigreed QEF a distribution under section 1291, which `distributions` states.
  function Clause_1293_c_QefDividend(f: Facts, fund: Fund): Fine {
    var q := fund.qefAmounts;
    if !Clause_1295_a_IsQef(f, fund) || (fund.purge.NoPurge? && !QefFromFirstPficYear(f, fund)) then 0
    else
      var included := Clause_1293_a_1_Included(q.ordinaryEarnings, q.earningsLeftOut) + Clause_1293_a_1_Included(q.netCapitalGain, q.gainLeftOut);
      var rest := Pos(Clause_6102_Line(QefPaid(q)) - included * FINE_DOLLAR);
      Pos(Pos(rest - Clause_6102_Line(q.includedEarlier * FINE_CENT)) - q.returnOfBasis * FINE_CENT)
  }

  // § 1296(a) and (c)(1): a gain is ordinary income. A loss is a deduction up to the unreversed inclusions.
  function Clause_1296_a_Ordinary(gain: Dollars, unreversed: Dollars): Dollars {
    if gain >= 0 then gain else -Min(-gain, unreversed)
  }

  // 26 CFR § 1.1296-1(c)(4)(ii): on a sale, the loss above the unreversed inclusions follows the general rules.
  function Clause_1296_c_1_B_OtherLoss(gain: Dollars, unreversed: Dollars): Dollars {
    gain - Clause_1296_a_Ordinary(gain, unreversed)
  }

  function HeldLines(f: Facts, fund: Fund): MarkedStock {
    var end := fund.yearEnd;
    if !Clause_1296_a_Applies(f, fund) || !end.held then NoMarkedStock
    else
      var gain := Dollar(YearEndGain(fund));
      var unreversed := if gain < 0 then Dollar(end.unreversed * FINE_CENT) else 0;
      HeldStock(Dollar(InDollars(end.value, end.rate)), Dollar(end.basis * FINE_CENT), gain, unreversed,
        if gain < 0 then Clause_1296_a_Ordinary(gain, unreversed) else 0)
  }

  function SoldLines(f: Facts, fund: Fund): MarkedSale {
    if !Clause_1296_a_Applies(f, fund) || fund.sale.NoSale? then NoMarkedSale
    else
      var sale := fund.sale.sale;
      var gain := Dollar(Gain(sale));
      var unreversed := if gain < 0 then Dollar(sale.unreversed * FINE_CENT) else 0;
      SoldStock(Dollar(InDollars(sale.realized, sale.rate)), Dollar(sale.basis * FINE_CENT), gain, unreversed,
        if gain < 0 then Clause_1296_a_Ordinary(gain, unreversed) else 0,
        if gain < 0 then Clause_1296_c_1_B_OtherLoss(gain, unreversed) else 0)
  }

  function DistributionLines(f: Facts, fund: Fund): Line15 {
    var taxed := exists i :: 0 <= i < |fund.distributions| && Clause_1291_d_1_Applies(f, fund, fund.distributions[i].day);
    if fund.purge.DeemedDividend? && !taxed then ElectedDividend(Dollar(fund.purge.amount * FINE_CENT))
    else if !taxed then NoDistributions
    else if Clause_1291_b_2_B_FirstYear(f, fund) then FirstYear(Dollar(Clause_1291_b_2_A_i_Distributions(f, fund)))
    else
      LaterYear(Dollar(Clause_1291_b_2_A_i_Distributions(f, fund)), Dollar(fund.precedingDistributions * FINE_CENT),
        Dollar(Clause_1291_b_2_A_Average(f, fund)), Dollar(Clause_1291_b_2_A_Limit(f, fund)),
        Dollar(Clause_1291_b_2_TotalExcess(f, fund)),
        Dollar(AmountOf(DistributionEvents(f, fund, 0)) + (if fund.purge.DeemedDividend? then fund.purge.amount * FINE_CENT else 0)))
  }

  // Line 15f: each gain and each loss. The year-end value of a first year of § 1296 gives only a gain.
  function DispositionLine(f: Facts, fund: Fund): Line15f {
    var yearEnd := Clause_1296_j_1_A_YearEndGain(f, fund);
    if !fund.purge.DeemedSale? && !SaleUnder1291(f, fund) && yearEnd == 0 then NoDisposition
    else Disposition(Dollar(
      (if fund.purge.DeemedSale? then Gain(fund.purge.at) else 0)
      + (if SaleUnder1291(f, fund) then Gain(fund.sale.sale) else 0)
      + yearEnd))
  }

  // § 1291(a)(1)(B) and (C). Line 16b is the part for 2025 and the days before the first PFIC year.
  function TaxLines(f: Facts, fund: Fund): Line16 {
    var events := Events(f, fund);
    if |events| == 0 || fund.pfic.NeverPfic? then NoLine16
    else
      var deferred := DeferredOf(f, fund, events);
      Line16(
        Dollar(AmountOf(events) - deferred.spread),
        Dollar(deferred.increase),
        Dollar(deferred.credit),
        Dollar(Clause_6102_Line(deferred.increase) - Clause_6102_Line(deferred.credit)),
        Dollar(deferred.interest))
  }

  // § 1294(c)(1)(A): the extension ends "with respect to the earnings to which such distribution is attributable".
  // Line 23: the same part of the deferred tax.
  function Clause_1294_c_TaxDue(undistributed: Dollars, deferredTax: Dollars, end: EndOfExtension): Dollars {
    match end
    case Continues => 0
    case EndsInFull(_) => deferredTax
    case EndsFor(earnings) =>
      var paid := Dollar(earnings * FINE_CENT);
      if undistributed <= 0 || paid >= undistributed then deferredTax else RoundRatio(deferredTax * paid, undistributed)
  }

  // § 1294(g) and § 6601: interest for the period of the extension, on the tax that is now due. Lines 23 and 24.
  function ExtensionLines(c: seq<Quarter>, e: Extension): Column {
    var undistributed := Dollar(e.undistributed * FINE_CENT);
    var deferredTax := Dollar(e.deferredTax * FINE_CENT);
    var due := Clause_1294_c_TaxDue(undistributed, deferredTax, e.end);
    Column(undistributed, deferredTax,
      if e.end.Continues? then NoEnd
      else EndLines(Dollar(e.end.earnings * FINE_CENT), due, Dollar(Clause_1291_c_3_Interest(c, due * FINE_DOLLAR, e.year)), deferredTax - due))
  }

  // ---------------------------------------------------------------------------
  // Section 1298(f): the annual report
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.1298-1(c)(2)(ii): "the value of all PFIC stock owned", on the last day of the year.
  function AllPficStock(f: Facts): Fine {
    SumSeq(seq(|f.funds|, i requires 0 <= i < |f.funds| =>
      var fund := f.funds[i];
      if Clause_1298_b_1_TreatedAsPfic(f, fund) then InDollars(fund.yearEnd.value, fund.yearEnd.rate) else 0))
  }

  // § 1298(f) and 26 CFR § 1.1298-1(c)(2)(i): each shareholder of a PFIC files, but for a small holding of a section
  // 1291 fund with no excess distribution and no gain. An election on the form also needs it. So does an extension of
  // § 1294, "for each year during which an election under this section is outstanding" (26 CFR § 1.1294-1T(h)), also
  // when the company is no longer a PFIC: that is what ends the extension.
  predicate Clause_1298_f_Files(f: Facts, fund: Fund) {
    || fund.formElection
    || |fund.extensions| > 0
    || (Clause_1298_b_1_TreatedAsPfic(f, fund)
        && (|| !fund.election.NoElection?
            || |Events(f, fund)| > 0
            || AllPficStock(f) > (if f.joint then NO_REPORT_UP_TO_JOINT.value else NO_REPORT_UP_TO.value) * FINE_DOLLAR))
  }

  function FormOf(f: Facts, fund: Fund): Form8621 {
    if !Clause_1298_f_Files(f, fund) then NotFiled
    else
      var partIII := QefLines(f, fund);
      var held := HeldLines(f, fund);
      var sold := SoldLines(f, fund);
      Filed(
        !fund.purge.NoPurge? || Clause_1291_d_1_Applies(f, fund, YearStart(f.calendar, TAX_YEAR)),
        Dollar(Clause_6102_Line(AmountOf(DistributionEvents(f, fund, 0))) + AmountOf(GainEvents(f, fund))),
        partIII.PartIII?,
        if partIII.PartIII? then partIII.line6c + partIII.line7c else 0,
        Clause_1296_a_Applies(f, fund),
        Clause_1296_c_1_Ordinary(held, sold),
        partIII, held, sold,
        DistributionLines(f, fund), DispositionLine(f, fund), TaxLines(f, fund),
        seq(|fund.extensions|, i requires 0 <= i < |fund.extensions| => ExtensionLines(f.calendar, fund.extensions[i])))
  }

  // § 1296(c)(1): the ordinary income or loss of the year, held and sold stock together. Line 5c.
  function Clause_1296_c_1_Ordinary(held: MarkedStock, sold: MarkedSale): Dollars {
    (match held
     case NoMarkedStock => 0
     case HeldStock(_, _, gain, _, loss) => if gain >= 0 then gain else loss)
    + (match sold
       case NoMarkedSale => 0
       case SoldStock(_, _, gain, _, loss, _) => if gain >= 0 then gain else loss)
  }

  // ---------------------------------------------------------------------------
  // What the return shows
  // ---------------------------------------------------------------------------

  // § 1293(a)(1)(A), § 1296(c)(1), § 1291(a)(1)(B): ordinary income.
  function Clause_1291_a_1_B_OtherIncome(f: Facts, fund: Fund): Dollars {
    var partIII := QefLines(f, fund);
    var tax := TaxLines(f, fund);
    (if partIII.PartIII? then partIII.line6c else 0)
    + Clause_1296_c_1_Ordinary(HeldLines(f, fund), SoldLines(f, fund))
    + (if tax.Line16? then tax.line16b else 0)
  }

  // § 1293(a)(1)(B): "as long-term capital gain".
  function Clause_1293_a_1_B_LongTermGain(f: Facts, fund: Fund): Dollars {
    var partIII := QefLines(f, fund);
    if partIII.PartIII? then partIII.line7c else 0
  }

  function DividendsOf(f: Facts, fund: Fund): Fine {
    Clause_1293_c_QefDividend(f, fund)
    + SumSeq(seq(|fund.distributions|, i requires 0 <= i < |fund.distributions| => Clause_301_c_1_Dividend(f, fund, fund.distributions[i])))
  }

  // § 1291(g)(1)(C)(i): the tax for the current year and the days before the first PFIC year is "taken into account
  // under section 901 for the current year", like the tax on a distribution that is not an excess distribution.
  function Clause_1291_g_1_C_TaxFor901(f: Facts, fund: Fund): Fine {
    if !f.claimsForeignTaxCredit then 0
    else
      var all := SumSeq(seq(|fund.distributions|, i requires 0 <= i < |fund.distributions| =>
        InDollars(fund.distributions[i].foreignTax, fund.distributions[i].rate)));
      var deferred := if fund.pfic.PficFrom? then DeferredOf(f, fund, Events(f, fund)).foreignTax else 0;
      all - deferred
  }

  // A sale that no PFIC rule taxes, or a loss that none allows, follows sections 1001, 165 and 1222: a sale of a
  // pedigreed QEF, of stock that is no longer PFIC stock, and the loss of a section 1291 fund. A deemed sale has no loss.
  function OtherSale(f: Facts, fund: Fund): Dollars {
    match fund.sale
    case NoSale => 0
    case Sold(sale) =>
      var sold := SoldLines(f, fund);
      var gain := Dollar(Gain(sale));
      if sold.SoldStock? then sold.line14c
      else if SaleUnder1291(f, fund) then Min(gain, 0)
      else gain
  }

  function SumOver(f: Facts, amount: Fund -> int): int {
    SumSeq(seq(|f.funds|, i requires 0 <= i < |f.funds| => amount(f.funds[i])))
  }

  function EndsOf(f: Facts, amount: Column -> Dollars): Dollars {
    SumOver(f, (fund: Fund) => SumSeq(seq(|fund.extensions|, i requires 0 <= i < |fund.extensions| => amount(ExtensionLines(f.calendar, fund.extensions[i])))))
  }

  function LinesOf(f: Facts): ReturnLines {
    ReturnLines(
      SumOver(f, (fund: Fund) => Clause_1291_a_1_B_OtherIncome(f, fund)),
      SumOver(f, (fund: Fund) => Clause_1293_a_1_B_LongTermGain(f, fund)),
      Dollar(SumOver(f, (fund: Fund) => DividendsOf(f, fund))),
      SumOver(f, (fund: Fund) => var tax := TaxLines(f, fund); if tax.Line16? then tax.line16e else 0),
      SumOver(f, (fund: Fund) => var tax := TaxLines(f, fund); if tax.Line16? then tax.line16f else 0),
      EndsOf(f, (column: Column) => if column.end.EndLines? then column.end.line23 else 0),
      EndsOf(f, (column: Column) => if column.end.EndLines? then column.end.line24 else 0),
      Dollar(SumOver(f, (fund: Fund) => Clause_1291_g_1_C_TaxFor901(f, fund))),
      SumOver(f, (fund: Fund) => OtherSale(f, fund)))
  }

  // ---------------------------------------------------------------------------
  // The checks
  // ---------------------------------------------------------------------------

  function Compare(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_1291", clause, reason, expected, actual)]
  }

  // Whether a part or a box is there: 1 for yes, 0 for no.
  function Present(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation> {
    Compare(clause, reason, if expected then 1 else 0, if actual then 1 else 0)
  }

  function CheckPartIII(e: PartIII, a: PartIII): seq<ClauseViolation> {
    Present("8621 Part III", "Section 1293 taxes a QEF each year", e.PartIII?, a.PartIII?)
    + (if e.PartIII? && a.PartIII? then
         Compare("8621 line 6a", "Section 1293(a)(1)(A): the share of the ordinary earnings", e.line6a, a.line6a)
         + Compare("8621 line 6b", "Section 1293(g)(1): earnings left out", e.line6b, a.line6b)
         + Compare("8621 line 6c", "Section 1293(a)(1)(A): ordinary income", e.line6c, a.line6c)
         + Compare("8621 line 7a", "Section 1293(a)(1)(B): the share of the net capital gain", e.line7a, a.line7a)
         + Compare("8621 line 7b", "Section 1293(g)(1): gain left out", e.line7b, a.line7b)
         + Compare("8621 line 7c", "Section 1293(a)(1)(B): long-term capital gain", e.line7c, a.line7c)
         + Present("8621 line 8", "Section 1294: lines 8a to 8e go with Election B", e.electionB.ElectionB?, a.electionB.ElectionB?)
         + (if e.electionB.ElectionB? && a.electionB.ElectionB? then
              Compare("8621 line 8a", "The amount included", e.electionB.line8a, a.electionB.line8a)
              + Compare("8621 line 8b", "Distributions of the year", e.electionB.line8b, a.electionB.line8b)
              + Compare("8621 line 8c", "The part for stock sold or pledged", e.electionB.line8c, a.electionB.line8c)
              + Compare("8621 line 8d", "Lines 8b and 8c", e.electionB.line8d, a.electionB.line8d)
              + Compare("8621 line 8e", "Section 1294(b)(2): undistributed earnings", e.electionB.line8e, a.electionB.line8e)
            else [])
       else [])
  }

  function CheckPartIV(eHeld: MarkedStock, aHeld: MarkedStock, eSold: MarkedSale, aSold: MarkedSale): seq<ClauseViolation> {
    Present("8621 line 10", "Section 1296(a): stock held at the end of the year", eHeld.HeldStock?, aHeld.HeldStock?)
    + Present("8621 line 13", "Section 1296(c)(1): stock sold in the year", eSold.SoldStock?, aSold.SoldStock?)
    + (if eHeld.HeldStock? && aHeld.HeldStock? then
         Compare("8621 line 10a", "The value at the end of the year", eHeld.line10a, aHeld.line10a)
         + Compare("8621 line 10b", "The adjusted basis", eHeld.line10b, aHeld.line10b)
         + Compare("8621 line 10c", "Section 1296(a)(1): the gain", eHeld.line10c, aHeld.line10c)
         + Compare("8621 line 11", "Section 1296(d): unreversed inclusions", eHeld.line11, aHeld.line11)
         + Compare("8621 line 12", "Section 1296(a)(2): the loss up to the unreversed inclusions", eHeld.line12, aHeld.line12)
       else [])
    + (if eSold.SoldStock? && aSold.SoldStock? then
         Compare("8621 line 13a", "The amount realized", eSold.line13a, aSold.line13a)
         + Compare("8621 line 13b", "The adjusted basis", eSold.line13b, aSold.line13b)
         + Compare("8621 line 13c", "Section 1296(c)(1)(A): the gain", eSold.line13c, aSold.line13c)
         + Compare("8621 line 14a", "Section 1296(d): unreversed inclusions", eSold.line14a, aSold.line14a)
         + Compare("8621 line 14b", "Section 1296(c)(1)(B)(ii): the ordinary loss", eSold.line14b, aSold.line14b)
         + Compare("8621 line 14c", "The rest of the loss", eSold.line14c, aSold.line14c)
       else [])
  }

  function KindOf(line: Line15): int {
    match line
    case NoDistributions => 0
    case FirstYear(_) => 1
    case LaterYear(_, _, _, _, _, _) => 1 + 1
    case ElectedDividend(_) => 1 + 1 + 1
  }

  function CheckLine15(e: Line15, a: Line15): seq<ClauseViolation> {
    if KindOf(e) != KindOf(a) then
      Compare("8621 lines 15a to 15e", "Which lines apply: 0 none, 1 a first year, 2 a later year, 3 a deemed dividend", KindOf(e), KindOf(a))
    else match e
      case NoDistributions => []
      case ElectedDividend(dividend) => Compare("8621 line 15e(2)", "Section 1291(d)(2)(B): the deemed dividend", dividend, a.line15e2)
      case FirstYear(paid) => Compare("8621 line 15a", "The distributions of the year", paid, a.line15a)
      case LaterYear(paid, before, average, limit, excess, inDollars) =>
        Compare("8621 line 15a", "The distributions of the year", paid, a.line15a)
        + Compare("8621 line 15b", "The distributions of the years before", before, a.line15b)
        + Compare("8621 line 15c", "Section 1291(b)(2)(A)(ii): the yearly average", average, a.line15c)
        + Compare("8621 line 15d", "Section 1291(b)(2)(A)(ii): 125 percent of the average", limit, a.line15d)
        + Compare("8621 line 15e(1)", "Section 1291(b)(2)(A): the total excess distribution", excess, a.line15e1)
        + Compare("8621 line 15e(2)", "Section 1291(b)(3)(E): the excess in U.S. dollars", inDollars, a.line15e2)
  }

  function CheckPartV(eDisposition: Line15f, aDisposition: Line15f, eTax: Line16, aTax: Line16): seq<ClauseViolation> {
    Present("8621 line 15f present", "Section 1291(a)(2): a disposition", eDisposition.Disposition?, aDisposition.Disposition?)
    + (if eDisposition.Disposition? && aDisposition.Disposition? then
         Compare("8621 line 15f", "Section 1291(a)(2): the gain or loss", eDisposition.line15f, aDisposition.line15f)
       else [])
    + Present("8621 line 16", "Section 1291(a)(1): an excess distribution or a gain is spread over the holding period", eTax.Line16?, aTax.Line16?)
    + (if eTax.Line16? && aTax.Line16? then
         Compare("8621 line 16b", "Section 1291(a)(1)(B): the part for this year and the days before the first PFIC year", eTax.line16b, aTax.line16b)
         + Compare("8621 line 16c", "Section 1291(c)(2): the increases in tax", eTax.line16c, aTax.line16c)
         + Compare("8621 line 16d", "Section 1291(g)(1)(C)(ii): the foreign tax credit", eTax.line16d, aTax.line16d)
         + Compare("8621 line 16e", "Section 1291(c)(1)(A): the additional tax", eTax.line16e, aTax.line16e)
         + Compare("8621 line 16f", "Section 1291(c)(3): the interest", eTax.line16f, aTax.line16f)
       else [])
  }

  function CheckColumns(e: seq<Column>, a: seq<Column>): seq<ClauseViolation>
    requires |e| == |a|
  {
    if |e| == 0 then []
    else
      Compare("8621 line 18", "The earnings of the extension", e[0].line18, a[0].line18)
      + Compare("8621 line 19", "The deferred tax", e[0].line19, a[0].line19)
      + Present("8621 line 21", "Section 1294(c): an event ends the extension", e[0].end.EndLines?, a[0].end.EndLines?)
      + (if e[0].end.EndLines? && a[0].end.EndLines? then
           Compare("8621 line 22", "The earnings distributed", e[0].end.line22, a[0].end.line22)
           + Compare("8621 line 23", "Section 1294(c)(1)(A): the deferred tax now due", e[0].end.line23, a[0].end.line23)
           + Compare("8621 line 24", "Section 1294(g): the interest", e[0].end.line24, a[0].end.line24)
           + Compare("8621 line 25", "The deferred tax that is left", e[0].end.line25, a[0].end.line25)
         else [])
      + CheckColumns(e[1..], a[1..])
  }

  function CheckForm(e: Form8621, a: Form8621): seq<ClauseViolation> {
    Present("8621 filed", "Section 1298(f): the annual report", e.Filed?, a.Filed?)
    + (if !e.Filed? || !a.Filed? then [] else
         Present("8621 line 5a box", "Section 1291 applies", e.section1291, a.section1291)
         + Compare("8621 line 5a", "Excess distributions and gains", e.line5a, a.line5a)
         + Present("8621 line 5b box", "Section 1293 applies", e.section1293, a.section1293)
         + Compare("8621 line 5b", "Section 1293 inclusion", e.line5b, a.line5b)
         + Present("8621 line 5c box", "Section 1296 applies", e.section1296, a.section1296)
         + Compare("8621 line 5c", "Section 1296 inclusion or deduction", e.line5c, a.line5c)
         + CheckPartIII(e.partIII, a.partIII)
         + CheckPartIV(e.held, a.held, e.sold, a.sold)
         + CheckLine15(e.line15, a.line15)
         + CheckPartV(e.line15f, a.line15f, e.line16, a.line16)
         + (if |e.partVI| != |a.partVI| then Compare("8621 Part VI", "One column for each extension", |e.partVI|, |a.partVI|)
            else CheckColumns(e.partVI, a.partVI)))
  }

  function CheckForms(f: Facts, forms: seq<Form8621>, i: nat): seq<ClauseViolation>
    requires |forms| == |f.funds| && i <= |forms|
    decreases |forms| - i
  {
    if i == |forms| then [] else CheckForm(FormOf(f, f.funds[i]), forms[i]) + CheckForms(f, forms, i + 1)
  }

  function CheckLines(e: ReturnLines, a: ReturnLines): seq<ClauseViolation> {
    Compare("Schedule 1 line 8z", "Ordinary income: sections 1291(a)(1)(B), 1293(a)(1)(A) and 1296(c)(1)", e.otherIncome, a.otherIncome)
    + Compare("Schedule D line 11", "Section 1293(a)(1)(B): long-term capital gain", e.longTermGain, a.longTermGain)
    + Compare("1040 line 3b", "Section 301(c)(1): distributions that are not excess distributions", e.dividends, a.dividends)
    + Compare("1040 line 16 1291TAX", "Section 1291(a)(1)(C) and (c)(1)(A): the additional tax", e.tax, a.tax)
    + Compare("Schedule 2 line 17p", "Section 1291(c)(1)(B): the interest", e.interest, a.interest)
    + Compare("Schedule 2 line 17z", "Section 1294(c): the deferred tax now due", e.extendedTaxDue, a.extendedTaxDue)
    + Compare("Schedule 2 line 17q", "Section 1294(g): the interest", e.extendedInterest, a.extendedInterest)
    + Compare("1116 line 8", "Section 1291(g)(1)(C)(i): foreign tax for section 901", e.foreignTaxForCredit, a.foreignTaxForCredit)
    + Compare("Schedule D sales", "Section 1001: a sale that no PFIC rule taxes", e.otherSales, a.otherSales)
  }

  function Check_IRC_1291(f: Facts, r: ReturnSnapshot): seq<ClauseViolation> {
    if !ValidFacts(f) then [ClauseViolation("IRC_1291", "facts", "A fact is out of its range", 0, 0)]
    else if |r.forms| != |f.funds| then
      [ClauseViolation("IRC_1291", "facts/funds", "One form for each fund", |f.funds|, |r.forms|)]
    else CheckForms(f, r.forms, 0) + CheckLines(LinesOf(f), r.lines)
  }

  // ---------------------------------------------------------------------------
  // What the facts must meet
  // ---------------------------------------------------------------------------

  predicate IsRate(rate: Fraction) {
    rate.top >= 0 && rate.bottom > 0
  }

  predicate IsStated(amount: Stated) {
    match amount
    case Total(cents) => cents >= 0
    case PerUnit(each, units) => IsRate(each) && IsRate(units)
  }

  predicate InThisYear(f: Facts, day: Day) {
    YearStart(f.calendar, TAX_YEAR) <= day <= LastDayOf(f.calendar, TAX_YEAR)
  }

  // The holding period starts the day after the purchase, but the holder owns the stock on the day of the purchase
  // too: 26 CFR § 1.1298-1(c)(2)(i) asks for the value "on the last day" of the year, also of stock bought that day.
  predicate OwnedOn(f: Facts, fund: Fund, day: Day) {
    InThisYear(f, day) && Clause_1291_a_3_HoldingStart(f, fund) <= day + 1
  }

  predicate ValidSale(f: Facts, fund: Fund, sale: Sale) {
    && OwnedOn(f, fund, sale.day)
    && sale.realized >= 0 && sale.basis >= 0 && sale.unreversed >= 0 && IsRate(sale.rate)
  }

  predicate ValidPurge(f: Facts, fund: Fund) {
    match fund.purge
    case NoPurge => true
    case DeemedSale(_, at) => fund.pfic.PficFrom? && fund.sale.NoSale? && ValidSale(f, fund, at)
    case DeemedDividend(_, day, amount) => fund.pfic.PficFrom? && InThisYear(f, day) && amount >= 0
  }

  predicate ValidFund(f: Facts, fund: Fund) {
    && fund.acquired <= LastDayOf(f.calendar, TAX_YEAR)
    && (fund.periodStart.AfterEarlierPurge? ==> fund.periodStart.day <= YearStart(f.calendar, TAX_YEAR))
    && (fund.lastYearMarked == 0 || FIRST_PFIC_YEAR <= fund.lastYearMarked < TAX_YEAR)
    && (fund.pficThisYear || !fund.election.NoElection? ==> fund.pfic.PficFrom?)
    && (fund.pfic.PficFrom? ==> fund.pfic.day <= LastDayOf(f.calendar, TAX_YEAR))
    && (fund.election.QefElection? ==> fund.qef.QefFrom?)
    && (fund.purge.DeemedSale? && fund.purge.kind.BecomesQef? ==> fund.election.QefElection?)
    && ValidPurge(f, fund)
    && fund.yearEnd.value >= 0 && fund.yearEnd.basis >= 0 && fund.yearEnd.unreversed >= 0 && IsRate(fund.yearEnd.rate)
    && (fund.sale.Sold? ==> ValidSale(f, fund, fund.sale.sale))
    && IsStated(fund.qefAmounts.ordinaryEarnings) && IsStated(fund.qefAmounts.netCapitalGain)
    && IsStated(fund.qefAmounts.earningsLeftOut) && IsStated(fund.qefAmounts.gainLeftOut)
    && (forall i :: 0 <= i < |fund.qefAmounts.distributions| ==> IsStated(fund.qefAmounts.distributions[i]))
    && fund.qefAmounts.includedEarlier >= 0 && fund.qefAmounts.returnOfBasis >= 0 && fund.qefAmounts.onSharesSold >= 0
    && (forall i :: 0 <= i < |fund.distributions| ==>
          var paid := fund.distributions[i];
          && OwnedOn(f, fund, paid.day)
          && paid.amount > 0 && 0 <= paid.returnOfBasis <= paid.amount && 0 <= paid.foreignTax <= paid.amount && IsRate(paid.rate))
    && fund.precedingDistributions >= 0
    && (forall i :: 0 <= i < |fund.extensions| ==>
          var e := fund.extensions[i];
          && FIRST_PFIC_YEAR <= e.year < TAX_YEAR && e.undistributed >= 0 && e.deferredTax >= 0
          && (e.end.Continues? || e.end.earnings >= 0))
  }

  predicate ValidFacts(f: Facts) {
    ValidCalendar(f.calendar) && forall i :: 0 <= i < |f.funds| ==> ValidFund(f, f.funds[i])
  }

  // ---------------------------------------------------------------------------
  // Section 1297(a): the tests of a PFIC
  // ---------------------------------------------------------------------------

  // The engine takes the answer, not the company's books, so no return reaches this. It is for intake. § 1297(b) to
  // (e) say what is passive and how the assets are measured.
  predicate Clause_1297_a_MeetsATest(passiveIncome: Dollars, grossIncome: Dollars, passiveAssets: Dollars, allAssets: Dollars) {
    || (grossIncome > 0 && passiveIncome * PERCENT >= INCOME_TEST_a1.value * grossIncome)
    || (allAssets > 0 && passiveAssets * PERCENT >= ASSET_TEST_a2.value * allAssets)
  }

  function Check_1297_a(passiveIncome: Dollars, grossIncome: Dollars, passiveAssets: Dollars, allAssets: Dollars, claimed: bool): seq<ClauseViolation> {
    Present("1297(a)", "The company meets the income test or the asset test", Clause_1297_a_MeetsATest(passiveIncome, grossIncome, passiveAssets, allAssets), claimed)
  }

  // ---------------------------------------------------------------------------
  // What the text means
  // ---------------------------------------------------------------------------

  // § 1291(d)(1), 26 CFR § 1.1291-1(b)(2)(v): "A PFIC is a section 1291 fund ... unless the PFIC is a pedigreed QEF
  // ... or a section 1296 election is in effect". A QEF election alone does not end section 1291.
  lemma LateQefElectionLeavesSection1291(f: Facts, fund: Fund, day: Day)
    requires fund.election.QefElection? && fund.purge.NoPurge? && fund.pfic.PficFrom? && fund.qef.QefFrom?
    requires fund.pficThisYear && FirstPficDayHeld(f, fund) < fund.qef.day
    ensures Clause_1291_d_1_Applies(f, fund, day)
    ensures Clause_1295_a_IsQef(f, fund)
  {}

  // 26 CFR § 1.1291-9(e)(3) Example 1: with a purging election "the December 3 distribution will not be taxable under
  // section 1291(a)". Section 1291 is also over for a QEF from the first PFIC year.
  lemma PurgedOrPedigreedQefIsFree(f: Facts, fund: Fund, day: Day)
    requires fund.election.QefElection?
    requires QefFromFirstPficYear(f, fund) || (fund.purge.DeemedSale? && fund.purge.kind.BecomesQef? && fund.purge.at.day <= day)
    ensures !Clause_1291_d_1_Applies(f, fund, day)
  {}

  // 26 CFR § 1.1291-10(g): the holding period "begins on the qualification date". A QEF from the day of an earlier
  // purge is a QEF in each PFIC year that is left, so section 1291 is over also in the years after.
  lemma EarlierPurgeStaysInForce(f: Facts, fund: Fund, day: Day)
    requires fund.election.QefElection? && fund.pfic.PficFrom? && fund.qef.QefFrom?
    requires fund.periodStart.AfterEarlierPurge? && fund.qef.day <= fund.periodStart.day
    ensures !Clause_1291_d_1_Applies(f, fund, day)
  {}

  // § 1296(j)(1)(A)(ii), 26 CFR § 1.1296-1(i)(4) Example 1: the gain of the first year is not lost. It is an event on
  // the last day of the year, and Part IV is empty.
  lemma FirstYearGainIsTaxed(f: Facts, fund: Fund)
    requires Clause_1296_j_1_FirstYearUnder1291(f, fund) && fund.yearEnd.held && YearEndGain(fund) > 0
    ensures Event(YearEndGain(fund), 0, Clause_1291_a_3_HoldingStart(f, fund), LastDayOf(f.calendar, TAX_YEAR)) in Events(f, fund)
    ensures HeldLines(f, fund).NoMarkedStock?
  {}

  // § 1291(a)(3)(A)(ii): after a marked year the holding period starts again, so the second year of an election is
  // under section 1296, whatever the company was before.
  lemma SecondYearIsUnder1296(f: Facts, fund: Fund)
    requires fund.election.MarkToMarket? && fund.pficThisYear && fund.lastYearMarked == TAX_YEAR - 1
    requires ValidCalendar(f.calendar) && ACTIVE_ELECTION_YEAR_RULE.chosen == OnlyYearsBeforeTheElection
    ensures Clause_1296_a_Applies(f, fund)
  {}

  // § 1291(b)(2)(B): all of a distribution in the first year is taxed under section 301.
  lemma FirstYearHasNoExcess(f: Facts, fund: Fund, paid: Distribution)
    requires Clause_1291_b_2_B_FirstYear(f, fund)
    ensures Clause_1291_b_1_Excess(f, fund, paid) == 0
  {
    var total := Clause_1291_b_2_A_i_Distributions(f, fund);
    if total > 0 {
      ZeroShare(paid.amount * FINE_CENT, total);
    }
  }

  lemma ZeroShare(part: int, whole: int)
    requires whole > 0
    ensures Share(0, part, whole) == 0
  {
    assert 0 * part == 0;
  }

  // § 1291(g)(1)(C)(ii): the credit never brings the increase of a year below zero, and an unused part is lost.
  lemma CreditStopsAtTheIncrease(foreignTax: Fine, increase: Fine)
    requires foreignTax >= 0 && increase >= 0
    ensures 0 <= increase - Clause_1291_g_1_C_Credit(foreignTax, increase) <= increase
  {}

  // 26 CFR § 1.1296-1(c)(7) Example 1: $1,200 less $1,000 is $200 of ordinary income.
  // Example 3: a loss of $100 is ordinary, up to the $200 included before.
  // Example 5: of a loss of $300, $200 is ordinary and $100 follows the general rules.
  // Example 6: a lot with no unreversed inclusions has no deduction for its $200 of loss.
  lemma RegulationExamples()
    ensures Clause_1296_a_Ordinary(EX1_VALUE.value - EX1_BASIS.value, 0) == EX1_GAIN.value
    ensures Clause_1296_a_Ordinary(EX3_PRICE.value - EX1_VALUE.value, EX1_GAIN.value) == -EX3_LOSS.value
    ensures Clause_1296_a_Ordinary(EX5_PRICE.value - EX1_VALUE.value, EX1_GAIN.value) == -EX5_ORDINARY.value
    ensures Clause_1296_c_1_B_OtherLoss(EX5_PRICE.value - EX1_VALUE.value, EX1_GAIN.value) == -EX5_CAPITAL.value
    ensures Clause_1296_a_Ordinary(-EX6_EXCESS.value, 0) == 0 && EX6_COST.value > EX6_EXCESS.value
  {}

  // § 1296(a)(2) and (c)(1)(B): no more is deducted than was included, and the two parts of a sale's loss are the loss.
  lemma LossIsNeverMoreThanTheInclusions(gain: Dollars, unreversed: Dollars)
    requires gain < 0 && unreversed >= 0
    ensures -unreversed <= Clause_1296_a_Ordinary(gain, unreversed) <= 0
    ensures Clause_1296_a_Ordinary(gain, unreversed) + Clause_1296_c_1_B_OtherLoss(gain, unreversed) == gain
    ensures Clause_1296_c_1_B_OtherLoss(gain, unreversed) <= 0
  {}

  // 26 CFR § 1.1294-1T(b)(3)(ii) Example 1: $47,484 less the $2,480 of the shares sold is $45,004.
  lemma DeferralExample()
    ensures Clause_1294_b_2_Undistributed(DEFERRAL_SHARE.value, 0, DEFERRAL_SOLD.value) == DEFERRAL_LEFT.value
  {}

  // § 1294(c)(1)(A): a distribution never brings more tax due than was deferred.
  lemma TaxDueIsPartOfTheDeferredTax(undistributed: Dollars, deferredTax: Dollars, end: EndOfExtension)
    requires undistributed >= 0 && deferredTax >= 0
    requires end.EndsFor? ==> end.earnings >= 0
    ensures 0 <= Clause_1294_c_TaxDue(undistributed, deferredTax, end) <= deferredTax
  {
    if end.EndsFor? {
      var paid := Dollar(end.earnings * FINE_CENT);
      RoundRatioNonNeg(end.earnings * FINE_CENT, FINE_DOLLAR);
      if undistributed > 0 && paid < undistributed {
        var n := deferredTax * paid;
        assert 0 <= n <= deferredTax * undistributed by {
          assert deferredTax * (undistributed - paid) >= 0;
        }
        RoundRatioNonNeg(n, undistributed);
        RoundRatioMonotone(n, deferredTax * undistributed, undistributed);
        ExactRatio(deferredTax, undistributed);
      }
    }
  }

  lemma ExactRatio(times: int, whole: int)
    requires whole > 0
    ensures RoundRatio(times * whole, whole) == times
  {
    var two := 1 + 1;
    assert two * (times * whole) + whole == times * (two * whole) + whole;
    QuotientOf(two * (times * whole) + whole, two * whole, times, whole);
  }

  lemma QuotientOf(n: int, d: int, q: int, r: int)
    requires d > 0 && n == q * d + r && 0 <= r < d
    ensures n / d == q
  {
    var other := n / d;
    assert n == other * d + n % d && 0 <= n % d < d;
    if other > q {
      assert (other - q - 1) * d >= 0;
      assert (other - q) * d == (other - q - 1) * d + d;
    } else if other < q {
      assert (q - other - 1) * d >= 0;
      assert (q - other) * d == (q - other - 1) * d + d;
    }
  }

  // § 1291(c)(2): the rate is that of the allocated year, not of 2025.
  lemma RateOfTheAllocatedYear()
    ensures Clause_1291_c_2_HighestRate(TAX_YEAR - 1) == RATE_FROM_2018.value * TENTHS
    ensures Clause_1291_c_2_HighestRate(YEAR_2018.value - 1) == RATE_FROM_2013.value * TENTHS + RATE_FROM_2013_TENTHS.value
    ensures Clause_1291_c_2_HighestRate(YEAR_1988.value - 1) == RATE_1987.value * TENTHS + RATE_1987_TENTHS.value
  {}

  // ---------------------------------------------------------------------------
  // Coverage
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1291_a_3_HoldingStart", [IrsSourceIds.USC_s1291__a_3, IrsSourceIds.CFR_s1_1296_1__f, IrsSourceIds.CORPUS_irs_pub_550_2025__holding_period__b03, IrsSourceIds.USC_s1291__d_2_C, IrsSourceIds.CFR_s1_1291_9__g, IrsSourceIds.CFR_s1_1291_10__g]),
      ClauseCitation("Clause_1298_b_1_TreatedAsPfic", [IrsSourceIds.USC_s1298__b_1, IrsSourceIds.CFR_s1_1291_9__j_2_iv]),
      ClauseCitation("Clause_1296_j_1_FirstYearUnder1291", [IrsSourceIds.USC_s1296__j_1, IrsSourceIds.CFR_s1_1296_1__i_1]),
      ClauseCitation("Clause_1291_d_2_C_FreeFrom", [IrsSourceIds.USC_s1291__d_2_C, IrsSourceIds.USC_s1298__b_1, IrsSourceIds.CFR_s1_1291_9__g, IrsSourceIds.CFR_s1_1291_10__g, IrsSourceIds.CFR_s1_1297_3__b_6, IrsSourceIds.CFR_s1_1297_3__c_7, IrsSourceIds.CFR_s1_1298_3__b_6]),
      ClauseCitation("Clause_1291_d_1_Applies", [IrsSourceIds.USC_s1291__d_1, IrsSourceIds.CFR_s1_1291_1__b_2, IrsSourceIds.CFR_s1_1291_1__c_3, IrsSourceIds.CFR_s1_1291_9__j_2_iii, IrsSourceIds.CORPUS_irs_8621_inst_2025__section_1291_fund__b01]),
      ClauseCitation("Clause_1296_a_Applies", [IrsSourceIds.USC_s1296__a, IrsSourceIds.USC_s1296__k, IrsSourceIds.CFR_s1_1296_1__h_2]),
      ClauseCitation("Clause_1295_a_IsQef", [IrsSourceIds.USC_s1295__a, IrsSourceIds.CFR_s1_1295_1__c_2_ii, IrsSourceIds.CORPUS_irs_8621_inst_2025__part_iii__b01]),
      ClauseCitation("Clause_6102_Line", [IrsSourceIds.USC_s6102__a, IrsSourceIds.CFR_s301_6102_1__a, IrsSourceIds.CORPUS_irs_8621_inst_2025__rounding_off_to_whole_dollars__b01]),
      ClauseCitation("Clause_1291_b_2_A_i_Distributions", [IrsSourceIds.USC_s1291__b_2, IrsSourceIds.USC_s1291__d_1, IrsSourceIds.CFR_s1_1291_1__b_2, IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b01]),
      ClauseCitation("Clause_1291_b_2_B_FirstYear", [IrsSourceIds.USC_s1291__b_2, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15a__b01]),
      ClauseCitation("Clause_1291_b_2_A_Average", [IrsSourceIds.USC_s1291__b_2, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15c__b01]),
      ClauseCitation("Clause_1291_b_3_C_LimitForPartYear", [IrsSourceIds.USC_s1291__b_3, IrsSourceIds.USC_s1291__b_3_C]),
      ClauseCitation("Clause_1291_b_2_A_Limit", [IrsSourceIds.USC_s1291__b_2, IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b01]),
      ClauseCitation("Clause_1291_b_2_TotalExcess", [IrsSourceIds.USC_s1291__b_2, IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b02]),
      ClauseCitation("Clause_1291_b_1_Excess", [IrsSourceIds.USC_s1291__b_1, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15c__b01]),
      ClauseCitation("Clause_301_c_1_Dividend", [IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15a__b01, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15c__b01]),
      ClauseCitation("Clause_1291_b_3_E_InDollars", [IrsSourceIds.USC_s1291__b_3_E, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15__b01]),
      ClauseCitation("Clause_1291_a_1_B_FirstDeferredDay", [IrsSourceIds.USC_s1291__a_1]),
      ClauseCitation("Clause_1291_c_2_HighestRate", [IrsSourceIds.USC_s1291__c_2, IrsSourceIds.CORPUS_irs_8621_inst_2025__tax_rates__b01]),
      ClauseCitation("Clause_1291_c_3_B_DueDate", [IrsSourceIds.USC_s1291__c_3, IrsSourceIds.USC_s6072__a]),
      ClauseCitation("Clause_6622_a_Compound", [IrsSourceIds.USC_s6622__a, IrsSourceIds.CFR_s301_6622_1__a]),
      ClauseCitation("Clause_6621_a_2_WithInterest", [IrsSourceIds.USC_s6621__a, IrsSourceIds.USC_s6621__b, IrsSourceIds.CFR_s301_6621_1__c, IrsSourceIds.CFR_s301_6621_1__d_ex1, IrsSourceIds.CFR_s301_6621_3__b_2_iv]),
      ClauseCitation("Clause_1291_c_3_Interest", [IrsSourceIds.USC_s1291__c_3, IrsSourceIds.USC_s1294__g, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_16f__b01, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_24__b01]),
      ClauseCitation("Clause_1291_g_1_C_Credit", [IrsSourceIds.USC_s1291__g_1, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_16d__b02]),
      ClauseCitation("Clause_1291_a_1_A_Year", [IrsSourceIds.USC_s1291__a_1, IrsSourceIds.USC_s1291__a_3, IrsSourceIds.CORPUS_irs_8621_inst_2025__lines_16a_and_16b__b01]),
      ClauseCitation("Clause_1291_c_1_DeferredTax", [IrsSourceIds.USC_s1291__c, IrsSourceIds.USC_s1291__c_1]),
      ClauseCitation("Clause_1291_a_2_GainEvent", [IrsSourceIds.USC_s1291__a_2, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_15f__b01]),
      ClauseCitation("Clause_1296_j_1_A_YearEndGain", [IrsSourceIds.USC_s1296__j_1, IrsSourceIds.CFR_s1_1296_1__i_2]),
      ClauseCitation("Clause_1291_d_2_PurgeEvent", [IrsSourceIds.USC_s1291__d_2_A, IrsSourceIds.USC_s1291__d_2_B_i, IrsSourceIds.USC_s1291__d_2_B_cont, IrsSourceIds.CFR_s1_1291_9__a_1, IrsSourceIds.CFR_s1_1291_10__a, IrsSourceIds.CFR_s1_1297_3__b_2, IrsSourceIds.CFR_s1_1297_3__c_2, IrsSourceIds.CFR_s1_1298_3__b_2]),
      ClauseCitation("Clause_1291_g_2_B_ExcessTax", [IrsSourceIds.USC_s1291__g_2, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_16d__b01]),
      ClauseCitation("Clause_1293_a_1_Included", [IrsSourceIds.USC_s1293__a, IrsSourceIds.USC_s1293__b, IrsSourceIds.USC_s1293__g_1]),
      ClauseCitation("Clause_1293_a_1_B_LongTermGain", [IrsSourceIds.USC_s1293__a, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_7c__b01]),
      ClauseCitation("Clause_1293_c_QefDividend", [IrsSourceIds.USC_s1293__c, IrsSourceIds.USC_s1291__b_3_F, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_8__b01, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_8__b02]),
      ClauseCitation("Clause_1294_b_2_Undistributed", [IrsSourceIds.USC_s1294__b, IrsSourceIds.CFR_s1_1294_1t__b_3_i, IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_1294_c_TaxDue", [IrsSourceIds.USC_s1294__c_1, IrsSourceIds.USC_s1294__c_2, IrsSourceIds.CFR_s1_1294_1t__e_1, IrsSourceIds.CFR_s1_1294_1t__e_3, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_23__b01]),
      ClauseCitation("Clause_1296_a_Ordinary", [IrsSourceIds.USC_s1296__a, IrsSourceIds.USC_s1296__c, IrsSourceIds.USC_s1296__d, IrsSourceIds.CFR_s1_1296_1__c_3, IrsSourceIds.CFR_s1_1296_1__c_4]),
      ClauseCitation("Clause_1296_c_1_B_OtherLoss", [IrsSourceIds.USC_s1296__c, IrsSourceIds.CFR_s1_1296_1__c_4]),
      ClauseCitation("Clause_1296_c_1_Ordinary", [IrsSourceIds.USC_s1296__c, IrsSourceIds.CFR_s1_1296_1__c_2]),
      ClauseCitation("Clause_1298_f_Files", [IrsSourceIds.USC_s1298__f, IrsSourceIds.CFR_s1_1294_1t__h, IrsSourceIds.CFR_s1_1298_1__c_2_i, IrsSourceIds.CFR_s1_1298_1__c_2_ii, IrsSourceIds.CFR_s1_1298_1__c_2_iii]),
      ClauseCitation("Clause_1291_a_1_B_OtherIncome", [IrsSourceIds.USC_s1291__a_1]),
      ClauseCitation("Clause_1291_g_1_C_TaxFor901", [IrsSourceIds.USC_s1291__g_1, IrsSourceIds.CORPUS_irs_8621_inst_2025__line_16d__b01]),
      ClauseCitation("Clause_1297_a_MeetsATest", [IrsSourceIds.USC_s1297__a])
    ]
  }

  const OWNERSHIP: string := "Stock held through another company, a partnership, a trust or an option. The engine has no fact for it: a fund fact is stock the taxpayer owns directly."
  const COMPANY_TEST: string := "Decides whether the company is a PFIC, from the company's own books. The engine takes the answer as given, and so does this module."

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1291_1296_PFIC",
      coveredSections := [
        IrsSourceIds.SEC_USC_s1291,
        IrsSourceIds.SEC_USC_s1293,
        IrsSourceIds.SEC_USC_s1294,
        IrsSourceIds.SEC_USC_s1295,
        IrsSourceIds.SEC_USC_s1296,
        IrsSourceIds.SEC_USC_s1297,
        IrsSourceIds.SEC_USC_s1298
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        // § 1291
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_A, "One Fund is one block of shares with one holding period, as in the engine's fact. Nothing checks that a holder with several purchases states several blocks."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_B, "A stock split or stock dividend changes the number of shares, not the total that a block received. The totals are an input here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_D, "Distributions to an earlier owner, for stock received by gift: a part of the distributions of the years before, which are an input here and in the engine. So is the date of acquisition."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_G, "The charitable deduction of a trust. An individual has none under section 642(c)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_ii, "How to find the earnings of a deemed dividend. The amount is an input here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_iii, "Treats a deemed dividend as a section 1248(a) inclusion for section 959(e), in a later year. No 2025 line reads it."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__e, "The basis of stock from a person who died. The basis is an input here and in the engine; nothing checks that it leaves out the step-up."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__f, "Gain on a gift or an exchange, 'to the extent provided in regulations'. None is final (section 1.1291-6 was only proposed). The engine taxes a disposition only when the fact states one."),
        // § 1293
        OutOfScopeBlock(IrsSourceIds.USC_s1293__d, "The basis after an inclusion or an untaxed distribution. No 2025 line prints it. The basis of a 2025 sale is an input here and in the engine, and must hold the 2025 inclusion."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__e, "The company figures its earnings and its net capital gain. Its annual statement gives them."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__f, "The foreign tax credit of a domestic corporation that owns 10 percent. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__g_2, "An order to the Secretary to write rules against double inclusion."),
        // § 1294
        OutOfScopeBlock(IrsSourceIds.USC_s1294__a, "The extension itself: the tax with and without the earnings (Form 8621 lines 9a to 9c). The module does not figure it, and the engine leaves these lines and Form 1040 line 16 open."),
        OutOfScopeBlock(IrsSourceIds.USC_s1294__c_3, "The Secretary can end an extension when collection is in danger. No fact of a return."),
        OutOfScopeBlock(IrsSourceIds.USC_s1294__d, "The date by which the extension is elected. The election is an input."),
        OutOfScopeBlock(IrsSourceIds.USC_s1294__e, "A bond that the Secretary can require. No line of a return."),
        OutOfScopeBlock(IrsSourceIds.USC_s1294__f, "A loan from the QEF is a distribution. The distributions are an input here and in the engine; neither asks about loans."),
        // § 1295
        OutOfScopeBlock(IrsSourceIds.USC_s1295__b, "How and when the QEF election is made and revoked. The first QEF year is an input here and in the engine."),
        // § 1296
        OutOfScopeBlock(IrsSourceIds.USC_s1296__b, "The basis after the inclusion or deduction. No 2025 line prints it. The basis before it is an input here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e, "Heading of the definition of marketable stock."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e_1, "Whether the stock is marketable. The engine takes the election as valid and does not ask."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e_2, "Stock held by a regulated investment company. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__f, "A controlled foreign corporation that holds the stock. Form 5471 has it, not an individual's Form 8621."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__g, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__h, "The income test of a regulated investment company. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__i, "The basis of marked stock from a person who died. The basis is an input here and in the engine; nothing checks it."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__j_2_A, "The first year of the election for a regulated investment company. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__j_2_B, "The tax of a regulated investment company. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__l, "The value on the first day as a United States person is the basis for section 1296 only. The basis is an input here and in the engine, and the engine has one basis for both purposes, so it cannot state such stock right."),
        // § 1297
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b_1, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b_2, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__c, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_1, "A 10 percent holder of a controlled foreign corporation is outside the PFIC rules. The engine takes each fund fact as PFIC stock of the holder, and so does this module."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_2, "Defines the period of (d)(1). The day it starts is an input for the purging elections F and G."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_3, "A new holding period when the period of (d)(1) ends. The date of acquisition is an input here and in the engine."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_4, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_1, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_2, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_3, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_1, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_2, "The holder can elect to treat the company as an insurer, so that it is not a PFIC for the year. The election is an input: pficThisYear is then false."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_3, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_4, COMPANY_TEST),
        // § 1298
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_1, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_2, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_3, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_4, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_5, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b, "Heading of the other special rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_2, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_3, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_4, "Separate classes of stock as separate companies, under regulations. A holder states one fund for each company."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_5, OWNERSHIP),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_6, "Stock that secures a loan counts as sold. The engine taxes a disposition that the fact states and does not ask about a loan, so nothing finds a pledge."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_7, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_8, "A section 951(a)(1)(B) inclusion counts as a distribution. Only for a shareholder of a controlled foreign corporation, whose Form 5471 holds it. Neither this module nor the engine adds it."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__c, "Stock of a pooled income fund. Not for an individual."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_1, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_2, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_3, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_1, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_2, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_3, COMPANY_TEST),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__g, "Lets the Secretary write regulations.")
      ]
    )
  }
}
