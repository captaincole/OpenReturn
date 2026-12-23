/*
 * IRC §§ 1366, 1367, 1368(b), 704(d) and 705: how much of a loss an owner of an S corporation or a
 * partnership may deduct, and what is left of the owner's basis.
 *
 *   - S corporation: Form 7203, every line. Stock basis (Part I), each loan on its own (Part II), each
 *     loss in proportion (Part III).
 *   - Partnership: the Worksheet for Adjusting the Basis of a Partner's Interest in the Partnership
 *     (Partner's Instructions for Schedule K-1). It is not an IRS form.
 *
 * Amounts are whole dollars: a Schedule K-1 prints whole dollars, and so does Form 7203.
 *
 * Shares in proportion: no text says how to round them. This module rounds each running total, so
 * that the shares add up to the amount that is shared. `Prorate` is the one place that does it.
 *
 * Distributions of a partnership: the facts give their order, and not the date of income, a contribution
 * or a new share of debt. So the basis before the first distribution is line 7 of the worksheet, with all
 * the increases of the year. Regulations § 1.705-1(a)(1) finds basis "ordinarily ... as of the end of a
 * partnership taxable year". For a distribution early in the year that is no advance of income,
 * § 731(a)(1), "immediately before the distribution", can leave a later increase out. This module does not
 * check that, and the engine does not figure it.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1366_704d_PassThroughBasis {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.1367-2(a)(2)(i). It is the only number in these sections that a return of 2025 uses.
  const OPEN_ACCOUNT_LIMIT_a2 := StatuteNumber(25000, "does not exceed $25,000 of indebtedness", IrsSourceIds.CFR_s1_1367_2__a_2)

  // ---------------------------------------------------------------------------
  // Conflicts between official texts
  // ---------------------------------------------------------------------------

  // § 1366(d)(1)(A): is the stock basis for the loss limit taken before or after nondeductible expenses?
  datatype StockLimitReading = AfterNondeductibles | BeforeNondeductibles

  const ACTIVE_STOCK_LIMIT_RULE: RuleChoice<StockLimitReading> := RuleChoice(
    "1366-ORD-1",
    AfterNondeductibles,
    BeforeNondeductibles,
    IrsSourceIds.CFR_s1_1366_2__a_4_i,
    IrsSourceIds.USC_s1366__d_1,
    "The statute finds the stock basis with regard to paragraphs (1) and (2)(A) of § 1367(a) only: income and distributions. The regulation adds (2)(D) and (E), nondeductible expenses and oil and gas depletion, unless the shareholder elects under § 1.1367-1(g). The regulation is followed, as Form 7203 and published commentary do. Links are in CONFLICT_ADJUDICATIONS.md."
  )

  // § 1366(d)(1)(A) and § 50(c)(5): does a credit's reduction of stock basis come before the losses?
  datatype CreditReading = NotInTheLimit | Line8cBeforeLosses

  const ACTIVE_CREDIT_RULE: RuleChoice<CreditReading> := RuleChoice(
    "50C-CREDIT-BEFORE-LOSSES",
    NotInTheLimit,
    Line8cBeforeLosses,
    IrsSourceIds.CFR_s1_1366_2__a_4_i,
    IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_i__b02,
    "The regulation takes into account only increases under § 1367(a)(1) and decreases under § 1367(a)(2)(A), (D) and (E). The reduction for a credit is under § 50(c)(5). Form 7203 puts it on line 8c, ahead of the losses, and under an election on line 13, after them. The regulation is followed: when the losses or a loan need the basis that the credit takes, this module puts the credit on line 13. OPEN for a tax professional: read as strictly, the same word would leave out this year's contributions, which the form counts."
  )

  // § 1366(d)(1)(B): is the debt basis for the loss limit taken before or after nondeductible expenses?
  datatype DebtLimitReading = AfterLine28 | BeforeAnyReduction

  const ACTIVE_DEBT_LIMIT_RULE: RuleChoice<DebtLimitReading> := RuleChoice(
    "1366-D1B-NONDEDUCTIBLES",
    AfterLine28,
    BeforeAnyReduction,
    IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_ii_2__b01,
    IrsSourceIds.USC_s1366__d_1,
    "Form 7203 subtracts line 28, the nondeductible expenses above stock basis, before it limits the losses to line 29. The statute finds the debt basis without regard to any adjustment under § 1367(b)(2) for the year, and 26 CFR § 1.1366-2(a)(4)(ii) says the same of § 1367(b)(2)(A). The form is followed: the IRS, a state tax authority and a university tax school publish its order. Links are in CONFLICT_ADJUDICATIONS.md. OPEN for a tax professional."
  )

  // § 1366(d)(1)(B): does basis that this year's income puts back into a loan count for the loss limit?
  datatype RestoredBasisReading = WithoutRestoredBasis | WithRestoredBasis

  const ACTIVE_RESTORED_BASIS_RULE: RuleChoice<RestoredBasisReading> := RuleChoice(
    "1366-D1B-RESTORATION",
    WithoutRestoredBasis,
    WithRestoredBasis,
    IrsSourceIds.USC_s1366__d_1,
    IrsSourceIds.CFR_s1_1366_2__a_4_ii,
    "The statute leaves out any adjustment under paragraph (2) of § 1367(b), so the restoration of (2)(B) too. The regulation leaves out only (2)(A), the reduction. The statute is followed. The readings differ only when shares that were sold took stock basis that the losses need."
  )

  // 26 CFR § 1.1367-1(g): what the election takes off the loans, and when.
  datatype ElectionReading = LossesFirst | WholeElectionAmountFirst

  const ACTIVE_ELECTION_RULE: RuleChoice<ElectionReading> := RuleChoice(
    "1366-G-LINE28-1",
    LossesFirst,
    WholeElectionAmountFirst,
    IrsSourceIds.CFR_s1_1367_1__g,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_28__b01,
    "The election decreases basis by losses before nondeductible expenses, and carries over what is in excess of the basis in stock and indebtedness. The line 28 instructions enter the whole election amount of line 13, up to line 27, before line 30 takes the losses: stock basis would be used and the same expense would reduce the loans again. The regulation is followed."
  )

  // § 1367(b)(2): do amounts of other sections (credits, § 50(c); inclusions, § 961) move debt basis?
  datatype OtherSectionsReading = OnlyItemsOf1367a | EveryLineOfPartI

  const ACTIVE_OTHER_SECTIONS_RULE: RuleChoice<OtherSectionsReading> := RuleChoice(
    "1367-B2-OTHER-SECTIONS",
    OnlyItemsOf1367a,
    EveryLineOfPartI,
    IrsSourceIds.USC_s1367__b_2,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_4__b01,
    "The statute reduces debt basis by the items of § 1367(a)(2)(B) to (E) and restores it by the net increase of § 1367(a)(1) over (a)(2). 26 CFR § 1.1367-2(b)(1) and (c)(1) say the same. The instructions figure the net increase and line 28 from whole lines of Part I. Those lines also hold credit reductions and recaptures (§ 50(c)), inclusions of a foreign corporation (§ 961) and the basis of shares sold, which are not items of § 1367(a). The election too moves only the items of (a)(2)(D) and (E). The statute is followed."
  )

  // Shares sold in the year: can a loss of the shares that are left use the basis of the shares sold?
  datatype SoldSharesReading = BasisLeavesAtTheSale | BasisLeavesAfterTheLosses

  const ACTIVE_SOLD_SHARES_RULE: RuleChoice<SoldSharesReading> := RuleChoice(
    "1367-D1-SOLD-SHARES",
    BasisLeavesAtTheSale,
    BasisLeavesAfterTheLosses,
    IrsSourceIds.CFR_s1_1367_1__d_1,
    IrsSourceIds.CORPUS_irs_7203_inst_2025__line_13__b01,
    "The regulation makes the adjustments to shares that are disposed of effective immediately before the disposition, and the seller uses that basis against the price. Form 7203 takes the basis of the shares sold off on line 13, after line 11 has allowed the losses. The regulation is followed, as in the engine's decision 7203-2."
  )

  // § 704(d)(3)(A): do charitable gifts and foreign taxes share a partner's basis with the losses?
  datatype GiftsAndTaxesReading = CountAgainstBasis | OnlyLossesCount

  const ACTIVE_GIFTS_AND_TAXES_RULE: RuleChoice<GiftsAndTaxesReading> := RuleChoice(
    "704D3-GIFTS-AND-TAXES",
    CountAgainstBasis,
    OnlyLossesCount,
    IrsSourceIds.USC_s704__d,
    IrsSourceIds.CFR_s1_704_1__d_2,
    "§ 704(d)(3)(A) takes into account the amounts of § 702(a)(4), charitable contributions, and (6), foreign taxes. The regulation is older than that paragraph: its list of the items that share the limit has neither. The statute is followed, as the partner's worksheet does on lines 15d and 15j."
  )

  // § 704(d)(2): when is a partner's disallowed loss allowed in a later year?
  datatype CarriedLossReading = WhenThereIsBasis | OnlyWhenRepaid

  const ACTIVE_CARRIED_LOSS_RULE: RuleChoice<CarriedLossReading> := RuleChoice(
    "704D2-REPAID",
    WhenThereIsBasis,
    OnlyWhenRepaid,
    IrsSourceIds.CFR_s1_704_1__d_1,
    IrsSourceIds.USC_s704__d,
    "The statute allows the excess of an earlier year at the end of the year in which such excess is repaid to the partnership. The regulation allows it to the extent that the partner's basis exceeds zero at the end of any later year, and its examples 1 and 2 allow it from a share of income and from a share of new debt. The regulation is followed."
  )

  // § 704(d)(1): do oil and gas depletion and a credit's reduction lower a partner's basis before the losses?
  datatype PartnerDecreasesReading = EveryDecreaseOfBasis | OnlySection705a2

  const ACTIVE_PARTNER_DECREASES_RULE: RuleChoice<PartnerDecreasesReading> := RuleChoice(
    "704D1-DEPLETION-AND-CREDITS",
    EveryDecreaseOfBasis,
    OnlySection705a2,
    IrsSourceIds.USC_s704__d,
    IrsSourceIds.CFR_s1_704_1__d_2,
    "§ 704(d)(1) limits a loss to the adjusted basis of the interest at the end of the year. § 705(a)(3) lowers that basis by oil and gas depletion, and § 50(c)(5)(A) by a credit. The regulation lists only the decreases of § 705(a)(2) before the losses. The statute is followed. The partner's worksheet takes depletion first too, on line 13."
  )

  // §§ 731(a)(1) and 732(a)(2): does money that is no part of a property distribution come off basis before
  // the property or after it?
  datatype LaterMoneyReading = InOrderOfTime | MoneyOfTheYearFirst

  const ACTIVE_LATER_MONEY_RULE: RuleChoice<LaterMoneyReading> := RuleChoice(
    "731-LATER-MONEY",
    InOrderOfTime,
    MoneyOfTheYearFirst,
    IrsSourceIds.CFR_s1_731_1__a_1_ii,
    IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_8c__b01,
    "§ 732(a)(2) takes only the money of the same transaction off the basis before property, and § 731(a)(1) tests each payment of money against the basis immediately before it. The regulation puts advances and drawings on the last day of the year, so they come after property of an earlier day. The worksheet has one line for the money of the year, 8a, and gives property the remaining basis on line 8c. Its instructions say that a distribution can need the basis at its own point in time. The order of time is followed. OPEN for a tax professional: when the property is itself an advance, both are on the last day, and no text says whether they are one transaction. The facts state it (moneyWithIt)."
  )

  // The readings in force. The clauses take them as an argument, so that a theorem can compare two.
  datatype Readings = Readings(
    stockLimit: StockLimitReading,
    credit: CreditReading,
    debtLimit: DebtLimitReading,
    restoredBasis: RestoredBasisReading,
    election: ElectionReading,
    otherSections: OtherSectionsReading,
    soldShares: SoldSharesReading,
    giftsAndTaxes: GiftsAndTaxesReading,
    carriedLoss: CarriedLossReading,
    partnerDecreases: PartnerDecreasesReading,
    laterMoney: LaterMoneyReading
  )

  const CHOSEN: Readings := Readings(
    ACTIVE_STOCK_LIMIT_RULE.chosen,
    ACTIVE_CREDIT_RULE.chosen,
    ACTIVE_DEBT_LIMIT_RULE.chosen,
    ACTIVE_RESTORED_BASIS_RULE.chosen,
    ACTIVE_ELECTION_RULE.chosen,
    ACTIVE_OTHER_SECTIONS_RULE.chosen,
    ACTIVE_SOLD_SHARES_RULE.chosen,
    ACTIVE_GIFTS_AND_TAXES_RULE.chosen,
    ACTIVE_CARRIED_LOSS_RULE.chosen,
    ACTIVE_PARTNER_DECREASES_RULE.chosen,
    ACTIVE_LATER_MONEY_RULE.chosen
  )

  function RecordOf<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, when: string): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_1366_704d_PassThroughBasis", kind, chosen, rejected,
      rule.chosenSource, rule.rejectedSource, when, rule.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [
      RecordOf(ACTIVE_STOCK_LIMIT_RULE, "full_conflict",
        "AfterNondeductibles (26 CFR § 1.1366-2(a)(4)(i))", "BeforeNondeductibles (the words of § 1366(d)(1)(A))",
        "Nondeductible expenses, no election, and losses above the stock basis that is left"),
      RecordOf(ACTIVE_CREDIT_RULE, "partial_conflict",
        "NotInTheLimit (26 CFR § 1.1366-2(a)(4)(i))", "Line8cBeforeLosses (Form 7203 lines 8c to 10)",
        "A credit that reduces stock basis, no election, and losses above the stock basis that is left"),
      RecordOf(ACTIVE_DEBT_LIMIT_RULE, "full_conflict",
        "AfterLine28 (Form 7203 line 29)", "BeforeAnyReduction (the words of § 1366(d)(1)(B))",
        "Nondeductible expenses above stock basis, a loan with basis, and losses above what line 29 leaves"),
      RecordOf(ACTIVE_RESTORED_BASIS_RULE, "partial_conflict",
        "WithoutRestoredBasis (§ 1366(d)(1)(B))", "WithRestoredBasis (26 CFR § 1.1366-2(a)(4)(ii))",
        "A net increase in a year when shares that were sold took stock basis that the losses need"),
      RecordOf(ACTIVE_ELECTION_RULE, "choice",
        "LossesFirst (26 CFR § 1.1367-1(g))", "WholeElectionAmountFirst (line 28 instructions)",
        "An election under § 1.1367-1(g), nondeductible expenses, and a loan with basis"),
      RecordOf(ACTIVE_OTHER_SECTIONS_RULE, "partial_conflict",
        "OnlyItemsOf1367a (§ 1367(b)(2))", "EveryLineOfPartI (instructions for lines 23 and 28)",
        "A loan, and an amount on line 3i (foreign corporation), 3l, 3m, 8c or 13"),
      RecordOf(ACTIVE_SOLD_SHARES_RULE, "partial_conflict",
        "BasisLeavesAtTheSale (26 CFR § 1.1367-1(d)(1))", "BasisLeavesAfterTheLosses (line 13)",
        "Part of the stock is sold in the year, and the losses are above the basis of the shares that are left"),
      RecordOf(ACTIVE_GIFTS_AND_TAXES_RULE, "full_conflict",
        "CountAgainstBasis (§ 704(d)(3)(A))", "OnlyLossesCount (26 CFR § 1.704-1(d)(2))",
        "A partner's share of gifts or foreign taxes, and losses above the basis that is left"),
      RecordOf(ACTIVE_CARRIED_LOSS_RULE, "full_conflict",
        "WhenThereIsBasis (26 CFR § 1.704-1(d)(1))", "OnlyWhenRepaid (the words of § 704(d)(2))",
        "A partner's loss carried from an earlier year, and basis that rises by anything but a contribution"),
      RecordOf(ACTIVE_PARTNER_DECREASES_RULE, "partial_conflict",
        "EveryDecreaseOfBasis (§§ 704(d)(1), 705(a)(3) and 50(c)(5)(A))", "OnlySection705a2 (26 CFR § 1.704-1(d)(2))",
        "A partner's oil and gas depletion or a credit's reduction, and losses above the basis that is left"),
      RecordOf(ACTIVE_LATER_MONEY_RULE, "partial_conflict",
        "InOrderOfTime (§ 731(a)(1) and 26 CFR § 1.731-1(a)(1)(ii))", "MoneyOfTheYearFirst (the order of worksheet lines 8a and 8c)",
        "Property and, in another transaction, money or a smaller share of liabilities, together above the partner's basis")
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot: S corporation
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.1367-2(a)(2): advances with no written instrument are one open account.
  datatype LoanKind = FormalNote | OpenAccount

  datatype Loan = Loan(
    kind: LoanKind,
    balanceAtStart: Dollars,       // Line 16
    advanced: Dollars,             // New loans of the year, before any netting
    repaid: Dollars,               // Principal repaid in the year, before any netting
    basisAtStart: Dollars          // Line 21
  )

  // One loss or deduction of Part III (lines 35 to 46) or of the partner's worksheet (15a to 15p).
  // One entry for each K-1 box, and one for each loss carried in: the limit is shared item by item
  // (26 CFR § 1.1366-2(a)(5)), and a line of the form adds the items next to each other.
  datatype LossLine = LossLine(
    line: string,                  // The number of the line on the form
    thisYear: Dollars,             // The Schedule K-1 amount of the year
    carriedIn: Dollars,            // Not allowed in earlier years
    appreciation: Dollars,         // Part of thisYear: value over adjusted basis of property given to charity.
                                   // The K-1 states it (box 12 statement). The engine takes no such fact.
    giftOrForeignTax: bool         // § 702(a)(4) or (6). Read for a partner only
  )

  // One line of increases: 3a to 3m of Form 7203, or 4a to 4l of the partner's worksheet.
  datatype IncreaseLine = IncreaseLine(
    line: string,
    item: Dollars,                 // Income or excess depletion: §§ 1367(a)(1) and 705(a)(1)
    ofOtherSections: Dollars       // § 961 inclusions on 3i, § 50(c)(2) recapture on 3l, and line 3m
  )

  // Part of the stock was sold or redeemed. A day of the year is counted from 1, the day of the sale included.
  datatype Sale = NoSale | Sale(
    basisAtStart: Dollars,         // The part of line 1 that is the basis of the shares sold
    distributions: Dollars,        // Paid on those shares
    sharesAtStart: int, sharesAtEnd: int, dayOfSale: int, daysInYear: int
  )

  datatype StockAtYearEnd = Held | GivenToSpouse | Gone

  datatype Facts = Facts(
    // Part I
    stockBasisAtStart: Dollars,        // Line 1
    contributed: Dollars,              // Line 2
    increases: seq<IncreaseLine>,      // Lines 3a to 3m
    distributions: Dollars,            // Line 6: box 16 code D, which holds no dividend
    nondeductible: Dollars,            // Line 8a, § 1367(a)(2)(D)
    oilGasDepletion: Dollars,          // Line 8b, § 1367(a)(2)(E)
    creditReduction: Dollars,          // Line 8c, § 50(c)(1) and (5)
    otherDecreases: Dollars,           // Line 13, as the shareholder states it
    electsLossesFirst: bool,           // Item E: an election under 26 CFR § 1.1367-1(g)
    nondeductibleCarriedIn: Dollars,   // Under that election, last year's excess
    // Part II
    loans: seq<Loan>,
    // Part III, one entry for each item, in the order of the form
    losses: seq<LossLine>,
    sale: Sale,
    stockAtYearEnd: StockAtYearEnd
  )

  predicate ValidLoan(l: Loan) {
    && 0 <= l.basisAtStart <= l.balanceAtStart
    && 0 <= l.advanced
    && 0 <= l.repaid <= l.balanceAtStart + l.advanced
    // An old open account above the limit is a note this year, so new advances are another debt
    // (26 CFR § 1.1367-2(a)(2)(ii)). With a repayment the facts must state them as two loans.
    && (l.kind == OpenAccount && l.balanceAtStart > OPEN_ACCOUNT_LIMIT_a2.value ==> l.advanced == 0 || l.repaid == 0)
  }

  predicate ValidLosses(lines: seq<LossLine>) {
    forall i :: 0 <= i < |lines| ==> 0 <= lines[i].appreciation <= lines[i].thisYear && 0 <= lines[i].carriedIn
  }

  predicate ValidIncreases(lines: seq<IncreaseLine>) {
    forall i :: 0 <= i < |lines| ==> lines[i].item >= 0 && lines[i].ofOtherSections >= 0
  }

  predicate ValidSale(s: Sale, stockBasisAtStart: Dollars, distributions: Dollars) {
    match s
    case NoSale => true
    case Sale(basis, paid, before, after, day, days) =>
      0 <= basis <= stockBasisAtStart && 0 <= paid <= distributions && 0 <= after < before && 0 < day <= days
  }

  predicate ValidFacts(f: Facts) {
    && f.stockBasisAtStart >= 0 && f.contributed >= 0 && f.distributions >= 0 && f.nondeductible >= 0
    && f.oilGasDepletion >= 0 && f.creditReduction >= 0 && f.otherDecreases >= 0
    && f.nondeductibleCarriedIn >= 0
    && ValidIncreases(f.increases) && ValidSale(f.sale, f.stockBasisAtStart, f.distributions)
    && (f.electsLossesFirst || f.nondeductibleCarriedIn == 0)
    && (forall i :: 0 <= i < |f.loans| ==> ValidLoan(f.loans[i]))
    && ValidLosses(f.losses)
  }

  // Part I. A line that the form skips, or leaves blank, is 0 here.
  datatype PartI = PartI(
    line1: Dollars, line2: Dollars, line4: Dollars, line5: Dollars, line6: Dollars, line7: Dollars,
    line8a: Dollars, line8b: Dollars, line8c: Dollars, line9: Dollars, line10: Dollars,
    line11: Dollars, line12: Dollars, line13: Dollars, line14: Dollars, line15: Dollars
  )

  // One column of Part II: a loan in columns (a) to (c), or the total in column (d).
  datatype Column = Column(
    line16: Dollars, line17: Dollars, line18: Dollars, line19: Dollars, line20: Dollars,
    line21: Dollars, line22: Dollars, line23: Dollars, line24: Dollars, line26: Dollars,
    line27: Dollars, line28: Dollars, line29: Dollars, line30: Dollars, line31: Dollars,
    line32: Dollars, line33: Dollars, line34: Dollars
  )

  // Line 25, "Divide line 24 by line 18", as the return writes it: 0.6250 is digits 6250, scale 10000.
  datatype Ratio = NoRatio | Ratio(digits: int, scale: int)

  // One line of Part III, columns (a) to (e).
  datatype LossRow = LossRow(
    currentYear: Dollars, carriedIn: Dollars, fromStock: Dollars, fromDebt: Dollars, carriedOut: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line3: seq<Dollars>,                 // Lines 3a to 3m, in the order of the facts
    partI: PartI,
    loans: seq<Column>,
    allLoans: Column,                    // Column (d)
    ratios: seq<Ratio>,                  // Line 25 of each loan
    partIII: seq<LossRow>,               // One row for each printed line
    line47: LossRow,
    distributionGain: Dollars,           // Line 6 above line 5: Form 8949, § 1368(b)(2)
    nondeductibleCarriedOut: Dollars     // To next year's line 13. No line of the form prints it
  )

  // ---------------------------------------------------------------------------
  // Shares in proportion
  // ---------------------------------------------------------------------------

  function Zeros(n: nat): seq<Dollars> {
    seq(n, _ => 0)
  }

  function ProrateFrom(amount: Dollars, whole: Dollars, parts: seq<Dollars>, before: Dollars): seq<Dollars>
    requires whole > 0
    ensures |ProrateFrom(amount, whole, parts, before)| == |parts|
  {
    if |parts| == 0 then []
    else
      var share := RoundRatio(amount * (before + parts[0]), whole) - RoundRatio(amount * before, whole);
      [share] + ProrateFrom(amount, whole, parts[1..], before + parts[0])
  }

  // The amount, shared among the parts "in the same proportion that" each part "bears to" their sum.
  function Prorate(amount: Dollars, parts: seq<Dollars>): seq<Dollars>
    ensures |Prorate(amount, parts)| == |parts|
  {
    if SumSeq(parts) <= 0 then Zeros(|parts|) else ProrateFrom(amount, SumSeq(parts), parts, 0)
  }

  function Minus(xs: seq<Dollars>, ys: seq<Dollars>): seq<Dollars>
    requires |xs| == |ys|
    ensures |Minus(xs, ys)| == |xs|
  {
    seq(|xs|, i requires 0 <= i < |xs| => xs[i] - ys[i])
  }

  function Plus(xs: seq<Dollars>, ys: seq<Dollars>): seq<Dollars>
    requires |xs| == |ys|
    ensures |Plus(xs, ys)| == |xs|
  {
    seq(|xs|, i requires 0 <= i < |xs| => xs[i] + ys[i])
  }

  // ---------------------------------------------------------------------------
  // 1. The losses and deductions that the limit reaches
  // ---------------------------------------------------------------------------

  // § 1367(a)(2), last sentence: the decrease for a gift of property is "the shareholder's pro rata share
  // of the adjusted basis of such property". § 1366(d)(4): the limit "shall not apply to the extent of
  // the excess" of the gift over that basis. Rev. Rul. 2008-16 works an example, which the sweep runs.
  function Clause_1366d4_ThisYearLimited(l: LossLine): Dollars {
    l.thisYear - l.appreciation
  }

  // § 1366(d)(2)(A): a loss disallowed before "shall be treated as incurred by the corporation in the
  // succeeding taxable year with respect to that shareholder".
  function Clause_1366d2A_LimitedAmount(l: LossLine): Dollars {
    Clause_1366d4_ThisYearLimited(l) + l.carriedIn
  }

  function LimitedAmounts(lines: seq<LossLine>): seq<Dollars>
    ensures |LimitedAmounts(lines)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| => Clause_1366d2A_LimitedAmount(lines[i]))
  }

  // § 1366(d)(1): "the aggregate amount of losses and deductions".
  function Clause_1366d1_AggregateLosses(f: Facts): Dollars {
    SumSeq(LimitedAmounts(f.losses))
  }

  // ---------------------------------------------------------------------------
  // 2. Stock basis: §§ 1367(a) and 1368(b)
  // ---------------------------------------------------------------------------

  function Items(lines: seq<IncreaseLine>): seq<Dollars>
    ensures |Items(lines)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| => lines[i].item)
  }

  function IncreaseLines(lines: seq<IncreaseLine>): seq<Dollars>
    ensures |IncreaseLines(lines)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| => lines[i].item + lines[i].ofOtherSections)
  }

  // § 1367(a)(1)(A) to (C): income, and the excess of depletion over the basis of the property.
  function Clause_1367a1_Increases(f: Facts): Dollars {
    SumSeq(Items(f.increases))
  }

  function Line4(f: Facts): Dollars {
    SumSeq(IncreaseLines(f.increases))
  }

  // § 1368(d): the basis for a distribution is "determined with regard to the adjustments provided in
  // paragraph (1) of section 1367(a) for the taxable year".
  function Clause_1368d_BasisBeforeDistributions(f: Facts): Dollars {
    f.stockBasisAtStart + f.contributed + Line4(f)
  }

  // § 1368(b)(2): "If the amount of the distribution exceeds the adjusted basis of the stock, such excess
  // shall be treated as gain from the sale or exchange of property."
  function Clause_1368b2_DistributionGain(f: Facts): Dollars {
    Pos(f.distributions - Clause_1368d_BasisBeforeDistributions(f))
  }

  // § 1367(a)(2)(A), "but not below zero"; 26 CFR § 1.1367-1(f)(2): right after the increases.
  function Clause_1367a2A_BasisAfterDistributions(f: Facts): Dollars {
    Pos(Clause_1368d_BasisBeforeDistributions(f) - f.distributions)
  }

  // § 1367(a)(2)(D) and (E). Under the election, 26 CFR § 1.1367-1(g) treats last year's excess as an
  // amount of this year.
  function Clause_1367a2DE_Nondeductibles(f: Facts): Dollars {
    f.nondeductible + f.oilGasDepletion + f.nondeductibleCarriedIn
  }

  // § 1366(d)(1)(A): "the adjusted basis of the shareholder's stock". `sold` is the basis that shares sold
  // in the year took with them (26 CFR § 1.1367-1(d)(1)).
  function Clause_1366d1A_StockLimit(f: Facts, r: Readings, sold: Dollars): Dollars {
    var nondeductibles :=
      if r.stockLimit == AfterNondeductibles && !f.electsLossesFirst then Clause_1367a2DE_Nondeductibles(f) else 0;
    var credits := if r.credit == Line8cBeforeLosses && !f.electsLossesFirst then f.creditReduction else 0;
    var gone := if r.soldShares == BasisLeavesAtTheSale then sold else 0;
    Pos(Clause_1367a2A_BasisAfterDistributions(f) - nondeductibles - credits - gone)
  }

  // Lines 8a to 8c: "Leave lines 8a, 8b, and 8c blank if you made an election under Regulations section
  // 1.1367-1(g)."
  function OnLine8(f: Facts, amount: Dollars): Dollars {
    if f.electsLossesFirst || Clause_1367a2A_BasisAfterDistributions(f) == 0 then 0 else amount
  }

  // Line 8c, or 0 when the credit goes on line 13.
  function Line9(f: Facts, line8c: Dollars): Dollars {
    OnLine8(f, f.nondeductible) + OnLine8(f, f.oilGasDepletion) + line8c
  }

  function Line10(f: Facts, line8c: Dollars): Dollars {
    Pos(Clause_1367a2A_BasisAfterDistributions(f) - Line9(f, line8c))
  }

  // § 50(c)(5) and 26 CFR § 1.1366-2(a)(4)(i): the credit does not lower the limit for the losses. The form
  // prints it on line 8c, and line 11 "can't exceed the amount on line 10". So line 8c holds it as long as
  // line 10 still covers the losses and the basis that goes to the loans. When it does not, the credit comes
  // after them, on line 13, where the form puts it under an election for the same reason.
  function Clause_50c5_OnLine8c(f: Facts, r: Readings, taken: Dollars): Dollars {
    var line8c := OnLine8(f, f.creditReduction);
    if r.credit == Line8cBeforeLosses || taken <= Line10(f, line8c) then line8c else 0
  }

  // § 1366(d)(1): the losses allowed from stock basis.
  function LossesFromStock(f: Facts, r: Readings, sold: Dollars): Dollars {
    Min(Clause_1366d1_AggregateLosses(f), Clause_1366d1A_StockLimit(f, r, sold))
  }

  function Clause_1366d1_AllowedFromStock(f: Facts, r: Readings): Dollars {
    LossesFromStock(f, r, BasisOfSharesSold(f, r))
  }

  // Lines 12 and 13: "If the result is zero or less, enter -0-, skip lines 11 through 14".
  function AfterLine10(line10: Dollars, amount: Dollars): Dollars {
    if line10 == 0 then 0 else amount
  }

  // § 1367(a)(2): "decreased for any period (but not below zero)".
  function Clause_1367a2_StockBasisAtEnd(line10: Dollars, line14: Dollars): Dollars {
    Pos(line10 - line14)
  }

  // Part I. `restored` is the net increase that goes to the loans, line 12; `sold` is on line 13.
  function PartIOf(f: Facts, r: Readings, sold: Dollars, restored: Dollars): PartI {
    var line11 := LossesFromStock(f, r, sold);
    var line8c := Clause_50c5_OnLine8c(f, r, line11 + restored);
    var line10 := Line10(f, line8c);
    var line12 := AfterLine10(line10, restored);
    var elected := if f.electsLossesFirst then Clause_1367a2DE_Nondeductibles(f) else 0;
    var line13 := AfterLine10(line10, f.otherDecreases + sold + elected + f.creditReduction - line8c);
    PartI(
      f.stockBasisAtStart, f.contributed, Line4(f), Clause_1368d_BasisBeforeDistributions(f), f.distributions,
      Clause_1367a2A_BasisAfterDistributions(f), OnLine8(f, f.nondeductible), OnLine8(f, f.oilGasDepletion),
      line8c, Line9(f, line8c), line10, line11, line12, line13, line11 + line12 + line13,
      Clause_1367a2_StockBasisAtEnd(line10, line11 + line12 + line13)
    )
  }

  // --- Shares sold in the year: the first of two Forms 7203 ---

  // § 1377(a)(1): "an equal portion of such item to each day", divided "pro rata among the shares outstanding
  // on such day". 26 CFR § 1.1377-1(a)(2)(ii): the seller holds the shares on the day of the sale.
  function Clause_1377a1_PartOfSharesSold(s: Sale, amount: Dollars): Dollars {
    match s
    case NoSale => 0
    case Sale(_, _, before, after, day, days) =>
      var all := before * day + after * (days - day);
      if all <= 0 then 0 else RoundRatio(amount * (before - after) * day, all)
  }

  // The shares sold, as the first form sees them. Loans, contributions and amounts of earlier years stay with
  // the shareholder, on the form of the year end.
  function SharesSold(f: Facts): Facts {
    f.(
      stockBasisAtStart := if f.sale == NoSale then 0 else f.sale.basisAtStart,
      contributed := 0,
      increases := seq(|f.increases|, i requires 0 <= i < |f.increases| => IncreaseLine(
        f.increases[i].line,
        Clause_1377a1_PartOfSharesSold(f.sale, f.increases[i].item),
        Clause_1377a1_PartOfSharesSold(f.sale, f.increases[i].ofOtherSections))),
      distributions := if f.sale == NoSale then 0 else f.sale.distributions,
      nondeductible := Clause_1377a1_PartOfSharesSold(f.sale, f.nondeductible),
      oilGasDepletion := Clause_1377a1_PartOfSharesSold(f.sale, f.oilGasDepletion),
      creditReduction := Clause_1377a1_PartOfSharesSold(f.sale, f.creditReduction),
      otherDecreases := Clause_1377a1_PartOfSharesSold(f.sale, f.otherDecreases),
      nondeductibleCarriedIn := 0,
      losses := seq(|f.losses|, i requires 0 <= i < |f.losses| => f.losses[i].(
        thisYear := Clause_1377a1_PartOfSharesSold(f.sale, f.losses[i].thisYear),
        carriedIn := 0,
        appreciation := Clause_1377a1_PartOfSharesSold(f.sale, f.losses[i].appreciation))),
      loans := [],
      sale := NoSale
    )
  }

  // The basis of the shares sold, when `restored` of the year's net increase goes to the loans. 26 CFR
  // § 1.1367-2(c)(1): a reduction of debt basis "must be restored before any net increase is applied to
  // restore the basis of a shareholder's stock", so the shares sold bear their part of it on line 12. No text
  // says how the shares divide it. This takes the part that § 1377(a) gives them of each item.
  function SoldBasis(f: Facts, r: Readings, restored: Dollars): Dollars {
    if f.sale == NoSale then 0
    else PartIOf(SharesSold(f), r, 0, Clause_1377a1_PartOfSharesSold(f.sale, restored)).line15
  }

  function BasisOfSharesSold(f: Facts, r: Readings): Dollars {
    SoldBasis(f, r, SumSeq(Restored(f, r)))
  }

  // ---------------------------------------------------------------------------
  // 3. Each loan: § 1367(b)(2) and 26 CFR § 1.1367-2
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.1367-2(d)(2)(i): advances and repayments on open account debt "are netted at the close of
  // the S corporation's taxable year". (a)(2)(ii): an account above $25,000 at the close of a year is
  // treated as a written note "for any subsequent taxable year", so it is not netted.
  function Clause_Reg1367_2d2_Netted(l: Loan): Loan {
    if l.kind == OpenAccount && l.balanceAtStart <= OPEN_ACCOUNT_LIMIT_a2.value
    then l.(advanced := Pos(l.advanced - l.repaid), repaid := Pos(l.repaid - l.advanced))
    else l
  }

  function Netted(loans: seq<Loan>): seq<Loan>
    ensures |Netted(loans)| == |loans|
  {
    seq(|loans|, i requires 0 <= i < |loans| => Clause_Reg1367_2d2_Netted(loans[i]))
  }

  // § 1367(b)(2)(B), "any net increase (after the application of paragraphs (1) and (2) of subsection
  // (a))"; 26 CFR § 1.1367-2(c)(1): the items of (a)(1) less the items of (a)(2), distributions included.
  function Clause_1367b2B_NetIncrease(f: Facts, r: Readings): Dollars {
    var items := Clause_1367a1_Increases(f) - f.distributions - Clause_1367a2DE_Nondeductibles(f) - Clause_1366d1_AggregateLosses(f);
    match r.otherSections
    case OnlyItemsOf1367a => Pos(items)
    case EveryLineOfPartI => Pos(items + Line4(f) - Clause_1367a1_Increases(f) - f.creditReduction - f.otherDecreases - SoldBasis(f, r, 0))
  }

  // 26 CFR § 1.1367-2(c)(1): how much the basis of a loan is reduced, and may be restored.
  function Clause_Reg1367_2c1_Reduced(l: Loan): Dollars {
    Pos(l.balanceAtStart - l.basisAtStart)
  }

  // The reductions of the loans that are repaid this year, or of those that are not.
  function Reductions(loans: seq<Loan>, repaidThisYear: bool): seq<Dollars>
    ensures |Reductions(loans, repaidThisYear)| == |loans|
  {
    seq(|loans|, i requires 0 <= i < |loans| =>
      if (loans[i].repaid > 0) == repaidThisYear then Clause_Reg1367_2c1_Reduced(loans[i]) else 0)
  }

  // 26 CFR § 1.1367-2(c)(2): the net increase goes "first to restore the reduction of basis in any
  // indebtedness repaid (in whole or in part) in that taxable year", and the rest to each other loan "in
  // proportion to the amount that the basis of each outstanding indebtedness has been reduced". The text
  // does not say how two loans repaid in one year share it. This takes the same proportion.
  function Clause_Reg1367_2c2_Restored(loans: seq<Loan>, netIncrease: Dollars): seq<Dollars>
    ensures |Clause_Reg1367_2c2_Restored(loans, netIncrease)| == |loans|
  {
    var repaid := Reductions(loans, true);
    var others := Reductions(loans, false);
    var first := Min(netIncrease, SumSeq(repaid));
    Plus(Prorate(first, repaid), Prorate(Min(netIncrease - first, SumSeq(others)), others))
  }

  // 26 CFR § 1.1367-2(d)(1): a repayment of a loan whose basis is not completely restored is a
  // recognition event. Rev. Rul. 64-162: each repayment returns basis in the ratio of basis to balance.
  // The part of the repayment that is not gain:
  function Clause_Reg1367_2d1_NontaxableRepayment(l: Loan, restored: Dollars): Dollars {
    if l.repaid <= 0 || l.balanceAtStart + l.advanced <= 0 then 0
    else RoundRatio(l.repaid * (l.basisAtStart + l.advanced + restored), l.balanceAtStart + l.advanced)
  }

  // Line 27: the basis of a loan after its repayment, before any reduction.
  function BasisAfterRepayment(l: Loan, restored: Dollars): Dollars {
    l.basisAtStart + l.advanced + restored - Clause_Reg1367_2d1_NontaxableRepayment(l, restored)
  }

  function BasesAfterRepayment(loans: seq<Loan>, restored: seq<Dollars>): seq<Dollars>
    requires |restored| == |loans|
    ensures |BasesAfterRepayment(loans, restored)| == |loans|
  {
    seq(|loans|, i requires 0 <= i < |loans| => BasisAfterRepayment(loans[i], restored[i]))
  }

  function Restored(f: Facts, r: Readings): seq<Dollars>
    ensures |Restored(f, r)| == |f.loans|
  {
    Clause_Reg1367_2c2_Restored(Netted(f.loans), Clause_1367b2B_NetIncrease(f, r))
  }

  function Line27(f: Facts, r: Readings): seq<Dollars>
    ensures |Line27(f, r)| == |f.loans|
  {
    BasesAfterRepayment(Netted(f.loans), Restored(f, r))
  }

  // § 1367(b)(2)(A): the amounts of (D) and (E) that "exceed the amount which reduces the shareholder's
  // basis to zero". Under the election they come last, after the losses and all other decreases.
  function Clause_1367b2A_NondeductiblesAboveStock(f: Facts, r: Readings): Dollars {
    var others := if r.otherSections == EveryLineOfPartI then f.creditReduction else 0;
    if !f.electsLossesFirst then
      Pos(Clause_1367a2DE_Nondeductibles(f) + others - Clause_1367a2A_BasisAfterDistributions(f))
    else
      var stockLeft := Pos(
        Clause_1367a2A_BasisAfterDistributions(f) - Clause_1366d1_AllowedFromStock(f, r) - SumSeq(Restored(f, r))
        - f.otherDecreases - BasisOfSharesSold(f, r));
      Pos(Clause_1367a2DE_Nondeductibles(f) + others - stockLeft)
  }

  // 26 CFR § 1.1367-1(f)(3) and (g): what comes off the loans ahead of the losses.
  function Clause_Reg1367_1g_BeforeLosses(f: Facts, r: Readings): Dollars {
    var wanted :=
      if !f.electsLossesFirst then Clause_1367b2A_NondeductiblesAboveStock(f, r)
      else match r.election
        case LossesFirst => 0
        case WholeElectionAmountFirst => Clause_1367a2DE_Nondeductibles(f) + f.creditReduction;
    Min(wanted, SumSeq(Line27(f, r)))
  }

  // § 1366(d)(1)(B): "the shareholder's adjusted basis of any indebtedness of the S corporation to the
  // shareholder (determined without regard to any adjustment under paragraph (2) of section 1367(b) for
  // the taxable year)". New loans count; a loan that was repaid does not (26 CFR § 1.1367-2(b)(1)).
  function Clause_1366d1B_DebtLimit(f: Facts, r: Readings): Dollars {
    var restored := match r.restoredBasis
      case WithoutRestoredBasis => Zeros(|f.loans|)
      case WithRestoredBasis => Restored(f, r);
    var taken := match r.debtLimit
      case BeforeAnyReduction => 0
      case AfterLine28 => Clause_Reg1367_1g_BeforeLosses(f, r);
    Pos(SumSeq(BasesAfterRepayment(Netted(f.loans), restored)) - taken)
  }

  // § 1366(d)(1): the losses allowed from the loans, after the stock.
  function Clause_1366d1_AllowedFromDebt(f: Facts, r: Readings): Dollars {
    Min(Clause_1366d1_AggregateLosses(f) - Clause_1366d1_AllowedFromStock(f, r), Clause_1366d1B_DebtLimit(f, r))
  }

  // Line 28 in total. Under the election it takes only what the losses leave.
  function NondeductiblesFromDebt(f: Facts, r: Readings): Dollars {
    if f.electsLossesFirst && r.election == LossesFirst
    then Min(Clause_1367b2A_NondeductiblesAboveStock(f, r), Pos(SumSeq(Line27(f, r)) - Clause_1366d1_AllowedFromDebt(f, r)))
    else Clause_Reg1367_1g_BeforeLosses(f, r)
  }

  // 26 CFR § 1.1367-1(g): under the election, the amount "in excess of the shareholder's basis in stock
  // and indebtedness" is an amount of the next year. With no election it is lost.
  function Clause_Reg1367_1g_CarriedOut(f: Facts, r: Readings): Dollars {
    if f.electsLossesFirst
    then Pos(Clause_1367b2A_NondeductiblesAboveStock(f, r) - NondeductiblesFromDebt(f, r))
    else 0
  }

  // 26 CFR § 1.1367-2(b)(3): "the reduction in basis is applied to each indebtedness in the same
  // proportion that the basis of each indebtedness bears to the aggregate bases". Lines 28 and 30.
  function Clause_Reg1367_2b3_Reductions(f: Facts, r: Readings): (seq<Dollars>, seq<Dollars>)
    ensures |Clause_Reg1367_2b3_Reductions(f, r).0| == |f.loans|
    ensures |Clause_Reg1367_2b3_Reductions(f, r).1| == |f.loans|
  {
    var bases := Line27(f, r);
    var nondeductibles := NondeductiblesFromDebt(f, r);
    var losses := Clause_1366d1_AllowedFromDebt(f, r);
    if f.electsLossesFirst && r.election == LossesFirst then
      var line30 := Prorate(losses, bases);
      (Prorate(nondeductibles, Minus(bases, line30)), line30)
    else
      var line28 := Prorate(nondeductibles, bases);
      var left := Minus(bases, line28);
      (line28, Prorate(losses, if losses <= SumSeq(left) then left else bases))
  }

  // § 1367(b)(2)(A): "applied to reduce (but not below zero) the shareholder's basis in any
  // indebtedness". When the reductions reach the whole basis, no loan keeps any.
  function Clause_1367b2A_DebtBasisAtEnd(f: Facts, r: Readings, line29: Dollars, line30: Dollars): Dollars {
    if NondeductiblesFromDebt(f, r) + Clause_1366d1_AllowedFromDebt(f, r) >= SumSeq(Line27(f, r)) then 0
    else Pos(line29 - line30)
  }

  // ---------------------------------------------------------------------------
  // 4. Form 7203
  // ---------------------------------------------------------------------------

  function ExpectedPartI(f: Facts, r: Readings): PartI {
    PartIOf(f, r, BasisOfSharesSold(f, r), SumSeq(Restored(f, r)))
  }

  function ExpectedColumns(f: Facts, r: Readings): seq<Column>
    ensures |ExpectedColumns(f, r)| == |f.loans|
  {
    var loans := Netted(f.loans);
    var restored := Restored(f, r);
    var reductions := Clause_Reg1367_2b3_Reductions(f, r);
    seq(|f.loans|, i requires 0 <= i < |f.loans| =>
      var l := loans[i];
      var nontaxable := Clause_Reg1367_2d1_NontaxableRepayment(l, restored[i]);
      var line27 := BasisAfterRepayment(l, restored[i]);
      var line29 := Pos(line27 - reductions.0[i]);
      Column(
        l.balanceAtStart, l.advanced, l.balanceAtStart + l.advanced, l.repaid,
        l.balanceAtStart + l.advanced - l.repaid,
        l.basisAtStart, l.advanced, restored[i], l.basisAtStart + l.advanced + restored[i], nontaxable,
        line27, reductions.0[i], line29, reductions.1[i],
        Clause_1367b2A_DebtBasisAtEnd(f, r, line29, reductions.1[i]),
        l.repaid, nontaxable, l.repaid - nontaxable
      ))
  }

  function Added(x: Column, y: Column): Column {
    Column(
      x.line16 + y.line16, x.line17 + y.line17, x.line18 + y.line18, x.line19 + y.line19, x.line20 + y.line20,
      x.line21 + y.line21, x.line22 + y.line22, x.line23 + y.line23, x.line24 + y.line24, x.line26 + y.line26,
      x.line27 + y.line27, x.line28 + y.line28, x.line29 + y.line29, x.line30 + y.line30, x.line31 + y.line31,
      x.line32 + y.line32, x.line33 + y.line33, x.line34 + y.line34
    )
  }

  function TotalColumn(columns: seq<Column>): Column {
    if |columns| == 0 then Column(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0)
    else Added(columns[0], TotalColumn(columns[1..]))
  }

  // 26 CFR § 1.1366-2(a)(5): "the same ratio to the amount of the limitation as the loss or deduction
  // bears to the total". Columns (c) and (d) of Part III.
  function Clause_Reg1366_2a5_Shares(f: Facts, r: Readings): (seq<Dollars>, seq<Dollars>)
    ensures |Clause_Reg1366_2a5_Shares(f, r).0| == |f.losses|
    ensures |Clause_Reg1366_2a5_Shares(f, r).1| == |f.losses|
  {
    var amounts := LimitedAmounts(f.losses);
    var fromStock := Prorate(Clause_1366d1_AllowedFromStock(f, r), amounts);
    (fromStock, Prorate(Clause_1366d1_AllowedFromDebt(f, r), Minus(amounts, fromStock)))
  }

  // § 1366(d)(2): what is disallowed carries to next year, also to a spouse who received the stock ((B)).
  // 26 CFR § 1.1366-2(a)(6)(i): after any other transfer of all the stock it "is permanently disallowed".
  function Clause_1366d2_CarriedOut(f: Facts, disallowed: Dollars): Dollars {
    match f.stockAtYearEnd
    case Held => disallowed
    case GivenToSpouse => disallowed
    case Gone => 0
  }

  function ExpectedPartIII(f: Facts, r: Readings): seq<LossRow>
    ensures |ExpectedPartIII(f, r)| == |f.losses|
  {
    var shares := Clause_Reg1366_2a5_Shares(f, r);
    seq(|f.losses|, i requires 0 <= i < |f.losses| =>
      LossRow(
        Clause_1366d4_ThisYearLimited(f.losses[i]), f.losses[i].carriedIn, shares.0[i], shares.1[i],
        Clause_1366d2_CarriedOut(f, Clause_1366d2A_LimitedAmount(f.losses[i]) - shares.0[i] - shares.1[i])
      ))
  }

  function AddedRow(x: LossRow, y: LossRow): LossRow {
    LossRow(
      x.currentYear + y.currentYear, x.carriedIn + y.carriedIn, x.fromStock + y.fromStock,
      x.fromDebt + y.fromDebt, x.carriedOut + y.carriedOut
    )
  }

  function TotalRow(rows: seq<LossRow>): LossRow {
    if |rows| == 0 then LossRow(0, 0, 0, 0, 0) else AddedRow(rows[0], TotalRow(rows[1..]))
  }

  function LineNames(losses: seq<LossLine>): seq<string>
    ensures |LineNames(losses)| == |losses|
  {
    seq(|losses|, i requires 0 <= i < |losses| => losses[i].line)
  }

  // The items on one printed line, added: line 38 holds short-term and long-term losses.
  function Printed(names: seq<string>, rows: seq<LossRow>): (seq<string>, seq<LossRow>)
    requires |names| == |rows|
    ensures |Printed(names, rows).0| == |Printed(names, rows).1|
    decreases |rows|
  {
    if |rows| <= 1 then (names, rows)
    else if names[0] == names[1] then Printed(names[1..], [AddedRow(rows[0], rows[1])] + rows[1..][1..])
    else
      var rest := Printed(names[1..], rows[1..]);
      ([names[0]] + rest.0, [rows[0]] + rest.1)
  }

  // Part III columns (a) and (c) of the first of two forms. The form of the year end carries every loss.
  function RowsOfSharesSold(f: Facts, r: Readings): seq<LossRow>
    ensures |RowsOfSharesSold(f, r)| == |f.losses|
  {
    var sold := SharesSold(f);
    var fromStock := Prorate(LossesFromStock(sold, r, 0), LimitedAmounts(sold.losses));
    seq(|f.losses|, i requires 0 <= i < |f.losses| =>
      LossRow(Clause_1366d4_ThisYearLimited(sold.losses[i]), 0, fromStock[i], 0, 0))
  }

  // What the shareholder deducts of each item: the allowed part, and the part that § 1366(d)(4) frees.
  function Clause_1366d4_Deducted(l: LossLine, row: LossRow): Dollars {
    row.fromStock + row.fromDebt + l.appreciation
  }

  function ExpectedDeductions(f: Facts, r: Readings): seq<Dollars>
    ensures |ExpectedDeductions(f, r)| == |f.losses|
  {
    var rows := ExpectedPartIII(f, r);
    seq(|f.losses|, i requires 0 <= i < |f.losses| => Clause_1366d4_Deducted(f.losses[i], rows[i]))
  }

  // What each item carries to next year.
  function ExpectedCarryovers(f: Facts, r: Readings): seq<Dollars>
    ensures |ExpectedCarryovers(f, r)| == |f.losses|
  {
    var rows := ExpectedPartIII(f, r);
    seq(|f.losses|, i requires 0 <= i < |f.losses| => rows[i].carriedOut)
  }

  // ---------------------------------------------------------------------------
  // 5. A partner's basis: §§ 704(d) and 705
  // ---------------------------------------------------------------------------

  // The worksheet has five more lines. Line 4n, 15n, 15q (business interest, § 163(j)) and line 17 (its
  // carryover on a sale) are a gap of the engine. Lines 3d and 9b (liabilities assumed), 5 (gain on a
  // contribution) and 8b (§ 737) have no fact in the engine. OutOfScope lists them.

  // Property that the partnership distributed on one day. The facts list the days in order. The money is a
  // part of line 8a or of line 9a, or of both.
  datatype PropertyDistribution = PropertyDistribution(
    moneyBefore: Dollars,         // Paid after the day before and ahead of this one, and no advance of income
    moneyWithIt: Dollars,         // Of the same transaction. Both hold deemed money of § 752(b)
    basisToPartnership: Dollars,
    inLiquidation: bool           // It ends the partner's whole interest
  )

  datatype PartnerFacts = PartnerFacts(
    basisAtStart: Dollars,            // Line 1, the share of liabilities included
    contributed: Dollars,             // Line 2
    liabilitiesAtStart: Dollars,      // Line 3b: Schedule K-1 item K1
    liabilitiesAtEnd: Dollars,        // Line 3a
    increases: seq<IncreaseLine>,     // Lines 4a to 4l
    excessDepletion: Dollars,         // Line 6. The engine takes no such fact for a partner
    moneyDistributed: Dollars,        // Line 8a: box 19 code A
    properties: seq<PropertyDistribution>, // Line 8c: box 19 code C and the partnership's statement
    nondeductible: Dollars,           // Line 12: box 18 code C
    oilGasDepletion: Dollars,         // Line 13. The engine takes no such fact for a partner
    creditReduction: Dollars,         // § 50(c)(5)(A). No line, and the engine takes no such fact
    losses: seq<LossLine>             // Lines 15a to 15p, one entry for each item
  )

  // Nothing follows the distribution that ends the interest.
  predicate ValidProperties(ds: seq<PropertyDistribution>) {
    forall i :: 0 <= i < |ds| ==>
      && ds[i].moneyBefore >= 0 && ds[i].moneyWithIt >= 0 && ds[i].basisToPartnership >= 0
      && (ds[i].inLiquidation ==> i == |ds| - 1)
  }

  function MoneyStated(ds: seq<PropertyDistribution>): Dollars {
    if |ds| == 0 then 0 else ds[0].moneyBefore + ds[0].moneyWithIt + MoneyStated(ds[1..])
  }

  predicate ValidPartnerFacts(p: PartnerFacts) {
    && p.basisAtStart >= 0 && p.contributed >= 0 && p.liabilitiesAtStart >= 0 && p.liabilitiesAtEnd >= 0
    && ValidIncreases(p.increases) && p.excessDepletion >= 0 && p.moneyDistributed >= 0
    && ValidProperties(p.properties) && MoneyStated(p.properties) <= Clause_752b_MoneyOfTheYear(p)
    && p.nondeductible >= 0 && p.oilGasDepletion >= 0 && p.creditReduction >= 0
    && ValidLosses(p.losses)
  }

  // One item of line 15, columns A, B, D and E. The worksheet writes them below zero; here they are amounts.
  datatype PartnerRow = PartnerRow(currentYear: Dollars, carriedIn: Dollars, allowed: Dollars, carriedOut: Dollars)

  datatype PartnerSnapshot = PartnerSnapshot(
    line1: Dollars, line2: Dollars, line3a: Dollars, line3b: Dollars, line3e: Dollars,
    line4: seq<Dollars>, line4o: Dollars, line7: Dollars, line8a: Dollars, line8c: Dollars, line9a: Dollars,
    line10: Dollars, line11a: Dollars, line11b: Dollars, line12And13: Dollars, line14: Dollars,
    rows: seq<PartnerRow>, line16: Dollars, line18: Dollars
  )

  // § 752(a): an increase in the share of liabilities is "a contribution of money"; (b): a decrease is "a
  // distribution of money".
  function Clause_752_DeemedMoney(p: PartnerFacts): (Dollars, Dollars) {
    (Pos(p.liabilitiesAtEnd - p.liabilitiesAtStart), Pos(p.liabilitiesAtStart - p.liabilitiesAtEnd))
  }

  // § 705(a)(1): "increased by the sum of his distributive share for the taxable year and prior taxable
  // years" of income, exempt income and excess depletion.
  function Clause_705a1_BasisBeforeDecreases(p: PartnerFacts): Dollars {
    p.basisAtStart + p.contributed + Clause_752_DeemedMoney(p).0 + SumSeq(IncreaseLines(p.increases)) + p.excessDepletion
  }

  // Lines 8a and 9a. § 752(b): a smaller share of liabilities is "considered as a distribution of money".
  function Clause_752b_MoneyOfTheYear(p: PartnerFacts): Dollars {
    p.moneyDistributed + Clause_752_DeemedMoney(p).1
  }

  // One distribution, or the money and the property of one transaction.
  datatype Transaction = Transaction(money: Dollars, basisToPartnership: Dollars, inLiquidation: bool)

  // The distributions of the year, in the order in which they take basis. 26 CFR § 1.731-1(a)(1)(ii):
  // "advances or drawings of money ... shall be treated as current distributions made on the last day of the
  // partnership taxable year". Rev. Rul. 94-4 says the same of deemed money, up to the partner's share of
  // income (as Rev. Rul. 2003-56 restates it). So money that the facts put with no property, and not ahead of one, comes last.
  function Clause_Reg731_1a1ii_InOrder(p: PartnerFacts, r: Readings): seq<Transaction> {
    var all := Clause_752b_MoneyOfTheYear(p);
    match r.laterMoney
    case InOrderOfTime => ByDay(p.properties, all - MoneyStated(p.properties))
    case MoneyOfTheYearFirst => [Transaction(all, 0, false)] + PropertyOnly(p.properties)
  }

  function ByDay(ds: seq<PropertyDistribution>, later: Dollars): seq<Transaction> {
    if |ds| == 0 then [Transaction(later, 0, false)]
    else if ds[0].inLiquidation then [Clause_Reg761_1d_Liquidation(ds[0], later)]
    else [Transaction(ds[0].moneyBefore, 0, false), Transaction(ds[0].moneyWithIt, ds[0].basisToPartnership, false)] + ByDay(ds[1..], later)
  }

  // § 761(d) and 26 CFR § 1.761-1(d): a liquidation can be "a series of distributions", and "the interest will
  // not be considered as liquidated until the final distribution has been made". So no money of the year comes
  // after it: a partner who is out has no share of income to draw on, and no share of liabilities.
  function Clause_Reg761_1d_Liquidation(d: PropertyDistribution, later: Dollars): Transaction {
    Transaction(d.moneyBefore + d.moneyWithIt + later, d.basisToPartnership, true)
  }

  function PropertyOnly(ds: seq<PropertyDistribution>): seq<Transaction> {
    seq(|ds|, i requires 0 <= i < |ds| => Transaction(0, ds[i].basisToPartnership, ds[i].inLiquidation))
  }

  // § 732(a): the partnership's basis in the property, which "shall not exceed the adjusted basis of such
  // partner's interest in the partnership reduced by any money distributed in the same transaction". (b): in
  // liquidation, all of that reduced basis.
  function Clause_732_PropertyBasis(basis: Dollars, t: Transaction): Dollars {
    var left := Pos(basis - t.money);
    if t.inLiquidation then left else Min(t.basisToPartnership, left)
  }

  // § 733: "reduced (but not below zero) by" the money and the basis of the property to the partner.
  function Clause_733_BasisLeft(basis: Dollars, t: Transaction): Dollars {
    Pos(basis - t.money - Clause_732_PropertyBasis(basis, t))
  }

  // Line 8c: what all the property takes.
  function PropertyBasisTaken(basis: Dollars, ts: seq<Transaction>): Dollars
    decreases |ts|
  {
    if |ts| == 0 then 0
    else Clause_732_PropertyBasis(basis, ts[0]) + PropertyBasisTaken(Clause_733_BasisLeft(basis, ts[0]), ts[1..])
  }

  // § 731(a)(1): gain only "to the extent that any money distributed exceeds the adjusted basis of such
  // partner's interest in the partnership immediately before the distribution".
  function Clause_731a1_Gain(basis: Dollars, ts: seq<Transaction>): Dollars
    decreases |ts|
  {
    if |ts| == 0 then 0
    else Pos(ts[0].money - basis) + Clause_731a1_Gain(Clause_733_BasisLeft(basis, ts[0]), ts[1..])
  }

  function Line8c(p: PartnerFacts, r: Readings): Dollars {
    PropertyBasisTaken(Clause_705a1_BasisBeforeDecreases(p), Clause_Reg731_1a1ii_InOrder(p, r))
  }

  function Line11b(p: PartnerFacts, r: Readings): Dollars {
    Clause_731a1_Gain(Clause_705a1_BasisBeforeDecreases(p), Clause_Reg731_1a1ii_InOrder(p, r))
  }

  // Line 10: money, and the basis of other property to the partner.
  function Clause_733_Distributions(p: PartnerFacts, r: Readings): Dollars {
    Clause_752b_MoneyOfTheYear(p) + Line8c(p, r)
  }

  // § 705(a)(2): "decreased (but not below zero) by distributions by the partnership as provided in
  // section 733".
  function Clause_705a2_BasisAfterDistributions(p: PartnerFacts, r: Readings): Dollars {
    Pos(Clause_705a1_BasisBeforeDecreases(p) - Clause_733_Distributions(p, r))
  }

  // § 705(a)(2)(B) and (a)(3): nondeductible expenses, and oil and gas depletion, "but not below zero".
  // The worksheet carries an excess to next year (column E). This module does not figure that carryover, and
  // the engine reports a gap for it.
  function Clause_705a_OtherDecreases(p: PartnerFacts, r: Readings): Dollars {
    var depletion := if r.partnerDecreases == EveryDecreaseOfBasis then p.oilGasDepletion else 0;
    Min(p.nondeductible + depletion, Clause_705a2_BasisAfterDistributions(p, r))
  }

  // § 50(c)(5)(A): the basis of "a partner's interest in a partnership ... shall be appropriately adjusted" for
  // a credit that reduced the basis of the partnership's property.
  function Clause_50c5A_CreditReduction(p: PartnerFacts, r: Readings): Dollars {
    if r.partnerDecreases == EveryDecreaseOfBasis then p.creditReduction else 0
  }

  // § 704(d)(1), "the adjusted basis of such partner's interest in the partnership at the end of the partnership
  // year"; 26 CFR § 1.704-1(d)(1): "before reduction by current year's losses".
  function Clause_704d1_BasisForLosses(p: PartnerFacts, r: Readings): Dollars {
    Pos(Clause_705a2_BasisAfterDistributions(p, r) - Clause_705a_OtherDecreases(p, r) - Clause_50c5A_CreditReduction(p, r))
  }

  // § 704(d)(3)(A): the amounts of § 702(a)(4) and (6) count. (B): not "to the extent of the partner's
  // distributive share of such excess" of value over adjusted basis.
  function Clause_704d3_Counts(l: LossLine, r: Readings): bool {
    r.giftsAndTaxes == CountAgainstBasis || !l.giftOrForeignTax
  }

  function Clause_704d3B_ThisYearLimited(l: LossLine): Dollars {
    l.thisYear - l.appreciation
  }

  function CountedAmounts(lines: seq<LossLine>, r: Readings): seq<Dollars>
    ensures |CountedAmounts(lines, r)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| =>
      if Clause_704d3_Counts(lines[i], r) then Clause_704d3B_ThisYearLimited(lines[i]) + lines[i].carriedIn else 0)
  }

  function CountedCarryovers(lines: seq<LossLine>, r: Readings): seq<Dollars>
    ensures |CountedCarryovers(lines, r)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| => if Clause_704d3_Counts(lines[i], r) then lines[i].carriedIn else 0)
  }

  // § 704(d)(2): how much of the losses of earlier years may be allowed at the end of this year.
  function Clause_704d2_CarriedLosses(p: PartnerFacts, r: Readings): Dollars {
    var carried := SumSeq(CountedCarryovers(p.losses, r));
    match r.carriedLoss
    case WhenThereIsBasis => carried
    case OnlyWhenRepaid => Min(carried, p.contributed)
  }

  // § 704(d)(1): allowed "only to the extent of the adjusted basis of such partner's interest in the
  // partnership at the end of the partnership year in which such loss occurred".
  function Clause_704d1_Allowed(p: PartnerFacts, r: Readings): Dollars {
    var thisYear := SumSeq(CountedAmounts(p.losses, r)) - SumSeq(CountedCarryovers(p.losses, r));
    Min(thisYear + Clause_704d2_CarriedLosses(p, r), Clause_704d1_BasisForLosses(p, r))
  }

  // 26 CFR § 1.704-1(d)(2): "the proportion that each loss bears to the total of all such losses", with the
  // losses "disallowed and carried forward from prior years".
  function ExpectedPartnerRows(p: PartnerFacts, r: Readings): seq<PartnerRow>
    ensures |ExpectedPartnerRows(p, r)| == |p.losses|
  {
    var shares := Prorate(Clause_704d1_Allowed(p, r), CountedAmounts(p.losses, r));
    seq(|p.losses|, i requires 0 <= i < |p.losses| =>
      var whole := Clause_704d3B_ThisYearLimited(p.losses[i]) + p.losses[i].carriedIn;
      var allowed := if Clause_704d3_Counts(p.losses[i], r) then shares[i] else whole;
      PartnerRow(Clause_704d3B_ThisYearLimited(p.losses[i]), p.losses[i].carriedIn, allowed, whole - allowed))
  }

  function AllowedInRows(rows: seq<PartnerRow>): Dollars {
    if |rows| == 0 then 0 else rows[0].allowed + AllowedInRows(rows[1..])
  }

  function ExpectedPartnerReturn(p: PartnerFacts, r: Readings): PartnerSnapshot {
    var rows := ExpectedPartnerRows(p, r);
    var line14 := Clause_704d1_BasisForLosses(p, r);
    PartnerSnapshot(
      p.basisAtStart, p.contributed, p.liabilitiesAtEnd, p.liabilitiesAtStart, Clause_752_DeemedMoney(p).0,
      IncreaseLines(p.increases), SumSeq(IncreaseLines(p.increases)), Clause_705a1_BasisBeforeDecreases(p),
      p.moneyDistributed, Line8c(p, r), Clause_752_DeemedMoney(p).1, Clause_733_Distributions(p, r),
      Clause_705a2_BasisAfterDistributions(p, r), Line11b(p, r), Clause_705a_OtherDecreases(p, r), line14,
      rows, AllowedInRows(rows), Clause_705a2A_BasisAtEnd(p, r, line14 - AllowedInRows(rows))
    )
  }

  // § 705(a)(2)(A) and (3): the losses allowed come off, and every other decrease that did not come first.
  function Clause_705a2A_BasisAtEnd(p: PartnerFacts, r: Readings, left: Dollars): Dollars {
    var later := if r.partnerDecreases == OnlySection705a2 then p.oilGasDepletion + p.creditReduction else 0;
    Pos(left - later)
  }

  // What the partner deducts of each item: the allowed part, and the appreciation of a gift of property.
  function ExpectedPartnerDeductions(p: PartnerFacts, r: Readings): seq<Dollars>
    ensures |ExpectedPartnerDeductions(p, r)| == |p.losses|
  {
    var rows := ExpectedPartnerRows(p, r);
    seq(|p.losses|, i requires 0 <= i < |p.losses| => rows[i].allowed + p.losses[i].appreciation)
  }

  function ExpectedPartnerCarryovers(p: PartnerFacts, r: Readings): seq<Dollars>
    ensures |ExpectedPartnerCarryovers(p, r)| == |p.losses|
  {
    var rows := ExpectedPartnerRows(p, r);
    seq(|p.losses|, i requires 0 <= i < |p.losses| => rows[i].carriedOut)
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  // Line 25 is right when it is the exact ratio, rounded at the places that the return writes. No text
  // names the number of places, and line 26 is checked with the exact ratio.
  predicate RatioIsRight(ratio: Ratio, column: Column) {
    match ratio
    case NoRatio => column.line19 <= 0 || column.line18 <= 0
    case Ratio(digits, scale) =>
      column.line19 > 0 && column.line18 > 0 && scale > 0 && digits == RoundRatio(column.line24 * scale, column.line18)
  }

  predicate RatiosAreRight(ratios: seq<Ratio>, columns: seq<Column>) {
    |ratios| == |columns| && forall i :: 0 <= i < |ratios| ==> RatioIsRight(ratios[i], columns[i])
  }

  predicate ReturnObeys_IRC_1366(f: Facts, r: ReturnSnapshot) {
    var columns := ExpectedColumns(f, CHOSEN);
    var rows := ExpectedPartIII(f, CHOSEN);
    && r.line3 == IncreaseLines(f.increases)
    && r.partI == ExpectedPartI(f, CHOSEN)
    && r.loans == columns
    && r.allLoans == TotalColumn(columns)
    && RatiosAreRight(r.ratios, columns)
    && r.partIII == Printed(LineNames(f.losses), rows).1
    && r.line47 == TotalRow(rows)
    && r.distributionGain == Clause_1368b2_DistributionGain(f)
    && r.nondeductibleCarriedOut == Clause_Reg1367_1g_CarriedOut(f, CHOSEN)
  }

  function CheckField(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_1366_704d", clause, reason, expected, actual)]
  }

  function CheckPartI(e: PartI, a: PartI): seq<ClauseViolation>
    ensures |CheckPartI(e, a)| == 0 <==> e == a
  {
    CheckField("7203 line 1", "Stock basis at the start", e.line1, a.line1)
    + CheckField("7203 line 2", "Contributions and stock acquired", e.line2, a.line2)
    + CheckField("7203 line 4", "Increases, § 1367(a)(1)", e.line4, a.line4)
    + CheckField("7203 line 5", "Basis before distributions, § 1368(d)", e.line5, a.line5)
    + CheckField("7203 line 6", "Distributions, § 1367(a)(2)(A)", e.line6, a.line6)
    + CheckField("7203 line 7", "Basis after distributions, § 1367(a)(2)(A)", e.line7, a.line7)
    + CheckField("7203 line 8a", "Nondeductible expenses, § 1367(a)(2)(D)", e.line8a, a.line8a)
    + CheckField("7203 line 8b", "Oil and gas depletion, § 1367(a)(2)(E)", e.line8b, a.line8b)
    + CheckField("7203 line 8c", "Business credits, § 50(c)", e.line8c, a.line8c)
    + CheckField("7203 line 9", "Lines 8a to 8c", e.line9, a.line9)
    + CheckField("7203 line 10", "Stock basis before losses", e.line10, a.line10)
    + CheckField("7203 line 11", "Losses allowed from stock, § 1366(d)(1)(A)", e.line11, a.line11)
    + CheckField("7203 line 12", "Debt basis restored, § 1367(b)(2)(B)", e.line12, a.line12)
    + CheckField("7203 line 13", "Other decreases", e.line13, a.line13)
    + CheckField("7203 line 14", "Lines 11 to 13", e.line14, a.line14)
    + CheckField("7203 line 15", "Stock basis at the end, § 1367(a)(2)", e.line15, a.line15)
  }

  function CheckColumn(at: string, e: Column, a: Column): seq<ClauseViolation>
    ensures |CheckColumn(at, e, a)| == 0 <==> e == a
  {
    CheckField("7203 line 16 " + at, "Loan balance at the start", e.line16, a.line16)
    + CheckField("7203 line 17 " + at, "New loans, netted for an open account", e.line17, a.line17)
    + CheckField("7203 line 18 " + at, "Balance before repayment", e.line18, a.line18)
    + CheckField("7203 line 19 " + at, "Principal repaid, netted for an open account", e.line19, a.line19)
    + CheckField("7203 line 20 " + at, "Loan balance at the end", e.line20, a.line20)
    + CheckField("7203 line 21 " + at, "Debt basis at the start", e.line21, a.line21)
    + CheckField("7203 line 22 " + at, "New loans", e.line22, a.line22)
    + CheckField("7203 line 23 " + at, "Basis restored, 26 CFR § 1.1367-2(c)", e.line23, a.line23)
    + CheckField("7203 line 24 " + at, "Basis before repayment", e.line24, a.line24)
    + CheckField("7203 line 26 " + at, "Nontaxable repayment, 26 CFR § 1.1367-2(d)(1)", e.line26, a.line26)
    + CheckField("7203 line 27 " + at, "Basis after repayment", e.line27, a.line27)
    + CheckField("7203 line 28 " + at, "Nondeductible expenses above stock basis, § 1367(b)(2)(A)", e.line28, a.line28)
    + CheckField("7203 line 29 " + at, "Basis after line 28", e.line29, a.line29)
    + CheckField("7203 line 30 " + at, "Losses allowed from debt, § 1366(d)(1)(B)", e.line30, a.line30)
    + CheckField("7203 line 31 " + at, "Debt basis at the end, § 1367(b)(2)(A)", e.line31, a.line31)
    + CheckField("7203 line 32 " + at, "Repayment", e.line32, a.line32)
    + CheckField("7203 line 33 " + at, "Nontaxable repayment", e.line33, a.line33)
    + CheckField("7203 line 34 " + at, "Gain on the repayment, 26 CFR § 1.1367-2(d)(1)", e.line34, a.line34)
  }

  // The name of the column of loan i: (a), (b), (c), and "extra" for a loan on another copy of Part II.
  function ColumnName(i: nat): string {
    if i == 0 then "(a)" else if i == 1 then "(b)" else if i == 1 + 1 then "(c)" else "extra"
  }

  function CheckColumns(i: nat, e: seq<Column>, a: seq<Column>): seq<ClauseViolation>
    ensures |CheckColumns(i, e, a)| == 0 <==> e == a
    decreases |e|
  {
    if |e| != |a| then [ClauseViolation("IRC_1366_704d", "7203 Part II", "Number of loans, one column each", |e|, |a|)]
    else if |e| == 0 then []
    else
      assert e == [e[0]] + e[1..] && a == [a[0]] + a[1..];
      CheckColumn(ColumnName(i), e[0], a[0]) + CheckColumns(i + 1, e[1..], a[1..])
  }

  function CheckRatios(i: nat, ratios: seq<Ratio>, columns: seq<Column>): seq<ClauseViolation>
    ensures |CheckRatios(i, ratios, columns)| == 0 <==> RatiosAreRight(ratios, columns)
    decreases |ratios|
  {
    if |ratios| != |columns| then [ClauseViolation("IRC_1366_704d", "7203 line 25", "Number of ratios", |columns|, |ratios|)]
    else if |ratios| == 0 then []
    else
      assert ratios == [ratios[0]] + ratios[1..] && columns == [columns[0]] + columns[1..];
      assert RatiosAreRight(ratios, columns) <==> RatioIsRight(ratios[0], columns[0]) && RatiosAreRight(ratios[1..], columns[1..]);
      (if RatioIsRight(ratios[0], columns[0]) then []
       else [ClauseViolation("IRC_1366_704d", "7203 line 25 " + ColumnName(i), "Line 24 divided by line 18", 1, 0)])
      + CheckRatios(i + 1, ratios[1..], columns[1..])
  }

  function CheckRow(at: string, e: LossRow, a: LossRow): seq<ClauseViolation>
    ensures |CheckRow(at, e, a)| == 0 <==> e == a
  {
    CheckField("7203 " + at + " (a)", "Losses of the year, § 1367(a)(2)", e.currentYear, a.currentYear)
    + CheckField("7203 " + at + " (b)", "Losses of earlier years, § 1366(d)(2)", e.carriedIn, a.carriedIn)
    + CheckField("7203 " + at + " (c)", "Allowed from stock, 26 CFR § 1.1366-2(a)(5)", e.fromStock, a.fromStock)
    + CheckField("7203 " + at + " (d)", "Allowed from debt, 26 CFR § 1.1366-2(a)(5)", e.fromDebt, a.fromDebt)
    + CheckField("7203 " + at + " (e)", "Carried to next year, § 1366(d)(2)", e.carriedOut, a.carriedOut)
  }

  function CheckRows(names: seq<string>, e: seq<LossRow>, a: seq<LossRow>): seq<ClauseViolation>
    requires |names| == |e|
    ensures |CheckRows(names, e, a)| == 0 <==> e == a
  {
    if |e| != |a| then [ClauseViolation("IRC_1366_704d", "7203 Part III", "Number of lines with an amount", |e|, |a|)]
    else if |e| == 0 then []
    else
      assert e == [e[0]] + e[1..] && a == [a[0]] + a[1..];
      CheckRow("line " + names[0], e[0], a[0]) + CheckRows(names[1..], e[1..], a[1..])
  }

  // A list of amounts, each with the name of its line.
  function CheckAmounts(clause: string, reason: string, names: seq<string>, e: seq<Dollars>, a: seq<Dollars>): seq<ClauseViolation>
    requires |names| == |e|
    ensures |CheckAmounts(clause, reason, names, e, a)| == 0 <==> e == a
  {
    if |e| != |a| then [ClauseViolation("IRC_1366_704d", clause, "Number of amounts", |e|, |a|)]
    else if |e| == 0 then []
    else
      assert e == [e[0]] + e[1..] && a == [a[0]] + a[1..];
      CheckField(clause + " " + names[0], reason, e[0], a[0]) + CheckAmounts(clause, reason, names[1..], e[1..], a[1..])
  }

  function IncreaseNames(lines: seq<IncreaseLine>): seq<string>
    ensures |IncreaseNames(lines)| == |lines|
  {
    seq(|lines|, i requires 0 <= i < |lines| => lines[i].line)
  }

  // A check on facts that cannot be true says so, and does not pass.
  function InvalidFacts(): seq<ClauseViolation> {
    [ClauseViolation("IRC_1366_704d", "facts", "An amount is below 0, or two facts contradict each other", 0, 0)]
  }

  function Check_IRC_1366(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1366(f, r)| == 0 <==> ValidFacts(f) && ReturnObeys_IRC_1366(f, r)
  {
    if !ValidFacts(f) then InvalidFacts() else
    var columns := ExpectedColumns(f, CHOSEN);
    var rows := ExpectedPartIII(f, CHOSEN);
    var printed := Printed(LineNames(f.losses), rows);
    CheckAmounts("7203 line", "Increases, § 1367(a)(1)", IncreaseNames(f.increases), IncreaseLines(f.increases), r.line3)
    + CheckPartI(ExpectedPartI(f, CHOSEN), r.partI)
    + CheckColumns(0, columns, r.loans)
    + CheckColumn("(d)", TotalColumn(columns), r.allLoans)
    + CheckRatios(0, r.ratios, columns)
    + CheckRows(printed.0, printed.1, r.partIII)
    + CheckRow("line 47", TotalRow(rows), r.line47)
    + CheckField("1368(b)(2)", "Gain on distributions above stock basis", Clause_1368b2_DistributionGain(f), r.distributionGain)
    + CheckField("1.1367-1(g)", "Nondeductible expenses carried to next year", Clause_Reg1367_1g_CarriedOut(f, CHOSEN), r.nondeductibleCarriedOut)
  }

  // The first of two forms, for shares sold in the year: Part I, and the lines of Part III.
  function Check_IRC_1366_SharesSold(f: Facts, line3: seq<Dollars>, partI: PartI, partIII: seq<LossRow>): seq<ClauseViolation>
    requires f.sale != NoSale
    ensures |Check_IRC_1366_SharesSold(f, line3, partI, partIII)| == 0 <==>
      && ValidFacts(f)
      && line3 == IncreaseLines(SharesSold(f).increases)
      && partI == PartIOf(SharesSold(f), CHOSEN, 0, Clause_1377a1_PartOfSharesSold(f.sale, SumSeq(Restored(f, CHOSEN))))
      && partIII == Printed(LineNames(f.losses), RowsOfSharesSold(f, CHOSEN)).1
  {
    if !ValidFacts(f) then InvalidFacts() else
    var sold := SharesSold(f);
    var printed := Printed(LineNames(f.losses), RowsOfSharesSold(f, CHOSEN));
    CheckAmounts("7203 line", "Increases, § 1367(a)(1)", IncreaseNames(sold.increases), IncreaseLines(sold.increases), line3)
    + CheckPartI(PartIOf(sold, CHOSEN, 0, Clause_1377a1_PartOfSharesSold(f.sale, SumSeq(Restored(f, CHOSEN)))), partI)
    + CheckRows(printed.0, printed.1, partIII)
  }

  // What leaves the basis limit, item by item: the amounts for the other limits and the return, and the
  // amounts carried to next year.
  function Check_IRC_1366_Items(f: Facts, deducted: seq<Dollars>, carried: seq<Dollars>): seq<ClauseViolation>
    ensures |Check_IRC_1366_Items(f, deducted, carried)| == 0 <==>
      ValidFacts(f) && deducted == ExpectedDeductions(f, CHOSEN) && carried == ExpectedCarryovers(f, CHOSEN)
  {
    if !ValidFacts(f) then InvalidFacts() else
    CheckAmounts("1366(d) allowed", "Deducted this year", LineNames(f.losses), ExpectedDeductions(f, CHOSEN), deducted)
    + CheckAmounts("1366(d) carried", "Carried to next year", LineNames(f.losses), ExpectedCarryovers(f, CHOSEN), carried)
  }

  predicate ReturnObeys_IRC_704d(p: PartnerFacts, r: PartnerSnapshot) {
    r == ExpectedPartnerReturn(p, CHOSEN)
  }

  function CheckPartnerRows(lines: seq<LossLine>, e: seq<PartnerRow>, a: seq<PartnerRow>): seq<ClauseViolation>
    requires |lines| == |e|
    ensures |CheckPartnerRows(lines, e, a)| == 0 <==> e == a
  {
    if |e| != |a| then [ClauseViolation("IRC_1366_704d", "worksheet line 15", "Number of lines with an amount", |e|, |a|)]
    else if |e| == 0 then []
    else
      assert e == [e[0]] + e[1..] && a == [a[0]] + a[1..];
      CheckField("worksheet line " + lines[0].line + " A", "Losses of the year, § 704(d)(3)", e[0].currentYear, a[0].currentYear)
      + CheckField("worksheet line " + lines[0].line + " B", "Losses of earlier years, § 704(d)(2)", e[0].carriedIn, a[0].carriedIn)
      + CheckField("worksheet line " + lines[0].line + " D", "Allowed, § 704(d)(1)", e[0].allowed, a[0].allowed)
      + CheckField("worksheet line " + lines[0].line + " E", "Carried to next year, § 704(d)(2)", e[0].carriedOut, a[0].carriedOut)
      + CheckPartnerRows(lines[1..], e[1..], a[1..])
  }

  function Check_IRC_704d(p: PartnerFacts, r: PartnerSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_704d(p, r)| == 0 <==> ValidPartnerFacts(p) && ReturnObeys_IRC_704d(p, r)
  {
    if !ValidPartnerFacts(p) then InvalidFacts() else
    var e := ExpectedPartnerReturn(p, CHOSEN);
    CheckField("worksheet line 1", "Basis at the start", e.line1, r.line1)
    + CheckField("worksheet line 2", "Contributions", e.line2, r.line2)
    + CheckField("worksheet line 3a", "Share of liabilities at the end", e.line3a, r.line3a)
    + CheckField("worksheet line 3b", "Share of liabilities at the start", e.line3b, r.line3b)
    + CheckField("worksheet line 3e", "Increase in liabilities, § 752(a)", e.line3e, r.line3e)
    + CheckAmounts("worksheet line", "Increases, § 705(a)(1)", IncreaseNames(p.increases), e.line4, r.line4)
    + CheckField("worksheet line 4o", "Lines 4a to 4n", e.line4o, r.line4o)
    + CheckField("worksheet line 7", "Basis before decreases, § 705(a)(1)", e.line7, r.line7)
    + CheckField("worksheet line 8a", "Money, § 733(1)", e.line8a, r.line8a)
    + CheckField("worksheet line 8c", "Basis of property received, § 732", e.line8c, r.line8c)
    + CheckField("worksheet line 9a", "Decrease in liabilities, § 752(b)", e.line9a, r.line9a)
    + CheckField("worksheet line 10", "Distributions, §§ 733 and 752(b)", e.line10, r.line10)
    + CheckField("worksheet line 11a", "Basis after distributions, § 705(a)(2)", e.line11a, r.line11a)
    + CheckField("worksheet line 11b", "Gain, § 731(a)(1)", e.line11b, r.line11b)
    + CheckField("worksheet lines 12 and 13", "Nondeductible expenses and depletion, § 705(a)(2)(B) and (3)", e.line12And13, r.line12And13)
    + CheckField("worksheet line 14", "Basis for the losses, § 704(d)(1)", e.line14, r.line14)
    + CheckPartnerRows(p.losses, e.rows, r.rows)
    + CheckField("worksheet line 16", "Losses allowed, § 704(d)(1)", e.line16, r.line16)
    + CheckField("worksheet line 18", "Basis at the end, § 705(a)(2)(A)", e.line18, r.line18)
  }

  function Check_IRC_704d_Items(p: PartnerFacts, deducted: seq<Dollars>, carried: seq<Dollars>): seq<ClauseViolation>
    ensures |Check_IRC_704d_Items(p, deducted, carried)| == 0 <==>
      ValidPartnerFacts(p) && deducted == ExpectedPartnerDeductions(p, CHOSEN) && carried == ExpectedPartnerCarryovers(p, CHOSEN)
  {
    if !ValidPartnerFacts(p) then InvalidFacts() else
    CheckAmounts("704(d) allowed", "Deducted this year", LineNames(p.losses), ExpectedPartnerDeductions(p, CHOSEN), deducted)
    + CheckAmounts("704(d) carried", "Carried to next year", LineNames(p.losses), ExpectedPartnerCarryovers(p, CHOSEN), carried)
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1366d4_ThisYearLimited", [
        IrsSourceIds.USC_s1366__d_4, IrsSourceIds.USC_s1367__a_2, IrsSourceIds.CORPUS_irs_1120sk1_inst_2025__box_12_other_deductions__b02
      ]),
      ClauseCitation("Clause_1366d2A_LimitedAmount", [IrsSourceIds.USC_s1366__d_2, IrsSourceIds.CFR_s1_1366_2__a_3]),
      ClauseCitation("Clause_1366d1_AggregateLosses", [
        IrsSourceIds.USC_s1366__a, IrsSourceIds.USC_s1366__d_1, IrsSourceIds.CFR_s1_1366_2__a_1, IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_1367a1_Increases", [
        IrsSourceIds.USC_s1367__a_1, IrsSourceIds.CFR_s1_1367_1__b, IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_i__b01
      ]),
      ClauseCitation("Clause_1368d_BasisBeforeDistributions", [IrsSourceIds.USC_s1368__d, IrsSourceIds.CFR_s1_1367_1__f]),
      ClauseCitation("Clause_1368b2_DistributionGain", [IrsSourceIds.USC_s1368__b, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_6__b01]),
      ClauseCitation("Clause_1367a2A_BasisAfterDistributions", [
        IrsSourceIds.USC_s1367__a_2, IrsSourceIds.USC_s1368__a, IrsSourceIds.USC_s1368__b, IrsSourceIds.CFR_s1_1367_1__f
      ]),
      ClauseCitation("Clause_1367a2DE_Nondeductibles", [
        IrsSourceIds.USC_s1367__a_2, IrsSourceIds.CFR_s1_1367_1__f, IrsSourceIds.CFR_s1_1367_1__g
      ]),
      ClauseCitation("Clause_1366d1A_StockLimit", [
        IrsSourceIds.USC_s1366__d_1, IrsSourceIds.CFR_s1_1366_2__a_4_i, IrsSourceIds.CFR_s1_1367_1__d_1,
        IrsSourceIds.CORPUS_irs_7203_inst_2025__line_8c__b01
      ]),
      ClauseCitation("Clause_1366d1_AllowedFromStock", [
        IrsSourceIds.USC_s1366__d_1, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_11__b01, IrsSourceIds.CORPUS_irs_7203_inst_2025__part_iii__b02
      ]),
      ClauseCitation("Clause_Reg1367_2d2_Netted", [
        IrsSourceIds.CFR_s1_1367_2__a_2, IrsSourceIds.CFR_s1_1367_2__d_2_i, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_17__b01, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_19__b02
      ]),
      ClauseCitation("Clause_1367b2B_NetIncrease", [
        IrsSourceIds.USC_s1367__b_2, IrsSourceIds.CFR_s1_1367_2__c_1, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_4__b01
      ]),
      ClauseCitation("Clause_Reg1367_2c1_Reduced", [IrsSourceIds.CFR_s1_1367_2__c_1_p2, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_23__b01]),
      ClauseCitation("Clause_Reg1367_2c2_Restored", [IrsSourceIds.USC_s1367__b_2, IrsSourceIds.CFR_s1_1367_2__c_2, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_4__b01]),
      ClauseCitation("Clause_Reg1367_2d1_NontaxableRepayment", [
        IrsSourceIds.CFR_s1_1367_2__d_1, IrsSourceIds.CFR_s1_1367_2__d_1_p2, IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_ii_2__b01
      ]),
      ClauseCitation("Clause_1367b2A_NondeductiblesAboveStock", [
        IrsSourceIds.USC_s1367__b_2, IrsSourceIds.CFR_s1_1367_2__b_1, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_28__b01
      ]),
      ClauseCitation("Clause_Reg1367_1g_BeforeLosses", [IrsSourceIds.CFR_s1_1367_1__f, IrsSourceIds.CFR_s1_1367_1__g, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_28__b01]),
      ClauseCitation("Clause_1366d1B_DebtLimit", [
        IrsSourceIds.USC_s1366__d_1, IrsSourceIds.CFR_s1_1366_2__a_2_i, IrsSourceIds.CFR_s1_1366_2__a_4_ii, IrsSourceIds.CFR_s1_1367_2__b_1
      ]),
      ClauseCitation("Clause_1366d1_AllowedFromDebt", [IrsSourceIds.USC_s1366__d_1, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_30__b01]),
      ClauseCitation("Clause_Reg1367_1g_CarriedOut", [IrsSourceIds.CFR_s1_1367_1__g, IrsSourceIds.CORPUS_irs_7203_inst_2025__basis_limitations__b03]),
      ClauseCitation("Clause_Reg1367_2b3_Reductions", [IrsSourceIds.CFR_s1_1367_2__b_3, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_30__b01]),
      ClauseCitation("Clause_1367b2A_DebtBasisAtEnd", [IrsSourceIds.USC_s1367__b_2, IrsSourceIds.CFR_s1_1367_2__b_1]),
      ClauseCitation("Clause_1367a2_StockBasisAtEnd", [IrsSourceIds.USC_s1367__a_2, IrsSourceIds.CFR_s1_1367_1__c_1]),
      ClauseCitation("Clause_Reg1366_2a5_Shares", [IrsSourceIds.CFR_s1_1366_2__a_5, IrsSourceIds.CORPUS_irs_7203_inst_2025__part_iii__b01]),
      ClauseCitation("Clause_1366d2_CarriedOut", [
        IrsSourceIds.USC_s1366__d_2, IrsSourceIds.CFR_s1_1366_2__a_6_i, IrsSourceIds.CFR_s1_1366_2__a_6_ii, IrsSourceIds.CORPUS_irs_7203_inst_2025__part_iii__b03
      ]),
      ClauseCitation("Clause_1366d4_Deducted", [IrsSourceIds.USC_s1366__d_4]),
      ClauseCitation("Clause_752_DeemedMoney", [IrsSourceIds.USC_s752__a, IrsSourceIds.USC_s752__b]),
      ClauseCitation("Clause_705a1_BasisBeforeDecreases", [
        IrsSourceIds.USC_s705__a, IrsSourceIds.USC_s705__a_1, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_7__b01
      ]),
      ClauseCitation("Clause_50c5_OnLine8c", [
        IrsSourceIds.USC_s50__c_5, IrsSourceIds.CFR_s1_1366_2__a_4_i, IrsSourceIds.CORPUS_irs_7203_face_2025__face_part_i__b02,
        IrsSourceIds.CORPUS_irs_7203_inst_2025__line_11__b01, IrsSourceIds.CORPUS_irs_7203_inst_2025__line_13__b01
      ]),
      ClauseCitation("Clause_752b_MoneyOfTheYear", [IrsSourceIds.USC_s752__b, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_8a__b01]),
      ClauseCitation("Clause_Reg731_1a1ii_InOrder", [
        IrsSourceIds.CFR_s1_731_1__a_1_i, IrsSourceIds.CFR_s1_731_1__a_1_ii,
        IrsSourceIds.CORPUS_irs_1065k1_inst_2025__partnership_basis_worksheet_specific__b01
      ]),
      ClauseCitation("Clause_Reg761_1d_Liquidation", [IrsSourceIds.CFR_s1_761_1__d, IrsSourceIds.USC_s732__b]),
      ClauseCitation("Clause_733_BasisLeft", [IrsSourceIds.USC_s733__text, IrsSourceIds.USC_s733__1, IrsSourceIds.USC_s733__2]),
      ClauseCitation("Clause_733_Distributions", [IrsSourceIds.USC_s733__text, IrsSourceIds.USC_s733__1, IrsSourceIds.USC_s733__2]),
      ClauseCitation("Clause_705a2_BasisAfterDistributions", [IrsSourceIds.USC_s705__a_2]),
      ClauseCitation("Clause_731a1_Gain", [
        IrsSourceIds.USC_s731__a, IrsSourceIds.CFR_s1_731_1__a_1_i, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_11b__b01
      ]),
      ClauseCitation("Clause_705a_OtherDecreases", [
        IrsSourceIds.USC_s705__a_2, IrsSourceIds.USC_s705__a_3, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_12_4__b01
      ]),
      ClauseCitation("Clause_704d1_BasisForLosses", [IrsSourceIds.USC_s704__d, IrsSourceIds.CFR_s1_704_1__d_1, IrsSourceIds.CFR_s1_704_1__d_2]),
      ClauseCitation("Clause_50c5A_CreditReduction", [IrsSourceIds.USC_s50__c_5]),
      ClauseCitation("Clause_732_PropertyBasis", [
        IrsSourceIds.USC_s732__a, IrsSourceIds.USC_s732__b, IrsSourceIds.CFR_s1_732_1__a, IrsSourceIds.CFR_s1_732_1__b,
        IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_8c__b01
      ]),
      ClauseCitation("Clause_705a2A_BasisAtEnd", [IrsSourceIds.USC_s705__a_2, IrsSourceIds.USC_s705__a_3, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_18__b01]),
      ClauseCitation("Clause_1377a1_PartOfSharesSold", [IrsSourceIds.USC_s1377__a_1, IrsSourceIds.CFR_s1_1377_1__a_1, IrsSourceIds.CFR_s1_1377_1__a_2_ii]),
      ClauseCitation("Clause_704d3_Counts", [
        IrsSourceIds.USC_s704__d, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__use_the_worksheet_for_adjusting_the_basis_of_a__b01
      ]),
      ClauseCitation("Clause_704d3B_ThisYearLimited", [IrsSourceIds.USC_s704__d]),
      ClauseCitation("Clause_704d2_CarriedLosses", [IrsSourceIds.USC_s704__d, IrsSourceIds.CFR_s1_704_1__d_1]),
      ClauseCitation("Clause_704d1_Allowed", [
        IrsSourceIds.USC_s704__d, IrsSourceIds.CFR_s1_704_1__d_1, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_14__b03
      ])
    ]
  }

  function ForOneReason(blockIds: seq<string>, reason: string): seq<OutOfScopeBlock> {
    if |blockIds| == 0 then [] else [OutOfScopeBlock(blockIds[0], reason)] + ForOneReason(blockIds[1..], reason)
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1366_704d_PassThroughBasis",
      coveredSections := [
        IrsSourceIds.SEC_USC_s1366, IrsSourceIds.SEC_USC_s1367, IrsSourceIds.SEC_USC_s1368,
        IrsSourceIds.SEC_USC_s704, IrsSourceIds.SEC_USC_s705
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScope()
    )
  }

  // Three kinds of reason. "Not a rule for the owner's return"; "A stated fact" (the engine takes it as an
  // input); "Not covered" (it can change a dollar, and this module does not check it).
  function OutOfScope(): seq<OutOfScopeBlock> {
    ForOneReason([
      IrsSourceIds.USC_s1366__f, IrsSourceIds.USC_s1368__c, IrsSourceIds.USC_s1368__e, IrsSourceIds.USC_s1368__e_1_A,
      IrsSourceIds.USC_s1368__e_1_B, IrsSourceIds.USC_s1368__e_1_C, IrsSourceIds.USC_s1368__e_2, IrsSourceIds.USC_s1368__e_3
    ], "Not a rule for the owner's return: the corporation applies it, and Schedule K-1 and Form 1099-DIV report the result.")
    + ForOneReason([
      IrsSourceIds.USC_s704__a, IrsSourceIds.USC_s704__b, IrsSourceIds.USC_s704__c_1, IrsSourceIds.USC_s704__c_1_A,
      IrsSourceIds.USC_s704__c_1_C, IrsSourceIds.USC_s704__c_1_cont, IrsSourceIds.USC_s704__c_3, IrsSourceIds.USC_s704__f
    ], "Not a rule for the owner's return: the partnership finds each distributive share, and Schedule K-1 reports it.")
    + ForOneReason([
      IrsSourceIds.USC_s704__c_1_B, IrsSourceIds.USC_s704__c_2
    ], "Not covered: a partner's gain when contributed property goes to another partner. The engine has no fact for it.")
    + ForOneReason([
      IrsSourceIds.USC_s1366__b, IrsSourceIds.USC_s1366__c
    ], "Not covered: it gives the character of an item and the gross income of an owner. The basis limit reads neither.")
    + ForOneReason([
      IrsSourceIds.USC_s1366__d_3_A, IrsSourceIds.USC_s1366__d_3_B, IrsSourceIds.USC_s1366__d_3_C
    ], "Not covered: losses after the S election ends (the post-termination transition period). The engine does not figure them.")
    + ForOneReason([
      IrsSourceIds.USC_s1366__d_3_D
    ], "Not covered: at-risk losses after the S election ends. Neither the engine nor IRC_465_AtRisk figures them.")
    + ForOneReason([
      IrsSourceIds.USC_s1366__e
    ], "Not covered: the IRS adjusts shares in a family that pays no reasonable compensation. The engine takes the Schedule K-1 as correct.")
    + ForOneReason([
      IrsSourceIds.USC_s704__e
    ], "Not covered: it taxes the share of an interest received by gift to the donee, less pay for the donor's services. The engine takes the Schedule K-1 as correct.")
    + ForOneReason([
      IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_4n__b01, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_14__b02,
      IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_17__b01
    ], "Not covered: a partner's business interest expense is a loss class of its own (§ 163(j)). The engine reports a gap for it.")
    + ForOneReason([
      IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_3d__b01, IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_5__b01,
      IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_9b__b01
    ], "Not covered: liabilities assumed, and gain on a contribution. The engine has no fact for them and does not ask.")
    + ForOneReason([
      IrsSourceIds.CORPUS_irs_1065k1_inst_2025__line_8b__b01
    ], "Not covered: a distribution under § 737. The engine reports a gap for it.")
    + ForOneReason([
      IrsSourceIds.USC_s731__c_1
    ], "Not covered: marketable securities that count as money at their value (worksheet line 8a). The engine reports a gap for them.")
    + ForOneReason([
      IrsSourceIds.USC_s732__e
    ], "Not covered: the part of a distribution that § 751(b) treats as a sale. The engine reports a gap for it.")
    + ForOneReason([
      IrsSourceIds.CFR_s1_732_1__c_3
    ], "Not covered: in a liquidation, unrealized receivables and inventory take no more than the partnership's basis, and the rest is a loss. The engine reports a gap for it.")
    + ForOneReason([
      IrsSourceIds.CFR_s1_705_1__a_1
    ], "Covered in part. Not covered: the basis on the day of a distribution, when income or a contribution of the year came later. The facts have no dates for these, and the engine takes the basis of the year end.")
    + ForOneReason([
      IrsSourceIds.USC_s1367__b_1
    ], "Not covered: income raises basis only as far as the owner reports it. The engine reports each Schedule K-1 item it counts.")
    + ForOneReason([
      IrsSourceIds.USC_s1367__b_3
    ], "Not covered: stock or debt that became worthless in the year. The engine takes that loss as a stated sale.")
    + ForOneReason([
      IrsSourceIds.USC_s1367__b_4
    ], "A stated fact: the basis of inherited stock, less income in respect of a decedent, is the stock basis at the start.")
    + ForOneReason([
      IrsSourceIds.USC_s1368__f
    ], "Not covered: restricted bank director stock. The engine has no fact for it.")
    + ForOneReason([
      IrsSourceIds.USC_s705__b
    ], "A stated fact: a partner may find the basis at the start by the alternative rule. The engine takes it as stated.")
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // The factor in the definition of RoundRatio.
  const TWICE: int := 1 + 1

  lemma ProductNonNegative(x: int, y: int)
    requires x >= 0 && y >= 0
    ensures x * y >= 0
  {}

  // Rounding a whole amount more adds that amount.
  lemma RoundRatioAddsWhole(n: int, k: int, d: int)
    requires d > 0
    ensures RoundRatio(n + k * d, d) == RoundRatio(n, d) + k
  {
    var a := TWICE * n + d;
    var m := TWICE * d;
    assert TWICE * (n + k * d) + d == a + k * m;
    var q := a / m;
    var rest := a % m;
    assert a + k * m == (q + k) * m + rest;
    QuotientIsUnique(a + k * m, m, q + k, rest);
  }

  lemma QuotientIsUnique(n: int, m: int, q: int, rest: int)
    requires m > 0 && 0 <= rest < m && n == q * m + rest
    ensures n / m == q
  {
    var other := n / m;
    assert n == other * m + n % m;
    if other > q {
      ProductNonNegative(other - q - 1, m);
    } else if other < q {
      ProductNonNegative(q - other - 1, m);
    }
  }

  lemma RoundRatioExact(k: int, d: int)
    requires d > 0
    ensures RoundRatio(k * d, d) == k
  {
    RoundRatioAddsWhole(0, k, d);
    QuotientIsUnique(d, TWICE * d, 0, d);
  }

  // One share: not below 0, and not above its part when the amount is at most the whole.
  lemma ShareBounds(amount: int, whole: int, part: int, before: int)
    requires whole > 0 && part >= 0 && 0 <= amount
    ensures RoundRatio(amount * (before + part), whole) >= RoundRatio(amount * before, whole)
    ensures amount <= whole ==>
      RoundRatio(amount * (before + part), whole) - RoundRatio(amount * before, whole) <= part
  {
    ProductNonNegative(amount, part);
    assert amount * (before + part) == amount * before + amount * part;
    RoundRatioMonotone(amount * before, amount * (before + part), whole);
    if amount <= whole {
      ProductNonNegative(whole - amount, part);
      assert amount * part <= part * whole;
      RoundRatioMonotone(amount * (before + part), amount * before + part * whole, whole);
      RoundRatioAddsWhole(amount * before, part, whole);
    }
  }

  predicate SharesWithin(shares: seq<Dollars>, parts: seq<Dollars>) {
    |shares| == |parts| && forall i :: 0 <= i < |parts| ==> 0 <= shares[i] <= parts[i]
  }

  lemma ProrateFromFacts(amount: Dollars, whole: Dollars, parts: seq<Dollars>, before: Dollars)
    requires whole > 0 && 0 <= amount <= whole && AllNonNeg(parts)
    ensures SumSeq(ProrateFrom(amount, whole, parts, before))
      == RoundRatio(amount * (before + SumSeq(parts)), whole) - RoundRatio(amount * before, whole)
    ensures SharesWithin(ProrateFrom(amount, whole, parts, before), parts)
    decreases |parts|
  {
    if |parts| > 0 {
      ShareBounds(amount, whole, parts[0], before);
      ProrateFromFacts(amount, whole, parts[1..], before + parts[0]);
      var share := RoundRatio(amount * (before + parts[0]), whole) - RoundRatio(amount * before, whole);
      var rest := ProrateFrom(amount, whole, parts[1..], before + parts[0]);
      var shares := ProrateFrom(amount, whole, parts, before);
      assert shares == [share] + rest;
      assert shares[1..] == rest;
      assert before + parts[0] + SumSeq(parts[1..]) == before + SumSeq(parts);
      forall i | 0 <= i < |parts| ensures 0 <= shares[i] <= parts[i] {
        if i > 0 { assert shares[i] == rest[i - 1] && parts[i] == parts[1..][i - 1]; }
      }
    }
  }

  lemma SumOfZeros(n: nat)
    ensures SumSeq(Zeros(n)) == 0
    decreases n
  {
    if n > 0 {
      assert Zeros(n)[1..] == Zeros(n - 1);
      SumOfZeros(n - 1);
    }
  }

  lemma ZeroWhole(parts: seq<Dollars>)
    requires AllNonNeg(parts) && SumSeq(parts) <= 0
    ensures forall i :: 0 <= i < |parts| ==> parts[i] == 0
  {
    if |parts| > 0 {
      SumSeqNonNeg(parts[1..]);
      ZeroWhole(parts[1..]);
      forall i | 0 <= i < |parts| ensures parts[i] == 0 {
        if i > 0 { assert parts[i] == parts[1..][i - 1]; }
      }
    }
  }

  // The shares add up to the amount, and no share is above its part.
  lemma Theorem_SharesAddUp(amount: Dollars, parts: seq<Dollars>)
    requires AllNonNeg(parts) && 0 <= amount <= SumSeq(parts)
    ensures SumSeq(Prorate(amount, parts)) == amount
    ensures SharesWithin(Prorate(amount, parts), parts)
  {
    var whole := SumSeq(parts);
    if whole <= 0 {
      SumOfZeros(|parts|);
      ZeroWhole(parts);
    } else {
      ProrateFromFacts(amount, whole, parts, 0);
      RoundRatioExact(amount, whole);
      RoundRatioExact(0, whole);
      assert amount * (0 + whole) == amount * whole && amount * 0 == 0 * whole;
    }
  }

  lemma SumOfMinus(xs: seq<Dollars>, ys: seq<Dollars>)
    requires |xs| == |ys|
    ensures SumSeq(Minus(xs, ys)) == SumSeq(xs) - SumSeq(ys)
  {
    if |xs| > 0 {
      assert Minus(xs, ys)[1..] == Minus(xs[1..], ys[1..]);
      SumOfMinus(xs[1..], ys[1..]);
    }
  }

  lemma SumOfPlus(xs: seq<Dollars>, ys: seq<Dollars>)
    requires |xs| == |ys|
    ensures SumSeq(Plus(xs, ys)) == SumSeq(xs) + SumSeq(ys)
  {
    if |xs| > 0 {
      assert Plus(xs, ys)[1..] == Plus(xs[1..], ys[1..]);
      SumOfPlus(xs[1..], ys[1..]);
    }
  }

  // --- The loss limit ---

  lemma LossFacts(f: Facts, r: Readings)
    requires ValidFacts(f)
    ensures AllNonNeg(LimitedAmounts(f.losses))
    ensures 0 <= Clause_1366d1_AllowedFromStock(f, r) <= Clause_1366d1_AggregateLosses(f)
    ensures 0 <= Clause_1366d1_AllowedFromDebt(f, r) <= Clause_1366d1_AggregateLosses(f) - Clause_1366d1_AllowedFromStock(f, r)
  {
    SumSeqNonNeg(LimitedAmounts(f.losses));
  }

  // § 1366(d)(1) and (2): every dollar of loss is allowed from stock, allowed from debt or carried, line by
  // line; the lines add up to what the limit allows; and it allows no more than the two bases.
  lemma Theorem_NoLossIsLost(f: Facts, r: Readings)
    requires ValidFacts(f) && f.stockAtYearEnd != Gone
    ensures
      var rows := ExpectedPartIII(f, r);
      && (forall i :: 0 <= i < |rows| ==>
        && rows[i].fromStock >= 0 && rows[i].fromDebt >= 0 && rows[i].carriedOut >= 0
        && rows[i].fromStock + rows[i].fromDebt + rows[i].carriedOut == rows[i].currentYear + rows[i].carriedIn)
      && SumSeq(Clause_Reg1366_2a5_Shares(f, r).0) == Clause_1366d1_AllowedFromStock(f, r) <= Clause_1366d1A_StockLimit(f, r, BasisOfSharesSold(f, r))
      && SumSeq(Clause_Reg1366_2a5_Shares(f, r).1) == Clause_1366d1_AllowedFromDebt(f, r) <= Clause_1366d1B_DebtLimit(f, r)
  {
    LossFacts(f, r);
    var amounts := LimitedAmounts(f.losses);
    var fromStock := Prorate(Clause_1366d1_AllowedFromStock(f, r), amounts);
    Theorem_SharesAddUp(Clause_1366d1_AllowedFromStock(f, r), amounts);
    SumOfMinus(amounts, fromStock);
    Theorem_SharesAddUp(Clause_1366d1_AllowedFromDebt(f, r), Minus(amounts, fromStock));
  }

  // § 1367(b)(2)(B) and the regulations: a net increase means that stock basis covers every loss, so no
  // loss reaches a loan. It is why the two readings of 1366-D1B-RESTORATION agree when no shares were sold.
  lemma Theorem_NetIncreaseCoversTheLosses(f: Facts, r: Readings)
    requires ValidFacts(f) && r.otherSections == OnlyItemsOf1367a
    requires Clause_1367b2B_NetIncrease(f, r) > 0
    requires r.credit == NotInTheLimit && f.sale == NoSale
    ensures Clause_1366d1_AllowedFromStock(f, r) == Clause_1366d1_AggregateLosses(f)
    ensures Clause_1366d1_AllowedFromDebt(f, r) == 0
  {
    LossFacts(f, r);
    SumOfIncreases(f.increases);
  }

  lemma SumOfIncreases(lines: seq<IncreaseLine>)
    requires ValidIncreases(lines)
    ensures 0 <= SumSeq(Items(lines)) <= SumSeq(IncreaseLines(lines))
  {
    var others := Minus(IncreaseLines(lines), Items(lines));
    SumOfMinus(IncreaseLines(lines), Items(lines));
    SumSeqNonNeg(Items(lines));
    SumSeqNonNeg(others);
  }

  // --- Loans ---

  lemma RepaymentFacts(l: Loan, restored: Dollars)
    requires ValidLoan(l) && 0 <= restored <= Clause_Reg1367_2c1_Reduced(l)
    ensures 0 <= Clause_Reg1367_2d1_NontaxableRepayment(l, restored) <= l.repaid
    ensures 0 <= BasisAfterRepayment(l, restored)
  {
    var balance := l.balanceAtStart + l.advanced;
    var basis := l.basisAtStart + l.advanced + restored;
    if l.repaid > 0 {
      ProductNonNegative(l.repaid, basis);
      ProductNonNegative(l.repaid, balance - basis);
      ProductNonNegative(balance - l.repaid, basis);
      assert l.repaid * basis <= l.repaid * balance;
      assert l.repaid * basis <= basis * balance;
      RoundRatioNonNeg(l.repaid * basis, balance);
      RoundRatioMonotone(l.repaid * basis, l.repaid * balance, balance);
      RoundRatioMonotone(l.repaid * basis, basis * balance, balance);
      RoundRatioExact(l.repaid, balance);
      RoundRatioExact(basis, balance);
    }
  }

  // 26 CFR § 1.1367-2(c)(2) and (e) Example 2: a repayment of a loan with its full basis is no gain,
  // whatever the basis of the other loans. The gain is figured loan by loan.
  lemma Theorem_FullBasisNoGain(l: Loan, restored: Dollars)
    requires ValidLoan(l) && l.basisAtStart + restored == l.balanceAtStart
    ensures Clause_Reg1367_2d1_NontaxableRepayment(l, restored) == l.repaid
  {
    if l.repaid > 0 { RoundRatioExact(l.repaid, l.balanceAtStart + l.advanced); }
  }

  // A loan with no basis: the whole repayment is gain.
  lemma Theorem_NoBasisAllGain(l: Loan)
    requires ValidLoan(l) && l.basisAtStart == 0 && l.advanced == 0
    ensures Clause_Reg1367_2d1_NontaxableRepayment(l, 0) == 0
  {
    if l.repaid > 0 { RoundRatioExact(0, l.balanceAtStart); }
  }

  // --- Where the readings of a conflict differ ---

  const ONE_LOSS := [LossLine("", 1, 0, 0, false)]
  const NO_FACTS := Facts(0, 0, [], 0, 0, 0, 0, 0, false, 0, [], [], NoSale, Held)

  lemma SumOfOne(x: Dollars)
    ensures SumSeq([x]) == x
  {
    assert SumSeq([x]) == x + SumSeq([x][1..]);
    assert [x][1..] == [];
  }

  // 1366-ORD-1: without an election, a nondeductible expense and a loss of $1 each, and $1 of stock basis.
  lemma Theorem_StockLimitReadings(f: Facts, r: Readings)
    ensures f.electsLossesFirst || Clause_1367a2DE_Nondeductibles(f) == 0 ==>
      forall sold :: Clause_1366d1A_StockLimit(f, r.(stockLimit := AfterNondeductibles), sold)
        == Clause_1366d1A_StockLimit(f, r.(stockLimit := BeforeNondeductibles), sold)
    ensures
      var example := NO_FACTS.(stockBasisAtStart := 1, nondeductible := 1, losses := ONE_LOSS);
      && Clause_1366d1_AllowedFromStock(example, r.(stockLimit := AfterNondeductibles)) == 0
      && Clause_1366d1_AllowedFromStock(example, r.(stockLimit := BeforeNondeductibles)) == 1
  {
    var example := NO_FACTS.(stockBasisAtStart := 1, nondeductible := 1, losses := ONE_LOSS);
    assert LimitedAmounts(example.losses) == [1];
    assert IncreaseLines(example.increases) == [];
    SumOfOne(1);
  }

  // 50C-CREDIT-BEFORE-LOSSES: the readings agree under an election, and when no credit reduces stock basis.
  // With $1 of stock basis, a credit and a loss of $1 each, the regulation allows the loss.
  lemma Theorem_CreditReadings(f: Facts, r: Readings)
    ensures f.electsLossesFirst || f.creditReduction == 0 ==>
      forall sold :: Clause_1366d1A_StockLimit(f, r.(credit := NotInTheLimit), sold)
        == Clause_1366d1A_StockLimit(f, r.(credit := Line8cBeforeLosses), sold)
    ensures
      var example := NO_FACTS.(stockBasisAtStart := 1, creditReduction := 1, losses := ONE_LOSS);
      && Clause_1366d1_AllowedFromStock(example, r.(credit := NotInTheLimit)) == 1
      && Clause_1366d1_AllowedFromStock(example, r.(credit := Line8cBeforeLosses)) == 0
  {
    var example := NO_FACTS.(stockBasisAtStart := 1, creditReduction := 1, losses := ONE_LOSS);
    assert LimitedAmounts(example.losses) == [1];
    assert IncreaseLines(example.increases) == [];
    SumOfOne(1);
  }

  // "This amount can't exceed the amount on line 10": lines 11 and 12 together never do, with a credit too.
  lemma Theorem_Line10CoversTheLosses(f: Facts)
    requires ValidFacts(f)
    ensures ExpectedPartI(f, CHOSEN).line11 <= ExpectedPartI(f, CHOSEN).line10
    ensures f.sale == NoSale ==> ExpectedPartI(f, CHOSEN).line11 + ExpectedPartI(f, CHOSEN).line12 <= ExpectedPartI(f, CHOSEN).line10
  {
    LossFacts(f, CHOSEN);
    SumOfIncreases(f.increases);
    RestoredWithinNetIncrease(f, CHOSEN);
    SoldBasisNonNegative(f, CHOSEN);
  }

  lemma RestoredWithinNetIncrease(f: Facts, r: Readings)
    requires ValidFacts(f)
    ensures 0 <= SumSeq(Restored(f, r)) <= Clause_1367b2B_NetIncrease(f, r)
  {
    var loans := Netted(f.loans);
    var netIncrease := Clause_1367b2B_NetIncrease(f, r);
    var repaid := Reductions(loans, true);
    var others := Reductions(loans, false);
    SumSeqNonNeg(repaid);
    SumSeqNonNeg(others);
    var first := Min(netIncrease, SumSeq(repaid));
    Theorem_SharesAddUp(first, repaid);
    Theorem_SharesAddUp(Min(netIncrease - first, SumSeq(others)), others);
    SumOfPlus(Prorate(first, repaid), Prorate(Min(netIncrease - first, SumSeq(others)), others));
  }

  lemma SoldBasisNonNegative(f: Facts, r: Readings)
    ensures BasisOfSharesSold(f, r) >= 0
  {}

  // One note with its full basis: the two limits in plain amounts.
  lemma OneLoanLimits(f: Facts, r: Readings)
    requires ValidFacts(f) && |f.loans| == 1 && !f.electsLossesFirst
    requires f.loans[0].kind == FormalNote && f.loans[0].repaid == 0 && f.loans[0].advanced == 0
    requires f.loans[0].basisAtStart == f.loans[0].balanceAtStart
    ensures
      var line28 := Min(Clause_1367b2A_NondeductiblesAboveStock(f, r), f.loans[0].balanceAtStart);
      var limit := if r.debtLimit == AfterLine28 then f.loans[0].balanceAtStart - line28 else f.loans[0].balanceAtStart;
      Clause_1366d1_AllowedFromDebt(f, r) == Min(Clause_1366d1_AggregateLosses(f) - Clause_1366d1_AllowedFromStock(f, r), limit)
  {
    OneLoanWithFullBasis(f, r);
    assert Zeros(1) == [0];
  }

  // No stock basis, a note of $1 with its full basis, a loss of $1 and a nondeductible expense of $1.
  function OneDollar(): Facts {
    NO_FACTS.(nondeductible := 1, losses := ONE_LOSS, loans := [Loan(FormalNote, 1, 0, 0, 1)])
  }

  lemma OneDollarFacts()
    ensures ValidFacts(OneDollar()) && |OneDollar().loans| == 1 && !OneDollar().electsLossesFirst
    ensures OneDollar().loans[0] == Loan(FormalNote, 1, 0, 0, 1)
    ensures Clause_1366d1_AggregateLosses(OneDollar()) == 1
    ensures forall r: Readings :: Clause_1366d1_AllowedFromStock(OneDollar(), r) == 0
    ensures forall r: Readings :: Clause_1367b2A_NondeductiblesAboveStock(OneDollar(), r) == 1
  {
    assert LimitedAmounts(ONE_LOSS) == [1];
    assert IncreaseLines([]) == [];
    SumOfOne(1);
  }

  // 1366-D1B-NONDEDUCTIBLES: no stock basis, a loan of $1 with its full basis, a loss and a nondeductible
  // expense of $1 each. Form 7203 allows nothing; the words of the statute allow the loss.
  lemma Theorem_DebtLimitReadings()
    ensures
      && ValidFacts(OneDollar())
      && Clause_1366d1_AllowedFromDebt(OneDollar(), CHOSEN.(debtLimit := BeforeAnyReduction)) == 1
      && Clause_1366d1_AllowedFromDebt(OneDollar(), CHOSEN.(debtLimit := AfterLine28)) == 0
  {
    OneDollarFacts();
    hide *;
    reveal Pos, Max, Min;
    OneLoanLimits(OneDollar(), CHOSEN.(debtLimit := BeforeAnyReduction));
    OneLoanLimits(OneDollar(), CHOSEN.(debtLimit := AfterLine28));
  }

  // One note, not repaid and never reduced: its basis is its balance.
  lemma OneLoanWithFullBasis(f: Facts, r: Readings)
    requires ValidFacts(f) && |f.loans| == 1
    requires f.loans[0].kind == FormalNote && f.loans[0].repaid == 0 && f.loans[0].advanced == 0
    requires f.loans[0].basisAtStart == f.loans[0].balanceAtStart
    ensures Restored(f, r) == [0]
    ensures Line27(f, r) == [f.loans[0].balanceAtStart]
    ensures SumSeq(Line27(f, r)) == f.loans[0].balanceAtStart
    ensures SumSeq(BasesAfterRepayment(Netted(f.loans), Zeros(|f.loans|))) == f.loans[0].balanceAtStart
    ensures |f.losses| == 1 ==> Clause_1366d1_AggregateLosses(f) == Clause_1366d2A_LimitedAmount(f.losses[0])
  {
    var loans := Netted(f.loans);
    assert Reductions(loans, true) == [0] && Reductions(loans, false) == [0];
    SumOfOne(0);
    SumOfOne(f.loans[0].balanceAtStart);
    assert BasesAfterRepayment(loans, Zeros(|f.loans|)) == [f.loans[0].balanceAtStart];
    if |f.losses| == 1 {
      assert LimitedAmounts(f.losses) == [Clause_1366d2A_LimitedAmount(f.losses[0])];
      SumOfOne(Clause_1366d2A_LimitedAmount(f.losses[0]));
    }
  }

  // 1366-G-LINE28-1: the election, stock basis that covers the nondeductible expenses, no loss, and a note
  // with its full basis. The regulation leaves the note alone; the words of line 28 reduce it.
  lemma Theorem_ElectionReadings(f: Facts, r: Readings)
    requires ValidFacts(f) && |f.loans| == 1 && f.electsLossesFirst && f.losses == []
    requires f.loans[0].kind == FormalNote && f.loans[0].repaid == 0 && f.loans[0].advanced == 0
    requires f.loans[0].basisAtStart == f.loans[0].balanceAtStart
    requires f.creditReduction == 0 && f.otherDecreases == 0 && f.sale == NoSale
    requires Clause_1367a2A_BasisAfterDistributions(f) >= Clause_1367a2DE_Nondeductibles(f)
    ensures NondeductiblesFromDebt(f, r)
      == if r.election == LossesFirst then 0 else Min(Clause_1367a2DE_Nondeductibles(f), f.loans[0].balanceAtStart)
  {
    OneLoanWithFullBasis(f, r);
    assert LimitedAmounts(f.losses) == [];
    SumOfOne(0);
  }

  // 1367-B2-OTHER-SECTIONS: the readings agree when no amount of another section is on Part I.
  lemma Theorem_OtherSectionsReadings(f: Facts, r: Readings)
    requires forall i :: 0 <= i < |f.increases| ==> f.increases[i].ofOtherSections == 0
    requires f.creditReduction == 0 && f.otherDecreases == 0 && f.sale == NoSale
    ensures Clause_1367b2B_NetIncrease(f, r.(otherSections := OnlyItemsOf1367a)) == Clause_1367b2B_NetIncrease(f, r.(otherSections := EveryLineOfPartI))
  {
    assert IncreaseLines(f.increases) == Items(f.increases);
  }

  // 1367-D1-SOLD-SHARES: the readings agree when no shares were sold.
  lemma Theorem_SoldSharesReadings(f: Facts, r: Readings)
    requires f.sale == NoSale
    ensures Clause_1366d1_AllowedFromStock(f, r.(soldShares := BasisLeavesAtTheSale)) == Clause_1366d1_AllowedFromStock(f, r.(soldShares := BasisLeavesAfterTheLosses))
  {}

  // --- Partners ---

  lemma PartnerFactsAreNonNegative(p: PartnerFacts, r: Readings)
    requires ValidPartnerFacts(p)
    ensures AllNonNeg(CountedAmounts(p.losses, r)) && AllNonNeg(CountedCarryovers(p.losses, r))
    ensures SumSeq(CountedCarryovers(p.losses, r)) <= SumSeq(CountedAmounts(p.losses, r))
    ensures 0 <= Clause_704d1_Allowed(p, r) <= SumSeq(CountedAmounts(p.losses, r))
    ensures Clause_704d1_Allowed(p, r) <= Clause_704d1_BasisForLosses(p, r)
  {
    var gap := Minus(CountedAmounts(p.losses, r), CountedCarryovers(p.losses, r));
    SumOfMinus(CountedAmounts(p.losses, r), CountedCarryovers(p.losses, r));
    SumSeqNonNeg(gap);
    SumSeqNonNeg(CountedCarryovers(p.losses, r));
  }

  lemma AllowedInRowsIsSum(rows: seq<PartnerRow>, amounts: seq<Dollars>)
    requires |rows| == |amounts| && forall i :: 0 <= i < |rows| ==> rows[i].allowed == amounts[i]
    ensures AllowedInRows(rows) == SumSeq(amounts)
  {
    if |rows| > 0 { AllowedInRowsIsSum(rows[1..], amounts[1..]); }
  }

  // § 704(d)(1) and (3)(A): losses, gifts and foreign taxes together never pass the basis, each amount is
  // allowed or carried, and the basis at the end is what the allowed amounts leave.
  lemma Theorem_PartnerLimit(p: PartnerFacts)
    requires ValidPartnerFacts(p)
    ensures
      var e := ExpectedPartnerReturn(p, CHOSEN);
      && e.line16 == Clause_704d1_Allowed(p, CHOSEN) <= e.line14
      && e.line18 == e.line14 - e.line16
      && forall i :: 0 <= i < |e.rows| ==>
        && e.rows[i].allowed >= 0 && e.rows[i].carriedOut >= 0
        && e.rows[i].allowed + e.rows[i].carriedOut == e.rows[i].currentYear + e.rows[i].carriedIn
  {
    PartnerFactsAreNonNegative(p, CHOSEN);
    var amounts := CountedAmounts(p.losses, CHOSEN);
    var shares := Prorate(Clause_704d1_Allowed(p, CHOSEN), amounts);
    Theorem_SharesAddUp(Clause_704d1_Allowed(p, CHOSEN), amounts);
    AllowedInRowsIsSum(ExpectedPartnerRows(p, CHOSEN), shares);
  }

  // --- Distributions of a partnership ---

  function MoneyIn(ts: seq<Transaction>): Dollars {
    if |ts| == 0 then 0 else ts[0].money + MoneyIn(ts[1..])
  }

  predicate ValidTransactions(ts: seq<Transaction>) {
    forall i :: 0 <= i < |ts| ==> ts[i].money >= 0 && ts[i].basisToPartnership >= 0
  }

  // The gains of the year, day by day, are what line 11b prints: line 10 above line 7. § 731(a)(1): no gain
  // is more than the money, so property alone never makes one.
  lemma Theorem_GainIsMoneyAboveBasis(basis: Dollars, ts: seq<Transaction>)
    requires basis >= 0 && ValidTransactions(ts)
    ensures Clause_731a1_Gain(basis, ts) == Pos(MoneyIn(ts) + PropertyBasisTaken(basis, ts) - basis)
    ensures 0 <= Clause_731a1_Gain(basis, ts) <= MoneyIn(ts)
    ensures 0 <= PropertyBasisTaken(basis, ts) <= basis && 0 <= MoneyIn(ts)
    decreases |ts|
  {
    if |ts| > 0 {
      var left := Clause_733_BasisLeft(basis, ts[0]);
      Theorem_GainIsMoneyAboveBasis(left, ts[1..]);
      assert 0 <= Clause_732_PropertyBasis(basis, ts[0]) <= Pos(basis - ts[0].money);
      assert left == Pos(basis - ts[0].money) - Clause_732_PropertyBasis(basis, ts[0]);
      assert MoneyIn(ts) == ts[0].money + MoneyIn(ts[1..]);
    }
  }

  lemma ByDayFacts(ds: seq<PropertyDistribution>, later: Dollars)
    requires ValidProperties(ds) && later >= 0
    ensures ValidTransactions(ByDay(ds, later)) && MoneyIn(ByDay(ds, later)) == MoneyStated(ds) + later
    decreases |ds|
  {
    if |ds| > 0 {
      if ds[0].inLiquidation {
        assert ds[1..] == [];
        assert MoneyStated(ds[1..]) == 0;
      } else {
        forall i | 0 <= i < |ds[1..]| ensures ds[1..][i] == ds[i + 1] {}
        ByDayFacts(ds[1..], later);
        var first := Transaction(ds[0].moneyBefore, 0, false);
        var second := Transaction(ds[0].moneyWithIt, ds[0].basisToPartnership, false);
        var rest := ByDay(ds[1..], later);
        assert ByDay(ds, later) == [first, second] + rest;
        assert ByDay(ds, later)[1..] == [second] + rest;
        assert ByDay(ds, later)[1..][1..] == rest;
      }
    }
  }

  // Line 11b against lines 7 and 10 of the worksheet.
  lemma Theorem_PartnerGain(p: PartnerFacts)
    requires ValidPartnerFacts(p)
    ensures Line11b(p, CHOSEN) == Pos(Clause_733_Distributions(p, CHOSEN) - Clause_705a1_BasisBeforeDecreases(p))
    ensures Line11b(p, CHOSEN) <= Clause_752b_MoneyOfTheYear(p)
  {
    SumOfIncreases(p.increases);
    ByDayFacts(p.properties, Clause_752b_MoneyOfTheYear(p) - MoneyStated(p.properties));
    Theorem_GainIsMoneyAboveBasis(Clause_705a1_BasisBeforeDecreases(p), Clause_Reg731_1a1ii_InOrder(p, CHOSEN));
  }

  // 731-LATER-MONEY: $1 of basis, property with a basis of $1, and $1 drawn later. In the order of time the
  // property takes the basis and the money is gain. With the money first, neither.
  lemma Theorem_LaterMoneyReadings()
    ensures ByDay([PropertyDistribution(0, 0, 1, false)], 1) == [Transaction(0, 0, false), Transaction(0, 1, false), Transaction(1, 0, false)]
    ensures PropertyBasisTaken(1, ByDay([PropertyDistribution(0, 0, 1, false)], 1)) == 1
    ensures Clause_731a1_Gain(1, ByDay([PropertyDistribution(0, 0, 1, false)], 1)) == 1
    ensures PropertyBasisTaken(1, [Transaction(1, 0, false)] + PropertyOnly([PropertyDistribution(0, 0, 1, false)])) == 0
    ensures Clause_731a1_Gain(1, [Transaction(1, 0, false)] + PropertyOnly([PropertyDistribution(0, 0, 1, false)])) == 0
  {
    var ds := [PropertyDistribution(0, 0, 1, false)];
    var none := Transaction(0, 0, false);
    var land := Transaction(0, 1, false);
    var draw := Transaction(1, 0, false);
    assert ds[1..] == [];
    assert ByDay(ds, 1) == [none, land, draw];
    assert [none, land, draw][1..] == [land, draw];
    assert [land, draw][1..] == [draw];
    assert [draw][1..] == [];
    assert [draw] + PropertyOnly(ds) == [draw, land];
    assert [draw, land][1..] == [land];
    assert [land][1..] == [];
  }

  lemma NoProperty(p: PartnerFacts, r: Readings)
    requires p.properties == []
    ensures Line8c(p, r) == 0
  {
    var basis := Clause_705a1_BasisBeforeDecreases(p);
    var money := Transaction(Clause_752b_MoneyOfTheYear(p), 0, false);
    assert PropertyOnly(p.properties) == [];
    assert Clause_Reg731_1a1ii_InOrder(p, r) == [money];
    assert [money][1..] == [];
    assert Clause_732_PropertyBasis(basis, money) == 0;
    assert PropertyBasisTaken(Clause_733_BasisLeft(basis, money), []) == 0;
    assert PropertyBasisTaken(basis, [money]) == 0;
  }

  const NO_PARTNER_FACTS := PartnerFacts(0, 0, 0, 0, [], 0, 0, [], 0, 0, 0, [])

  // 704D3-GIFTS-AND-TAXES: by the list of the regulation a gift or a foreign tax is allowed in full, above any
  // basis, and takes no basis from the losses. By the statute it is one of the amounts of Theorem_PartnerLimit.
  lemma Theorem_GiftsAndTaxesReadings(p: PartnerFacts, i: nat)
    requires i < |p.losses| && p.losses[i].giftOrForeignTax
    ensures ExpectedPartnerRows(p, CHOSEN.(giftsAndTaxes := OnlyLossesCount))[i].carriedOut == 0
    ensures CountedAmounts(p.losses, CHOSEN.(giftsAndTaxes := OnlyLossesCount))[i] == 0
    ensures CountedAmounts(p.losses, CHOSEN)[i] == Clause_704d3B_ThisYearLimited(p.losses[i]) + p.losses[i].carriedIn
  {}

  lemma SumOfTwo(x: Dollars, y: Dollars)
    ensures SumSeq([x, y]) == x + y
  {
    assert [x, y][1..] == [y];
    SumOfOne(y);
  }

  // 704D1-DEPLETION-AND-CREDITS: the readings agree with no depletion and no credit.
  lemma Theorem_PartnerDecreasesReadings(p: PartnerFacts, r: Readings)
    requires p.oilGasDepletion == 0 && p.creditReduction == 0
    ensures Clause_704d1_BasisForLosses(p, r.(partnerDecreases := EveryDecreaseOfBasis)) == Clause_704d1_BasisForLosses(p, r.(partnerDecreases := OnlySection705a2))
  {}

  // ---------------------------------------------------------------------------
  // Worked examples of the regulations
  // ---------------------------------------------------------------------------

  // Three parts, share by share.
  lemma SharesOfThree(amount: Dollars, x: Dollars, y: Dollars, z: Dollars)
    requires x + y + z > 0
    ensures SumSeq([x, y, z]) == x + y + z
    ensures
      var whole := x + y + z;
      Prorate(amount, [x, y, z]) == [
        RoundRatio(amount * x, whole) - RoundRatio(0, whole),
        RoundRatio(amount * (x + y), whole) - RoundRatio(amount * x, whole),
        RoundRatio(amount * whole, whole) - RoundRatio(amount * (x + y), whole)
      ]
  {
    var parts := [x, y, z];
    assert parts[1..] == [y, z];
    SumOfTwo(y, z);
    var whole := x + y + z;
    assert ProrateFrom(amount, whole, [y, z], x)
      == [RoundRatio(amount * (x + y), whole) - RoundRatio(amount * x, whole)] + ProrateFrom(amount, whole, [y, z][1..], x + y);
    assert [y, z][1..] == [z] && [z][1..] == [];
  }

  // One line of income.
  lemma OneIncrease(amount: Dollars)
    ensures SumSeq(Items([IncreaseLine("", amount, 0)])) == amount == SumSeq(IncreaseLines([IncreaseLine("", amount, 0)]))
    ensures SumSeq(Items([])) == 0 == SumSeq(IncreaseLines([]))
  {
    assert Items([IncreaseLine("", amount, 0)]) == [amount] == IncreaseLines([IncreaseLine("", amount, 0)]);
    assert Items([]) == [] && IncreaseLines([]) == [];
    SumOfOne(amount);
  }

  lemma SharesOfTwo(amount: Dollars, x: Dollars, y: Dollars)
    requires x + y > 0
    ensures SumSeq([x, y]) == x + y
    ensures
      var whole := x + y;
      Prorate(amount, [x, y]) == [
        RoundRatio(amount * x, whole) - RoundRatio(0, whole),
        RoundRatio(amount * whole, whole) - RoundRatio(amount * x, whole)
      ]
  {
    SumOfTwo(x, y);
    var whole := x + y;
    assert [x, y][1..] == [y] && [y][1..] == [];
    assert ProrateFrom(amount, whole, [y], x)
      == [RoundRatio(amount * whole, whole) - RoundRatio(amount * x, whole)] + ProrateFrom(amount, whole, [], whole);
  }

  // 26 CFR § 1.1367-2(e) Example 1: a loss of $4,000 above stock basis reduces three notes in proportion to
  // their bases of $0, $1,000 and $4,000.
  const EX1_NOTE1 := StatuteNumber(1000, "A loans S $1,000 (Debt No. 1)", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_NOTE2 := StatuteNumber(5000, "A loans S $5,000 (Debt No. 2)", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_NOTE2_BASIS := StatuteNumber(1000, "the basis of Debt No. 2 has been reduced to $1,000", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_NOTE3 := StatuteNumber(4000, "A loans S $4,000 (Debt No. 3)", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_INCOME := StatuteNumber(6000, "nonseparately computed income and the excess deduction for depletion) is $6,000", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_LOSSES := StatuteNumber(10000, "there is no nonseparately computed loss) is $10,000", IrsSourceIds.CFR_s1_1367_2__e_ex1)
  const EX1_EXCESS := StatuteNumber(4000, "The $4,000 excess of loss and deduction items", IrsSourceIds.CFR_s1_1367_2__e_ex1_p2)
  const EX1_FROM_NOTE2 := StatuteNumber(800, "Debt No. 2 is reduced in an amount equal to $800", IrsSourceIds.CFR_s1_1367_2__e_ex1_p2)
  const EX1_FROM_NOTE3 := StatuteNumber(3200, "Debt No. 3 is reduced in an amount equal to $3,200", IrsSourceIds.CFR_s1_1367_2__e_ex1_p2)

  function Note(balance: Dollars, advanced: Dollars, repaid: Dollars, basis: Dollars): Loan {
    Loan(FormalNote, balance, advanced, repaid, basis)
  }

  function Example1(): Facts {
    NO_FACTS.(
      increases := [IncreaseLine("", EX1_INCOME.value, 0)],
      losses := [LossLine("", EX1_LOSSES.value, 0, 0, false)],
      loans := [Note(EX1_NOTE1.value, 0, 0, 0), Note(EX1_NOTE2.value, 0, 0, EX1_NOTE2_BASIS.value), Note(0, EX1_NOTE3.value, 0, 0)]
    )
  }

  // With no nondeductible expense above stock basis, line 30 shares the losses by the bases of the loans.
  lemma LossesShareTheBases(f: Facts, r: Readings)
    requires AllNonNeg(Line27(f, r)) && NondeductiblesFromDebt(f, r) == 0 && !f.electsLossesFirst
    ensures Clause_Reg1367_2b3_Reductions(f, r).1 == Prorate(Clause_1366d1_AllowedFromDebt(f, r), Line27(f, r))
  {
    var bases := Line27(f, r);
    ProrateNothing(bases);
    assert Minus(bases, Zeros(|bases|)) == bases;
  }

  lemma Example1Stock()
    ensures ValidFacts(Example1()) && !Example1().electsLossesFirst
    ensures Clause_1367a2DE_Nondeductibles(Example1()) == 0 && Example1().creditReduction == 0 && Example1().sale == NoSale
    ensures Clause_1367a2A_BasisAfterDistributions(Example1()) == EX1_INCOME.value
    ensures EX1_INCOME.value < EX1_LOSSES.value && EX1_EXCESS.value == EX1_LOSSES.value - EX1_INCOME.value
    ensures SumSeq([0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value]) >= EX1_EXCESS.value
    ensures AllNonNeg([0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value])
  {
    SharesOfThree(0, 0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value);
    OneIncrease(EX1_INCOME.value);
  }

  // With no net increase, no loan is restored.
  lemma NoNetIncrease(f: Facts, r: Readings)
    requires ValidFacts(f) && Clause_1367b2B_NetIncrease(f, r) == 0
    ensures Line27(f, r) == BasesAfterRepayment(Netted(f.loans), Zeros(|f.loans|))
  {
    var loans := Netted(f.loans);
    forall i | 0 <= i < |loans| ensures ValidLoan(loans[i]) { assert ValidLoan(f.loans[i]); }
    NothingRestored(loans);
  }

  lemma Example1NetIncrease()
    ensures Clause_1366d1_AggregateLosses(Example1()) == EX1_LOSSES.value
    ensures Clause_1367b2B_NetIncrease(Example1(), CHOSEN) == 0
  {
    assert LimitedAmounts(Example1().losses) == [EX1_LOSSES.value];
    SumOfOne(EX1_LOSSES.value);
    OneIncrease(EX1_INCOME.value);
  }

  lemma Example1Bases()
    ensures BasesAfterRepayment(Netted(Example1().loans), Zeros(|Example1().loans|)) == [0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value]
  {}

  lemma Example1Loans()
    ensures Clause_1366d1_AggregateLosses(Example1()) == EX1_LOSSES.value
    ensures Line27(Example1(), CHOSEN) == [0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value]
    ensures BasesAfterRepayment(Netted(Example1().loans), Zeros(|Example1().loans|)) == [0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value]
  {
    hide *;
    Example1Stock();
    Example1NetIncrease();
    Example1Bases();
    NoNetIncrease(Example1(), CHOSEN);
  }

  lemma Example1Shares()
    ensures Prorate(EX1_EXCESS.value, [0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value]) == [0, EX1_FROM_NOTE2.value, EX1_FROM_NOTE3.value]
  {
    SharesOfThree(EX1_EXCESS.value, 0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value);
  }

  // The limit when stock basis meets only income and losses.
  lemma OnlyIncomeAndLosses(f: Facts, bases: seq<Dollars>, fromDebt: Dollars)
    requires ValidFacts(f) && !f.electsLossesFirst
    requires Clause_1367a2DE_Nondeductibles(f) == 0 && f.creditReduction == 0 && f.sale == NoSale
    requires AllNonNeg(bases) && Line27(f, CHOSEN) == bases
    requires BasesAfterRepayment(Netted(f.loans), Zeros(|f.loans|)) == bases
    requires fromDebt == Pos(Clause_1366d1_AggregateLosses(f) - Clause_1367a2A_BasisAfterDistributions(f)) <= SumSeq(bases)
    ensures Clause_1366d1_AllowedFromStock(f, CHOSEN) == Min(Clause_1366d1_AggregateLosses(f), Clause_1367a2A_BasisAfterDistributions(f))
    ensures Clause_1366d1_AllowedFromDebt(f, CHOSEN) == fromDebt
    ensures Clause_Reg1367_2b3_Reductions(f, CHOSEN).1 == Prorate(fromDebt, bases)
  {
    SumSeqNonNeg(bases);
    assert NondeductiblesFromDebt(f, CHOSEN) == 0;
    LossesShareTheBases(f, CHOSEN);
  }

  lemma Example_1367_2e1()
    ensures Clause_1366d1_AllowedFromStock(Example1(), CHOSEN) == EX1_INCOME.value
    ensures Clause_1366d1_AllowedFromDebt(Example1(), CHOSEN) == EX1_EXCESS.value
    ensures Clause_Reg1367_2b3_Reductions(Example1(), CHOSEN).1 == [0, EX1_FROM_NOTE2.value, EX1_FROM_NOTE3.value]
  {
    hide *;
    reveal Pos, Max, Min;
    var bases := [0, EX1_NOTE2_BASIS.value, EX1_NOTE3.value];
    Example1Stock();
    Example1Loans();
    Example1Shares();
    OnlyIncomeAndLosses(Example1(), bases, EX1_EXCESS.value);
  }

  // No net increase restores nothing.
  lemma NothingRestored(loans: seq<Loan>)
    requires forall i :: 0 <= i < |loans| ==> ValidLoan(loans[i])
    ensures Clause_Reg1367_2c2_Restored(loans, 0) == Zeros(|loans|)
  {
    var repaid := Reductions(loans, true);
    var others := Reductions(loans, false);
    SumSeqNonNeg(repaid);
    SumSeqNonNeg(others);
    ProrateNothing(repaid);
    ProrateNothing(others);
    assert Plus(Zeros(|loans|), Zeros(|loans|)) == Zeros(|loans|);
  }

  lemma ProrateNothing(parts: seq<Dollars>)
    requires AllNonNeg(parts)
    ensures Prorate(0, parts) == Zeros(|parts|)
  {
    if SumSeq(parts) > 0 {
      Theorem_SharesAddUp(0, parts);
      var shares := Prorate(0, parts);
      ZeroWhole(shares);
      assert shares == Zeros(|parts|);
    }
  }

  // Example 2, the next year: Debt No. 3 is repaid, and the net increase of $4,500 restores it first.
  const EX2_NET_INCREASE := StatuteNumber(4500, "with respect to A equals $4,500", IrsSourceIds.CFR_s1_1367_2__e_ex2)
  const EX2_NOTE3 := StatuteNumber(3200, "the basis of Debt No. 3 is restored by $3,200", IrsSourceIds.CFR_s1_1367_2__e_ex2)
  const EX2_NOTE1 := StatuteNumber(224, "Debt No. 1 is restored in an amount equal to $224", IrsSourceIds.CFR_s1_1367_2__e_ex2_p2)
  const EX2_NOTE2 := StatuteNumber(1076, "Debt No. 2 is restored in an amount equal to $1,076", IrsSourceIds.CFR_s1_1367_2__e_ex2_p2)

  lemma {:isolate_assertions} Example_1367_2e2()
    ensures
      var loans := [
        Note(EX1_NOTE1.value, 0, 0, 0),
        Note(EX1_NOTE2.value, 0, 0, EX1_NOTE2_BASIS.value - EX1_FROM_NOTE2.value),
        Note(EX1_NOTE3.value, 0, EX1_NOTE3.value, EX1_NOTE3.value - EX1_FROM_NOTE3.value)
      ];
      && Clause_Reg1367_2c2_Restored(loans, EX2_NET_INCREASE.value) == [EX2_NOTE1.value, EX2_NOTE2.value, EX2_NOTE3.value]
      && Clause_Reg1367_2d1_NontaxableRepayment(loans[1 + 1], EX2_NOTE3.value) == EX1_NOTE3.value
  {
    var loans := [
      Note(EX1_NOTE1.value, 0, 0, 0),
      Note(EX1_NOTE2.value, 0, 0, EX1_NOTE2_BASIS.value - EX1_FROM_NOTE2.value),
      Note(EX1_NOTE3.value, 0, EX1_NOTE3.value, EX1_NOTE3.value - EX1_FROM_NOTE3.value)
    ];
    var reduced2 := EX1_NOTE2.value - EX1_NOTE2_BASIS.value + EX1_FROM_NOTE2.value;
    assert Reductions(loans, true) == [0, 0, EX2_NOTE3.value];
    assert Reductions(loans, false) == [EX1_NOTE1.value, reduced2, 0];
    SharesOfThree(EX2_NOTE3.value, 0, 0, EX2_NOTE3.value);
    assert Prorate(EX2_NOTE3.value, [0, 0, EX2_NOTE3.value]) == [0, 0, EX2_NOTE3.value];
    var rest := EX2_NET_INCREASE.value - EX2_NOTE3.value;
    SharesOfThree(rest, EX1_NOTE1.value, reduced2, 0);
    assert Prorate(rest, [EX1_NOTE1.value, reduced2, 0]) == [EX2_NOTE1.value, EX2_NOTE2.value, 0];
    Theorem_FullBasisNoGain(loans[1 + 1], EX2_NOTE3.value);
  }

  lemma OneLoanRestored(l: Loan, netIncrease: Dollars)
    requires ValidLoan(l) && netIncrease >= 0
    ensures Clause_Reg1367_2c2_Restored([l], netIncrease) == [Min(netIncrease, Clause_Reg1367_2c1_Reduced(l))]
  {
    var reduced := Clause_Reg1367_2c1_Reduced(l);
    var repaid := Reductions([l], true);
    var others := Reductions([l], false);
    assert repaid == [repaid[0]] && others == [others[0]];
    SumOfOne(repaid[0]);
    SumOfOne(others[0]);
    var first := Min(netIncrease, SumSeq(repaid));
    var second := Min(netIncrease - first, SumSeq(others));
    OneShare(first, repaid[0]);
    OneShare(second, others[0]);
  }

  lemma OneShare(amount: Dollars, part: Dollars)
    requires 0 <= amount <= part
    ensures Prorate(amount, [part]) == [amount]
  {
    SumOfOne(part);
    Theorem_SharesAddUp(amount, [part]);
    var shares := Prorate(amount, [part]);
    assert shares == [shares[0]];
    SumOfOne(shares[0]);
  }

  // Examples 3, 4 and 5: a net increase restores a note up to its balance; distributions above the year's
  // income leave no net increase; distributions below it leave the rest.
  const EX3_NOTE := StatuteNumber(1000, "C loans S $1,000", IrsSourceIds.CFR_s1_1367_2__e_ex3)
  const EX3_REPAID := StatuteNumber(950, "of which $950 is payable on March 1, 1998", IrsSourceIds.CFR_s1_1367_2__e_ex3)
  const EX3_BASIS := StatuteNumber(900, "has been reduced under paragraph (b) of this section to $900", IrsSourceIds.CFR_s1_1367_2__e_ex3)
  const EX3_NET_INCREASE := StatuteNumber(300, "with respect to C is $300", IrsSourceIds.CFR_s1_1367_2__e_ex3)
  const EX3_RESTORED := StatuteNumber(100, "$100 of the $300 net increase is applied", IrsSourceIds.CFR_s1_1367_2__e_ex3)
  const EX4_NOTE := StatuteNumber(10000, "D loans S $10,000", IrsSourceIds.CFR_s1_1367_2__e_ex4)
  const EX4_BASIS := StatuteNumber(8000, "to $8,000", IrsSourceIds.CFR_s1_1367_2__e_ex4)
  const EX4_INCOME := StatuteNumber(10000, "with respect to D equals $10,000", IrsSourceIds.CFR_s1_1367_2__e_ex4)
  const EX4_DISTRIBUTED := StatuteNumber(11000, "distributions to D totaling $11,000", IrsSourceIds.CFR_s1_1367_2__e_ex4)
  const EX4_ABOVE_BASIS := StatuteNumber(1000, "the $1,000 distribution in excess of D's basis", IrsSourceIds.CFR_s1_1367_2__e_ex4_p2)
  const EX5_DISTRIBUTED := StatuteNumber(8000, "distributions to D totaling $8,000", IrsSourceIds.CFR_s1_1367_2__e_ex5)
  const EX5_NET_INCREASE := StatuteNumber(2000, "a net increase with respect to D of $2,000", IrsSourceIds.CFR_s1_1367_2__e_ex5)

  lemma Example_1367_2e3()
    ensures
      var note := Note(EX3_NOTE.value, 0, EX3_REPAID.value, EX3_BASIS.value);
      && Clause_Reg1367_2c2_Restored([note], EX3_NET_INCREASE.value) == [EX3_RESTORED.value]
      && Clause_Reg1367_2d1_NontaxableRepayment(note, EX3_RESTORED.value) == EX3_REPAID.value
  {
    var note := Note(EX3_NOTE.value, 0, EX3_REPAID.value, EX3_BASIS.value);
    OneLoanRestored(note, EX3_NET_INCREASE.value);
    Theorem_FullBasisNoGain(note, EX3_RESTORED.value);
  }

  lemma Example_1367_2e4And5()
    ensures
      var note := Note(EX4_NOTE.value, 0, 0, EX4_BASIS.value);
      var four := NO_FACTS.(increases := [IncreaseLine("", EX4_INCOME.value, 0)], distributions := EX4_DISTRIBUTED.value, loans := [note]);
      var five := four.(distributions := EX5_DISTRIBUTED.value);
      && Clause_1367b2B_NetIncrease(four, CHOSEN) == 0
      && Clause_1368b2_DistributionGain(four) == EX4_ABOVE_BASIS.value
      && Clause_1367b2B_NetIncrease(five, CHOSEN) == EX5_NET_INCREASE.value
      && Restored(five, CHOSEN) == [EX5_NET_INCREASE.value]
      && ExpectedPartI(five, CHOSEN).line15 == 0
  {
    var note := Note(EX4_NOTE.value, 0, 0, EX4_BASIS.value);
    var five := NO_FACTS.(increases := [IncreaseLine("", EX4_INCOME.value, 0)], distributions := EX5_DISTRIBUTED.value, loans := [note]);
    assert LimitedAmounts([]) == [];
    OneIncrease(EX4_INCOME.value);
    assert Netted(five.loans) == [note];
    OneLoanRestored(note, EX5_NET_INCREASE.value);
    SumOfOne(EX5_NET_INCREASE.value);
  }

  // Example 7: an open account of $16,000 with a basis of $8,000. A repayment of $4,000 and an advance of
  // $1,000 are netted, and half of the $3,000 is gain.
  const EX7_ACCOUNT := StatuteNumber(16000, "A therefore carries forward to the beginning of the 2010 taxable year the $16,000", IrsSourceIds.CFR_s1_1367_2__e_ex6)
  const EX7_BASIS := StatuteNumber(8000, "is reduced under paragraph (b) of this section to $8,000", IrsSourceIds.CFR_s1_1367_2__e_ex7)
  const EX7_REPAID := StatuteNumber(4000, "S repays A $4,000 of the open account indebtedness", IrsSourceIds.CFR_s1_1367_2__e_ex7)
  const EX7_ADVANCED := StatuteNumber(1000, "A advances S an additional $1,000", IrsSourceIds.CFR_s1_1367_2__e_ex7)
  const EX7_NET := StatuteNumber(3000, "a net repayment of $3,000 for the taxable year", IrsSourceIds.CFR_s1_1367_2__e_ex7)
  const EX7_GAIN := StatuteNumber(1500, "A realizes $1,500 of income", IrsSourceIds.CFR_s1_1367_2__e_ex7)

  lemma Example_1367_2e7()
    ensures
      var account := Clause_Reg1367_2d2_Netted(Loan(OpenAccount, EX7_ACCOUNT.value, EX7_ADVANCED.value, EX7_REPAID.value, EX7_BASIS.value));
      && account.repaid == EX7_NET.value && account.advanced == 0
      && account.repaid - Clause_Reg1367_2d1_NontaxableRepayment(account, 0) == EX7_GAIN.value
  {}

  // 26 CFR § 1.1367-1(h) Example 2: the order of the adjustments. 100 shares, 50 with a basis of $6 each and
  // 50 of $8; at the end $3 and $5.
  const H2_SHARES := StatuteNumber(50, "A owns a block of 50 shares of stock with an adjusted basis per share of $6", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_BASIS1 := StatuteNumber(6, "50 shares of stock with an adjusted basis per share of $6", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_BASIS2 := StatuteNumber(8, "an adjusted basis of $8 per share", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_INCOME := StatuteNumber(300, "(relating to increases in basis of stock) is $300", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_LOSS := StatuteNumber(300, "attributable to items of loss and deduction) is $300", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_NONDEDUCTIBLE := StatuteNumber(200, "attributable to noncapital, nondeductible expenses) is $200", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_DISTRIBUTED := StatuteNumber(100, "S makes a distribution to A in the amount of $100 during 2002", IrsSourceIds.CFR_s1_1367_1__h_ex2)
  const H2_END1 := StatuteNumber(3, "A has a basis of $3 per share in the original block of 50 shares", IrsSourceIds.CFR_s1_1367_1__h_ex2_p2)
  const H2_END2 := StatuteNumber(5, "a basis of $5 per share in the second block", IrsSourceIds.CFR_s1_1367_1__h_ex2_p2)

  lemma Example_1367_1h2()
    ensures
      var f := NO_FACTS.(
        stockBasisAtStart := H2_SHARES.value * (H2_BASIS1.value + H2_BASIS2.value), increases := [IncreaseLine("", H2_INCOME.value, 0)],
        distributions := H2_DISTRIBUTED.value, nondeductible := H2_NONDEDUCTIBLE.value,
        losses := [LossLine("", H2_LOSS.value, 0, 0, false)]);
      ExpectedPartI(f, CHOSEN).line15 == H2_SHARES.value * (H2_END1.value + H2_END2.value)
  {
    var losses := [LossLine("", H2_LOSS.value, 0, 0, false)];
    assert LimitedAmounts(losses) == [H2_LOSS.value];
    OneIncrease(H2_INCOME.value);
    SumOfOne(H2_LOSS.value);
  }

  // 26 CFR § 1.704-1(d)(4) Example 1: a loss of $10,000 and a basis of $6,000; the next year $3,000 of basis.
  const P1_LOSS := StatuteNumber(10000, "Partner A's distributive share of this loss is $10,000", IrsSourceIds.CFR_s1_704_1__d_4_ex1)
  const P1_BASIS := StatuteNumber(6000, "(not taking into account his distributive share of the loss) is $6,000", IrsSourceIds.CFR_s1_704_1__d_4_ex1)
  const P1_CARRIED := StatuteNumber(4000, "the $4,000 loss disallowed in 1955", IrsSourceIds.CFR_s1_704_1__d_4_ex1)
  const P1_INCOME := StatuteNumber(3000, "has increased the adjusted basis of A's interest in the partnership to $3,000", IrsSourceIds.CFR_s1_704_1__d_4_ex1)
  const P1_ALLOWED := StatuteNumber(3000, "$3,000 is allowed A for the partnership taxable year 1956", IrsSourceIds.CFR_s1_704_1__d_4_ex1)

  lemma Example_704_1d1()
    ensures
      var first := NO_PARTNER_FACTS.(basisAtStart := P1_BASIS.value, losses := [LossLine("", P1_LOSS.value, 0, 0, false)]);
      var next := NO_PARTNER_FACTS.(increases := [IncreaseLine("", P1_INCOME.value, 0)], losses := [LossLine("", 0, P1_CARRIED.value, 0, false)]);
      && ExpectedPartnerRows(first, CHOSEN) == [PartnerRow(P1_LOSS.value, 0, P1_BASIS.value, P1_CARRIED.value)]
      && ExpectedPartnerRows(next, CHOSEN)[0].allowed == P1_ALLOWED.value
      && Clause_704d1_Allowed(next, CHOSEN.(carriedLoss := OnlyWhenRepaid)) == 0
  {
    OneIncrease(P1_INCOME.value);
    OnePartnerLoss(NO_PARTNER_FACTS.(basisAtStart := P1_BASIS.value), LossLine("", P1_LOSS.value, 0, 0, false));
    var next := NO_PARTNER_FACTS.(increases := [IncreaseLine("", P1_INCOME.value, 0)]);
    OnePartnerLoss(next, LossLine("", 0, P1_CARRIED.value, 0, false));
  }

  lemma OnePartnerLoss(p: PartnerFacts, l: LossLine)
    requires ValidPartnerFacts(p) && ValidLosses([l]) && !l.giftOrForeignTax
    ensures
      var q := p.(losses := [l]);
      var whole := l.thisYear - l.appreciation + l.carriedIn;
      && SumSeq(CountedAmounts(q.losses, CHOSEN)) == whole && SumSeq(CountedCarryovers(q.losses, CHOSEN)) == l.carriedIn
      && SumSeq(CountedAmounts(q.losses, CHOSEN.(carriedLoss := OnlyWhenRepaid))) == whole
      && SumSeq(CountedCarryovers(q.losses, CHOSEN.(carriedLoss := OnlyWhenRepaid))) == l.carriedIn
      && ExpectedPartnerRows(q, CHOSEN)[0].allowed == Min(whole, Clause_704d1_BasisForLosses(p, CHOSEN))
  {
    var q := p.(losses := [l]);
    var whole := l.thisYear - l.appreciation + l.carriedIn;
    var other := CHOSEN.(carriedLoss := OnlyWhenRepaid);
    assert CountedAmounts(q.losses, CHOSEN) == [whole] == CountedAmounts(q.losses, other);
    assert CountedCarryovers(q.losses, CHOSEN) == [l.carriedIn] == CountedCarryovers(q.losses, other);
    SumOfOne(whole);
    SumOfOne(l.carriedIn);
    OneShare(Clause_704d1_Allowed(q, CHOSEN), whole);
  }

  // 26 CFR § 1.731-1(a)(1)(i): a basis of $10,000. Cash of $8,000 with property is no gain; cash of $11,000 is
  // a gain of $1,000.
  const D1_BASIS := StatuteNumber(10000, "a partner with a basis for his interest of $10,000", IrsSourceIds.CFR_s1_731_1__a_1_i)
  const D1_CASH := StatuteNumber(8000, "receives a distribution of cash of $8,000", IrsSourceIds.CFR_s1_731_1__a_1_i)
  const D1_MORE_CASH := StatuteNumber(11000, "If $11,000 cash were distributed", IrsSourceIds.CFR_s1_731_1__a_1_i)
  const D1_GAIN := StatuteNumber(1000, "gain would be recognized to the extent of $1,000", IrsSourceIds.CFR_s1_731_1__a_1_i)
  // 26 CFR § 1.732-1(a) Example 2: $4,000 of cash and property with a basis of $8,000 to the partnership.
  const D2_BASIS := StatuteNumber(10000, "an adjusted basis of $10,000 for his partnership interest", IrsSourceIds.CFR_s1_732_1__a_ex2)
  const D2_CASH := StatuteNumber(4000, "a current distribution of $4,000 cash", IrsSourceIds.CFR_s1_732_1__a_ex2)
  const D2_PROPERTY := StatuteNumber(8000, "an adjusted basis to the partnership of $8,000", IrsSourceIds.CFR_s1_732_1__a_ex2)
  const D2_LIMITED := StatuteNumber(6000, "limited to $6,000", IrsSourceIds.CFR_s1_732_1__a_ex2)
  // 26 CFR § 1.732-1(b): a liquidation. The land takes all the basis that the cash leaves.
  const D3_BASIS := StatuteNumber(12000, "an adjusted basis to him of $12,000", IrsSourceIds.CFR_s1_732_1__b)
  const D3_CASH := StatuteNumber(2000, "receives cash of $2,000", IrsSourceIds.CFR_s1_732_1__b)
  const D3_PROPERTY := StatuteNumber(6000, "an adjusted basis to the partnership of $6,000", IrsSourceIds.CFR_s1_732_1__b)
  const D3_TAKEN := StatuteNumber(10000, "The basis of the real property to B is $10,000", IrsSourceIds.CFR_s1_732_1__b)

  lemma Examples_731_And_732()
    ensures Clause_731a1_Gain(D1_BASIS.value, [Transaction(D1_CASH.value, D1_BASIS.value, false)]) == 0
    ensures Clause_731a1_Gain(D1_BASIS.value, [Transaction(D1_MORE_CASH.value, 0, false)]) == D1_GAIN.value
    ensures Clause_732_PropertyBasis(D2_BASIS.value, Transaction(D2_CASH.value, D2_PROPERTY.value, false)) == D2_LIMITED.value
    ensures Clause_732_PropertyBasis(D3_BASIS.value, Transaction(D3_CASH.value, D3_PROPERTY.value, true)) == D3_TAKEN.value
  {
    var none: seq<Transaction> := [];
    assert [Transaction(D1_CASH.value, D1_BASIS.value, false)][1..] == none;
    assert [Transaction(D1_MORE_CASH.value, 0, false)][1..] == none;
  }

  // Example 3: $5,000 of basis for a long-term loss of $4,000 and a short-term loss of $2,000.
  const P3_LONG := StatuteNumber(4000, "Long-term capital loss, $4,000", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_SHORT := StatuteNumber(2000, "short-term capital loss, $2,000", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_INCOME := StatuteNumber(4000, "income as described in section 702(a)(9), $4,000", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_BASIS := StatuteNumber(1000, "before adjustment for any of the above items, is $1,000", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_LONG_ALLOWED := StatuteNumber(3333, "that is, $3,333 of his long-term capital loss", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_SHORT_ALLOWED := StatuteNumber(1667, "and $1,667 of his short-term capital loss", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_LONG_CARRIED := StatuteNumber(667, "$667 as a long-term capital loss", IrsSourceIds.CFR_s1_704_1__d_4_ex3)
  const P3_SHORT_CARRIED := StatuteNumber(333, "$333 as a short-term capital loss", IrsSourceIds.CFR_s1_704_1__d_4_ex3)

  lemma Example_704_1d3()
    ensures
      var p := NO_PARTNER_FACTS.(
        basisAtStart := P3_BASIS.value, increases := [IncreaseLine("", P3_INCOME.value, 0)],
        losses := [LossLine("", P3_LONG.value, 0, 0, false), LossLine("", P3_SHORT.value, 0, 0, false)]);
      ExpectedPartnerRows(p, CHOSEN) == [
        PartnerRow(P3_LONG.value, 0, P3_LONG_ALLOWED.value, P3_LONG_CARRIED.value),
        PartnerRow(P3_SHORT.value, 0, P3_SHORT_ALLOWED.value, P3_SHORT_CARRIED.value)
      ]
  {
    var p := NO_PARTNER_FACTS.(
      basisAtStart := P3_BASIS.value, increases := [IncreaseLine("", P3_INCOME.value, 0)],
      losses := [LossLine("", P3_LONG.value, 0, 0, false), LossLine("", P3_SHORT.value, 0, 0, false)]);
    var basis := P3_BASIS.value + P3_INCOME.value;
    assert CountedAmounts(p.losses, CHOSEN) == [P3_LONG.value, P3_SHORT.value];
    assert CountedCarryovers(p.losses, CHOSEN) == [0, 0];
    SumOfTwo(0, 0);
    OneIncrease(P3_INCOME.value);
    SharesOfTwo(basis, P3_LONG.value, P3_SHORT.value);
    NoProperty(p, CHOSEN);
    assert Clause_704d1_Allowed(p, CHOSEN) == basis;
  }
}
