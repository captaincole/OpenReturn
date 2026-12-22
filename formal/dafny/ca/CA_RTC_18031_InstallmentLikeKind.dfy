/*
 * California gain that is put off, for tax year 2025.
 *
 * Installment sales (form FTB 3805E). R&TC § 17551(a) adopts IRC § 453 as of January 1, 2025 (§ 17024.5(a)),
 * and changes nothing in it. § 17024.5(d) adopts its regulations, 26 CFR § 15a.453-1.
 *   1. Does the installment method apply: § 453(b)(1) and (g).
 *   2. The gross profit ratio, line 19, from the facts of the sale. It is the same in every year.
 *   3. The payments of the year: money, debt above basis, and what a related buyer's resale adds (§ 453(e)).
 *
 * Like-kind exchanges (form FTB 3840). R&TC § 18031 adopts IRC § 1031, § 18031.5 says who may still exchange
 * personal property, and § 18032 asks for an information return when California property was exchanged for
 * property outside the state, and the gain or loss is still not recognized.
 *
 * The database for California holds no federal text, so the notes name IRC and CFR sections by number.
 *
 * Decided before this module, and not tested here. The engine's facts state an installment sale or an exchange:
 *   - The sale is not a dealer's, not of inventory, not of stock traded on an exchange, and no one elected out
 *     (IRC § 453(b)(2), (d), (k)(2) and (l)).
 *   - The property was exchanged for property of like kind in time: IRC_1031_LikeKindExchange.
 *
 * Not covered here:
 *   - A contingent sale with no maximum price (26 CFR § 15a.453-1(c)(3) and (4)). The engine reports a gap.
 *   - A selling price that changes after the sale, and a note received in an exchange (IRC § 453(f)(6)).
 *   - A note that is sold, cancelled or given away (IRC § 453B). The engine has no fact for it.
 *   - A note pledged for a loan (IRC § 453A(d)). The taxpayer states the loan as a payment.
 *   - Interest on the deferred tax of large sales (IRC § 453A(c), R&TC § 17560(e)), on Form 540 line 63. The
 *     engine figures it, at 12.3 percent (`installmentInterest` in 540/otherTaxAnswers.ts), and no module or
 *     sweep checks it. The interest on timeshares and residential lots (§ 453(l)(3), R&TC § 17560(d)) is the
 *     taxpayer's own figure.
 *   - A buyer whose risk of loss was reduced, which stops the 2 years (IRC § 453(e)(2)(B)). The engine does not ask.
 *   - Payments to a person who moved into or out of California. The engine figures full-year residents only here.
 *   - Several properties on one side of an exchange. The engine's fact has one on each side.
 *   - Amended forms FTB 3840, and the California source gain of a nonresident when the property received is sold.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_18031_InstallmentLikeKind {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const LEAST_DIGITS := StatuteNumber(4, "Enter it as a decimal rounded to at least 4 digits", CaSourceIds.CORPUS_ca_3805e_inst_2025__line_19__b01)
  const RELATED_SALE_AFTER := StatuteNumber(1980, "Was the property sold to a related party after December 31, 1980?", CaSourceIds.CORPUS_ca_3805e_face_2025__face_header__b01)
  const RESALE_YEARS := StatuteNumber(2, "complete Part III for the year of sale and 2 years after the year of the sale", CaSourceIds.CORPUS_ca_3805e_face_2025__face_header__b01)

  const AGI_JOINT_b1A := StatuteNumber(500000, "adjusted gross income, as defined in Section 17072, of five hundred thousand dollars ($500,000) or more", CaSourceIds.CA_RTC_s18031_5__b)
  const AGI_INDIVIDUAL_b1B := StatuteNumber(250000, "adjusted gross income, as defined in Section 17072, of two hundred fifty thousand dollars ($250,000) or more", CaSourceIds.CA_RTC_s18031_5__b)
  const NO_AGI_TEST_FROM_b2 := StatuteNumber(2025, "This subdivision shall not apply for taxable years beginning on or after January 1, 2025", CaSourceIds.CA_RTC_s18031_5__b)
  const REAL_PROPERTY_AFTER_YEAR_c := StatuteNumber(2019, "This section shall apply to exchanges completed after January 10, 2019", CaSourceIds.CA_RTC_s18031_5__c)
  const REAL_PROPERTY_AFTER_DAY_c := StatuteNumber(10, "This section shall apply to exchanges completed after January 10, 2019", CaSourceIds.CA_RTC_s18031_5__c)
  const INFORMATION_RETURN_FROM_d := StatuteNumber(2014, "occur in taxable years beginning on or after January 1, 2014", CaSourceIds.CA_RTC_s18032__d)

  // IRS Pub. 537, the examples that the theorems use. The FTB 3805E instructions send the reader to it.
  const EX_CONTRACT := StatuteNumber(500000, "Adrian for $500,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b04)
  const EX_BASIS := StatuteNumber(250000, "land was $250,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b04)
  const EX_PAYMENT := StatuteNumber(100000, "You received $100,000 in 2024", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b04)
  const EX1_RESALE := StatuteNumber(600000, "falfa Inc. in 2025 for $600,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b04)
  const EX1_DEEMED := StatuteNumber(300000, "$300,000 Add: Payment from Adrian", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b05)
  const EX1_INCOME := StatuteNumber(200000, "Installment sale income for 2025 . . . . . . . . . . . . . $200,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b05)
  const EX2_RESALE := StatuteNumber(400000, "ple 1, except that Adrian sells the property for only $400,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b05)
  const EX2_DEEMED := StatuteNumber(200000, "$200,000 Add: Payment from Adrian", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b06)
  const EX2_INCOME := StatuteNumber(150000, "Installment sale income for 2025 . . . . . . . . . . . . $150,000", CaSourceIds.CORPUS_irs_pub_537_2025__sale_and_later_disposition__b06)
  const EX2_INCOME_2028 := StatuteNumber(50000, "Installment sale income for 2028 . . . . . . . . . . . . . $50,000", CaSourceIds.CORPUS_irs_pub_537_2025__payment_from_2024_100_000__b01)

  const DEBT_PRICE := StatuteNumber(9000, "The selling price for your property is $9,000", CaSourceIds.CORPUS_irs_pub_537_2025__buyer_assumes_mortgage__b03)
  const DEBT_ASSUMED := StatuteNumber(6000, "will assume an existing mortgage of $6,000", CaSourceIds.CORPUS_irs_pub_537_2025__buyer_assumes_mortgage__b03)
  const DEBT_BASIS := StatuteNumber(4400, "justed basis in the property is $4,400", CaSourceIds.CORPUS_irs_pub_537_2025__buyer_assumes_mortgage__b03)
  const DEBT_EXPENSES := StatuteNumber(600, "penses of $600", CaSourceIds.CORPUS_irs_pub_537_2025__buyer_assumes_mortgage__b03)
  const DEBT_CONTRACT := StatuteNumber(4000, "Your gross profit on the sale is also $4,000", CaSourceIds.CORPUS_irs_pub_537_2025__mortgage_6_000__b01)
  const DEBT_OVER_BASIS := StatuteNumber(1000, "the $1,000 difference between the mortgage and your in-", CaSourceIds.CORPUS_irs_pub_537_2025__mortgage_6_000__b01)

  // ---------------------------------------------------------------------------
  // Conflicts between the texts. The code selects each rule from `.chosen`.
  // ---------------------------------------------------------------------------

  // How exact is the gross profit ratio of line 19?
  datatype RatioReading = RoundedAsThePersonPrintsIt | ExactProportion

  const ACTIVE_RATIO_RULE: RuleChoice<RatioReading> := RuleChoice(
    "CA3805E-GPR-ROUNDING",
    RoundedAsThePersonPrintsIt,
    ExactProportion,
    "26 CFR § 15a.453-1(b)(5), example 4; " + CaSourceIds.CORPUS_ca_3805e_inst_2025__line_19__b01,
    "IRC § 453(c), adopted by " + CaSourceIds.CA_RTC_s17551__a,
    "Section 453(c) taxes the proportion of each payment that the gross profit bears to the contract price, and names no rounding. The regulation multiplies by 75.21547%, which has 7 places. Line 19 takes at least 4 places, and line 24 multiplies by line 19. So the return chooses the number of places, and line 24 must follow from the ratio it prints."
  )

  // The buyer takes over a debt, and part of the gain is recapture. Which basis is the debt compared with?
  datatype DebtReading = RecaptureIsPartOfTheBasis | BasisAndSellingExpensesOnly

  const ACTIVE_DEBT_RULE: RuleChoice<DebtReading> := RuleChoice(
    "CA3805E-DEBT-OVER-BASIS-RECAPTURE",
    RecaptureIsPartOfTheBasis,
    BasisAndSellingExpensesOnly,
    CaSourceIds.CORPUS_irs_pub_537_2025__depreciation_recapture_income__b01 + "; " + CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
    "26 CFR § 15a.453-1(b)(2)(iii) and (b)(3)(i)",
    "The regulation counts debt above the basis, adjusted for selling expenses, as a payment. It is from 1981. IRC § 453(i), from 1984, taxes recapture in full in the year of sale. Pub. 537 therefore adds the recapture to the basis for installment sales, and line 13 does the same. Without it, the debt that pays for the recapture is taxed a second time in the year of sale."
  )

  // Lines 25 and 36: the limit on recapture under IRC §§ 1252, 1254 and 1255.
  datatype RecaptureLimit = EachLineByItself | BothLinesTogether

  const ACTIVE_RECAPTURE_LIMIT_RULE: RuleChoice<RecaptureLimit> := RuleChoice(
    "CA3805E-LINE25-36-CAP",
    EachLineByItself,
    BothLinesTogether,
    CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02 + "; " + CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b02,
    CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01,
    "Line 25 is the part of line 24 that is ordinary income, and line 36 the part of line 35. The instructions limit the two lines to the total of lines 24 and 35. The federal instructions limit each line by itself. The ordinary income of the year is the same."
  )

  // A related buyer resells securities more than 2 years after the sale.
  datatype ResaleWindow = UntilAllPaymentsAreReceived | TwoYearsAfterTheYearOfSale

  const ACTIVE_RESALE_WINDOW_RULE: RuleChoice<ResaleWindow> := RuleChoice(
    "CA3805E-MARKETABLE-RESALE-WINDOW",
    UntilAllPaymentsAreReceived,
    TwoYearsAfterTheYearOfSale,
    "IRC § 453(e)(1)(B) and (e)(2)(A), adopted by " + CaSourceIds.CA_RTC_s17551__a + "; " + CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b01,
    CaSourceIds.CORPUS_ca_3805e_face_2025__face_header__b01,
    "Section 453(e)(2)(A) ends the rule after 2 years \"except in the case of marketable securities\". Line 3 asks for Part III only in the year of sale and the 2 years after it, for every property. Line 29a keeps the exception for securities."
  )

  // An exchange of personal property given up in 2024 and received in 2025.
  datatype AcrossTheYearReading = YearOfTheGain | YearTheExchangeEnds

  const ACTIVE_ACROSS_2025_RULE: RuleChoice<AcrossTheYearReading> := RuleChoice(
    "CA18031_5-EXCHANGE-ACROSS-2025",
    YearOfTheGain,
    YearTheExchangeEnds,
    CaSourceIds.CA_RTC_s18031_5__b + "; " + CaSourceIds.CA_RTC_s17010__text,
    CaSourceIds.CORPUS_ca_3840_inst_2025__what_s_new__b01,
    "Paragraph (2) ends the income test \"for taxable years beginning on or after January 1, 2025\", and § 17010 defines the taxable year as the year \"upon the basis of which the taxable income is computed\". The gain on property given up in 2024 belongs to the income of 2024, so the test still applies to it. The instructions allow the exchange only when it was completed before January 1, 2025."
  )

  // The same with the new property received in 2024, and the old property given up in 2025.
  datatype ReceivedFirstReading = YearOfTheGivenUpProperty | YearTheExchangeBegins

  const ACTIVE_RECEIVED_FIRST_RULE: RuleChoice<ReceivedFirstReading> := RuleChoice(
    "CA18031_5-RECEIVED-FIRST",
    YearOfTheGivenUpProperty,
    YearTheExchangeBegins,
    CaSourceIds.CA_RTC_s18031_5__b + "; " + CaSourceIds.CA_RTC_s17010__text + "; " + CaSourceIds.CORPUS_ca_3840_inst_2025__what_s_new__b01,
    CaSourceIds.CA_RTC_s18031_5__b,
    "The gain arises when the old property is given up, so it is income of taxable year 2025, for which paragraph (2) ends the income test. The instructions agree: the exchange was not completed before January 1, 2025. The other reading takes \"the taxable year in which the exchange begins\" from paragraph (1). Those words say whose income is measured, not for which taxable years the subdivision applies."
  )

  // OPEN, for a tax professional. Must a person who exchanged only personal property file form FTB 3840?
  // The module accepts a return with the form and a return without it.
  datatype PropertyReading = RealPropertyOnly | AnyProperty

  const ACTIVE_PROPERTY_RULE: RuleChoice<PropertyReading> := RuleChoice(
    "CA18032-PERSONAL-PROPERTY",
    RealPropertyOnly,
    AnyProperty,
    CaSourceIds.CORPUS_ftb_pub_1100_2025__page_6_ftb_pub_1100_2025__b01 + "; " + CaSourceIds.CORPUS_ca_3840_inst_2025__b_who_must_file__b01,
    CaSourceIds.CA_RTC_s18032__a,
    "Section 18032(a) speaks of \"the exchange of property in this state\". Pub. 1100 says that taxpayers who exchanged only personal property \"are not required to file form FTB 3840\", and subdivision (a) leaves the form and manner to the Board. So a return without the form is lawful. A person who files one has the statute's words for it. No tax depends on it."
  )

  // An exchange where all the gain is taxed at once.
  datatype NothingPutOffReading = OnlyWhenGainOrLossIsPutOff | EveryExchange

  const ACTIVE_NOTHING_PUT_OFF_RULE: RuleChoice<NothingPutOffReading> := RuleChoice(
    "CA18032-NOTHING-PUT-OFF",
    OnlyWhenGainOrLossIsPutOff,
    EveryExchange,
    CaSourceIds.CA_RTC_s18032__a,
    CaSourceIds.CORPUS_ca_3840_inst_2025__b_who_must_file__b01,
    "Section 18032(a) asks for the return when \"gain or loss ... is not recognized\". The instructions ask it of \"all taxpayers who conduct an IRC Section 1031 exchange\". The module does not require a form with nothing put off, and accepts one."
  )

  // The year in which the gain is recognized.
  datatype FinalFormReading = NotDueOnceRecognized | DueInTheYearOfRecognition

  const ACTIVE_FINAL_FORM_RULE: RuleChoice<FinalFormReading> := RuleChoice(
    "CA18032-FINAL-FORM",
    NotDueOnceRecognized,
    DueInTheYearOfRecognition,
    CaSourceIds.CA_RTC_s18032__a,
    CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b02,
    "Section 18032(a) asks for the return for each year \"in which the gain or loss from that exchange has not been recognized\". The instructions ask for one more, the Final form, for the year in which it is recognized. The module accepts a return with it and one without it."
  )

  // A former home, and money above the gain that is left after the exclusion.
  datatype HomeLimitReading = ExclusionFirst | ExclusionComesOffTheMoneyOnly

  const ACTIVE_HOME_LIMIT_RULE: RuleChoice<HomeLimitReading> := RuleChoice(
    "CA3840-LINE15-EXCLUDED-GAIN",
    ExclusionFirst,
    ExclusionComesOffTheMoneyOnly,
    "IRC §§ 121(a) and 1031(b), adopted by " + CaSourceIds.CA_RTC_s18031__text + "; Rev. Proc. 2005-14, section 4.02(1)",
    CaSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01 + "; " + CaSourceIds.CORPUS_ca_3840_inst_2025__part_ii_realized_gain_or_loss_recognized_gain_and_basis_of_like_kind_property_received__b01,
    "Section 121(a) takes the excluded gain out of income, so only the rest can be recognized under section 1031(b). The Form 8824 instructions, whose amounts line 15 copies, take the exclusion off the money and compare the result with the whole gain. They differ when the money is more than the gain. The federal module records the same choice (1031-HOME-EXCLUSION-GAIN-LEFT)."
  )

  // A former home: part of its gain is excluded, not put off.
  datatype ExcludedGainReading = OnlyTheGainPutOffBySection1031 | AllOfSide1Line19

  const ACTIVE_EXCLUDED_GAIN_RULE: RuleChoice<ExcludedGainReading> := RuleChoice(
    "CA3840-LINE8-EXCLUDED-GAIN",
    OnlyTheGainPutOffBySection1031,
    AllOfSide1Line19,
    CaSourceIds.CA_RTC_s18032__a + "; Rev. Proc. 2005-14, section 4.02",
    CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b02 + "; " + CaSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01,
    "Section 18032(a) follows the gain that is not recognized \"because of Section 1031\". Gain that IRC § 121 excludes is never taxed. Side 1 line 19 copies Form 8824 line 24, which still holds the excluded gain, and line 8 takes line 19."
  )

  // Schedule A line 3, when the taxpayer also paid cash, assumed a debt or gave other property.
  datatype ConsiderationReading = PriceOfThePropertyGivenUp | AllThatWasReceived

  const ACTIVE_CONSIDERATION_RULE: RuleChoice<ConsiderationReading> := RuleChoice(
    "CA3840-LINE3-CONSIDERATION",
    PriceOfThePropertyGivenUp,
    AllThatWasReceived,
    CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b01,
    CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b01,
    "Line 3 is \"the consideration or total sales price the taxpayer received for the property\", and then lists money, debts and other property, with nothing subtracted. Part of what was received paid for what the taxpayer added. With it, line 7 would not be the realized gain that line 7 is named for."
  )

  // The exchange and the taxable sale of the property received are in the same year.
  datatype SameYearReading = FinalForm | InitialForm

  const ACTIVE_SAME_YEAR_RULE: RuleChoice<SameYearReading> := RuleChoice(
    "CA3840-SAME-YEAR-FINAL",
    FinalForm,
    InitialForm,
    CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b02,
    CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b01,
    "Question B has one answer. \"Initial\" is for an exchange of this year, and \"Final\" is for the last form that will be filed. Both are true here. Final tells the Board not to expect a form next year."
  )

  function Conflict<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, scope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "CA_RTC_18031_InstallmentLikeKind", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, scope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_RATIO_RULE, "full_conflict", "The ratio as line 19 prints it, with 4 or more places", "The exact proportion",
        "Every form FTB 3805E whose ratio does not end after the places it prints"),
      Conflict(ACTIVE_DEBT_RULE, "partial_conflict", "Basis, selling expenses and recapture", "Basis and selling expenses",
        "Depreciated property with recapture, sold with a debt above the basis"),
      Conflict(ACTIVE_RECAPTURE_LIMIT_RULE, "choice", "Each line has its own limit", "One limit for lines 25 and 36",
        "Recapture left above line 24, in a year when a related buyer resells"),
      Conflict(ACTIVE_RESALE_WINDOW_RULE, "partial_conflict", "Until all payments are received", "The year of sale and 2 years after it",
        "Marketable securities sold to a related person, who resells more than 2 years after the year of sale"),
      Conflict(ACTIVE_ACROSS_2025_RULE, "partial_conflict", "The year of the gain", "The year the exchange ends",
        "Personal property given up in 2024 and received in 2025"),
      Conflict(ACTIVE_RECEIVED_FIRST_RULE, "choice", "The year the old property is given up", "The year the exchange begins",
        "Personal property received in 2024 for property given up in 2025, with income below the limit"),
      Conflict(ACTIVE_PROPERTY_RULE, "partial_conflict", "Real property only", "Any property",
        "An exchange of personal property only, whose gain is still put off"),
      Conflict(ACTIVE_FINAL_FORM_RULE, "partial_conflict", "Not due once the gain is recognized", "One more form, the Final form",
        "A later year in which the gain or loss is recognized"),
      Conflict(ACTIVE_HOME_LIMIT_RULE, "partial_conflict", "The gain left after the exclusion", "The money above the exclusion, up to the whole gain",
        "A former home, with money received above the realized gain"),
      Conflict(ACTIVE_NOTHING_PUT_OFF_RULE, "partial_conflict", "Only when gain or loss is put off", "Every exchange",
        "An exchange with no gain or loss, or with all of it taxed at once"),
      Conflict(ACTIVE_EXCLUDED_GAIN_RULE, "partial_conflict", "Line 19 less the excluded gain", "All of line 19",
        "A former home in California, exchanged for property outside the state"),
      Conflict(ACTIVE_CONSIDERATION_RULE, "choice", "Net of what the taxpayer added", "All that was received",
        "The taxpayer paid cash, assumed a debt or gave other property (lines 3, 5 and 7)"),
      Conflict(ACTIVE_SAME_YEAR_RULE, "choice", "Final", "Initial",
        "An exchange of 2025 whose gain is also recognized in 2025")
    ]
  }

  // ---------------------------------------------------------------------------
  // Dates
  // ---------------------------------------------------------------------------

  datatype Date = Date(year: int, month: int, day: int)

  predicate After(later: Date, earlier: Date) {
    later.year > earlier.year
    || (later.year == earlier.year && later.month > earlier.month)
    || (later.year == earlier.year && later.month == earlier.month && later.day > earlier.day)
  }

  // ---------------------------------------------------------------------------
  // Facts: the sales and the exchanges, with California amounts
  // ---------------------------------------------------------------------------

  // Where the instructions for lines 26 and 37 send the gain. Section 1231 property is business property held
  // long enough: more than 1 year, and for livestock the periods of IRC § 1231(b)(3).
  datatype PropertyUse = CapitalAsset | Section1231Property | OrdinaryProperty

  // Line 29 b to e: IRC § 453(e)(6)(A), (B) and (C), and (e)(7).
  datatype ResaleException = NoException | StockToTheIssuer | InvoluntaryConversion | AfterADeath | NoTaxAvoidance

  // Line 28: the buyer sold or gave away the property in 2025. The amount is what the buyer realized, or the
  // fair market value of a gift (IRC § 453(e)(4)). It adds the resales of earlier years (§ 453(e)(3)(A)(i)).
  datatype Resale = NotResold | ResoldThisYear(date: Date, amountRealized: Dollars, exception: ResaleException)

  // A related person of IRC § 453(f)(1). The first three answers are for § 453(g).
  datatype Buyer =
    | NotRelated
    | RelatedPerson(
        depreciableForBuyer: bool,           // § 453(f)(7): the buyer can depreciate the property
        controlledEntity: bool,              // §§ 453(g)(3) and 1239(b): an entity the seller controls, a trust or an estate
        saleNotToAvoidTax: bool,             // § 453(g)(2): the seller has shown it
        marketableSecurities: bool,          // § 453(f)(2). Stock traded on an exchange is out: § 453(k)(2).
        resale: Resale
      )

  datatype Sale = Sale(
    dateSold: Date,
    use: PropertyUse,
    sellingPrice: Dollars,                   // Line 5: the price, or the maximum price of a contingent sale
    debtsBuyerAssumed: Dollars,              // Line 6
    californiaBasis: Dollars,                // Line 8
    californiaDepreciation: Dollars,         // Line 9
    sellingExpenses: Dollars,                // Line 11
    recaptureIncome: Dollars,                // Line 12: § 453(i)(2), from Schedule D-1 of the year of sale. No module covers it.
    homeGainExcluded: Dollars,               // Line 15: IRC § 121 and R&TC § 17152. No California module covers it.
    paymentsThisYear: Dollars,               // Money and property received in 2025, without interest
    paymentsBeforeThisYear: Dollars,         // Line 23: earlier payments and amounts treated as payments, each dollar once
    treatedAsReceivedNotYetPaid: Dollars,    // What an earlier line 34 counted, less the payments received since then
    otherRecaptureLeft: Dollars,             // §§ 1252, 1254 and 1255 recapture not reported yet. No module covers it.
    buyer: Buyer
  )

  // What was exchanged. The engine's fact is for real property. For personal property, § 18031.5 looks at the
  // day it was received, and at the filing status and AGI of the year in which the exchange began. Property that
  // an exchange accommodation titleholder held is received when the titleholder transfers it to the taxpayer
  // (Rev. Proc. 2000-37, section 3.01).
  datatype ExchangedProperty =
    | RealProperty
    | PersonalProperty(dateReceived: Date, filingStatus: FilingStatus, adjustedGrossIncome: Dollars)

  datatype Exchange = Exchange(
    property: ExchangedProperty,
    dateGivenUp: Date,
    givenUpInCalifornia: bool,
    receivedInCalifornia: bool,
    // The gain or loss was not recognized before 2025. Was it in 2025: by a taxable sale of the property
    // received, or by a disposition that ends the exchange with a related person (IRC § 1031(f)(1))?
    soldInATaxableTransaction: bool,
    relatedPersonOrTaxpayerDisposed: bool,   // Form 8824, line 9 or 10
    dispositionDoesNotCount: bool,           // § 1031(f)(2): Form 8824, line 11
    // The deal.
    valueReceived: Dollars,                  // The like-kind property received
    cashReceived: Dollars,
    otherPropertyReceived: Dollars,
    debtsOtherPartyAssumed: Dollars,
    debtsTaxpayerAssumed: Dollars,
    cashPaid: Dollars,
    otherPropertyGivenValue: Dollars,
    otherPropertyGivenBasis: Dollars,
    exchangeExpenses: Dollars,
    federalBasis: Dollars,
    californiaBasis: Dollars,
    homeGainExcluded: Dollars,               // IRC § 121 and R&TC § 17152. No California module covers it.
    // Amounts of IRC_1031_LikeKindExchange. For personal property, the same lines, figured as if they were filled.
    form8824Line15: Dollars,                 // Money and other property received, after expenses
    form8824Line21: Dollars,                 // Ordinary income under the recapture rules
    californiaLine21: Dollars,               // The same with California amounts: Schedule D-1 line 16
    // Schedule R line 18a of the year of the exchange, in ten-thousandths of a percent; 0 when blank.
    apportionmentPercentage: int
  )

  datatype Facts = Facts(sales: seq<Sale>, exchanges: seq<Exchange>)

  // ---------------------------------------------------------------------------
  // The return
  // ---------------------------------------------------------------------------

  // Line 19: `digits` over 10 to the power `places`. 0.6800 is (6800, 4).
  datatype Percentage = Percentage(digits: int, places: int)

  datatype PartIII =
    | NotCompleted
    | Completed(line30: Dollars, line31: Dollars, line32: Dollars, line33: Dollars, line34: Dollars,
                line35: Dollars, line36: Dollars, line37: Dollars)

  datatype SaleOnReturn =
    | NothingThisYear
    | ReportedInFull(gain: Dollars)          // On Schedule D (540) or Schedule D-1, with no form FTB 3805E
    | OnForm3805E(
        line5: Dollars, line6: Dollars, line7: Dollars, line8: Dollars, line9: Dollars, line10: Dollars,
        line11: Dollars, line12: Dollars, line13: Dollars, line14: Dollars, line15: Dollars,
        line16: Dollars, line17: Dollars, line18: Dollars,
        line19: Percentage,
        line20: Dollars, line21: Dollars, line22: Dollars, line23: Dollars, line24: Dollars,
        line25: Dollars, line26: Dollars,
        partIII: PartIII
      )

  datatype FilingType = Initial | Annual | Final

  datatype ExchangeOnReturn =
    | NoForm3840
    | OnForm3840(
        questionB: FilingType,
        line7: Dollars, line8: Dollars, line9: Dollars, line10: Dollars, line11: Dollars, line12: Dollars,
        line13: Dollars, line14: Dollars, line15: Dollars, line16: Dollars, line17: Dollars, line18: Dollars,
        line19: Dollars, line20: Dollars,
        scheduleALine3: Dollars, scheduleALine4: Dollars, scheduleALine5: Dollars, scheduleALine6: Dollars,
        scheduleALine7: Dollars, scheduleALine8: Dollars, scheduleALine10: Dollars, scheduleALine11: int
      )

  // What the forms FTB 3805E of the return send on, added.
  datatype InstallmentTotals = InstallmentTotals(
    scheduleDLine1: Dollars,                 // Schedule D (540) line 1, column (e)
    scheduleD1Line4: Dollars,
    scheduleD1Line10: Dollars,
    scheduleD1Line15: Dollars
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    sales: seq<SaleOnReturn>,
    totals: InstallmentTotals,
    exchanges: seq<ExchangeOnReturn>
  )

  predicate ValidBuyer(b: Buyer) {
    match b
    case NotRelated => true
    case RelatedPerson(_, _, _, _, resale) =>
      resale.NotResold? || (resale.date.year == TAX_YEAR && resale.amountRealized >= 0)
  }

  predicate ValidSale(s: Sale) {
    s.sellingPrice >= 0 && s.debtsBuyerAssumed >= 0 && s.californiaBasis >= 0 && s.californiaDepreciation >= 0
    && s.sellingExpenses >= 0 && s.recaptureIncome >= 0 && s.homeGainExcluded >= 0
    && s.paymentsThisYear >= 0 && s.paymentsBeforeThisYear >= 0 && s.treatedAsReceivedNotYetPaid >= 0
    && s.otherRecaptureLeft >= 0
    && (s.dateSold.year == TAX_YEAR ==> s.paymentsBeforeThisYear == 0 && s.treatedAsReceivedNotYetPaid == 0)
    && ValidBuyer(s.buyer)
  }

  predicate ValidExchange(e: Exchange) {
    e.valueReceived >= 0 && e.cashReceived >= 0 && e.otherPropertyReceived >= 0 && e.debtsOtherPartyAssumed >= 0
    && e.debtsTaxpayerAssumed >= 0 && e.cashPaid >= 0 && e.otherPropertyGivenValue >= 0
    && e.otherPropertyGivenBasis >= 0 && e.exchangeExpenses >= 0 && e.federalBasis >= 0 && e.californiaBasis >= 0
    && e.homeGainExcluded >= 0 && e.form8824Line15 >= 0 && e.form8824Line21 >= 0 && e.californiaLine21 >= 0
    // A disposition does not count only when there was one.
    && (e.dispositionDoesNotCount ==> e.relatedPersonOrTaxpayerDisposed)
  }

  // ===========================================================================
  // Installment sales
  // ===========================================================================

  // ---------------------------------------------------------------------------
  // Part I: gross profit and contract price
  // ---------------------------------------------------------------------------

  function Clause_3805E_Line7(s: Sale): Dollars { s.sellingPrice - s.debtsBuyerAssumed }

  // "Use California amounts". The California basis can differ from the federal one.
  function Clause_3805E_Line10_CaliforniaBasis(s: Sale): Dollars { s.californiaBasis - s.californiaDepreciation }

  // 26 CFR § 15a.453-1(b)(2)(v): selling expenses add to the basis. § 453(i)(1)(B): the installment method
  // takes only the gain above the recapture income.
  function Clause_3805E_Line13_InstallmentBasis(s: Sale): Dollars {
    Clause_3805E_Line10_CaliforniaBasis(s) + s.sellingExpenses + s.recaptureIncome
  }

  function Clause_3805E_Line14(s: Sale): Dollars { s.sellingPrice - Clause_3805E_Line13_InstallmentBasis(s) }

  // Excluded gain is part of the gain, so it is not more than line 14.
  function Clause_17152_ExcludedGain(s: Sale): Dollars { Min(s.homeGainExcluded, Pos(Clause_3805E_Line14(s))) }

  function Clause_3805E_Line16_GrossProfit(s: Sale): Dollars { Clause_3805E_Line14(s) - Clause_17152_ExcludedGain(s) }

  // 26 CFR § 15a.453-1(b)(3)(i): a debt that the buyer takes over is a payment "only to the extent that it
  // exceeds the basis of the property".
  function DebtOverBasis(s: Sale, reading: DebtReading): Dollars {
    match reading
    case RecaptureIsPartOfTheBasis => Pos(s.debtsBuyerAssumed - Clause_3805E_Line13_InstallmentBasis(s))
    case BasisAndSellingExpensesOnly =>
      Pos(s.debtsBuyerAssumed - Clause_3805E_Line10_CaliforniaBasis(s) - s.sellingExpenses)
  }

  function Clause_3805E_Line17_DebtOverBasis(s: Sale): Dollars { DebtOverBasis(s, ACTIVE_DEBT_RULE.chosen) }

  // 26 CFR § 15a.453-1(b)(2)(iii): the price, less the debt that does not exceed the basis.
  function Clause_3805E_Line18_ContractPrice(s: Sale): Dollars {
    Clause_3805E_Line7(s) + Clause_3805E_Line17_DebtOverBasis(s)
  }

  // ---------------------------------------------------------------------------
  // Does the installment method apply?
  // ---------------------------------------------------------------------------

  // § 453(g)(1)(A): not to a sale of depreciable property to a controlled entity. (g)(2): unless the seller
  // shows that avoiding tax was not a principal purpose, here to the Franchise Tax Board.
  predicate Clause_453_g_DepreciableToControlledEntity(s: Sale) {
    s.buyer.RelatedPerson? && s.buyer.depreciableForBuyer && s.buyer.controlledEntity && !s.buyer.saleNotToAvoidTax
  }

  // § 453(b)(1): "at least 1 payment is to be received after the close of the taxable year in which the
  // disposition occurs". In a later year the payment has come.
  predicate Clause_453_b_1_PaymentAfterTheYear(s: Sale) {
    s.dateSold.year < TAX_YEAR || Clause_3805E_Line22(s) < Clause_3805E_Line18_ContractPrice(s)
  }

  // "You may use the installment method to report a sale only if the sale results in a gain."
  predicate Clause_3805E_ResultsInAGain(s: Sale) { Clause_3805E_Line14(s) > 0 }

  predicate UsesTheInstallmentMethod(s: Sale) {
    Clause_3805E_ResultsInAGain(s)
    && Clause_453_b_1_PaymentAfterTheYear(s)
    && !Clause_453_g_DepreciableToControlledEntity(s)
  }

  // § 453(g)(1)(B)(i): "all payments to be received shall be treated as received in the year of the
  // disposition". A loss, and a sale paid in full in its year, are also reported whole.
  function Clause_453_g_1_B_WholeGain(s: Sale): Dollars {
    var gain := s.sellingPrice - Clause_3805E_Line10_CaliforniaBasis(s) - s.sellingExpenses;
    gain - Min(s.homeGainExcluded, Pos(gain))
  }

  // ---------------------------------------------------------------------------
  // Part II: the ratio, the payments and the income
  // ---------------------------------------------------------------------------

  // The ten digits of a decimal.
  const TEN: int := |"0123456789"|

  function PowerOfTen(places: int): int
    requires places >= 0
    ensures PowerOfTen(places) > 0
  {
    if places == 0 then 1 else TEN * PowerOfTen(places - 1)
  }

  // Line 19: line 16 divided by line 18, "rounded to at least 4 digits". The return chooses the places.
  predicate Clause_3805E_Line19_EnoughPlaces(line19: Percentage) { line19.places >= LEAST_DIGITS.value }

  function Clause_3805E_Line19(s: Sale, places: int): Percentage
    requires places >= 0 && Clause_3805E_Line18_ContractPrice(s) > 0
  {
    Percentage(RoundRatio(Clause_3805E_Line16_GrossProfit(s) * PowerOfTen(places), Clause_3805E_Line18_ContractPrice(s)), places)
  }

  // § 453(c): the income is "that proportion of the payments received in that year which the gross profit ...
  // bears to the total contract price". Lines 24 and 35 multiply by line 19.
  function Clause_453_c_Income(s: Sale, payments: Dollars, line19: Percentage): Dollars
    requires line19.places >= 0 && Clause_3805E_Line18_ContractPrice(s) > 0
  {
    match ACTIVE_RATIO_RULE.chosen
    case RoundedAsThePersonPrintsIt => RoundRatio(payments * line19.digits, PowerOfTen(line19.places))
    case ExactProportion => RoundRatio(payments * Clause_3805E_Line16_GrossProfit(s), Clause_3805E_Line18_ContractPrice(s))
  }

  // Line 20: the debt above the basis is a payment in the year of sale only.
  function Clause_3805E_Line20(s: Sale): Dollars {
    if s.dateSold.year == TAX_YEAR then Clause_3805E_Line17_DebtOverBasis(s) else 0
  }

  // § 453(e)(5): after a resale by a related buyer, later payments are not received again "to the extent that
  // the aggregate of such payments does not exceed the amount treated as received".
  function Clause_453_e_5_AlreadyTaxed(payments: Dollars, treatedAsReceivedNotYetPaid: Dollars): Dollars {
    Min(payments, treatedAsReceivedNotYetPaid)
  }

  function Clause_3805E_Line21(s: Sale): Dollars {
    s.paymentsThisYear - Clause_453_e_5_AlreadyTaxed(s.paymentsThisYear, s.treatedAsReceivedNotYetPaid)
  }

  function Clause_3805E_Line22(s: Sale): Dollars { Clause_3805E_Line20(s) + Clause_3805E_Line21(s) }

  // ---------------------------------------------------------------------------
  // § 453(e): a related buyer resells the property
  // ---------------------------------------------------------------------------

  predicate SoldToARelatedPerson(s: Sale) { s.buyer.RelatedPerson? && s.dateSold.year > RELATED_SALE_AFTER.value }

  // Line 3: Part III is for the year of sale and the 2 years after it.
  predicate Clause_3805E_PartIII_Years(s: Sale) {
    SoldToARelatedPerson(s)
    && (s.dateSold.year + RESALE_YEARS.value >= TAX_YEAR
        || (s.buyer.marketableSecurities && ACTIVE_RESALE_WINDOW_RULE.chosen == UntilAllPaymentsAreReceived))
  }

  // § 453(e)(1)(B): the rule is for a resale "before the person making the first disposition receives all
  // payments". Part III: not after "the final installment payment". An amount that was treated as received and
  // is not paid yet is no payment here.
  predicate Clause_453_e_1_B_AllPaymentsReceived(s: Sale) {
    var stillToBePaid := s.treatedAsReceivedNotYetPaid - Clause_453_e_5_AlreadyTaxed(s.paymentsThisYear, s.treatedAsReceivedNotYetPaid);
    Clause_3805E_Line22(s) + s.paymentsBeforeThisYear - stillToBePaid >= Clause_3805E_Line18_ContractPrice(s)
  }

  predicate PartIIIApplies(s: Sale) {
    Clause_3805E_PartIII_Years(s) && !Clause_453_e_1_B_AllPaymentsReceived(s)
  }

  // § 453(e)(2)(A), line 29a: "not more than 2 years after the date of the first disposition", except
  // marketable securities.
  predicate Clause_453_e_2_A_TooLate(s: Sale)
    requires s.buyer.RelatedPerson? && s.buyer.resale.ResoldThisYear?
  {
    !s.buyer.marketableSecurities
    && After(s.buyer.resale.date, Date(s.dateSold.year + RESALE_YEARS.value, s.dateSold.month, s.dateSold.day))
  }

  // § 453(e)(1), with the exceptions of (e)(6) and (e)(7): lines 28 and 29.
  predicate Clause_453_e_1_ResaleCounts(s: Sale) {
    PartIIIApplies(s)
    && s.buyer.resale.ResoldThisYear?
    && s.buyer.resale.exception == NoException
    && !Clause_453_e_2_A_TooLate(s)
  }

  // § 453(e)(3): the lesser of the amount realized and the contract price, over what was received and what was
  // treated as received before.
  function Clause_453_e_3_TreatedAsReceived(s: Sale, amountRealized: Dollars): Dollars {
    Pos(Min(amountRealized, Clause_3805E_Line18_ContractPrice(s)) - Clause_3805E_Line22(s) - s.paymentsBeforeThisYear)
  }

  // ---------------------------------------------------------------------------
  // Lines 25 and 36: ordinary income under IRC §§ 1252, 1254 and 1255
  // ---------------------------------------------------------------------------

  function Clause_3805E_Line25(s: Sale, line24: Dollars, line35: Dollars): Dollars {
    match ACTIVE_RECAPTURE_LIMIT_RULE.chosen
    case EachLineByItself => Min(s.otherRecaptureLeft, line24)
    case BothLinesTogether => Min(s.otherRecaptureLeft, line24 + line35)
  }

  function Clause_3805E_Line36(s: Sale, line24: Dollars, line35: Dollars): Dollars {
    Min(s.otherRecaptureLeft, line24 + line35) - Clause_3805E_Line25(s, line24, line35)
  }

  // ---------------------------------------------------------------------------
  // What the return shows for one sale
  // ---------------------------------------------------------------------------

  // "For the Year of Sale - Complete Part I and Part II." Later: "for any year you receive a payment".
  predicate Clause_3805E_IsCompleted(s: Sale) {
    s.dateSold.year == TAX_YEAR || s.paymentsThisYear > 0 || PartIIIApplies(s)
  }

  // "Complete this part for the year of sale only."
  function Clause_3805E_PartI(s: Sale, amount: Dollars): Dollars { if s.dateSold.year == TAX_YEAR then amount else 0 }

  function LawfulPartIII(s: Sale, line19: Percentage): PartIII
    requires line19.places >= 0 && Clause_3805E_Line18_ContractPrice(s) > 0
  {
    if !Clause_453_e_1_ResaleCounts(s) then NotCompleted
    else
      var realized := s.buyer.resale.amountRealized;
      var contract := Clause_3805E_Line18_ContractPrice(s);
      var line24 := Clause_453_c_Income(s, Clause_3805E_Line22(s), line19);
      var line34 := Clause_453_e_3_TreatedAsReceived(s, realized);
      var line35 := Clause_453_c_Income(s, line34, line19);
      var line36 := Clause_3805E_Line36(s, line24, line35);
      Completed(realized, contract, Min(realized, contract), Clause_3805E_Line22(s) + s.paymentsBeforeThisYear,
                line34, line35, line36, line35 - line36)
  }

  function LawfulForm3805E(s: Sale, places: int): SaleOnReturn
    requires places >= 0 && Clause_3805E_Line18_ContractPrice(s) > 0
    ensures LawfulForm3805E(s, places).OnForm3805E?
  {
    var line19 := Clause_3805E_Line19(s, places);
    var line24 := Clause_453_c_Income(s, Clause_3805E_Line22(s), line19);
    var partIII := LawfulPartIII(s, line19);
    var line25 := Clause_3805E_Line25(s, line24, if partIII.Completed? then partIII.line35 else 0);
    OnForm3805E(
      line5 := Clause_3805E_PartI(s, s.sellingPrice),
      line6 := Clause_3805E_PartI(s, s.debtsBuyerAssumed),
      line7 := Clause_3805E_PartI(s, Clause_3805E_Line7(s)),
      line8 := Clause_3805E_PartI(s, s.californiaBasis),
      line9 := Clause_3805E_PartI(s, s.californiaDepreciation),
      line10 := Clause_3805E_PartI(s, Clause_3805E_Line10_CaliforniaBasis(s)),
      line11 := Clause_3805E_PartI(s, s.sellingExpenses),
      line12 := Clause_3805E_PartI(s, s.recaptureIncome),
      line13 := Clause_3805E_PartI(s, Clause_3805E_Line13_InstallmentBasis(s)),
      line14 := Clause_3805E_PartI(s, Clause_3805E_Line14(s)),
      line15 := Clause_3805E_PartI(s, Clause_17152_ExcludedGain(s)),
      line16 := Clause_3805E_PartI(s, Clause_3805E_Line16_GrossProfit(s)),
      line17 := Clause_3805E_PartI(s, Clause_3805E_Line17_DebtOverBasis(s)),
      line18 := Clause_3805E_PartI(s, Clause_3805E_Line18_ContractPrice(s)),
      line19 := line19,
      line20 := Clause_3805E_Line20(s),
      line21 := Clause_3805E_Line21(s),
      line22 := Clause_3805E_Line22(s),
      line23 := s.paymentsBeforeThisYear,
      line24 := line24,
      line25 := line25,
      line26 := line24 - line25,
      partIII := partIII
    )
  }

  // `places` is the number of places that line 19 prints.
  function LawfulSale(s: Sale, places: int): SaleOnReturn
    requires ValidSale(s) && places >= 0
  {
    if s.dateSold.year > TAX_YEAR then NothingThisYear
    else if !UsesTheInstallmentMethod(s) then
      (if s.dateSold.year == TAX_YEAR then ReportedInFull(Clause_453_g_1_B_WholeGain(s)) else NothingThisYear)
    else if !Clause_3805E_IsCompleted(s) then NothingThisYear
    else
      Lemma_ContractPriceIsPositive(s);
      LawfulForm3805E(s, places)
  }

  // ---------------------------------------------------------------------------
  // Lines 26 and 37, and 25 and 36: where they go
  // ---------------------------------------------------------------------------

  function CapitalOrBusinessGain(r: SaleOnReturn): Dollars {
    if r.OnForm3805E? then r.line26 + (if r.partIII.Completed? then r.partIII.line37 else 0) else 0
  }

  function OtherRecapture(r: SaleOnReturn): Dollars {
    if r.OnForm3805E? then r.line25 + (if r.partIII.Completed? then r.partIII.line36 else 0) else 0
  }

  function PlacesOf(r: SaleOnReturn): int {
    if r.OnForm3805E? && Clause_3805E_Line19_EnoughPlaces(r.line19) then r.line19.places else LEAST_DIGITS.value
  }

  // "Capital Assets. Enter this amount on Schedule D (540 or 540NR), line 1". "Trade or Business Property.
  // Enter this amount on Schedule D-1, line 4", or line 10. Recapture goes on Schedule D-1, line 15.
  function Clause_3805E_Line26_Destination(s: Sale, r: SaleOnReturn, rest: InstallmentTotals): InstallmentTotals {
    var gain := CapitalOrBusinessGain(r);
    var recapture := rest.scheduleD1Line15 + OtherRecapture(r);
    match s.use
    case CapitalAsset => rest.(scheduleDLine1 := rest.scheduleDLine1 + gain, scheduleD1Line15 := recapture)
    case Section1231Property => rest.(scheduleD1Line4 := rest.scheduleD1Line4 + gain, scheduleD1Line15 := recapture)
    case OrdinaryProperty => rest.(scheduleD1Line10 := rest.scheduleD1Line10 + gain, scheduleD1Line15 := recapture)
  }

  function LawfulTotals(sales: seq<Sale>, onReturn: seq<SaleOnReturn>): InstallmentTotals
    requires |sales| == |onReturn| && forall i :: 0 <= i < |sales| ==> ValidSale(sales[i])
  {
    if |sales| == 0 then InstallmentTotals(0, 0, 0, 0)
    else
      Clause_3805E_Line26_Destination(sales[0], LawfulSale(sales[0], PlacesOf(onReturn[0])), LawfulTotals(sales[1..], onReturn[1..]))
  }

  // ===========================================================================
  // Like-kind exchanges
  // ===========================================================================

  // ---------------------------------------------------------------------------
  // §§ 18031 and 18031.5: is the gain or loss put off in California?
  // ---------------------------------------------------------------------------

  // § 18031.5(b)(1)(A): head of household, surviving spouse and joint return. (B): every other individual return.
  function Clause_18031_5_b_1_AgiLimit(status: FilingStatus): Dollars {
    match status
    case HOH => AGI_JOINT_b1A.value
    case QSS => AGI_JOINT_b1A.value
    case MFJ => AGI_JOINT_b1A.value
    case Single => AGI_INDIVIDUAL_b1B.value
    case MFS => AGI_INDIVIDUAL_b1B.value
  }

  // § 18031.5(c): completed after January 10, 2019, and not when either property changed hands by that day.
  predicate Clause_18031_5_c_AfterTheDate(e: Exchange)
    requires e.property.PersonalProperty?
  {
    var lastDay := Date(REAL_PROPERTY_AFTER_YEAR_c.value, 1, REAL_PROPERTY_AFTER_DAY_c.value);
    After(e.dateGivenUp, lastDay) && After(e.property.dateReceived, lastDay)
  }

  // § 18031.5(b)(2): the income test ends "for taxable years beginning on or after January 1, 2025". Then the
  // section applies to everyone. The taxable year is the one whose income the gain is in (§ 17010).
  predicate Clause_18031_5_b_2_NoIncomeTest(e: Exchange)
    requires e.property.PersonalProperty?
  {
    var givenUp := e.dateGivenUp.year;
    var received := e.property.dateReceived.year;
    var year :=
      if received >= givenUp then
        (match ACTIVE_ACROSS_2025_RULE.chosen case YearOfTheGain => givenUp case YearTheExchangeEnds => received)
      else
        (match ACTIVE_RECEIVED_FIRST_RULE.chosen case YearOfTheGivenUpProperty => givenUp case YearTheExchangeBegins => received);
    year >= NO_AGI_TEST_FROM_b2.value
  }

  // § 18031.5(a): where the section applies, § 1031 is for real property only.
  predicate Clause_18031_5_a_RealPropertyOnly(e: Exchange)
    requires e.property.PersonalProperty?
  {
    Clause_18031_5_c_AfterTheDate(e)
    && (Clause_18031_5_b_2_NoIncomeTest(e)
        || e.property.adjustedGrossIncome >= Clause_18031_5_b_1_AgiLimit(e.property.filingStatus))
  }

  predicate Clause_18031_Section1031Applies(e: Exchange) {
    e.property.RealProperty? || !Clause_18031_5_a_RealPropertyOnly(e)
  }

  // ---------------------------------------------------------------------------
  // The gain, with federal and with California amounts
  // ---------------------------------------------------------------------------

  function AllReceived(e: Exchange): Dollars {
    e.valueReceived + e.cashReceived + e.otherPropertyReceived + e.debtsOtherPartyAssumed
  }

  function AddedByTaxpayer(e: Exchange): Dollars { e.debtsTaxpayerAssumed + e.cashPaid + e.otherPropertyGivenValue }

  // IRC § 1001(b): the amount realized for the property given up.
  function Clause_18031_AmountRealized(e: Exchange): Dollars { AllReceived(e) - AddedByTaxpayer(e) - e.exchangeExpenses }

  function FederalRealizedGain(e: Exchange): Dollars { Clause_18031_AmountRealized(e) - e.federalBasis }

  function CaliforniaRealizedGain(e: Exchange): Dollars { Clause_18031_AmountRealized(e) - e.californiaBasis }

  // IRC § 121(a) excludes gain, so not more than the gain. It does not exclude gain from depreciation
  // (§ 121(d)(6)), so not the recapture either.
  function Clause_17152_ExcludedHomeGain(e: Exchange, gain: Dollars, recapture: Dollars): Dollars {
    Min(e.homeGainExcluded, Pos(gain - recapture))
  }

  // IRC § 1031(b): the gain is recognized up to the money received. For a former home, the exclusion first.
  function RecognizedUpToTheMoney(e: Exchange, gain: Dollars, recapture: Dollars, reading: HomeLimitReading): Dollars {
    match reading
    case ExclusionFirst => Pos(Min(e.form8824Line15, gain) - Clause_17152_ExcludedHomeGain(e, gain, recapture))
    case ExclusionComesOffTheMoneyOnly => Pos(Min(e.form8824Line15 - e.homeGainExcluded, gain))
  }

  function Clause_3840_Line15(e: Exchange, reading: HomeLimitReading): Dollars {
    RecognizedUpToTheMoney(e, FederalRealizedGain(e), e.form8824Line21, reading)
  }

  function Clause_3840_Line17(e: Exchange, reading: HomeLimitReading): Dollars {
    Pos(Clause_3840_Line15(e, reading) - e.form8824Line21)
  }

  function Clause_3840_Line18_Recognized(e: Exchange, reading: HomeLimitReading): Dollars {
    e.form8824Line21 + Clause_3840_Line17(e, reading)
  }

  function Clause_3840_Line19_PutOff(e: Exchange, reading: HomeLimitReading): Dollars {
    FederalRealizedGain(e) - Clause_3840_Line18_Recognized(e, reading)
  }

  // Line 12 less line 14: the basis, what was added, and the expenses that line 10 did not use.
  function Clause_3840_Line13(e: Exchange): Dollars { e.form8824Line15 + e.valueReceived - FederalRealizedGain(e) }

  // IRC § 1031(d). The excluded gain adds to the basis (Form 8824 line 25).
  function Clause_3840_Line20_Basis(e: Exchange, reading: HomeLimitReading): Dollars {
    var excluded := match reading
      case ExclusionFirst => Clause_17152_ExcludedHomeGain(e, FederalRealizedGain(e), e.form8824Line21)
      case ExclusionComesOffTheMoneyOnly => e.homeGainExcluded;
    Clause_3840_Line13(e) + Clause_3840_Line18_Recognized(e, reading) - e.form8824Line15 + excluded
  }

  // Schedule A line 3.
  function Clause_3840_ScheduleALine3(e: Exchange): Dollars {
    match ACTIVE_CONSIDERATION_RULE.chosen
    case PriceOfThePropertyGivenUp => AllReceived(e) - AddedByTaxpayer(e)
    case AllThatWasReceived => AllReceived(e)
  }

  function Clause_3840_ScheduleALine5(e: Exchange): Dollars { Clause_3840_ScheduleALine3(e) - e.exchangeExpenses }

  function Clause_3840_ScheduleALine7(e: Exchange): Dollars { Clause_3840_ScheduleALine5(e) - e.californiaBasis }

  // Line 8: line 19 "adjusted for differences between federal and California law". That is line 19 again, with
  // the California basis and the California recapture. IRC § 1031(b) and (c) limit the gain to the money
  // received, and recognize no loss.
  function PutOffInCalifornia(e: Exchange, reading: ExcludedGainReading, limit: HomeLimitReading): Dollars {
    var gain := CaliforniaRealizedGain(e);
    var putOffOrExcluded := gain - Max(e.californiaLine21, RecognizedUpToTheMoney(e, gain, e.californiaLine21, limit));
    match reading
    case OnlyTheGainPutOffBySection1031 => putOffOrExcluded - Clause_17152_ExcludedHomeGain(e, gain, e.californiaLine21)
    case AllOfSide1Line19 => putOffOrExcluded
  }

  function Clause_18032_a_GainOrLossPutOff(e: Exchange): Dollars {
    PutOffInCalifornia(e, ACTIVE_EXCLUDED_GAIN_RULE.chosen, ACTIVE_HOME_LIMIT_RULE.chosen)
  }

  // ---------------------------------------------------------------------------
  // § 18032: the information return
  // ---------------------------------------------------------------------------

  // § 18032(d): exchanges in taxable years from 2014.
  predicate Clause_18032_d_YearOfTheExchange(e: Exchange) {
    INFORMATION_RETURN_FROM_d.value <= e.dateGivenUp.year <= TAX_YEAR
  }

  // § 18032(a): property in this state, for property "located outside of this state". A resident files too.
  predicate Clause_18032_a_OutOfCalifornia(e: Exchange) {
    e.givenUpInCalifornia && !e.receivedInCalifornia
    && Clause_18031_Section1031Applies(e)
    && Clause_18032_d_YearOfTheExchange(e)
  }

  // IRC § 1031(f)(1): when either person disposes of the property within 2 years, the gain is taken into
  // account then. (f)(2) lists the dispositions that do not count.
  predicate Clause_1031_f_1_EndsTheExchange(e: Exchange) {
    e.relatedPersonOrTaxpayerDisposed && !e.dispositionDoesNotCount
  }

  predicate RecognizedThisYear(e: Exchange) { e.soldInATaxableTransaction || Clause_1031_f_1_EndsTheExchange(e) }

  // § 18032(a): "for the taxable year of the exchange and for each subsequent taxable year in which the gain or
  // loss from that exchange has not been recognized". Gain or loss: a loss that is put off counts too.
  predicate Clause_18032_a_MustFile(e: Exchange) {
    Clause_18032_a_OutOfCalifornia(e)
    && (Clause_18032_a_GainOrLossPutOff(e) != 0 || ACTIVE_NOTHING_PUT_OFF_RULE.chosen == EveryExchange)
    && (e.property.RealProperty? || ACTIVE_PROPERTY_RULE.chosen == AnyProperty)
    && (e.dateGivenUp.year == TAX_YEAR || !RecognizedThisYear(e) || ACTIVE_FINAL_FORM_RULE.chosen == DueInTheYearOfRecognition)
  }

  // Question B. The Final form is for the year in which the gain or loss is recognized.
  function Clause_3840_QuestionB(e: Exchange): FilingType {
    var thisYear := e.dateGivenUp.year == TAX_YEAR;
    if RecognizedThisYear(e) && !(thisYear && ACTIVE_SAME_YEAR_RULE.chosen == InitialForm) then Final
    else if thisYear then Initial
    else Annual
  }

  // The lines of a form FTB 3840. An Annual or Final form repeats the amounts of the year of the exchange.
  function LawfulForm3840(e: Exchange): ExchangeOnReturn
    ensures LawfulForm3840(e).OnForm3840?
  {
    Form3840Read(e, ACTIVE_HOME_LIMIT_RULE.chosen, ACTIVE_EXCLUDED_GAIN_RULE.chosen)
  }

  // The same form under given readings for a former home. The sweep compares the engine with the ones not chosen.
  function Form3840Read(e: Exchange, limit: HomeLimitReading, excluded: ExcludedGainReading): ExchangeOnReturn
    ensures Form3840Read(e, limit, excluded).OnForm3840?
  {
    OnForm3840(
      questionB := Clause_3840_QuestionB(e),
      line7 := e.otherPropertyGivenValue,
      line8 := e.otherPropertyGivenBasis,
      line9 := e.otherPropertyGivenValue - e.otherPropertyGivenBasis,
      line10 := e.form8824Line15,
      line11 := e.valueReceived,
      line12 := e.form8824Line15 + e.valueReceived,
      line13 := Clause_3840_Line13(e),
      line14 := FederalRealizedGain(e),
      line15 := Clause_3840_Line15(e, limit),
      line16 := e.form8824Line21,
      line17 := Clause_3840_Line17(e, limit),
      line18 := Clause_3840_Line18_Recognized(e, limit),
      line19 := Clause_3840_Line19_PutOff(e, limit),
      line20 := Clause_3840_Line20_Basis(e, limit),
      scheduleALine3 := Clause_3840_ScheduleALine3(e),
      scheduleALine4 := e.exchangeExpenses,
      scheduleALine5 := Clause_3840_ScheduleALine5(e),
      scheduleALine6 := e.californiaBasis,
      scheduleALine7 := Clause_3840_ScheduleALine7(e),
      scheduleALine8 := PutOffInCalifornia(e, excluded, limit),
      scheduleALine10 := Clause_3840_ScheduleALine10(PutOffInCalifornia(e, excluded, limit)),
      scheduleALine11 := e.apportionmentPercentage
    )
  }

  // "If only one property was received in the exchange, enter the amount from Schedule A, Part I, line 8".
  function Clause_3840_ScheduleALine10(line8: Dollars): Dollars { line8 }

  // ===========================================================================
  // Checks
  // ===========================================================================

  function CheckLine(clause: string, reason: string, law: int, onReturn: int): seq<ClauseViolation> {
    if law == onReturn then [] else [ClauseViolation("CA_RTC_18031", clause, reason, law, onReturn)]
  }

  function Violation(clause: string, reason: string, law: int, onReturn: int): seq<ClauseViolation> {
    [ClauseViolation("CA_RTC_18031", clause, reason, law, onReturn)]
  }

  function CheckPartI(law: SaleOnReturn, r: SaleOnReturn): seq<ClauseViolation>
    requires law.OnForm3805E? && r.OnForm3805E?
  {
    CheckLine("3805E/L5", "Selling price, in the year of sale", law.line5, r.line5)
    + CheckLine("3805E/L6", "Debts the buyer assumed", law.line6, r.line6)
    + CheckLine("3805E/L7", "Line 5 less line 6", law.line7, r.line7)
    + CheckLine("3805E/L8", "California cost or other basis", law.line8, r.line8)
    + CheckLine("3805E/L9", "California depreciation", law.line9, r.line9)
    + CheckLine("3805E/L10", "Line 8 less line 9", law.line10, r.line10)
    + CheckLine("3805E/L11", "Selling expenses", law.line11, r.line11)
    + CheckLine("453(i)/L12", "Recapture income of the year of sale", law.line12, r.line12)
    + CheckLine("3805E/L13", "Lines 10, 11 and 12 added", law.line13, r.line13)
    + CheckLine("3805E/L14", "Line 5 less line 13", law.line14, r.line14)
    + CheckLine("17152/L15", "Excluded gain of a main home, up to line 14", law.line15, r.line15)
    + CheckLine("3805E/L16", "Gross profit: line 14 less line 15", law.line16, r.line16)
    + CheckLine("3805E/L17", "Debt above the basis", law.line17, r.line17)
    + CheckLine("3805E/L18", "Contract price: line 7 plus line 17", law.line18, r.line18)
  }

  function CheckPartII(law: SaleOnReturn, r: SaleOnReturn): seq<ClauseViolation>
    requires law.OnForm3805E? && r.OnForm3805E?
  {
    CheckLine("3805E/L19", "Gross profit over contract price of the year of sale, to the places printed", law.line19.digits, r.line19.digits)
    + CheckLine("3805E/L20", "Line 17, in the year of sale", law.line20, r.line20)
    + CheckLine("453(e)(5)/L21", "Payments of the year that were not taxed before", law.line21, r.line21)
    + CheckLine("3805E/L22", "Line 20 plus line 21", law.line22, r.line22)
    + CheckLine("3805E/L23", "Payments of earlier years", law.line23, r.line23)
    + CheckLine("453(c)/L24", "Line 22 times line 19", law.line24, r.line24)
    + CheckLine("3805E/L25", "Recapture left, up to line 24", law.line25, r.line25)
    + CheckLine("3805E/L26", "Line 24 less line 25", law.line26, r.line26)
  }

  function CheckPartIII(law: PartIII, r: PartIII): seq<ClauseViolation> {
    if law.NotCompleted? != r.NotCompleted? then
      Violation("453(e)/Part III", "1: a related buyer's resale counts. 0: it does not", if law.NotCompleted? then 0 else 1, if r.NotCompleted? then 0 else 1)
    else if law.NotCompleted? then []
    else
      CheckLine("453(e)(4)/L30", "What the related buyer realized", law.line30, r.line30)
      + CheckLine("3805E/L31", "Contract price of the first sale", law.line31, r.line31)
      + CheckLine("453(e)(3)/L32", "The smaller of lines 30 and 31", law.line32, r.line32)
      + CheckLine("453(e)(3)/L33", "Payments to the end of 2025", law.line33, r.line33)
      + CheckLine("453(e)(3)/L34", "Treated as received: line 32 less line 33, not below 0", law.line34, r.line34)
      + CheckLine("453(c)/L35", "Line 34 times line 19", law.line35, r.line35)
      + CheckLine("3805E/L36", "Recapture left after line 25, up to line 35", law.line36, r.line36)
      + CheckLine("3805E/L37", "Line 35 less line 36", law.line37, r.line37)
  }

  function KindOfReport(r: SaleOnReturn): int {
    match r
    case NothingThisYear => 0
    case ReportedInFull(_) => 1
    case OnForm3805E(_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _) => 1 + 1
  }

  function CheckSale(s: Sale, r: SaleOnReturn): seq<ClauseViolation>
    ensures |CheckSale(s, r)| == 0 <==> ValidSale(s) && r == LawfulSale(s, PlacesOf(r))
  {
    if !ValidSale(s) then
      Violation("facts", "An amount of the sale is below 0, an earlier payment in the year of sale, or a resale in another year", 0, 1)
    else
      var law := LawfulSale(s, PlacesOf(r));
      if KindOfReport(law) != KindOfReport(r) then
        Violation(if Clause_453_g_DepreciableToControlledEntity(s) then "453(g)/method" else "453(b)/method",
          "0: nothing this year. 1: the whole gain in the year of sale. 2: form FTB 3805E", KindOfReport(law), KindOfReport(r))
      else match r
        case NothingThisYear => []
        case ReportedInFull(gain) => CheckLine("453(g)(1)(B)/gain", "The whole gain or loss, in the year of sale", law.gain, gain)
        case OnForm3805E(_, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _) =>
          (if Clause_3805E_Line19_EnoughPlaces(r.line19) then []
           else Violation("3805E/L19 places", "Line 19 has at least 4 places", LEAST_DIGITS.value, r.line19.places))
          + CheckPartI(law, r) + CheckPartII(law, r) + CheckPartIII(law.partIII, r.partIII)
  }

  function CheckExchange(e: Exchange, r: ExchangeOnReturn): seq<ClauseViolation>
    ensures |CheckExchange(e, r)| == 0 <==>
      ValidExchange(e)
      && (r.NoForm3840? ==> !Clause_18032_a_MustFile(e))
      && (r.OnForm3840? ==> Clause_18032_a_OutOfCalifornia(e) && r == LawfulForm3840(e))
  {
    if !ValidExchange(e) then
      Violation("facts", "An amount of the exchange is below 0, or an exception has no disposition", 0, 1)
    else if r.NoForm3840? then
      (if Clause_18032_a_MustFile(e) then Violation("18032(a)/file", "Form FTB 3840 is due", 1, 0) else [])
    else if !Clause_18032_a_OutOfCalifornia(e) then
      Violation("18032(a)/file", "No exchange of California property for property outside the state is put off", 0, 1)
    else CheckForm3840(LawfulForm3840(e), r)
  }

  function QuestionBAsNumber(t: FilingType): int {
    match t
    case Initial => 0
    case Annual => 1
    case Final => 1 + 1
  }

  function CheckForm3840(law: ExchangeOnReturn, r: ExchangeOnReturn): seq<ClauseViolation>
    requires law.OnForm3840? && r.OnForm3840?
    ensures |CheckForm3840(law, r)| == 0 <==> r == law
  {
    CheckLine("18032(a)/Question B", "0: Initial. 1: Annual. 2: Final", QuestionBAsNumber(law.questionB), QuestionBAsNumber(r.questionB))
    + CheckLine("3840/L7", "Value of other property given up", law.line7, r.line7)
    + CheckLine("3840/L8", "Basis of other property given up", law.line8, r.line8)
    + CheckLine("3840/L9", "Line 7 less line 8", law.line9, r.line9)
    + CheckLine("3840/L10", "Form 8824 line 15", law.line10, r.line10)
    + CheckLine("3840/L11", "Value of the like-kind property received", law.line11, r.line11)
    + CheckLine("3840/L12", "Line 10 plus line 11", law.line12, r.line12)
    + CheckLine("3840/L13", "Federal basis, amounts paid and expenses not used on line 10", law.line13, r.line13)
    + CheckLine("3840/L14", "Amount realized less the federal basis", law.line14, r.line14)
    + CheckLine("3840/L15", "The smaller of line 10 and line 14, after an excluded gain, not below 0", law.line15, r.line15)
    + CheckLine("3840/L16", "Form 8824 line 21", law.line16, r.line16)
    + CheckLine("3840/L17", "Line 15 less line 16, not below 0", law.line17, r.line17)
    + CheckLine("3840/L18", "Recognized gain: line 16 plus line 17", law.line18, r.line18)
    + CheckLine("3840/L19", "Deferred gain or loss: line 14 less line 18", law.line19, r.line19)
    + CheckLine("3840/L20", "Basis of the property received", law.line20, r.line20)
    + CheckLine("3840/A L3", "Price of the property given up", law.scheduleALine3, r.scheduleALine3)
    + CheckLine("3840/A L4", "Selling expenses", law.scheduleALine4, r.scheduleALine4)
    + CheckLine("3840/A L5", "Line 3 less line 4", law.scheduleALine5, r.scheduleALine5)
    + CheckLine("3840/A L6", "California adjusted basis", law.scheduleALine6, r.scheduleALine6)
    + CheckLine("3840/A L7", "Realized gain or loss with the California basis", law.scheduleALine7, r.scheduleALine7)
    + CheckLine("18032(a)/A L8", "Gain or loss put off, with California amounts", law.scheduleALine8, r.scheduleALine8)
    + CheckLine("3840/A L10", "Line 8, for the one property received", law.scheduleALine10, r.scheduleALine10)
    + CheckLine("3840/A L11", "Apportionment percentage of the year of the exchange", law.scheduleALine11, r.scheduleALine11)
  }

  function CheckSales(sales: seq<Sale>, onReturn: seq<SaleOnReturn>): seq<ClauseViolation>
    requires |sales| == |onReturn|
    ensures |CheckSales(sales, onReturn)| == 0 <==> forall i :: 0 <= i < |sales| ==> |CheckSale(sales[i], onReturn[i])| == 0
  {
    if |sales| == 0 then [] else CheckSale(sales[0], onReturn[0]) + CheckSales(sales[1..], onReturn[1..])
  }

  function CheckExchanges(exchanges: seq<Exchange>, onReturn: seq<ExchangeOnReturn>): seq<ClauseViolation>
    requires |exchanges| == |onReturn|
    ensures |CheckExchanges(exchanges, onReturn)| == 0 <==> forall i :: 0 <= i < |exchanges| ==> |CheckExchange(exchanges[i], onReturn[i])| == 0
  {
    if |exchanges| == 0 then [] else CheckExchange(exchanges[0], onReturn[0]) + CheckExchanges(exchanges[1..], onReturn[1..])
  }

  function CheckTotals(law: InstallmentTotals, r: InstallmentTotals): seq<ClauseViolation>
    ensures |CheckTotals(law, r)| == 0 <==> r == law
  {
    CheckLine("3805E/Schedule D (540) L1", "Capital assets: lines 26 and 37", law.scheduleDLine1, r.scheduleDLine1)
    + CheckLine("3805E/Schedule D-1 L4", "Business property held long enough: lines 26 and 37", law.scheduleD1Line4, r.scheduleD1Line4)
    + CheckLine("3805E/Schedule D-1 L10", "Other property: lines 26 and 37", law.scheduleD1Line10, r.scheduleD1Line10)
    + CheckLine("3805E/Schedule D-1 L15", "Recapture: lines 25 and 36", law.scheduleD1Line15, r.scheduleD1Line15)
  }

  // Each sale and each exchange is in the snapshot, in the order of the facts.
  predicate ReturnObeys_CA_RTC_18031(f: Facts, r: ReturnSnapshot) {
    |f.sales| == |r.sales| && |f.exchanges| == |r.exchanges|
    && (forall i :: 0 <= i < |f.sales| ==> ValidSale(f.sales[i]) && r.sales[i] == LawfulSale(f.sales[i], PlacesOf(r.sales[i])))
    && r.totals == LawfulTotals(f.sales, r.sales)
    && (forall i :: 0 <= i < |f.exchanges| ==>
          ValidExchange(f.exchanges[i])
          && (r.exchanges[i].NoForm3840? ==> !Clause_18032_a_MustFile(f.exchanges[i]))
          && (r.exchanges[i].OnForm3840? ==>
                Clause_18032_a_OutOfCalifornia(f.exchanges[i]) && r.exchanges[i] == LawfulForm3840(f.exchanges[i])))
  }

  function Check_CA_RTC_18031(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_CA_RTC_18031(f, r)| == 0 <==> ReturnObeys_CA_RTC_18031(f, r)
  {
    if |f.sales| != |r.sales| || |f.exchanges| != |r.exchanges| then
      Violation("facts", "The return and the facts have the same sales and exchanges", |f.sales| + |f.exchanges|, |r.sales| + |r.exchanges|)
    else
      var perSale := CheckSales(f.sales, r.sales);
      perSale
      + (if forall i :: 0 <= i < |f.sales| ==> ValidSale(f.sales[i]) then CheckTotals(LawfulTotals(f.sales, r.sales), r.totals) else [])
      + CheckExchanges(f.exchanges, r.exchanges)
  }

  // ---------------------------------------------------------------------------
  // Statutory subdivision coverage and citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    InstallmentCitations() + ExchangeCitations()
  }

  function InstallmentCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_3805E_Line7", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3805E_Line10_CaliforniaBasis", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__line_1__b02
      ]),
      ClauseCitation("Clause_3805E_Line13_InstallmentBasis", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_12__b01,
        CaSourceIds.CORPUS_irs_pub_537_2025__depreciation_recapture_income__b01
      ]),
      ClauseCitation("Clause_3805E_Line14", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_17152_ExcludedGain", [CaSourceIds.CORPUS_ca_3805e_inst_2025__line_15__b01]),
      ClauseCitation("Clause_3805E_Line16_GrossProfit", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3805E_Line17_DebtOverBasis", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_irs_pub_537_2025__buyer_assumes_mortgage__b03
      ]),
      ClauseCitation("Clause_3805E_Line18_ContractPrice", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_453_g_DepreciableToControlledEntity", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__sale_of_depreciable_property_to_related_person__b01
      ]),
      ClauseCitation("Clause_453_b_1_PaymentAfterTheYear", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__purpose__b01
      ]),
      ClauseCitation("Clause_3805E_ResultsInAGain", [CaSourceIds.CORPUS_ca_3805e_inst_2025__line_24__b01]),
      ClauseCitation("Clause_453_g_1_B_WholeGain", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__sale_of_depreciable_property_to_related_person__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_24__b01
      ]),
      ClauseCitation("Clause_3805E_Line19_EnoughPlaces", [CaSourceIds.CORPUS_ca_3805e_inst_2025__line_19__b01]),
      ClauseCitation("Clause_3805E_Line19", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_19__b01
      ]),
      ClauseCitation("Clause_453_c_Income", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02,
        CaSourceIds.CORPUS_irs_pub_537_2025__keep_for_your_records__b04
      ]),
      ClauseCitation("Clause_3805E_Line20", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_453_e_5_AlreadyTaxed", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_irs_6252_form_2025__line_21__b01,
        CaSourceIds.CORPUS_irs_pub_537_2025__payment_from_2024_100_000__b01
      ]),
      ClauseCitation("Clause_3805E_Line21", [
        CaSourceIds.CORPUS_irs_6252_form_2025__line_21__b01,
        CaSourceIds.CORPUS_irs_6252_form_2025__line_23__b01
      ]),
      ClauseCitation("Clause_3805E_Line22", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3805E_PartIII_Years", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_header__b01]),
      ClauseCitation("Clause_453_e_1_B_AllPaymentsReceived", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_453_e_2_A_TooLate", [CaSourceIds.CA_RTC_s17551__a, CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_453_e_1_ResaleCounts", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__installment_sales_to_related_party__b01
      ]),
      ClauseCitation("Clause_453_e_3_TreatedAsReceived", [
        CaSourceIds.CA_RTC_s17551__a,
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b02
      ]),
      ClauseCitation("Clause_3805E_Line25", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_ii__b02,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01,
        CaSourceIds.CORPUS_irs_6252_form_2025__line_25__b01
      ]),
      ClauseCitation("Clause_3805E_Line36", [
        CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_iii__b02,
        CaSourceIds.CORPUS_ca_3805e_inst_2025__line_25_and_line_36__b01
      ]),
      ClauseCitation("Clause_3805E_IsCompleted", [CaSourceIds.CORPUS_ca_3805e_inst_2025__other_parts_to_be_completed__b01]),
      ClauseCitation("Clause_3805E_PartI", [CaSourceIds.CORPUS_ca_3805e_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3805E_Line26_Destination", [CaSourceIds.CORPUS_ca_3805e_inst_2025__line_26_and_line_37__b01])
    ]
  }

  function ExchangeCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_18031_5_b_1_AgiLimit", [CaSourceIds.CA_RTC_s18031_5__b]),
      ClauseCitation("Clause_18031_5_c_AfterTheDate", [CaSourceIds.CA_RTC_s18031_5__c]),
      ClauseCitation("Clause_18031_5_b_2_NoIncomeTest", [CaSourceIds.CA_RTC_s18031_5__b, CaSourceIds.CA_RTC_s17010__text]),
      ClauseCitation("Clause_18031_5_a_RealPropertyOnly", [CaSourceIds.CA_RTC_s18031_5__a]),
      ClauseCitation("Clause_18031_Section1031Applies", [CaSourceIds.CA_RTC_s18031__text, CaSourceIds.CA_RTC_s18031_5__a]),
      ClauseCitation("Clause_18031_AmountRealized", [CaSourceIds.CA_RTC_s18031__text]),
      ClauseCitation("Clause_17152_ExcludedHomeGain", [CaSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01]),
      ClauseCitation("Clause_3840_Line13", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3840_Line15", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_ii_realized_gain_or_loss_recognized_gain_and_basis_of_like_kind_property_received__b01,
        CaSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01
      ]),
      ClauseCitation("Clause_3840_Line17", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3840_Line18_Recognized", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3840_Line19_PutOff", [CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_3840_Line20_Basis", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01
      ]),
      ClauseCitation("Clause_3840_ScheduleALine3", [CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b01]),
      ClauseCitation("Clause_3840_ScheduleALine5", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b02
      ]),
      ClauseCitation("Clause_3840_ScheduleALine7", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b01,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b02
      ]),
      ClauseCitation("Clause_18032_a_GainOrLossPutOff", [
        CaSourceIds.CA_RTC_s18032__a,
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_i_2__b02,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b02,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_i_properties_given_up__b03
      ]),
      ClauseCitation("Clause_3840_ScheduleALine10", [
        CaSourceIds.CORPUS_ca_3840_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3840_inst_2025__part_iii_allocation_of_california_sourced_deferred_gain__b01
      ]),
      ClauseCitation("Clause_18032_d_YearOfTheExchange", [CaSourceIds.CA_RTC_s18032__d]),
      ClauseCitation("Clause_18032_a_OutOfCalifornia", [
        CaSourceIds.CA_RTC_s18032__a,
        CaSourceIds.CORPUS_ca_3840_inst_2025__b_who_must_file__b01
      ]),
      ClauseCitation("Clause_1031_f_1_EndsTheExchange", [CaSourceIds.CA_RTC_s18031__text]),
      ClauseCitation("Clause_18032_a_MustFile", [
        CaSourceIds.CA_RTC_s18032__a,
        CaSourceIds.CORPUS_ca_3840_inst_2025__c_when_to_file__b01
      ]),
      ClauseCitation("Clause_3840_QuestionB", [
        CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b01,
        CaSourceIds.CORPUS_ca_3840_inst_2025__general_question_a_through_question_c__b02
      ])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_18031_InstallmentLikeKind",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s18031, CaSourceIds.SEC_CA_RTC_s18031_5, CaSourceIds.SEC_CA_RTC_s18032],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s18032__b, "It lets the Franchise Tax Board estimate the income of a person who files no return. It sets no line."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s18032__c, "It frees the Board's rules under this section from the Administrative Procedure Act. It sets no line.")
      ]
    )
  }

  // ---------------------------------------------------------------------------
  // Theorems
  // ---------------------------------------------------------------------------

  // A sale with a gain has a contract price, and the ratio is never more than 1.
  lemma Lemma_ContractPriceIsPositive(s: Sale)
    requires ValidSale(s) && Clause_3805E_ResultsInAGain(s)
    ensures Clause_3805E_Line18_ContractPrice(s) >= Clause_3805E_Line14(s) > 0
    ensures 0 <= Clause_3805E_Line16_GrossProfit(s) <= Clause_3805E_Line18_ContractPrice(s)
  {}

  lemma ProductGrows(factor: int, less: int, more: int)
    requires factor >= 0 && less <= more
    ensures factor * less <= factor * more
  {}

  lemma WholeAmount(amount: int, scale: int)
    requires scale > 0
    ensures RoundRatio(amount * scale, scale) == amount
  {
    var top := amount * scale;
    var whole := scale + scale;
    var quotient := (top + top + scale) / whole;
    assert top + top == whole * amount;
    assert quotient * whole + (top + top + scale) % whole == whole * amount + scale;
    if quotient > amount {
      ProductGrows(whole, amount + 1, quotient);
      assert false;
    } else if quotient < amount {
      ProductGrows(whole, quotient + 1, amount);
      assert false;
    }
  }

  // The income of a year is never below 0 and never more than the payments of the year, for any number of places.
  lemma Theorem_IncomeIsPartOfThePayment(s: Sale, payments: Dollars, places: int)
    requires ValidSale(s) && Clause_3805E_ResultsInAGain(s) && payments >= 0 && places >= 0
    ensures Clause_3805E_Line18_ContractPrice(s) > 0
    ensures 0 <= Clause_453_c_Income(s, payments, Clause_3805E_Line19(s, places)) <= payments
  {
    Lemma_ContractPriceIsPositive(s);
    var scale := PowerOfTen(places);
    var profit := Clause_3805E_Line16_GrossProfit(s);
    var contract := Clause_3805E_Line18_ContractPrice(s);
    var digits := Clause_3805E_Line19(s, places).digits;
    assert 0 <= digits <= scale by {
      ProductGrows(scale, 0, profit);
      ProductGrows(scale, profit, contract);
      RoundRatioNonNeg(profit * scale, contract);
      RoundRatioMonotone(profit * scale, scale * contract, contract);
      WholeAmount(scale, contract);
    }
    ProductGrows(payments, 0, digits);
    ProductGrows(payments, digits, scale);
    RoundRatioNonNeg(payments * digits, scale);
    RoundRatioMonotone(payments * digits, payments * scale, scale);
    WholeAmount(payments, scale);
  }

  // § 453(e)(3): with the amount treated as received, the payments never pass the contract price.
  lemma Theorem_ResaleNeverPassesTheContractPrice(s: Sale, amountRealized: Dollars)
    ensures var received := Clause_3805E_Line22(s) + s.paymentsBeforeThisYear;
      received + Clause_453_e_3_TreatedAsReceived(s, amountRealized) <= Max(received, Clause_3805E_Line18_ContractPrice(s))
  {}

  // The two readings of the debt rule differ only when there is recapture income and a debt above the basis.
  lemma Theorem_DebtReadingsAgree(s: Sale)
    requires s.recaptureIncome == 0 || s.debtsBuyerAssumed <= Clause_3805E_Line10_CaliforniaBasis(s) + s.sellingExpenses
    requires s.recaptureIncome >= 0
    ensures DebtOverBasis(s, RecaptureIsPartOfTheBasis) == DebtOverBasis(s, BasisAndSellingExpensesOnly)
  {}

  // IRS Pub. 537, sale and later disposition: the land sold in 2024 for $500,000, and its owner's 2025.
  function PublicationSale(resale: Dollars): Sale {
    Sale(Date(TAX_YEAR - 1, 1, 1), CapitalAsset, EX_CONTRACT.value, 0, EX_BASIS.value, 0, 0, 0, 0,
         EX_PAYMENT.value, EX_PAYMENT.value, 0, 0,
         RelatedPerson(false, false, false, false, ResoldThisYear(Date(TAX_YEAR, 1, 1), resale, NoException)))
  }

  lemma Theorem_Pub537_Examples1And2()
    ensures var r := LawfulSale(PublicationSale(EX1_RESALE.value), LEAST_DIGITS.value);
      r.OnForm3805E? && r.partIII.Completed? && r.partIII.line34 == EX1_DEEMED.value
      && r.line24 + r.partIII.line35 == EX1_INCOME.value
    ensures var r := LawfulSale(PublicationSale(EX2_RESALE.value), LEAST_DIGITS.value);
      r.OnForm3805E? && r.partIII.Completed? && r.partIII.line34 == EX2_DEEMED.value
      && r.line24 + r.partIII.line35 == EX2_INCOME.value
  {
    assert PowerOfTen(LEAST_DIGITS.value) == TEN * TEN * TEN * TEN;
  }

  // The same example, later: the payments of 2026 and 2027 use up the $200,000, and 2028 is taxed.
  lemma Theorem_Pub537_LaterPayments()
    ensures var in2026 := Clause_453_e_5_AlreadyTaxed(EX_PAYMENT.value, EX2_DEEMED.value);
      var in2027 := Clause_453_e_5_AlreadyTaxed(EX_PAYMENT.value, EX2_DEEMED.value - EX_PAYMENT.value);
      in2026 == EX_PAYMENT.value && in2027 == EX_PAYMENT.value
      && Clause_453_e_5_AlreadyTaxed(EX_PAYMENT.value, EX2_DEEMED.value - in2026 - in2027) == 0
    ensures var s := PublicationSale(0);
      Clause_3805E_Line18_ContractPrice(s) > 0
      && Clause_453_c_Income(s, EX_PAYMENT.value, Clause_3805E_Line19(s, LEAST_DIGITS.value)) == EX2_INCOME_2028.value
  {
    assert PowerOfTen(LEAST_DIGITS.value) == TEN * TEN * TEN * TEN;
  }

  // IRS Pub. 537, a mortgage above the basis: contract price $4,000, and all of each payment is gain.
  lemma Theorem_Pub537_MortgageAboveBasis()
    ensures var s := Sale(Date(TAX_YEAR, 1, 1), CapitalAsset, DEBT_PRICE.value, DEBT_ASSUMED.value, DEBT_BASIS.value, 0,
                          DEBT_EXPENSES.value, 0, 0, 0, 0, 0, 0, NotRelated);
      Clause_3805E_Line18_ContractPrice(s) == DEBT_CONTRACT.value == Clause_3805E_Line16_GrossProfit(s)
      && Clause_3805E_Line20(s) == DEBT_OVER_BASIS.value
      && Clause_3805E_Line19(s, LEAST_DIGITS.value).digits == PowerOfTen(LEAST_DIGITS.value)
  {
    assert PowerOfTen(LEAST_DIGITS.value) == TEN * TEN * TEN * TEN;
  }

  // The gain put off is never below 0, and never more than the gain left after the exclusion, whatever the
  // taxpayer states as excluded.
  lemma Theorem_CaliforniaGainPutOff(e: Exchange)
    requires ValidExchange(e) && 0 <= e.californiaLine21 <= CaliforniaRealizedGain(e)
    ensures 0 <= Clause_18032_a_GainOrLossPutOff(e)
      <= CaliforniaRealizedGain(e) - Clause_17152_ExcludedHomeGain(e, CaliforniaRealizedGain(e), e.californiaLine21)
  {}

  // IRC § 1031(c): a loss is put off in full, also when money was received.
  lemma Theorem_LossIsPutOffInFull(e: Exchange)
    requires ValidExchange(e) && CaliforniaRealizedGain(e) < 0 && e.californiaLine21 == 0
    ensures Clause_18032_a_GainOrLossPutOff(e) == CaliforniaRealizedGain(e)
  {}

  // With the same basis and recapture on both returns, and no excluded gain, line 8 is Side 1 line 19.
  lemma Theorem_Line8IsLine19(e: Exchange, limit: HomeLimitReading)
    requires ValidExchange(e) && e.californiaBasis == e.federalBasis && e.californiaLine21 == e.form8824Line21
    requires e.homeGainExcluded == 0
    ensures Clause_18032_a_GainOrLossPutOff(e) == Clause_3840_Line19_PutOff(e, limit)
  {}

  // The two readings of line 15 agree when the money is not more than the gain.
  lemma Theorem_HomeReadingsAgree(e: Exchange)
    requires ValidExchange(e) && e.form8824Line15 <= FederalRealizedGain(e)
    requires e.homeGainExcluded + e.form8824Line21 <= FederalRealizedGain(e)
    ensures Clause_3840_Line15(e, ExclusionFirst) == Clause_3840_Line15(e, ExclusionComesOffTheMoneyOnly)
  {}

  // § 453(e)(1)(B): a sale that was paid in full before this year has nothing on the 2025 return.
  lemma Theorem_PaidOffBeforeThisYear(s: Sale, places: int)
    requires ValidSale(s) && places >= 0 && s.dateSold.year < TAX_YEAR
    requires s.paymentsThisYear == 0 && s.treatedAsReceivedNotYetPaid == 0
    requires s.paymentsBeforeThisYear >= Clause_3805E_Line18_ContractPrice(s)
    ensures LawfulSale(s, places) == NothingThisYear
  {}
}
