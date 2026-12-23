/*
 * California R&TC § 17052.10: the pass-through entity elective tax credit for tax year 2025, on form
 * FTB 3804-CR, Schedule P (540) line 21 and Form 540 lines 43 to 45.
 *
 * The $5,000,000 limit on business credits is in § 17039.4, and its subdivision (c)(5) leaves this
 * credit out of the limit.
 *
 * A partnership or S corporation elects to pay a tax of 9.3 percent on its owners' income (§ 19900).
 * Each owner who consents has a credit of 9.3 percent of the owner's own share (§ 17052.10(b)(2)).
 * The credit reduces "net tax" (§ 17039(a)), and the rest is carried over for five years.
 *
 * The minimum tax is not here. "Net tax" does not include the tax of § 17062, so this credit cannot
 * reduce it. CA_RTC_17062_AMT figures it from the regular tax "before reduction for any credits"
 * (§ 17062(b)(2)).
 *
 * What the Legislature changed in 2025 (Stats. 2025, ch. 17). §§ 17052.11 and 19910 to 19916 hold the
 * tax and the credit for years that begin from 2026 to 2030. There a missed June 15 payment makes the
 * credit smaller by 12.5 percent of the amount not paid, and does not stop the election. None of it
 * reaches a 2025 return. § 17052.10(d) gives the owner's 2026 return the credit of an entity whose
 * fiscal year begins in 2025.
 *
 * Not covered here:
 *   - The credits that come before this one. Their amounts are inputs, with the $5,000,000 limit on them.
 *   - Form 540NR and Form 541. The engine figures no credit there and reports a gap.
 *   - The other state tax credit counts this credit back in (§ 17052.10(f)): CA_RTC_18001_OtherStateTaxCredit.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17052_10_PteCredit {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // § 17052.10(b)(2) and § 19900(a)(1): one rate, 9.3 percent, for the owner and for the entity.
  const CREDIT_RATE_b2 := StatuteNumber(9, "an amount equal to 9.3 percent of the sum", CaSourceIds.CA_RTC_s17052_10__b_2)
  const CREDIT_RATE_TENTHS_b2 := StatuteNumber(3, "an amount equal to 9.3 percent of the sum", CaSourceIds.CA_RTC_s17052_10__b_2)
  const TAX_RATE_a1 := StatuteNumber(9, "computed at the rate of 9.3 percent for the taxable year", CaSourceIds.CA_RTC_s19900__a)
  const TAX_RATE_TENTHS_a1 := StatuteNumber(3, "computed at the rate of 9.3 percent for the taxable year", CaSourceIds.CA_RTC_s19900__a)

  // § 17052.10(a) and (d): the owner's taxable years.
  const OWNER_FROM_a := StatuteNumber(2021, "For taxable years beginning on or after January 1, 2021", CaSourceIds.CA_RTC_s17052_10__a)
  const OWNER_BEFORE_a := StatuteNumber(2026, "and before January 1, 2026, there shall be allowed", CaSourceIds.CA_RTC_s17052_10__a)
  const FISCAL_FROM_d := StatuteNumber(2025, "for their taxable year beginning on or after January 1, 2025", CaSourceIds.CA_RTC_s17052_10__d)
  const FISCAL_BEFORE_d := StatuteNumber(2026, "and before January 1, 2026, and files its return on a fiscal year basis", CaSourceIds.CA_RTC_s17052_10__d)
  const FISCAL_OWNER_FROM_d := StatuteNumber(2026, "the qualified taxpayer’s taxable year beginning on or after January 1, 2026", CaSourceIds.CA_RTC_s17052_10__d)
  const FISCAL_OWNER_BEFORE_d := StatuteNumber(2027, "January 1, 2026, and before January 1, 2027", CaSourceIds.CA_RTC_s17052_10__d)

  // § 19900(a)(1): the entity's taxable years.
  const ELECTION_FROM_a1 := StatuteNumber(2021, "For taxable years beginning on or after January 1, 2021", CaSourceIds.CA_RTC_s19900__a)
  const ELECTION_BEFORE_a1 := StatuteNumber(2026, "and before January 1, 2026, a qualified entity", CaSourceIds.CA_RTC_s19900__a)

  // § 19904(a)(2)(A) and (b): the payment due on June 15 of the year of the election.
  const JUNE_FROM_b := StatuteNumber(2022, "For each taxable year beginning on or after January 1, 2022", CaSourceIds.CA_RTC_s19904__b)
  const JUNE_BEFORE_b := StatuteNumber(2026, "and before January 1, 2026, if no payment is made", CaSourceIds.CA_RTC_s19904__b)
  const JUNE_SHARE_a2A := StatuteNumber(50, "either 50 percent of the elective tax paid the prior taxable year", CaSourceIds.CA_RTC_s19904__a_2)
  const JUNE_LEAST_a2A := StatuteNumber(1000, "one thousand dollars ($1,000), whichever is greater", CaSourceIds.CA_RTC_s19904__a_2)

  // § 17039(a)(10): when the order of the fourth motion picture credit starts.
  const FILM_FROM_a10 := StatuteNumber(2025, "beginning on or after January 1, 2025, the credit allowed by Section 17053.98.1", CaSourceIds.CA_RTC_s17039__a_10)

  // § 17039.4(a): the years of the limit on business credits, and so of the order in (j). The library has
  // today's text. The text of 2025 ended with 2026, as Schedule P (540) says; both have the year 2025.
  const BUSINESS_FROM_a := StatuteNumber(2024, "beginning on or after January 1, 2024, and before January 1, 2030", CaSourceIds.CA_RTC_s17039_4__a)
  const BUSINESS_BEFORE_a := StatuteNumber(2030, "beginning on or after January 1, 2024, and before January 1, 2030", CaSourceIds.CA_RTC_s17039_4__a)

  // § 17039(c)(1)(AD): when this credit can first go below the tentative minimum tax.
  const BELOW_MINIMUM_FROM_c1AD := StatuteNumber(2021, "beginning on or after January 1, 2021, the credit allowed by Section 17052.10", CaSourceIds.CA_RTC_s17039__c_1_AD)

  // § 18623(a)(2): a half dollar or more is a whole dollar.
  const HALF_DOLLAR_a2 := StatuteNumber(50, "one-half dollar ($0.50) or more", CaSourceIds.CA_RTC_s18623__a)

  // § 17039(e)(3): the credit "may be taken by either or equally divided between them".
  const EQUAL_PARTS_e3: int := 1 + 1

  // The text writes this number as a word: "in the following taxable year, and succeeding four years".
  const SUCCEEDING_YEARS_c: int := 1 + 1 + 1 + 1
  // The base of the tenth in "9.3 percent".
  const TENTHS: int := 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1 + 1

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // An entity has a year from July 2024 to June 2025. Is its credit on the owner's 2024 or 2025 return?
  datatype OwnersYear = YearInWhichTheEntitysYearEnds | YearInWhichTheEntitysYearBegins
  const ACTIVE_OWNERS_YEAR_RULE: RuleChoice<OwnersYear> := RuleChoice(
    id             := "CA17052_10-FISCAL-YEAR",
    chosen         := YearInWhichTheEntitysYearEnds,
    rejected       := YearInWhichTheEntitysYearBegins,
    chosenSource   := CaSourceIds.CA_RTC_s17052_10__b_2 + "; " + CaSourceIds.CA_RTC_s17052_10__d + "; " + CaSourceIds.CA_RTC_s17851__text + " (IRC § 706(a)); " + CaSourceIds.CA_RTC_s17087_5__a + " (IRC § 1366(a)(1))",
    rejectedSource := CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01,
    reason         := "The credit is on the owner's share of income \"as determined under this part\", and an owner includes the share for the entity's year \"ending within or with\" the owner's year. § 17052.10(d) says the same: the credit for a fiscal year that begins in 2025 is on the 2026 return. The form's \"applicable to the same taxable year\" does not say which year is the same. By the first day of the year, that entity's credit is on both returns."
  )

  // OPEN, for a tax professional: no text or commentary was found on a balance that is never paid.
  // The entity elects and pays on June 15, and does not pay the balance.
  datatype UnpaidBalance = OwnersCreditStands | NoCreditUntilPaid
  const ACTIVE_UNPAID_BALANCE_RULE: RuleChoice<UnpaidBalance> := RuleChoice(
    id             := "CA17052_10-UNPAID-BALANCE",
    chosen         := OwnersCreditStands,
    rejected       := NoCreditUntilPaid,
    chosenSource   := CaSourceIds.CA_RTC_s17052_10__b_2 + "; " + CaSourceIds.CA_RTC_s17052_10__e + "; " + CaSourceIds.CA_RTC_s19904__b + "; " + CaSourceIds.CA_RTC_s19900__b,
    rejectedSource := CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01 + "; " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01,
    reason         := "The credit is a percentage of income \"subject to the election\", not of tax paid. § 17052.10(e)(1)(A) names one payment, that of § 19904(b), which is the June 15 payment. The state collects the balance from the entity (§ 19900(b)(2)). The form says that an owner \"can only claim a credit for payment of the tax made by the electing qualified PTE\", and gives none when the entity \"did not make the election, and did not pay the elective tax as required\". The statute comes before the form, so the credit stands. Open for a tax professional: nothing published says it for a balance that is never paid, and the Board's help page on this tax could not be read."
  )

  // The entity pays more than its tax. § 17052.10(e)(1)(B) names this case and does not say how much of
  // the credit is lost.
  datatype OverpaymentLoss = OnlyTheCreditAboveTheShare | TheWholeCredit
  const ACTIVE_OVERPAYMENT_RULE: RuleChoice<OverpaymentLoss> := RuleChoice(
    id             := "CA-3804CR-OVERPAY-DISALLOW",
    chosen         := OnlyTheCreditAboveTheShare,
    rejected       := TheWholeCredit,
    chosenSource   := CaSourceIds.CA_RTC_s17052_10__b_2,
    rejectedSource := CaSourceIds.CA_RTC_s17052_10__e,
    reason         := "Subdivision (e) says how the Board assesses a disallowance: as a mathematical error. It takes no credit away. (b)(2) gives the amount, 9.3 percent of the share, and it does not grow with a payment. So a claim on the overpayment is disallowed, and the credit on the share stays."
  )

  // § 17039(a) puts this credit in (7) and the fourth motion picture credit (§ 17053.98.1) in (10).
  datatype FilmCreditOrder = BusinessCreditsFirst | FilmCreditLast
  const ACTIVE_FILM_CREDIT_RULE: RuleChoice<FilmCreditOrder> := RuleChoice(
    id             := "CA17039-FILM-CREDIT-ORDER",
    chosen         := BusinessCreditsFirst,
    rejected       := FilmCreditLast,
    chosenSource   := CaSourceIds.CA_RTC_s17039_4__j + "; " + CaSourceIds.CA_RTC_s17039_4__c_5 + "; " + CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__how_to_compute_the_limitation__b01 + "; " + CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__credit_table__b03,
    rejectedSource := CaSourceIds.CA_RTC_s17039__a_7 + "; " + CaSourceIds.CA_RTC_s17039__a_10,
    reason         := "\"Notwithstanding anything to the contrary in this part\", the credits listed in § 17039.4(c) \"shall be applied after any business credits\". This credit is on the list, in (c)(5). § 17053.98.1 is in Chapter 2 and is not on the list, so it is a business credit. Schedule P (540) has the same order: Section B2, then B4."
  )

  // The general sentence in the instructions for Form 540, against the law and this credit's own form.
  datatype MinimumTaxFloor = MayGoBelow | StopsAtTheMinimum
  const ACTIVE_MINIMUM_TAX_RULE: RuleChoice<MinimumTaxFloor> := RuleChoice(
    id             := "CA17039-PTE-MINIMUM-TAX",
    chosen         := MayGoBelow,
    rejected       := StopsAtTheMinimum,
    chosenSource   := CaSourceIds.CA_RTC_s17039__c_1_AD + "; " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01,
    rejectedSource := CaSourceIds.CORPUS_ca_540_inst_2025__special_credits_and_nonrefundable_credits__b01,
    reason         := "§ 17039(c)(1) says that no credit goes below the tentative minimum tax \"except the following credits\", and (AD) is this one. Form 540 says that \"the total amount you may claim for all credits is limited by tentative minimum tax\"."
  )

  // Two credits of different sections come through one disregarded LLC. Do they share its limit?
  datatype LlcLimit = AllCreditsTogether | EachCreditOnItsOwn
  const ACTIVE_LLC_LIMIT_RULE: RuleChoice<LlcLimit> := RuleChoice(
    id             := "CA17039-G-ONE-LIMIT",
    chosen         := AllCreditsTogether,
    rejected       := EachCreditOnItsOwn,
    chosenSource   := CaSourceIds.CA_RTC_s17039__g_1 + "; " + CaSourceIds.CA_RTC_s17039__g_2 + "; FTB Form 568 booklet, 2025, page 13",
    rejectedSource := CaSourceIds.CA_RTC_s17039__g_2 + "; " + CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01,
    reason         := "Paragraph (2) limits \"the amount of any credit\", and can mean each credit or all of them. The Board's booklet for Form 568 decides it. In its example the tax with the LLC's income is $2,000 more, \"which is the C corporation's credit limitation on all LLC credits\". (§ 23036(i) has the same words for a corporation.) The credits take the limit in the order of § 17039(a), so this one takes what the others leave."
  )

  // An entity's taxable year has no June 15: it was formed in July.
  datatype NoJune15 = NoPaymentIsRequired | NoElection
  const ACTIVE_NO_JUNE_15_RULE: RuleChoice<NoJune15> := RuleChoice(
    id             := "CA19904-NO-JUNE-15",
    chosen         := NoPaymentIsRequired,
    rejected       := NoElection,
    chosenSource   := CaSourceIds.CA_RTC_s19904__a_2 + "; Spidell, California's Passthrough Entity Tax (2023), page 14",
    rejectedSource := CaSourceIds.CA_RTC_s19904__b,
    reason         := "§ 19904(a)(2)(A) asks for the payment by \"June 15th during the taxable year of the election\". A taxable year with no June 15 has no such date, so no payment is \"required in subparagraph (A)\" and (b) takes no election away. Read alone, (b) ends the election \"if no payment is made\"."
  )

  // A trust owns the interest, and passes the credit to a beneficiary.
  datatype TrustsCredit = PassesToTheBeneficiary | StaysWithTheTrust
  const ACTIVE_TRUST_RULE: RuleChoice<TrustsCredit> := RuleChoice(
    id             := "CA17052_10-TRUST-BENEFICIARY",
    chosen         := PassesToTheBeneficiary,
    rejected       := StaysWithTheTrust,
    chosenSource   := CaSourceIds.CORPUS_ca_3804cr_inst_2025__b_definitions__b02 + "; " + CaSourceIds.CORPUS_ca_541_sched_k1_inst_2025__line_13d_other_credits__b02 + "; Spidell, California's Passthrough Entity Tax (2023), page 5",
    rejectedSource := CaSourceIds.CA_RTC_s17052_10__b_3_A,
    reason         := "§ 17052.10(b)(3)(A) gives the credit to the \"partner, shareholder, or member\", which is the trust. The form says that a trust \"may pass-through all or a part of its credit to one or more of its beneficiaries\", and the Board has confirmed it."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    var name := "CA_RTC_17052_10_PteCredit";
    [
      RuleConflictRecord(
        ACTIVE_OWNERS_YEAR_RULE.id, name, "partial_conflict",
        "YearInWhichTheEntitysYearEnds", "YearInWhichTheEntitysYearBegins",
        ACTIVE_OWNERS_YEAR_RULE.chosenSource, ACTIVE_OWNERS_YEAR_RULE.rejectedSource,
        "An electing entity with a fiscal year",
        ACTIVE_OWNERS_YEAR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_UNPAID_BALANCE_RULE.id, name, "partial_conflict", "OwnersCreditStands", "NoCreditUntilPaid",
        ACTIVE_UNPAID_BALANCE_RULE.chosenSource, ACTIVE_UNPAID_BALANCE_RULE.rejectedSource,
        "An entity that made the June 15 payment and paid less than its elective tax in all",
        ACTIVE_UNPAID_BALANCE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_OVERPAYMENT_RULE.id, name, "choice", "OnlyTheCreditAboveTheShare", "TheWholeCredit",
        ACTIVE_OVERPAYMENT_RULE.chosenSource, ACTIVE_OVERPAYMENT_RULE.rejectedSource,
        "An entity that paid more than its elective tax",
        ACTIVE_OVERPAYMENT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_FILM_CREDIT_RULE.id, name, "partial_conflict", "BusinessCreditsFirst", "FilmCreditLast",
        ACTIVE_FILM_CREDIT_RULE.chosenSource, ACTIVE_FILM_CREDIT_RULE.rejectedSource,
        "A return with this credit and the credit of § 17053.98.1 (code 248), and less tax than the two",
        ACTIVE_FILM_CREDIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MINIMUM_TAX_RULE.id, name, "partial_conflict", "MayGoBelow", "StopsAtTheMinimum",
        ACTIVE_MINIMUM_TAX_RULE.chosenSource, ACTIVE_MINIMUM_TAX_RULE.rejectedSource,
        "A credit above the tax that is over the tentative minimum tax",
        ACTIVE_MINIMUM_TAX_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LLC_LIMIT_RULE.id, name, "choice", "AllCreditsTogether", "EachCreditOnItsOwn",
        ACTIVE_LLC_LIMIT_RULE.chosenSource, ACTIVE_LLC_LIMIT_RULE.rejectedSource,
        "Two credits or more through one disregarded LLC, together above the tax on its income",
        ACTIVE_LLC_LIMIT_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_NO_JUNE_15_RULE.id, name, "choice", "NoPaymentIsRequired", "NoElection",
        ACTIVE_NO_JUNE_15_RULE.chosenSource, ACTIVE_NO_JUNE_15_RULE.rejectedSource,
        "An electing entity whose taxable year has no June 15",
        ACTIVE_NO_JUNE_15_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_TRUST_RULE.id, name, "partial_conflict", "PassesToTheBeneficiary", "StaysWithTheTrust",
        ACTIVE_TRUST_RULE.chosenSource, ACTIVE_TRUST_RULE.rejectedSource,
        "A credit that a trust reports to the filer on Schedule K-1 (541)",
        ACTIVE_TRUST_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and the completed return
  // ---------------------------------------------------------------------------

  // Who holds the interest in the electing entity. The filer is an individual (Form 540).
  datatype Holding =
    | HeldDirectly
    | HeldByLlc(llc: nat)              // A disregarded LLC of the filer: its place in Facts.llcs
    | HeldByOtherDisregardedEntity     // Any other disregarded business entity
    | HeldByTrust                      // The filer is a beneficiary: Schedule K-1 (541), line 13d
    | HeldByPartnership                // The filer is a partner in a partnership that is the owner

  // The election and the owner's part of it, as the entity knows them. The engine does not take these
  // facts: it takes the amount that the Schedule K-1 reports.
  datatype Election = Election(
    taxedAsPartnershipOrSCorporation: bool,
    doingBusinessInCalifornia: bool,
    everyOwnerIsATaxpayerOrCorporation: bool, // § 17004 or § 23038
    publiclyTraded: bool,
    inCombinedReport: bool,
    onOriginalTimelyReturn: bool,
    yearBegins: int,                   // The calendar years in which the entity's taxable year begins
    yearEnds: int,                     // and ends. For a 52-53-week year, as IRC § 441(f)(2) counts it.
    qualifiedNetIncome: Dollars,       // The whole entity's, for all consenting owners
    priorYearElectiveTax: Dollars,     // What the entity paid for the year before
    yearHasAJune15: bool,              // No for a first year that starts after it, or a last year that ends before
    deadlinePostponed: bool,           // § 18572: for a business in Los Angeles County, June 15, 2025, is
                                       // October 15, 2025
    paidByJune15: Dollars,
    paidByThePostponedDate: Dollars,   // The same payments and any more until that date
    paidInAll: Dollars,
    ownerConsented: bool,
    guaranteedPayments: Dollars,       // The owner's, and the owner's share: only what Part 10 taxes
    shareOfIncome: Dollars
  )

  datatype CreditSource =
    | ReportedOnK1(credit: Cents)      // As the Schedule K-1 for this year reports it
    | FromElection(election: Election)

  // § 17039(e)(3): spouses who file separate returns. On any other return, WholeCredit. The engine takes
  // the part that this return claims as one stated amount and does not ask how it was divided. So the
  // sweep passes WholeCredit, and a wrong division (70 percent and 30 percent) is not noticed.
  datatype SpousesPart = WholeCredit | HalfOfTheCredit | TheSpouseHasTheCredit

  // One row of form FTB 3804-CR, Part I.
  datatype EntityCredit = EntityCredit(holding: Holding, source: CreditSource, part: SpousesPart)

  // A credit of an earlier year that is not used yet.
  datatype Carryover = Carryover(creditYear: int, amount: Dollars, holding: Holding)

  // § 17039(g)(2). The filer states the first amount to the engine.
  datatype DisregardedLlc = DisregardedLlc(
    addedTax: int,                     // The regular tax with the LLC's income, less the tax without it
    otherCreditsUsed: Dollars          // What the credits of other sections that came through it use this
                                       // year, before this credit. No module covers them.
  )

  // Schedule P (540), line 24. CA_RTC_17062_AMT figures it.
  datatype TentativeMinimumTax = NoScheduleP | OnScheduleP(amount: Dollars)

  datatype Facts = Facts(
    netTax: Dollars,                   // § 17039(a), Form 540 line 35: CA_RTC_17041_TaxBrackets
    creditsBefore: Dollars,            // What the credits of § 17039(a)(1) to (6) use on this return. The
                                       // other state tax credit is in CA_RTC_18001. No module has the rest.
    filmCredit: Dollars,               // What the credit of § 17053.98.1 uses. No module covers it.
    tentativeMinimumTax: TentativeMinimumTax,
    entityCredits: seq<EntityCredit>,
    carryovers: seq<Carryover>,
    llcs: seq<DisregardedLlc>
  )

  predicate KnownLlc(holding: Holding, llcs: seq<DisregardedLlc>) {
    holding.HeldByLlc? ==> holding.llc < |llcs|
  }

  // A taxable year ends in the calendar year in which it begins, or in the next one. What the entity
  // paid by a later date is not less than what it paid by an earlier one.
  predicate ValidElection(e: Election) {
    && e.yearBegins <= e.yearEnds <= e.yearBegins + 1
    && e.priorYearElectiveTax >= 0
    && 0 <= e.paidByJune15 <= e.paidByThePostponedDate <= e.paidInAll
  }

  predicate ValidEntityCredit(row: EntityCredit, llcs: seq<DisregardedLlc>) {
    && KnownLlc(row.holding, llcs)
    && match row.source
       case ReportedOnK1(credit) => credit >= 0
       // A trust reports what it passes on, so a beneficiary's credit is not figured from the election.
       case FromElection(election) => ValidElection(election) && !row.holding.HeldByTrust?
  }

  // Each LLC that a credit names is on the list, and no amount that cannot be below 0 is. Without the
  // first, a credit through an LLC that is not listed would have no limit (§ 17039(g)).
  predicate ValidFacts(f: Facts) {
    && f.netTax >= 0
    && f.creditsBefore >= 0
    && f.filmCredit >= 0
    && (f.tentativeMinimumTax.OnScheduleP? ==> f.tentativeMinimumTax.amount >= 0)
    && (forall i :: 0 <= i < |f.entityCredits| ==> ValidEntityCredit(f.entityCredits[i], f.llcs))
    && (forall i :: 0 <= i < |f.carryovers| ==>
          KnownLlc(f.carryovers[i].holding, f.llcs) && f.carryovers[i].amount >= 0)
    && (forall i :: 0 <= i < |f.llcs| ==> f.llcs[i].otherCreditsUsed >= 0)
  }

  datatype SchedulePLine21 = NotFiled | Line21(a: Dollars, b: Dollars, c: Dollars, d: Dollars)

  datatype ReturnSnapshot = ReturnSnapshot(
    columnC: seq<Dollars>,             // Form FTB 3804-CR, Part I, column (c): each row on every copy
    partILine2: Dollars,               // Part I line 2, added over the copies
    line1: Dollars,                    // Part II, lines 1 to 5
    line2: Dollars,
    line3: Dollars,
    line4: Dollars,
    line5: Dollars,
    schedulePLine21: SchedulePLine21,
    creditOnForm540: Dollars           // Code 242 on line 43 or 44, or its part of line 45
  )

  // ---------------------------------------------------------------------------
  // The entity: its election and its tax (§§ 19900, 19902 and 19904)
  // ---------------------------------------------------------------------------

  // § 19902(a) and (b).
  predicate Clause_19902_QualifiedEntity(e: Election) {
    && e.taxedAsPartnershipOrSCorporation
    && e.everyOwnerIsATaxpayerOrCorporation
    && !e.publiclyTraded
    && !e.inCombinedReport
  }

  // § 18572(a) and (b): what the entity paid by its June 15 date, or by the date to which the state
  // postpones it after a disaster.
  function Clause_18572_PaidInTime(e: Election): Dollars {
    if e.deadlinePostponed then e.paidByThePostponedDate else e.paidByJune15
  }

  // § 19904(a)(2)(A): "either 50 percent of the elective tax paid the prior taxable year or one
  // thousand dollars ($1,000), whichever is greater".
  predicate Clause_19904_a_2_JunePaymentMade(e: Election) {
    var paid := Clause_18572_PaidInTime(e);
    if !e.yearHasAJune15 && ACTIVE_NO_JUNE_15_RULE.chosen == NoPaymentIsRequired then true
    else
      && paid >= JUNE_LEAST_a2A.value
      && paid * PERCENT >= JUNE_SHARE_a2A.value * e.priorYearElectiveTax
  }

  // § 19904(b): "if no payment is made as required ... the qualified entity may not make the election".
  // For 2021 one payment was due, with the return (§ 19904(a)(1)).
  predicate Clause_19904_b_MayElect(e: Election) {
    JUNE_FROM_b.value <= e.yearBegins < JUNE_BEFORE_b.value ==> Clause_19904_a_2_JunePaymentMade(e)
  }

  // § 19900(a)(1) and (d).
  predicate Clause_19900_ElectionMade(e: Election) {
    && ELECTION_FROM_a1.value <= e.yearBegins < ELECTION_BEFORE_a1.value
    && e.doingBusinessInCalifornia
    && e.onOriginalTimelyReturn
    && Clause_19902_QualifiedEntity(e)
    && Clause_19904_b_MayElect(e)
  }

  // § 19900(a): the entity's tax, on the income of all the owners who consent.
  function Clause_19900_a_ElectiveTax(e: Election): Dollars {
    RoundRatio(
      (TAX_RATE_a1.value * TENTHS + TAX_RATE_TENTHS_a1.value) * Pos(e.qualifiedNetIncome),
      PERCENT * TENTHS)
  }

  // ---------------------------------------------------------------------------
  // The owner's credit for one entity (§ 17052.10(a), (b), (d) and (e))
  // ---------------------------------------------------------------------------

  // (b)(3): a partner, shareholder or member that is a taxpayer of § 17004 "excluding partnerships".
  // (B) leaves out a disregarded business entity and its members. (C) puts a disregarded LLC back.
  predicate Clause_17052_10_b_3_QualifiedTaxpayer(holding: Holding) {
    match holding
    case HeldDirectly => true
    case HeldByLlc(_) => true
    case HeldByOtherDisregardedEntity => false
    case HeldByTrust => ACTIVE_TRUST_RULE.chosen == PassesToTheBeneficiary
    case HeldByPartnership => false
  }

  // The owner's year that includes the share of the entity's year.
  predicate Clause_17851_InTheOwnersYear(taxYear: int, e: Election) {
    match ACTIVE_OWNERS_YEAR_RULE.chosen
    case YearInWhichTheEntitysYearEnds => e.yearEnds == taxYear
    case YearInWhichTheEntitysYearBegins => e.yearBegins == taxYear
  }

  // (a): the owner's year begins in 2021 to 2025.
  predicate Clause_17052_10_a_OwnersYear(taxYear: int, e: Election) {
    && OWNER_FROM_a.value <= taxYear < OWNER_BEFORE_a.value
    && Clause_17851_InTheOwnersYear(taxYear, e)
  }

  // (d): "Notwithstanding subdivision (a)", the owner's 2026 return has the credit of an entity that
  // files "on a fiscal year basis" for a year that begins in 2025. A fiscal year ends in the next year
  // (IRC § 441(e)).
  predicate Clause_17052_10_d_FiscalYear(taxYear: int, e: Election) {
    && FISCAL_FROM_d.value <= e.yearBegins < FISCAL_BEFORE_d.value
    && e.yearEnds == e.yearBegins + 1
    && FISCAL_OWNER_FROM_d.value <= taxYear < FISCAL_OWNER_BEFORE_d.value
  }

  // (b)(2): 9.3 percent of the owner's guaranteed payments and share of income. A loss gives no credit.
  function Clause_17052_10_b_2_QualifiedAmount(e: Election): Dollars {
    RoundRatio(
      (CREDIT_RATE_b2.value * TENTHS + CREDIT_RATE_TENTHS_b2.value) * Pos(e.guaranteedPayments + e.shareOfIncome),
      PERCENT * TENTHS)
  }

  // (e)(1)(B): "Payments made for the taxable year exceed the elective tax computed under Part 10.4".
  // The tax is the entity's, not one owner's part of it.
  predicate Clause_17052_10_e_1_B_LosesTheCredit(e: Election) {
    match ACTIVE_OVERPAYMENT_RULE.chosen
    case OnlyTheCreditAboveTheShare => false
    case TheWholeCredit => e.paidInAll > Clause_19900_a_ElectiveTax(e)
  }

  predicate Clause_3804CR_E_LosesTheCredit(e: Election) {
    match ACTIVE_UNPAID_BALANCE_RULE.chosen
    case OwnersCreditStands => false
    case NoCreditUntilPaid => e.paidInAll < Clause_19900_a_ElectiveTax(e)
  }

  // (e)(1)(A) and (C) are the election itself: Clause_19900_ElectionMade.
  function Clause_17052_10_Credit(taxYear: int, e: Election): Dollars {
    if && (Clause_17052_10_a_OwnersYear(taxYear, e) || Clause_17052_10_d_FiscalYear(taxYear, e))
       && Clause_19900_ElectionMade(e)
       && e.ownerConsented
       && !Clause_17052_10_e_1_B_LosesTheCredit(e)
       && !Clause_3804CR_E_LosesTheCredit(e)
    then Clause_17052_10_b_2_QualifiedAmount(e)
    else 0
  }

  // § 18623(a)(2): cents on the Schedule K-1 become whole dollars on the form.
  function Clause_18623_a_WholeDollars(amount: Cents): Dollars {
    RoundRatio(amount, HALF_DOLLAR_a2.value + HALF_DOLLAR_a2.value)
  }

  // ---------------------------------------------------------------------------
  // Form FTB 3804-CR, Part I and Part II lines 1 to 3
  // ---------------------------------------------------------------------------

  // § 17039(e)(3): "In the case of spouses who file separate returns, the credit may be taken by either
  // or equally divided between them".
  function Clause_17039_e_3_ThisReturnsPart(credit: Dollars, part: SpousesPart): Dollars {
    match part
    case WholeCredit => credit
    case HalfOfTheCredit => RoundRatio(credit, EQUAL_PARTS_e3)
    case TheSpouseHasTheCredit => 0
  }

  function Clause_3804CR_ColumnC(taxYear: int, row: EntityCredit): Dollars {
    if !Clause_17052_10_b_3_QualifiedTaxpayer(row.holding) then 0
    else
      var credit := match row.source
        case ReportedOnK1(credit) => Clause_18623_a_WholeDollars(credit)
        case FromElection(election) => Clause_17052_10_Credit(taxYear, election);
      Clause_17039_e_3_ThisReturnsPart(credit, row.part)
  }

  function ColumnC(f: Facts): seq<Dollars> {
    seq(|f.entityCredits|, i requires 0 <= i < |f.entityCredits| =>
      Clause_3804CR_ColumnC(TAX_YEAR, f.entityCredits[i]))
  }

  // "Add the amounts in column (c)", and then the total "from all form(s) FTB 3804-CR, Part I, line 2".
  function Clause_3804CR_PartII_Line1(f: Facts): Dollars {
    SumSeq(ColumnC(f))
  }

  // (c): "carried over to reduce the 'net tax' in the following taxable year, and succeeding four years".
  predicate Clause_17052_10_c_InTheFiveYears(taxYear: int, creditYear: int) {
    creditYear + 1 <= taxYear <= creditYear + 1 + SUCCEEDING_YEARS_c
  }

  function Clause_17052_10_c_Carryover(taxYear: int, one: Carryover): Dollars {
    if Clause_17052_10_c_InTheFiveYears(taxYear, one.creditYear) then one.amount else 0
  }

  function CarryoverAmounts(f: Facts): seq<Dollars> {
    seq(|f.carryovers|, i requires 0 <= i < |f.carryovers| =>
      Clause_17052_10_c_Carryover(TAX_YEAR, f.carryovers[i]))
  }

  function Clause_3804CR_PartII_Line2(f: Facts): Dollars {
    SumSeq(CarryoverAmounts(f))
  }

  function Clause_3804CR_PartII_Line3(f: Facts): Dollars {
    Clause_3804CR_PartII_Line1(f) + Clause_3804CR_PartII_Line2(f)
  }

  // ---------------------------------------------------------------------------
  // The limit for a disregarded LLC (§ 17039(g))
  // ---------------------------------------------------------------------------

  // (g)(2): "The amount of any credit otherwise allowed under this part, including any credit carryover
  // from prior years". So this year's credits through the LLC and its carryovers are one amount.
  function Clause_17039_g_2_CreditsOfTheLlc(f: Facts, llc: nat): Dollars {
    SumSeq(seq(|f.entityCredits|, i requires 0 <= i < |f.entityCredits| =>
      if f.entityCredits[i].holding == HeldByLlc(llc) then ColumnC(f)[i] else 0))
    + SumSeq(seq(|f.carryovers|, i requires 0 <= i < |f.carryovers| =>
      if f.carryovers[i].holding == HeldByLlc(llc) then CarryoverAmounts(f)[i] else 0))
  }

  // (g)(2): the excess of the regular tax "including income attributable to the disregarded business
  // entity" over the tax without it. When the first is less, "a credit shall not be allowed".
  function Clause_17039_g_2_Limit(llc: DisregardedLlc): Dollars {
    match ACTIVE_LLC_LIMIT_RULE.chosen
    case EachCreditOnItsOwn => Pos(llc.addedTax)
    case AllCreditsTogether => Pos(Pos(llc.addedTax) - llc.otherCreditsUsed)
  }

  // (g)(3): what the limit holds back "may be carried over".
  function Clause_17039_g_3_HeldBack(f: Facts): Dollars {
    SumSeq(seq(|f.llcs|, i requires 0 <= i < |f.llcs| =>
      Pos(Clause_17039_g_2_CreditsOfTheLlc(f, i) - Clause_17039_g_2_Limit(f.llcs[i]))))
  }

  // ---------------------------------------------------------------------------
  // The tax that this credit can reduce (§ 17039(a) and (c)), and Part II lines 4 and 5
  // ---------------------------------------------------------------------------

  // § 17039.4(j): from 2024 to 2029 "the credits listed in subdivision (c) shall be applied after any
  // business credits". The credit of § 17053.98.1 is a business credit.
  predicate Clause_17039_4_j_BusinessCreditsFirst(taxYear: int) {
    && ACTIVE_FILM_CREDIT_RULE.chosen == BusinessCreditsFirst
    && BUSINESS_FROM_a.value <= taxYear < BUSINESS_BEFORE_a.value
  }

  // § 17039(a): "Credits shall be allowed against 'net tax' in the following order". This credit is in
  // (7), after the other state tax credit in (6).
  function Clause_17039_a_7_TaxBalance(taxYear: int, f: Facts): Dollars {
    if Clause_17039_4_j_BusinessCreditsFirst(taxYear) || taxYear < FILM_FROM_a10.value
    then Pos(f.netTax - f.creditsBefore - f.filmCredit)
    else Pos(f.netTax - f.creditsBefore)
  }

  // § 17039(c)(1)(AD): this credit can take the tax below the tentative minimum tax.
  function Clause_17039_c_1_Limit(taxYear: int, f: Facts): Dollars {
    var balance := Clause_17039_a_7_TaxBalance(taxYear, f);
    match f.tentativeMinimumTax
    case NoScheduleP => balance
    case OnScheduleP(minimum) =>
      if ACTIVE_MINIMUM_TAX_RULE.chosen == MayGoBelow && taxYear >= BELOW_MINIMUM_FROM_c1AD.value then balance
      else Pos(balance - minimum)
  }

  // Line 4: the credit used this year.
  function Clause_3804CR_PartII_Line4(f: Facts): Dollars {
    Min(Clause_3804CR_PartII_Line3(f) - Clause_17039_g_3_HeldBack(f), Clause_17039_c_1_Limit(TAX_YEAR, f))
  }

  // Line 5: "Subtract line 4 from line 3". § 17052.10(c) carries over what exceeds the net tax, and
  // § 17039(g)(3) what the LLC's limit holds back.
  function Clause_3804CR_PartII_Line5(f: Facts): Dollars {
    Clause_3804CR_PartII_Line3(f) - Clause_3804CR_PartII_Line4(f)
  }

  // Schedule P (540), line 21, columns (a) to (d).
  function Clause_ScheduleP_Line21(f: Facts): SchedulePLine21 {
    match f.tentativeMinimumTax
    case NoScheduleP => NotFiled
    case OnScheduleP(_) => Line21(
      a := Clause_3804CR_PartII_Line3(f),
      b := Clause_3804CR_PartII_Line4(f),
      c := Clause_17039_a_7_TaxBalance(TAX_YEAR, f) - Clause_3804CR_PartII_Line4(f),
      d := Clause_3804CR_PartII_Line5(f))
  }

  // ---------------------------------------------------------------------------
  // Declarative specification and runtime checker
  // ---------------------------------------------------------------------------

  function LawfulReturn(f: Facts): ReturnSnapshot {
    ReturnSnapshot(
      columnC := ColumnC(f),
      partILine2 := Clause_3804CR_PartII_Line1(f),
      line1 := Clause_3804CR_PartII_Line1(f),
      line2 := Clause_3804CR_PartII_Line2(f),
      line3 := Clause_3804CR_PartII_Line3(f),
      line4 := Clause_3804CR_PartII_Line4(f),
      line5 := Clause_3804CR_PartII_Line5(f),
      schedulePLine21 := Clause_ScheduleP_Line21(f),
      creditOnForm540 := Clause_3804CR_PartII_Line4(f)
    )
  }

  predicate ReturnObeys_CA_RTC_17052_10(f: Facts, r: ReturnSnapshot) {
    ValidFacts(f) && r == LawfulReturn(f)
  }

  function CheckLine(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("Cal. R&TC § 17052.10", clause, reason, expected, actual)]
  }

  function CheckRows(expected: seq<Dollars>, actual: seq<Dollars>): seq<ClauseViolation>
    ensures |CheckRows(expected, actual)| == 0 <==> expected == actual
  {
    if |expected| != |actual| then
      [ClauseViolation("Cal. R&TC § 17052.10", "3804-CR/I rows", "One row for each electing entity", |expected|, |actual|)]
    else if |expected| == 0 then []
    else
      assert expected == [expected[0]] + expected[1..] && actual == [actual[0]] + actual[1..];
      CheckLine("17052.10(b)(2)/I.1(c)", "9.3 percent of the owner's share, in whole dollars", expected[0], actual[0])
      + CheckRows(expected[1..], actual[1..])
  }

  function CheckScheduleP(expected: SchedulePLine21, actual: SchedulePLine21): seq<ClauseViolation>
    ensures |CheckScheduleP(expected, actual)| == 0 <==> expected == actual
  {
    match (expected, actual)
    case (NotFiled, NotFiled) => []
    case (Line21(a, b, c, d), Line21(a', b', c', d')) =>
      CheckLine("Sch P/L21(a)", "The credit available, line 3 of form FTB 3804-CR", a, a')
      + CheckLine("Sch P/L21(b)", "The credit used, up to the tax that is left", b, b')
      + CheckLine("Sch P/L21(c)", "The tax that is left after this credit", c, c')
      + CheckLine("Sch P/L21(d)", "Column (a) less column (b)", d, d')
    case (_, _) =>
      [ClauseViolation("Cal. R&TC § 17052.10", "Sch P/L21", "Line 21 is there when Schedule P (540) files", 0, 0)]
  }

  function Check_CA_RTC_17052_10(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_17052_10(f, r)| == 0 <==> ReturnObeys_CA_RTC_17052_10(f, r)
  {
    var e := LawfulReturn(f);
    CheckLine("17052.10/facts", "Each LLC is on the list, and no amount is below 0", 1, if ValidFacts(f) then 1 else 0)
    + CheckRows(e.columnC, r.columnC)
    + CheckLine("3804-CR/I.2", "The amounts in column (c) added", e.partILine2, r.partILine2)
    + CheckLine("3804-CR/II.1", "Part I line 2 of every copy", e.line1, r.line1)
    + CheckLine("17052.10(c)/II.2", "The carryovers of the five years before", e.line2, r.line2)
    + CheckLine("3804-CR/II.3", "Line 1 plus line 2", e.line3, r.line3)
    + CheckLine("17039/II.4", "Up to the tax left after the credits before it, and up to each LLC's limit", e.line4, r.line4)
    + CheckLine("17052.10(c)/II.5", "Line 3 less line 4", e.line5, r.line5)
    + CheckScheduleP(e.schedulePLine21, r.schedulePLine21)
    + CheckLine("540/L43 to 45", "The credit used, with code 242", e.creditOnForm540, r.creditOnForm540)
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage and citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_19902_QualifiedEntity", [
        CaSourceIds.CA_RTC_s19902__a,
        CaSourceIds.CA_RTC_s19902__b,
        CaSourceIds.CA_RTC_s17052_10__b_1
      ]),
      ClauseCitation("Clause_18572_PaidInTime", [CaSourceIds.CA_RTC_s18572__a, CaSourceIds.CA_RTC_s18572__b]),
      ClauseCitation("Clause_19904_a_2_JunePaymentMade", [CaSourceIds.CA_RTC_s19904__a_2]),
      ClauseCitation("Clause_19904_b_MayElect", [CaSourceIds.CA_RTC_s19904__b]),
      ClauseCitation("Clause_19900_ElectionMade", [
        CaSourceIds.CA_RTC_s19900__a,
        CaSourceIds.CA_RTC_s19900__d,
        CaSourceIds.CA_RTC_s17052_10__e
      ]),
      ClauseCitation("Clause_19900_a_ElectiveTax", [CaSourceIds.CA_RTC_s19900__a]),
      ClauseCitation("Clause_17052_10_b_3_QualifiedTaxpayer", [
        CaSourceIds.CA_RTC_s17052_10__b_3,
        CaSourceIds.CA_RTC_s17052_10__b_3_A,
        CaSourceIds.CA_RTC_s17052_10__b_3_B,
        CaSourceIds.CA_RTC_s17052_10__b_3_C,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__b_definitions__b02,
        CaSourceIds.CORPUS_ca_541_sched_k1_inst_2025__line_13d_other_credits__b02
      ]),
      ClauseCitation("Clause_17039_e_3_ThisReturnsPart", [
        CaSourceIds.CA_RTC_s17039__e,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01
      ]),
      ClauseCitation("Clause_17851_InTheOwnersYear", [
        CaSourceIds.CA_RTC_s17851__text,
        CaSourceIds.CA_RTC_s17087_5__a,
        CaSourceIds.CORPUS_ca_565_sched_k1_inst_2025__e_unitary_partners__b02,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01
      ]),
      ClauseCitation("Clause_17052_10_a_OwnersYear", [CaSourceIds.CA_RTC_s17052_10__a]),
      ClauseCitation("Clause_17052_10_d_FiscalYear", [CaSourceIds.CA_RTC_s17052_10__d, CaSourceIds.CA_RTC_s17052_10__j]),
      ClauseCitation("Clause_17052_10_b_2_QualifiedAmount", [CaSourceIds.CA_RTC_s17052_10__b_2]),
      ClauseCitation("Clause_17052_10_e_1_B_LosesTheCredit", [CaSourceIds.CA_RTC_s17052_10__e]),
      ClauseCitation("Clause_3804CR_E_LosesTheCredit", [
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01
      ]),
      ClauseCitation("Clause_17052_10_Credit", [
        CaSourceIds.CA_RTC_s17052_10__a,
        CaSourceIds.CA_RTC_s17052_10__b_3_A,
        CaSourceIds.CA_RTC_s19900__c
      ]),
      ClauseCitation("Clause_18623_a_WholeDollars", [CaSourceIds.CA_RTC_s18623__a]),
      ClauseCitation("Clause_3804CR_ColumnC", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_column_c_pte_elective_tax_credit_s__b01
      ]),
      ClauseCitation("Clause_3804CR_PartII_Line1", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_1_total_credit_from_electing_qualified_ptes__b01
      ]),
      ClauseCitation("Clause_17052_10_c_InTheFiveYears", [
        CaSourceIds.CA_RTC_s17052_10__c,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__f_carryover__b01
      ]),
      ClauseCitation("Clause_17052_10_c_Carryover", [CaSourceIds.CA_RTC_s17052_10__c]),
      ClauseCitation("Clause_3804CR_PartII_Line2", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_2_credit_carryover_from_prior_year__b01
      ]),
      ClauseCitation("Clause_3804CR_PartII_Line3", [CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_17039_g_2_CreditsOfTheLlc", [CaSourceIds.CA_RTC_s17039__g_1, CaSourceIds.CA_RTC_s17039__g_2]),
      ClauseCitation("Clause_17039_g_2_Limit", [
        CaSourceIds.CA_RTC_s17039__g_2,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__e_limitations__b01
      ]),
      ClauseCitation("Clause_17039_g_3_HeldBack", [CaSourceIds.CA_RTC_s17039__g_3]),
      ClauseCitation("Clause_17039_4_j_BusinessCreditsFirst", [
        CaSourceIds.CA_RTC_s17039_4__a,
        CaSourceIds.CA_RTC_s17039_4__c,
        CaSourceIds.CA_RTC_s17039_4__c_5,
        CaSourceIds.CA_RTC_s17039_4__j,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__how_to_compute_the_limitation__b01
      ]),
      ClauseCitation("Clause_17039_a_7_TaxBalance", [
        CaSourceIds.CA_RTC_s17039__a,
        CaSourceIds.CA_RTC_s17039__a_1,
        CaSourceIds.CA_RTC_s17039__a_2,
        CaSourceIds.CA_RTC_s17039__a_3,
        CaSourceIds.CA_RTC_s17039__a_4,
        CaSourceIds.CA_RTC_s17039__a_5,
        CaSourceIds.CA_RTC_s17039__a_6,
        CaSourceIds.CA_RTC_s17039__a_7,
        CaSourceIds.CA_RTC_s17039__a_10,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__pass_through_entity_pte_elective_tax_credit__b01
      ]),
      ClauseCitation("Clause_17039_c_1_Limit", [
        CaSourceIds.CA_RTC_s17039__c_1,
        CaSourceIds.CA_RTC_s17039__c_1_AD,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__general_information__b03
      ]),
      ClauseCitation("Clause_3804CR_PartII_Line4", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3804cr_inst_2025__line_4_credit_claimed__b01,
        CaSourceIds.CORPUS_ca_540_inst_2025__line_43_through_line_45_additional_special_credits__b01
      ]),
      ClauseCitation("Clause_3804CR_PartII_Line5", [
        CaSourceIds.CORPUS_ca_3804cr_face_2025__face_part_ii__b01,
        CaSourceIds.CA_RTC_s17052_10__c
      ]),
      ClauseCitation("Clause_ScheduleP_Line21", [
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_iii__b04,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__column_a_through_column_d_instructions__b01
      ])
    ]
  }

  function OutOfScope(ids: seq<string>, reason: string): seq<OutOfScopeBlock> {
    seq(|ids|, i requires 0 <= i < |ids| => OutOfScopeBlock(ids[i], reason))
  }

  // § 17039(c)(1): the other credits that can go below the tentative minimum tax.
  function OtherCreditsBelowTheMinimum(): seq<string> {
    [
      CaSourceIds.CA_RTC_s17039__c_1_A, CaSourceIds.CA_RTC_s17039__c_1_B, CaSourceIds.CA_RTC_s17039__c_1_C,
      CaSourceIds.CA_RTC_s17039__c_1_D, CaSourceIds.CA_RTC_s17039__c_1_E, CaSourceIds.CA_RTC_s17039__c_1_F,
      CaSourceIds.CA_RTC_s17039__c_1_G, CaSourceIds.CA_RTC_s17039__c_1_H, CaSourceIds.CA_RTC_s17039__c_1_I,
      CaSourceIds.CA_RTC_s17039__c_1_J, CaSourceIds.CA_RTC_s17039__c_1_K, CaSourceIds.CA_RTC_s17039__c_1_L,
      CaSourceIds.CA_RTC_s17039__c_1_M, CaSourceIds.CA_RTC_s17039__c_1_N, CaSourceIds.CA_RTC_s17039__c_1_O,
      CaSourceIds.CA_RTC_s17039__c_1_P, CaSourceIds.CA_RTC_s17039__c_1_Q, CaSourceIds.CA_RTC_s17039__c_1_R,
      CaSourceIds.CA_RTC_s17039__c_1_S, CaSourceIds.CA_RTC_s17039__c_1_T, CaSourceIds.CA_RTC_s17039__c_1_U,
      CaSourceIds.CA_RTC_s17039__c_1_V, CaSourceIds.CA_RTC_s17039__c_1_W, CaSourceIds.CA_RTC_s17039__c_1_X,
      CaSourceIds.CA_RTC_s17039__c_1_Y, CaSourceIds.CA_RTC_s17039__c_1_Z, CaSourceIds.CA_RTC_s17039__c_1_AA,
      CaSourceIds.CA_RTC_s17039__c_1_AB, CaSourceIds.CA_RTC_s17039__c_1_AC, CaSourceIds.CA_RTC_s17039__c_1_AE,
      CaSourceIds.CA_RTC_s17039__c_1_AF, CaSourceIds.CA_RTC_s17039__c_1_AG, CaSourceIds.CA_RTC_s17039__c_1_AH,
      CaSourceIds.CA_RTC_s17039__c_1_AI
    ]
  }

  // § 17039.4 but for (a), (c), (c)(5) and (j): the limit on business credits, and the other credits
  // that it leaves out.
  function LimitOnBusinessCredits(): seq<string> {
    [
      CaSourceIds.CA_RTC_s17039_4__b, CaSourceIds.CA_RTC_s17039_4__c_1, CaSourceIds.CA_RTC_s17039_4__c_2,
      CaSourceIds.CA_RTC_s17039_4__c_3, CaSourceIds.CA_RTC_s17039_4__c_4, CaSourceIds.CA_RTC_s17039_4__c_6,
      CaSourceIds.CA_RTC_s17039_4__c_7, CaSourceIds.CA_RTC_s17039_4__c_8, CaSourceIds.CA_RTC_s17039_4__c_9,
      CaSourceIds.CA_RTC_s17039_4__c_10, CaSourceIds.CA_RTC_s17039_4__c_11, CaSourceIds.CA_RTC_s17039_4__c_12,
      CaSourceIds.CA_RTC_s17039_4__d, CaSourceIds.CA_RTC_s17039_4__e, CaSourceIds.CA_RTC_s17039_4__f,
      CaSourceIds.CA_RTC_s17039_4__g, CaSourceIds.CA_RTC_s17039_4__h, CaSourceIds.CA_RTC_s17039_4__i,
      CaSourceIds.CA_RTC_s17039_4__k, CaSourceIds.CA_RTC_s17039_4__l, CaSourceIds.CA_RTC_s17039_4__m,
      CaSourceIds.CA_RTC_s17039_4__n, CaSourceIds.CA_RTC_s17039_4__o
    ]
  }

  function OtherWordsOnPostponement(): seq<string> {
    [
      CaSourceIds.CA_RTC_s18572__c, CaSourceIds.CA_RTC_s18572__d_1, CaSourceIds.CA_RTC_s18572__d_2,
      CaSourceIds.CA_RTC_s18572__d_2_A, CaSourceIds.CA_RTC_s18572__d_2_B, CaSourceIds.CA_RTC_s18572__d_2_C,
      CaSourceIds.CA_RTC_s18572__d_2_D, CaSourceIds.CA_RTC_s18572__d_2_E, CaSourceIds.CA_RTC_s18572__d_2_E_i,
      CaSourceIds.CA_RTC_s18572__d_2_E_ii, CaSourceIds.CA_RTC_s18572__d_2_E_iii, CaSourceIds.CA_RTC_s18572__d_2_E_iv,
      CaSourceIds.CA_RTC_s18572__d_2_E_v, CaSourceIds.CA_RTC_s18572__d_2_E_vi, CaSourceIds.CA_RTC_s18572__e,
      CaSourceIds.CA_RTC_s18572__f
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17052_10_PteCredit",
      coveredSections := [
        CaSourceIds.SEC_CA_RTC_s17052_10,
        CaSourceIds.SEC_CA_RTC_s17039,
        CaSourceIds.SEC_CA_RTC_s17039_4,
        CaSourceIds.SEC_CA_RTC_s17851,
        CaSourceIds.SEC_CA_RTC_s17087_5,
        CaSourceIds.SEC_CA_RTC_s18572,
        CaSourceIds.SEC_CA_RTC_s19900,
        CaSourceIds.SEC_CA_RTC_s19902,
        CaSourceIds.SEC_CA_RTC_s19904
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__b, "The words that open the definitions in (b)(1) to (3)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__f, "The other state tax credit is figured as if this credit did not reduce the net tax: CA_RTC_18001_OtherStateTaxCredit."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__g, "It lets the Board adopt regulations. The Board has adopted none that changes an amount here."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__h, "It states the Legislature's goal and sets no amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__i, "The dates of the 2022 amendments, which include 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17052_10__k, "The section ends on December 1, 2027, after the 2025 return."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__a_8, "The credit of § 17052.11 starts in 2026."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__a_9, "These credits come after this one, so they do not change its amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__a_11, "The credit of § 17039.5 starts in 2027."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__a_12, "Withholding comes after this credit, so it does not change its amount."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__b, "The order inside one paragraph of (a). This credit is the only one in its paragraph."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__c_2, "A credit that the minimum tax denies. This credit is not one, by (c)(1)(AD)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__d, "Carryovers of repealed credits. What they use is in creditsBefore, an input that no module covers."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__f, "A credit figured at the partnership. The law figures this one from each owner's own share (§ 17052.10(b)(2))."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__h, "A credit of an entity's fiscal year after the credit has ended. For 2025 this credit has not ended."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__i, "The dates of the 2022 amendments to this section, which include 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17039__j, "The dates of the 2023 amendments. They concern the motion picture credits."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17087_5__b, "Distributions after an S corporation ends. They do not change an owner's share of income."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19900__b, "The entity's tax is added to its other taxes, and the entity pays it. It is not on the owner's return."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19900__e, "The dates of the 2022 amendments, which include 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19902__c, "The dates of the 2022 amendments, which include 2025."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19904__a, "The words that open the due dates in (a)(1) and (2)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19904__a_1, "The due date for 2021 only. A late payment does not end that year's election."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19904__c, "The entity's other filing duties do not change."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s19904__d, "It lets the Board adopt regulations. The Board has adopted none that changes an amount here.")
      ] + OutOfScope(OtherCreditsBelowTheMinimum(), "Another credit. What it uses is in creditsBefore or filmCredit, or it comes after this one.")
      + OutOfScope(LimitOnBusinessCredits(), "Not covered: the $5,000,000 limit on business credits. It changes what they use, an input here, and not this credit.")
      + OutOfScope(OtherWordsOnPostponement(), "How the state sets a postponement, and who can ask for more time. The result is an input, deadlinePostponed.")
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // An entity's year gives the owner a credit on one return and not on two, a fiscal year too.
  lemma Theorem_OneReturnHasTheCredit(e: Election, first: int, second: int)
    requires Clause_17052_10_Credit(first, e) > 0 && Clause_17052_10_Credit(second, e) > 0
    ensures first == second
  {}

  // § 17052.10(d): the credit for the fiscal year that begins in 2025 is on the 2026 return, not 2025.
  lemma Theorem_FiscalYearOf2025(e: Election)
    requires e.yearBegins == FISCAL_FROM_d.value && e.yearEnds == FISCAL_FROM_d.value + 1
    requires Clause_19900_ElectionMade(e) && e.ownerConsented
    ensures Clause_17052_10_Credit(TAX_YEAR, e) == 0
    ensures Clause_17052_10_Credit(TAX_YEAR + 1, e) == Clause_17052_10_b_2_QualifiedAmount(e)
  {}

  // An entity that paid its own tax to the dollar has neither paid too much nor too little, whatever
  // part of it one owner has.
  lemma Theorem_ExactPaymentIsNoError(e: Election)
    requires e.paidInAll == Clause_19900_a_ElectiveTax(e)
    ensures !Clause_17052_10_e_1_B_LosesTheCredit(e) && !Clause_3804CR_E_LosesTheCredit(e)
  {}

  // The credits of two owners add up to the entity's tax, within a dollar of rounding.
  lemma Theorem_OwnersCreditsAreTheEntitysTax(one: Election, other: Election)
    requires one.guaranteedPayments + one.shareOfIncome >= 0
    requires other.guaranteedPayments + other.shareOfIncome >= 0
    requires one.qualifiedNetIncome
             == one.guaranteedPayments + one.shareOfIncome + other.guaranteedPayments + other.shareOfIncome
    ensures
      var credits := Clause_17052_10_b_2_QualifiedAmount(one) + Clause_17052_10_b_2_QualifiedAmount(other);
      -1 <= credits - Clause_19900_a_ElectiveTax(one) <= 1
  {}

  // § 17052.10(c): the first credits are of 2021, and 2026 is still in their five years. So no part of
  // the carryover to 2025 or to 2026 has ended, and the year of each part does not matter.
  lemma Theorem_NoCarryoverEndsYet(one: Carryover)
    requires OWNER_FROM_a.value <= one.creditYear < TAX_YEAR
    ensures Clause_17052_10_c_Carryover(TAX_YEAR, one) == one.amount
    ensures Clause_17052_10_c_Carryover(TAX_YEAR + 1, one) == one.amount
  {}

  // An entity that did not exist on June 15, or whose date the state postponed, can elect.
  lemma Theorem_ElectionWithNoPaymentByJune15(e: Election)
    requires e.paidByJune15 == 0 && e.priorYearElectiveTax == 0
    requires !e.yearHasAJune15 || (e.deadlinePostponed && e.paidByThePostponedDate >= JUNE_LEAST_a2A.value)
    ensures Clause_19904_b_MayElect(e)
  {}

  lemma RowsNotBelowZero(f: Facts)
    requires ValidFacts(f)
    ensures AllNonNeg(ColumnC(f)) && AllNonNeg(CarryoverAmounts(f))
  {
    forall i | 0 <= i < |f.entityCredits| ensures ColumnC(f)[i] >= 0 {
      var row := f.entityCredits[i];
      var whole := row.(part := WholeCredit);
      if row.source.ReportedOnK1? {
        RoundRatioNonNeg(row.source.credit, HALF_DOLLAR_a2.value + HALF_DOLLAR_a2.value);
      } else {
        var e := row.source.election;
        RoundRatioNonNeg(
          (CREDIT_RATE_b2.value * TENTHS + CREDIT_RATE_TENTHS_b2.value) * Pos(e.guaranteedPayments + e.shareOfIncome),
          PERCENT * TENTHS);
      }
      RoundRatioNonNeg(Clause_3804CR_ColumnC(TAX_YEAR, whole), EQUAL_PARTS_e3);
    }
  }

  // With no LLC, the credit takes the tax that is left, down to 0 and below the tentative minimum tax
  // (§ 17039(c)(1)(AD)). It takes no more than that, so it reduces no tax outside "net tax".
  lemma Theorem_TheCreditTakesTheTaxThatIsLeft(f: Facts)
    requires ValidFacts(f) && f.llcs == []
    ensures 0 <= Clause_3804CR_PartII_Line4(f) <= Clause_17039_a_7_TaxBalance(TAX_YEAR, f)
    ensures Clause_3804CR_PartII_Line3(f) >= Clause_17039_a_7_TaxBalance(TAX_YEAR, f) ==>
      Clause_3804CR_PartII_Line4(f) == Clause_17039_a_7_TaxBalance(TAX_YEAR, f)
    ensures Clause_3804CR_PartII_Line5(f) >= 0
  {
    RowsNotBelowZero(f);
    SumSeqNonNeg(ColumnC(f));
    SumSeqNonNeg(CarryoverAmounts(f));
  }

  // § 17039(g): when all the credits came through one LLC, carryovers too, this credit and the others
  // together use no more than the tax on that LLC's income, and nothing when the LLC has a loss.
  lemma Theorem_OneLlcsLimit(f: Facts)
    requires |f.llcs| == 1
    requires Clause_17039_g_2_CreditsOfTheLlc(f, 0) == Clause_3804CR_PartII_Line3(f)
    requires 0 <= f.llcs[0].otherCreditsUsed <= Pos(f.llcs[0].addedTax)
    ensures Clause_3804CR_PartII_Line4(f) + f.llcs[0].otherCreditsUsed <= Pos(f.llcs[0].addedTax)
  {
    var held := seq(|f.llcs|, i requires 0 <= i < |f.llcs| =>
      Pos(Clause_17039_g_2_CreditsOfTheLlc(f, i) - Clause_17039_g_2_Limit(f.llcs[i])));
    assert held[1..] == [];
    assert SumSeq(held) == held[0];
  }
}
