/*
 * Shares received for work: restricted stock, restricted stock units, stock options and employee
 * stock purchase plans, for tax year 2025. Sections 83, 421, 422, 423, 424 and 56(b)(3).
 *
 * One `Facts` value is one lot: shares of one award that passed to the employee on one day, were paid
 * for in one way, became vested on one day, and left on one day. A grant that vests in four steps
 * after the transfer is four lots.
 *
 * An option can become exercisable in steps, and section 422(d) has a limit of $100,000 for each
 * calendar year of those steps. A lot can hold shares from several steps, so an incentive option
 * states its value at grant only by the year in which the shares first became exercisable.
 *
 * Three checks:
 *   - `Check_IRC_083_Shares`: the wages of the year from the lot, and its row on Form 8949.
 *   - `Check_IRC_056_Line2i`: Form 6251 line 2i, all lots of the return together.
 *   - `Check_IRC_056_Line2k`: Form 6251 line 2k, when these sales are all that is on it.
 *
 * What the engine computes and what it takes as given:
 *   - It computes line 2i from Forms 3921 (box 4 less box 3, times box 5) and a few answers, and
 *     adds up a Form 8949 row.
 *   - It takes as given the wages of Form W-2 (box 1 should hold the income of a lot), the income on
 *     Schedule 1 line 8k, the basis correction in column (g) of Form 8949, and line 2k. It reads no
 *     Form 3922. It asks no question about the $100,000 limit, the day a job ended, the grant, or
 *     shares from an earlier year that were sold (line 2k).
 *   So most rules here can only be compared with amounts that a person states.
 *
 * How this module fits with IRC_055_AMT: that module takes the spread of line 2i, and line 2k, as
 * inputs and figures the minimum tax. This module says what the two lines must be.
 *
 * What the module does not cover:
 *   - Property with a value known at grant, and an option that is sold instead of exercised
 *     (26 CFR 1.83-7(a), second half).
 *   - The removal of a restriction that was never to end (section 83(d)(2)).
 *   - Shares bought with other shares and then forfeited.
 *   - The estate or heir who exercises an option (section 421(c)).
 *   - A gain on a transfer to a relative for money, and the loss that sections 267 and 1091 refuse.
 *     IRC_1091_WashSales has the second.
 *   - The rate of the minimum tax on a gain that differs from the regular one. On most sales of
 *     incentive option shares from an earlier year the gain itself differs, not only its term: the
 *     basis for the minimum tax is higher. Line 2k carries the difference of the amounts, and this
 *     module figures it. Part III of Form 6251 then needs the gain and its term for the minimum tax:
 *     this module, IRC_055_AMT and the engine do not have them.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_083_422_EquityComp {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Section 83.
  const ELECTION_DAYS_b2 := StatuteNumber(30, "not later than 30 days after the date of such transfer", IrsSourceIds.USC_s83__b)
  const DEFERRAL_YEARS_i1Biv := StatuteNumber(5, "the date that is 5 years after the first date", IrsSourceIds.USC_s83__i_1_B)

  // Section 422(a) and (c)(6), and section 423(a): how long to hold and to work.
  const YEARS_FROM_GRANT_422a1 := StatuteNumber(2, "within 2 years from the date of the granting of the option", IrsSourceIds.USC_s422__a)
  const YEARS_FROM_TRANSFER_422a1 := StatuteNumber(1, "within 1 year after the transfer of such share", IrsSourceIds.USC_s422__a)
  const MONTHS_AFTER_JOB_422a2 := StatuteNumber(3, "ending on the day 3 months before the date of such exercise", IrsSourceIds.USC_s422__a)
  const YEARS_AFTER_JOB_422c6 := StatuteNumber(1, "the 3-month period of subsection (a)(2) shall be 1 year", IrsSourceIds.USC_s422__c_6)
  const YEARS_FROM_GRANT_423a1 := StatuteNumber(2, "within 2 years after the date of the granting of the option", IrsSourceIds.USC_s423__a)
  const YEARS_FROM_TRANSFER_423a1 := StatuteNumber(1, "within 1 year after the transfer of such share", IrsSourceIds.USC_s423__a)
  const MONTHS_AFTER_JOB_423a2 := StatuteNumber(3, "ending on the day 3 months before the date of such exercise", IrsSourceIds.USC_s423__a)

  // Section 422(b), (c)(5) and (d): what an incentive stock option is.
  const PLAN_YEARS_422b2 := StatuteNumber(10, "granted within 10 years from the date such plan is adopted", IrsSourceIds.USC_s422__b_2)
  const TERM_YEARS_422b3 := StatuteNumber(10, "not exercisable after the expiration of 10 years", IrsSourceIds.USC_s422__b_3)
  const OWNER_PRICE_422c5 := StatuteNumber(110, "at least 110 percent of the fair market value", IrsSourceIds.USC_s422__c_5)
  const OWNER_TERM_YEARS_422c5 := StatuteNumber(5, "not exercisable after the expiration of 5 years", IrsSourceIds.USC_s422__c_5)
  const YEAR_LIMIT_422d1 := StatuteNumber(100000, "exceeds $100,000", IrsSourceIds.USC_s422__d)

  // Section 1211(b): the capital loss of a year, for Form 6251 line 2k.
  const LOSS_LIMIT_1211b := StatuteNumber(3000, "$3,000 ($1,500 in the case of a married individual filing a separate return)", IrsSourceIds.USC_s1211__b)
  const LOSS_LIMIT_SEPARATE_1211b := StatuteNumber(1500, "$1,500 in the case of a married individual filing a separate return", IrsSourceIds.USC_s1211__b)

  // Arithmetic, not law.
  const CENTS_PER_DOLLAR: int := PERCENT
  const MONTHS_PER_YEAR: int := |"JFMAMJJASOND"|

  // ---------------------------------------------------------------------------
  // Places where two official texts differ, or where one can be read in two ways
  // ---------------------------------------------------------------------------

  // Section 56(b)(3) against the line 2i instructions.
  datatype SameYearReading = SaleInYearOfInclusion | SaleInYearOfExercise
  const ACTIVE_SAME_YEAR_RULE: RuleChoice<SameYearReading> := RuleChoice(
    id := "56B3-SAME-YEAR-DISP",
    chosen := SaleInYearOfInclusion,
    rejected := SaleInYearOfExercise,
    chosenSource := IrsSourceIds.USC_s56__b_3,
    rejectedSource := IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02,
    reason := "The instructions drop the adjustment when the shares are sold in the year of the exercise. Section 56(b)(3) looks at the year of the inclusion: section 422(c)(2) applies when the sale and the inclusion are in the same taxable year. The years differ only for shares that were not vested at exercise. Example: exercise in 2024 for $10, vested in 2025 at $50, sold in 2025 for $30 inside the holding period. The regular tax has $20 of wages. The statute gives the minimum tax the same $20. The instructions give $40 on line 2i and a capital loss of $20, which the $3,000 limit can hold back. The Senate report on the bill has an example of shares bought and sold in the same taxable year, where both taxes are the same. It says nothing on shares that vest in a later year than the exercise."
  )

  // One text, two readings: section 56(b)(3) and the condition inside section 422(c)(2)(A).
  datatype AmtCapReading = WithItsOwnConditions | InEverySaleOfThatYear
  const ACTIVE_AMT_CAP_RULE: RuleChoice<AmtCapReading> := RuleChoice(
    id := "56B3-HOLDING-PERIOD-MET",
    chosen := WithItsOwnConditions,
    rejected := InEverySaleOfThatYear,
    chosenSource := IrsSourceIds.USC_s56__b_3,
    rejectedSource := IrsSourceIds.USC_s56__b_3,
    reason := "OPEN: for a tax professional. Shares were not vested at exercise, vest more than a year later, and are sold in the year they vest, after both holding periods. Section 422(c)(2) shall apply in any case where the sale and the inclusion are in one year. Section 422(c)(2) itself is only for a sale inside the holding periods. Read with its conditions, it gives no limit here, and the module follows that. Read as a rule for every sale of that year, it limits the income to the gain. The two differ only when the price falls between vesting and sale. No published source on this case was found."
  )

  // Example 2 of the regulation against Publication 525.
  datatype UnvestedReading = ValueWhenVested | ValueAtExercise
  const ACTIVE_UNVESTED_RULE: RuleChoice<UnvestedReading> := RuleChoice(
    id := "422-UNVESTED-VALUE",
    chosen := ValueWhenVested,
    rejected := ValueAtExercise,
    chosenSource := IrsSourceIds.CFR_s1_422_1__b_3_ex2,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b05,
    reason := "Shares bought before they were vested are sold too early. Publication 525 measures the wages with the value on the day of exercise, which is also box 4 of Form 3921. The regulation uses section 83(a): the value on the day the shares became vested. In its example the wages are $125 and not $100. T.D. 9144 says that the rule was kept against comments that asked for the value at exercise. The publication's Restricted Property part has the general rule."
  )

  // Section 422(c)(2)(B) against Publication 525.
  datatype RefusedLossReading = NoLimitWhenLossIsRefused | LimitForEverySale
  const ACTIVE_REFUSED_LOSS_RULE: RuleChoice<RefusedLossReading> := RuleChoice(
    id := "422C2-LOSS-NOT-RECOGNIZED",
    chosen := NoLimitWhenLossIsRefused,
    rejected := LimitForEverySale,
    chosenSource := IrsSourceIds.USC_s422__c_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b05,
    reason := "Publication 525 limits the wages to the gain for every early sale, and says that a loss brings no ordinary income. Section 422(c)(2)(B) limits them only for a sale on which a loss would be recognized. 26 CFR 1.422-1(b)(2)(ii) names a wash sale, a gift and a sale to a related person. In Example 3(iii) the wages of a wash sale are $100, and the publication's words give $50."
  )

  // 26 CFR 1.422-1(b)(2)(i) against the tax term in section 422(c)(2).
  datatype SellingCostReading = PriceBeforeCosts | AmountRealizedAfterCosts
  const ACTIVE_SELLING_COST_RULE: RuleChoice<SellingCostReading> := RuleChoice(
    id := "422C2-SELLING-COSTS",
    chosen := PriceBeforeCosts,
    rejected := AmountRealizedAfterCosts,
    chosenSource := IrsSourceIds.CFR_s1_422_1__b_2_i,
    rejectedSource := IrsSourceIds.USC_s422__c_2,
    reason := "Section 422(c)(2) limits the wages to the amount realized less the basis. A commission lowers an amount realized (26 CFR 1.263(a)-1(e)). The regulation on this section says that the wages are determined without reduction for brokerage fees or other costs of the sale. So the limit uses the price before costs, and the costs are a capital loss. Example: option price $100, sold for $150 with a fee of $5. Wages $50 and a capital loss of $5; the statute's term read alone gives wages of $45 and no loss."
  )

  // One text, two readings: a buy-back of unvested shares after the election for the minimum tax.
  datatype ForfeitureReading = ForfeitureIsASale | ForfeitureIsNoSale
  const ACTIVE_FORFEITURE_RULE: RuleChoice<ForfeitureReading> := RuleChoice(
    id := "56B3-FORFEITED-IN-YEAR",
    chosen := ForfeitureIsASale,
    rejected := ForfeitureIsNoSale,
    chosenSource := IrsSourceIds.USC_s56__b_3,
    rejectedSource := IrsSourceIds.USC_s83__b,
    reason := "Unvested shares are bought back in the year of the exercise and of the election for the minimum tax. Section 56(b)(3) applies section 422(c)(2) when the disposition and the inclusion are in one year. That section limits the income of a sale or exchange on which a loss would be recognized. 26 CFR 1.83-2(a) treats such a forfeiture as a sale or exchange upon which there is realized a loss, so the limit applies. Section 83(b)(1) allows no deduction for a forfeiture, but a limit on the income is not a deduction. Example: $10,000 paid, worth $25,000, bought back for $10,000. The income is $0. Without the limit it is $15,000. In a later year there is no limit, and the $15,000 stays."
  )

  // When the holding period starts for option shares that vest after the transfer and are kept past
  // both holding periods.
  datatype LateVestingReading = HeldFromTransfer | HeldFromVesting
  const ACTIVE_LATE_VESTING_RULE: RuleChoice<LateVestingReading> := RuleChoice(
    id := "422-LATE-VESTING-TERM",
    chosen := HeldFromTransfer,
    rejected := HeldFromVesting,
    chosenSource := IrsSourceIds.USC_s83__e,
    rejectedSource := "Morrison & Foerster, Early Exercise of ISOs (January 16, 2026)",
    reason := "OPEN: for a tax professional. Section 83(f) starts the period at the vesting, for property to which section 83(a) applies. Section 83(e)(1) takes a transaction under section 421 out of section 83, and Publication 525 starts the period for option shares on the day after the exercise. The regulation starts it at the vesting only for an early sale (26 CFR 1.422-1(b)(3), Example 2). The law firm advises its clients to start it at the vesting in every case, because the election under section 83(b) counts only for the minimum tax. The choice changes the rate: exercise in 2023, vested in April 2025, sold in August 2025 with a gain of $100,000. The gain is long-term, or short-term under the other reading."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_SAME_YEAR_RULE.id, "IRC_083_422_EquityComp", "partial_conflict",
        "Same year: sale and inclusion for the minimum tax",
        "Same year: sale and exercise",
        ACTIVE_SAME_YEAR_RULE.chosenSource, ACTIVE_SAME_YEAR_RULE.rejectedSource,
        "Incentive option shares that vest in a year after the exercise and are sold in that year",
        ACTIVE_SAME_YEAR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_AMT_CAP_RULE.id, "IRC_083_422_EquityComp", "choice",
        "The limit of section 422(c)(2) keeps its own conditions for the minimum tax",
        "The limit applies to every sale in the year of inclusion",
        ACTIVE_AMT_CAP_RULE.chosenSource, ACTIVE_AMT_CAP_RULE.rejectedSource,
        "Such shares sold after both holding periods, for less than the value when they vested",
        ACTIVE_AMT_CAP_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_UNVESTED_RULE.id, "IRC_083_422_EquityComp", "partial_conflict",
        "Wages of an early sale: value when vested",
        "Wages of an early sale: value at exercise",
        ACTIVE_UNVESTED_RULE.chosenSource, ACTIVE_UNVESTED_RULE.rejectedSource,
        "Shares of an incentive option or a purchase plan that were not vested at exercise and are sold early",
        ACTIVE_UNVESTED_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_REFUSED_LOSS_RULE.id, "IRC_083_422_EquityComp", "partial_conflict",
        "No limit on the wages when a loss would not be recognized",
        "The wages never exceed the gain",
        ACTIVE_REFUSED_LOSS_RULE.chosenSource, ACTIVE_REFUSED_LOSS_RULE.rejectedSource,
        "A wash sale or a sale to a related person, below the value at exercise",
        ACTIVE_REFUSED_LOSS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_SELLING_COST_RULE.id, "IRC_083_422_EquityComp", "partial_conflict",
        "The limit on the wages uses the price before selling costs",
        "The limit uses the amount realized after selling costs",
        ACTIVE_SELLING_COST_RULE.chosenSource, ACTIVE_SELLING_COST_RULE.rejectedSource,
        "An early sale with a commission, for less than the value at exercise plus the commission",
        ACTIVE_SELLING_COST_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_FORFEITURE_RULE.id, "IRC_083_422_EquityComp", "choice",
        "A buy-back in the year of the inclusion limits the income",
        "The income of the election stays whole",
        ACTIVE_FORFEITURE_RULE.chosenSource, ACTIVE_FORFEITURE_RULE.rejectedSource,
        "Incentive option shares that the corporation takes back in the year of the inclusion",
        ACTIVE_FORFEITURE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LATE_VESTING_RULE.id, "IRC_083_422_EquityComp", "choice",
        "Long-term from the transfer, also for shares that vest later",
        "Long-term from the vesting",
        ACTIVE_LATE_VESTING_RULE.chosenSource, ACTIVE_LATE_VESTING_RULE.rejectedSource,
        "Option shares that vest after the transfer, sold after both holding periods and within 1 year of the vesting",
        ACTIVE_LATE_VESTING_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Days
  // ---------------------------------------------------------------------------

  datatype Day = Day(year: int, month: int, day: int)
  datatype When = On(day: Day) | Never

  predicate IsAfter(one: Day, other: Day) {
    one.year > other.year
    || (one.year == other.year && one.month > other.month)
    || (one.year == other.year && one.month == other.month && one.day > other.day)
  }

  // The same day of the calendar, years later. A sale on that day is still within the years:
  // 26 CFR 1.421-2(b)(1)(ii), Example 1, has a grant on June 1, 2006 and frees a sale from June 2, 2008.
  function Anniversary(start: Day, years: int): Day {
    Day(start.year + years, start.month, start.day)
  }

  // ---------------------------------------------------------------------------
  // Facts of one lot. Amounts are in cents, for all shares of the lot together.
  // ---------------------------------------------------------------------------

  // What section 422(b) asks of the option. A Form 3921 is the corporation's statement that all of it
  // is met ("an incentive stock option described in section 422(b)"), and the engine takes it so.
  // The shares of the lot that first became exercisable in one calendar year.
  datatype YearStep = YearStep(
    year: int,
    valueAtGrant: Cents,            // (d)(3)
    // (d)(2): the value at grant of the incentive options that were granted before this one and
    // first became exercisable in the same calendar year. 26 CFR 1.422-4(b) says which ones count.
    earlierGrants: Cents,
    // The value at grant of the shares already bought from this option out of the same year's step.
    // The first shares bought are the ones within the limit: 26 CFR 1.422-4(c)(2).
    boughtBefore: Cents
  )

  datatype OptionTerms = OptionTerms(
    planApproved: bool,             // (b)(1): the plan, and the stockholders' vote on it
    planDate: Day,                  // (b)(2): the day of adoption or of the vote, whichever came first
    expires: Day,                   // (b)(3)
    optionPrice: Cents,             // (b)(4), without anything paid for the option
    valuedInGoodFaith: bool,        // (c)(1)
    movesOnlyAtDeath: bool,         // (b)(5)
    ownsOverTenPercent: bool,       // (b)(6), with the shares that section 424(d) counts
    termsSayNotIncentive: bool,     // last sentences of (b)
    // (d)(1): "exercisable for the 1st time ... during any calendar year". One step for each year,
    // the earliest first. An option that could be exercised at once has one step, also when the shares
    // vest later.
    steps: seq<YearStep>
  )

  // The value at grant of the lot's shares, (b)(4): there is no other place to state it.
  function ValueOfSteps(steps: seq<YearStep>): Cents {
    if |steps| == 0 then 0 else steps[0].valueAtGrant + ValueOfSteps(steps[1..])
  }

  datatype Award =
    | RestrictedStock               // Shares, or any property for work, that section 83(a) covers
    | RestrictedStockUnit           // A promise of shares
    | NonstatutoryOption            // No value known at grant: 26 CFR 1.83-7(b)
    | IncentiveStockOption(terms: OptionTerms)
    // Section 423. `priceAtGrant`: the option price, or the price as if exercised on the day of
    // grant when it was not known then (Form 3922 box 8).
    | PurchasePlanOption(valueAtGrant: Cents, priceAtGrant: Cents)

  // When the shares first could be transferred, or could no longer be lost (section 83(c)).
  datatype Vesting = AtTransfer | Later(on: Day, value: Cents) | NotYet

  // Days from the transfer to the filing of an election; below 0 when it was filed first.
  datatype Election = NoElection | FiledAfter(days: int)

  // Section 83(i). `endsOn`: the first of the events (i), (ii), (iii) and (v) of paragraph (1)(B).
  datatype Deferral = NoDeferral | DeferredUntil(endsOn: Day)

  datatype Job =
    | InTheJob                      // On the day of the exercise, or on a leave that counts
    // `onLastDayOfMonth`: the last day of work was the last day of its month.
    | Left(on: Day, onLastDayOfMonth: bool, disabled: bool)

  // Why an early sale does not break the holding period.
  datatype Excuse = NoExcuse | CertificateOfDivestiture | InsolvencyProceeding

  datatype Disposition =
    | StillHeld                     // Also a pledge, a move to a spouse, a tax-free exchange: section 424(c)
    // `lossCounts`: a loss, if there were one, would be recognized. False for a wash sale.
    | Sold(on: Day, price: Cents, sellingCosts: Cents, lossCounts: bool, excuse: Excuse)
    // A gift, or a transfer that is not at arm's length. `received`: money and vested property. Also
    // option shares used too early to pay for an incentive option (section 424(c)(3)): `received` 0.
    | GivenAway(on: Day, value: Cents, received: Cents)
    | DiedOwning(on: Day, value: Cents)
    | Forfeited(on: Day, received: Cents)

  // `OldShares`: the lot came in exchange for shares of the same corporation (section 1036). `basis` is
  // the basis of the old shares, and `heldFrom` the start of their holding period. The amount paid is
  // then their value on the day of the exchange, and the lot has as many shares as were given up. The
  // other shares of the same exercise are a second lot with nothing paid: 26 CFR 1.422-5(b)(3).
  datatype Payment = Money | OldShares(basis: Cents, heldFrom: Day)

  datatype Facts = Facts(
    award: Award,
    grantDate: Day,
    transferDate: Day,              // The day the shares passed to the employee: exercise, or delivery
    amountPaid: Cents,              // The price, and anything paid for the option: 26 CFR 1.83-3(g)
    payment: Payment,
    valueAtTransfer: Cents,         // Without regard to a restriction that will lapse
    vesting: Vesting,
    election83b: Election,
    amtElection: Election,          // The same election for the minimum tax only (line 2i instructions)
    deferral: Deferral,
    job: Job,
    dividendsBeforeVesting: Cents,  // Paid in the tax year on shares that could still be lost
    disposition: Disposition
  )

  function DisposalDay(f: Facts): When {
    match f.disposition
    case StillHeld => Never
    case Sold(on, _, _, _, _) => On(on)
    case GivenAway(on, _, _) => On(on)
    case DiedOwning(on, _) => On(on)
    case Forfeited(on, _) => On(on)
  }

  predicate DisposedInYear(f: Facts, year: int) {
    match DisposalDay(f)
    case Never => false
    case On(day) => day.year == year
  }

  predicate ValidTerms(t: OptionTerms) {
    && t.optionPrice >= 0
    && |t.steps| > 0
    && (forall i :: 0 <= i < |t.steps| ==>
          t.steps[i].valueAtGrant > 0 && t.steps[i].earlierGrants >= 0 && t.steps[i].boughtBefore >= 0)
    && (forall i, j :: 0 <= i < j < |t.steps| ==> t.steps[i].year < t.steps[j].year)
  }

  // The option was granted in or before the year of its first step, and no share was bought before the
  // year in which it could be.
  predicate StepsFitTheDays(f: Facts, steps: seq<YearStep>) {
    forall i :: 0 <= i < |steps| ==> f.grantDate.year <= steps[i].year <= f.transferDate.year
  }

  predicate ValidFacts(f: Facts) {
    && f.amountPaid >= 0 && f.valueAtTransfer >= 0 && f.dividendsBeforeVesting >= 0
    && !IsAfter(f.grantDate, f.transferDate)
    && (match f.award
        case IncentiveStockOption(terms) => ValidTerms(terms) && StepsFitTheDays(f, terms.steps)
        case PurchasePlanOption(valueAtGrant, priceAtGrant) => valueAtGrant >= 0 && priceAtGrant >= 0
        case _ => true)
    && (match f.payment
        case Money => true
        case OldShares(basis, heldFrom) => basis >= 0 && !IsAfter(heldFrom, f.transferDate) && !f.disposition.Forfeited?)
    && (match f.vesting
        case Later(on, value) => IsAfter(on, f.transferDate) && value >= 0
        case _ => true)
    && (match f.disposition
        case StillHeld => true
        case Sold(on, price, sellingCosts, _, _) => price >= 0 && sellingCosts >= 0 && !IsAfter(f.transferDate, on)
        case GivenAway(on, value, received) => value >= 0 && received >= 0 && !IsAfter(f.transferDate, on)
        case DiedOwning(on, value) => value >= 0 && !IsAfter(f.transferDate, on)
        case Forfeited(on, received) => received >= 0 && !IsAfter(f.transferDate, on))
    && (match f.deferral
        case NoDeferral => true
        // Section 83(i)(2)(A): only for shares from an option or a unit. Shares that can be sold are
        // transferable, so the deferral is over by then.
        case DeferredUntil(endsOn) =>
          && f.award != RestrictedStock
          && (match DisposalDay(f) case Never => true case On(day) => !IsAfter(endsOn, day)))
  }

  // ---------------------------------------------------------------------------
  // Section 422(b) and (d): which shares come from an incentive stock option
  // ---------------------------------------------------------------------------

  // (b)(2): "granted within 10 years from the date such plan is adopted, or the date such plan is
  // approved by the stockholders, whichever is earlier".
  predicate Clause_422_b_2_GrantedInTime(f: Facts, t: OptionTerms) {
    !IsAfter(f.grantDate, Anniversary(t.planDate, PLAN_YEARS_422b2.value))
  }

  // (b)(3): "not exercisable after the expiration of 10 years from the date such option is granted".
  predicate Clause_422_b_3_ShortEnough(f: Facts, t: OptionTerms) {
    !IsAfter(t.expires, Anniversary(f.grantDate, TERM_YEARS_422b3.value))
  }

  // (b)(4), and (c)(1): a price below the value stands after an attempt in good faith.
  predicate Clause_422_b_4_PriceHighEnough(t: OptionTerms) {
    t.optionPrice >= ValueOfSteps(t.steps) || t.valuedInGoodFaith
  }

  // (b)(6), and (c)(5): an owner of more than 10 percent needs a price of 110 percent and a term of
  // 5 years. Good faith does not help here: 26 CFR 1.422-2(f)(1).
  predicate Clause_422_b_6_OwnerRuleMet(f: Facts, t: OptionTerms) {
    !t.ownsOverTenPercent
    || (PERCENT * t.optionPrice >= OWNER_PRICE_422c5.value * ValueOfSteps(t.steps)
        && !IsAfter(t.expires, Anniversary(f.grantDate, OWNER_TERM_YEARS_422c5.value)))
  }

  // (b), with its last two sentences: not when the terms say so, and not with a section 83(i) election.
  predicate Clause_422_b_IsIncentiveOption(f: Facts, t: OptionTerms) {
    && t.planApproved
    && Clause_422_b_2_GrantedInTime(f, t)
    && Clause_422_b_3_ShortEnough(f, t)
    && Clause_422_b_4_PriceHighEnough(t)
    && t.movesOnlyAtDeath
    && Clause_422_b_6_OwnerRuleMet(f, t)
    && !t.termsSayNotIncentive
    && f.deferral == NoDeferral
  }

  // (d): "To the extent that the aggregate fair market value of stock with respect to which incentive
  // stock options ... are exercisable for the 1st time by any individual during any calendar year ...
  // exceeds $100,000, such options shall be treated as options which are not incentive stock options."
  // This is the value at grant of one step's shares that stay within the limit of their year.
  function Clause_422_d_StepWithinLimit(step: YearStep): Cents {
    var room := Pos(CENTS_PER_DOLLAR * YEAR_LIMIT_422d1.value - step.earlierGrants);
    Min(step.valueAtGrant, Pos(room - step.boughtBefore))
  }

  // The same for the lot: each calendar year has its own limit.
  function Clause_422_d_ValueWithinLimit(steps: seq<YearStep>): Cents {
    if |steps| == 0 then 0
    else Clause_422_d_StepWithinLimit(steps[0]) + Clause_422_d_ValueWithinLimit(steps[1..])
  }

  // One share of an option costs and is worth the same as the next, so every amount is shared out
  // by the value at grant. The second part takes what is left, so that no cent is lost.
  function Share(amount: Cents, part: Cents, whole: Cents): Cents
    requires whole > 0
  {
    RoundRatio(amount * part, whole)
  }

  function ShareOfVesting(v: Vesting, part: Cents, whole: Cents, theRest: bool): Vesting
    requires whole > 0
  {
    match v
    case Later(on, value) => Later(on, ShareOrRest(value, part, whole, theRest))
    case _ => v
  }

  function ShareOrRest(amount: Cents, part: Cents, whole: Cents, theRest: bool): Cents
    requires whole > 0
  {
    if theRest then amount - Share(amount, part, whole) else Share(amount, part, whole)
  }

  function ShareOfDisposition(d: Disposition, part: Cents, whole: Cents, theRest: bool): Disposition
    requires whole > 0
  {
    match d
    case StillHeld => d
    case Sold(on, price, sellingCosts, lossCounts, excuse) =>
      Sold(on, ShareOrRest(price, part, whole, theRest), ShareOrRest(sellingCosts, part, whole, theRest), lossCounts, excuse)
    case GivenAway(on, value, received) =>
      GivenAway(on, ShareOrRest(value, part, whole, theRest), ShareOrRest(received, part, whole, theRest))
    case DiedOwning(on, value) => DiedOwning(on, ShareOrRest(value, part, whole, theRest))
    case Forfeited(on, received) => Forfeited(on, ShareOrRest(received, part, whole, theRest))
  }

  function ShareOfPayment(p: Payment, part: Cents, whole: Cents, theRest: bool): Payment
    requires whole > 0
  {
    match p
    case Money => p
    case OldShares(basis, heldFrom) => OldShares(ShareOrRest(basis, part, whole, theRest), heldFrom)
  }

  function ShareOfLot(f: Facts, award: Award, part: Cents, whole: Cents, theRest: bool): Facts
    requires whole > 0
  {
    f.(
      award := award,
      amountPaid := ShareOrRest(f.amountPaid, part, whole, theRest),
      payment := ShareOfPayment(f.payment, part, whole, theRest),
      valueAtTransfer := ShareOrRest(f.valueAtTransfer, part, whole, theRest),
      vesting := ShareOfVesting(f.vesting, part, whole, theRest),
      dividendsBeforeVesting := ShareOrRest(f.dividendsBeforeVesting, part, whole, theRest),
      disposition := ShareOfDisposition(f.disposition, part, whole, theRest)
    )
  }

  lemma StepsHaveValue(steps: seq<YearStep>)
    requires |steps| > 0 && forall i :: 0 <= i < |steps| ==> steps[i].valueAtGrant > 0
    ensures ValueOfSteps(steps) > 0
  {
    if |steps| > 1 { StepsHaveValue(steps[1..]); }
  }

  // The parts of a lot, each with the award that decides its tax. An option over the limit is "in part,
  // ... an incentive stock option and, in part, ... a nonstatutory option" (26 CFR 1.422-4(c)(1)).
  // An option with a section 83(i) election is not from a purchase plan either (section 423(d)).
  function Clause_422_d_1_Parts(f: Facts): seq<Facts>
    requires ValidFacts(f)
  {
    match f.award
    case IncentiveStockOption(t) =>
      var within := Clause_422_d_ValueWithinLimit(t.steps);
      var whole := ValueOfSteps(t.steps);
      StepsHaveValue(t.steps);
      if !Clause_422_b_IsIncentiveOption(f, t) || within == 0 then [f.(award := NonstatutoryOption)]
      else if within == whole then [f]
      else [
        ShareOfLot(f, f.award, within, whole, false),
        ShareOfLot(f, NonstatutoryOption, within, whole, true)
      ]
    case PurchasePlanOption(_, _) => [if f.deferral == NoDeferral then f else f.(award := NonstatutoryOption)]
    case _ => [f]
  }

  // The rules below are for one part.

  predicate IsIncentivePart(part: Facts) {
    match part.award
    case IncentiveStockOption(_) => true
    case _ => false
  }

  predicate IsPlanPart(part: Facts) {
    match part.award
    case PurchasePlanOption(_, _) => true
    case _ => false
  }

  // ---------------------------------------------------------------------------
  // Income: an amount and its year
  // ---------------------------------------------------------------------------

  datatype Income = Income(amount: Cents, year: int)

  function Total(incomes: seq<Income>): Cents {
    if |incomes| == 0 then 0 else incomes[0].amount + Total(incomes[1..])
  }

  function InYear(incomes: seq<Income>, year: int): Cents {
    if |incomes| == 0 then 0
    else (if incomes[0].year == year then incomes[0].amount else 0) + InYear(incomes[1..], year)
  }

  // ---------------------------------------------------------------------------
  // Section 83
  // ---------------------------------------------------------------------------

  function VestedOn(f: Facts): When {
    match f.vesting
    case AtTransfer => On(f.transferDate)
    case Later(on, _) => On(on)
    case NotYet => Never
  }

  // 26 CFR 1.83-1(d): shares that vest because of the death, or after it, are not income of the dead
  // person's own return. So a later vesting on the day of death counts as after it.
  predicate LeftBeforeVesting(f: Facts) {
    match (f.disposition, f.vesting)
    case (StillHeld, _) => false
    case (_, AtTransfer) => false
    case (_, NotYet) => true
    case (DiedOwning(died, _), Later(vested, _)) => !IsAfter(died, vested)
    case (Sold(left, _, _, _, _), Later(vested, _)) => IsAfter(vested, left)
    case (GivenAway(left, _, _), Later(vested, _)) => IsAfter(vested, left)
    case (Forfeited(left, _), Later(vested, _)) => IsAfter(vested, left)
  }

  // Section 83(b)(2), and 26 CFR 1.83-2(b), which also takes an election filed before the transfer.
  // Section 83(i)(7): a unit can have no such election. Section 83(i)(4)(B)(i): not with a deferral.
  // The election is for shares, also those bought with an option (26 CFR 1.83-7(a)), not for the option.
  predicate Clause_83_b_2_ElectionCounts(f: Facts, election: Election) {
    && f.award != RestrictedStockUnit
    && f.deferral == NoDeferral
    && (match election
        case NoElection => false
        case FiledAfter(days) => days <= ELECTION_DAYS_b2.value)
  }

  // Section 83(b)(1): the value at the transfer over the amount paid, in the year of the transfer.
  function Clause_83_b_1_IncomeAtTransfer(f: Facts): Income {
    Income(Pos(f.valueAtTransfer - f.amountPaid), f.transferDate.year)
  }

  // Section 83(i)(1): the same amount, in the year of the first of five events. The last is 5 years
  // after the shares vested.
  function Clause_83_i_1_YearOfInclusion(f: Facts, vested: Day): int {
    match f.deferral
    case NoDeferral => vested.year
    case DeferredUntil(endsOn) => Min(endsOn.year, Anniversary(vested, DEFERRAL_YEARS_i1Biv.value).year)
  }

  // Section 83(a): the value when the shares first vest, over the amount paid. A unit is a promise and
  // not property (26 CFR 1.83-3(e)); its shares are taxed when they are delivered, vested as a rule.
  function Clause_83_a_IncomeWhenVested(f: Facts, valueWhenVested: Cents, vested: Day): Income {
    Income(Pos(valueWhenVested - f.amountPaid), Clause_83_i_1_YearOfInclusion(f, vested))
  }

  // 26 CFR 1.83-1(b)(1): sold at arm's length before they vest. The income is the amount realized over
  // the amount paid, and section 83(a) stops.
  function Clause_1_83_1_b_1_SoldBeforeVesting(f: Facts, on: Day, proceeds: Cents): Income {
    Income(Pos(proceeds - f.amountPaid), on.year)
  }

  // 26 CFR 1.83-1(c): given away, or sold not at arm's length, before they vest. What was received is
  // income, up to the value then over the amount paid. The rest is income when the shares vest.
  // Pub. 525, Example 14, is the same case. It names the wrong year for the second amount.
  function Clause_1_83_1_c_GivenBeforeVesting(f: Facts, on: Day, value: Cents, received: Cents): seq<Income> {
    var now := Min(received, Pos(value - f.amountPaid));
    [Income(now, on.year)] + (
      match f.vesting
      case Later(vested, worth) => [Income(Pos(worth - (f.amountPaid + now)), vested.year)]
      case _ => []
    )
  }

  // The income of section 83. `proceeds` is used only for a sale before the shares vest.
  function Section83(f: Facts, elected: bool, proceeds: Cents): seq<Income> {
    if elected then [Clause_83_b_1_IncomeAtTransfer(f)]
    else if LeftBeforeVesting(f) then
      match f.disposition
      case Sold(on, _, _, _, _) => [Clause_1_83_1_b_1_SoldBeforeVesting(f, on, proceeds)]
      case GivenAway(on, value, received) => Clause_1_83_1_c_GivenBeforeVesting(f, on, value, received)
      // 26 CFR 1.83-1(d): after a death the income is the estate's. A forfeiture brings none.
      case _ => []
    else
      match f.vesting
      case AtTransfer => [Clause_83_a_IncomeWhenVested(f, f.valueAtTransfer, f.transferDate)]
      case Later(on, value) => [Clause_83_a_IncomeWhenVested(f, value, on)]
      case NotYet => []
  }

  // 26 CFR 1.83-1(a)(1): "any income from such property received by the employee ... constitutes
  // additional compensation" until the shares vest. After an election they are plain dividends
  // (Pub. 525, "Stock you chose to include in your income"), and section 83 does not reach shares
  // under section 421.
  function Clause_1_83_1_a_1_DividendsAsWages(f: Facts): Cents {
    if Clause_421_a_OptionCounts(f) || Clause_83_b_2_ElectionCounts(f, f.election83b) || f.vesting == AtTransfer
    then 0
    else f.dividendsBeforeVesting
  }

  // ---------------------------------------------------------------------------
  // Sections 421, 422(a), 422(c) and 423: shares from an incentive option or a purchase plan
  // ---------------------------------------------------------------------------

  function MonthIndex(day: Day): int {
    MONTHS_PER_YEAR * day.year + day.month
  }

  // An employee "at all times during the period ... ending on the day 3 months before the date of such
  // exercise". When that month is shorter than the day of the exercise, its last day counts.
  predicate WorkedUntilMonthsBefore(left: Day, onLastDayOfMonth: bool, exercise: Day, months: int) {
    var target := MonthIndex(exercise) - months;
    MonthIndex(left) > target
    || (MonthIndex(left) == target && (left.day >= exercise.day || onLastDayOfMonth))
  }

  // Section 422(a)(2), with the year of subsection (c)(6) for a disabled employee.
  predicate Clause_422_a_2_WorkedLongEnough(f: Facts) {
    match f.job
    case InTheJob => true
    case Left(on, onLastDayOfMonth, disabled) =>
      if disabled then !IsAfter(f.transferDate, Anniversary(on, YEARS_AFTER_JOB_422c6.value))
      else WorkedUntilMonthsBefore(on, onLastDayOfMonth, f.transferDate, MONTHS_AFTER_JOB_422a2.value)
  }

  // Section 423(a)(2). It has no longer period for a disabled employee.
  predicate Clause_423_a_2_WorkedLongEnough(f: Facts) {
    match f.job
    case InTheJob => true
    case Left(on, onLastDayOfMonth, _) =>
      WorkedUntilMonthsBefore(on, onLastDayOfMonth, f.transferDate, MONTHS_AFTER_JOB_423a2.value)
  }

  // The option can have the treatment of section 421. When the job ended too long before the exercise,
  // it cannot, and "the effects of such a transfer are determined under the rules of § 1.83-7"
  // (26 CFR 1.422-1(c)): income in the year of the exercise, whatever happens to the shares.
  predicate Clause_421_a_OptionCounts(f: Facts) {
    (IsIncentivePart(f) && Clause_422_a_2_WorkedLongEnough(f))
    || (IsPlanPart(f) && Clause_423_a_2_WorkedLongEnough(f))
  }

  // Sections 422(a)(1) and 423(a)(1): "within 2 years from the date of the granting of the option nor
  // within 1 year after the transfer". Section 424(c)(1): a gift is a disposition, a transfer at death
  // is not. Shares that go back to the corporation are one too.
  predicate Clause_422_a_1_LeftTooSoon(f: Facts) {
    var fromGrant := if IsPlanPart(f) then YEARS_FROM_GRANT_423a1.value else YEARS_FROM_GRANT_422a1.value;
    var fromTransfer := if IsPlanPart(f) then YEARS_FROM_TRANSFER_423a1.value else YEARS_FROM_TRANSFER_422a1.value;
    match f.disposition
    case StillHeld => false
    case DiedOwning(_, _) => false
    case Sold(on, _, _, _, _) => IsWithinEither(f, on, fromGrant, fromTransfer)
    case GivenAway(on, _, _) => IsWithinEither(f, on, fromGrant, fromTransfer)
    case Forfeited(on, _) => IsWithinEither(f, on, fromGrant, fromTransfer)
  }

  predicate IsWithinEither(f: Facts, on: Day, yearsFromGrant: int, yearsFromTransfer: int) {
    !IsAfter(on, Anniversary(f.grantDate, yearsFromGrant))
    || !IsAfter(on, Anniversary(f.transferDate, yearsFromTransfer))
  }

  // Section 421(d): a sale under a certificate of divestiture meets the holding period. Section
  // 422(c)(3): so does a transfer in an insolvency proceeding, for an incentive option only.
  predicate Clause_422_c_3_Excused(f: Facts) {
    match f.disposition
    case Sold(_, _, _, _, excuse) =>
      excuse == CertificateOfDivestiture || (excuse == InsolvencyProceeding && IsIncentivePart(f))
    case _ => false
  }

  // Section 421(b): the shares left too soon.
  predicate Clause_421_b_Disqualified(f: Facts) {
    Clause_421_a_OptionCounts(f) && Clause_422_a_1_LeftTooSoon(f) && !Clause_422_c_3_Excused(f)
  }

  // What a sale brought in, for the wages: see 422C2-SELLING-COSTS. A corporation that takes the shares
  // back pays `received`.
  function Clause_1_422_1_b_2_i_PriceForWages(f: Facts): Cents {
    match f.disposition
    case Sold(_, price, sellingCosts, _, _) =>
      (match ACTIVE_SELLING_COST_RULE.chosen
       case PriceBeforeCosts => price
       case AmountRealizedAfterCosts => price - sellingCosts)
    case Forfeited(_, received) => received
    case _ => 0
  }

  // Section 422(c)(2): on a sale "with respect to which a loss (if sustained) would be recognized", the
  // wages "shall not exceed the excess (if any) of the amount realized ... over the adjusted basis".
  // It is for incentive options. A purchase plan has no such limit: "This ordinary income isn't limited
  // to your gain" (Pub. 525).
  function Clause_422_c_2_Limited(f: Facts, wages: Cents): Cents {
    var limited := Min(wages, Pos(Clause_1_422_1_b_2_i_PriceForWages(f) - BasisOfPayment(f)));
    if !IsIncentivePart(f) then wages
    else
      match f.disposition
      case Sold(_, _, _, lossCounts, _) =>
        (match ACTIVE_REFUSED_LOSS_RULE.chosen
         case NoLimitWhenLossIsRefused => if lossCounts then limited else wages
         case LimitForEverySale => limited)
      case Forfeited(_, _) =>
        (match ACTIVE_FORFEITURE_RULE.chosen
         case ForfeitureIsASale => limited
         case ForfeitureIsNoSale => wages)
      case _ => wages
  }

  // The basis before any wages: the money paid, or the basis of the old shares given for these
  // (26 CFR 1.422-5(b)(3)(i)).
  function BasisOfPayment(f: Facts): Cents {
    match f.payment
    case Money => f.amountPaid
    case OldShares(basis, _) => basis
  }

  // The wages of an early disposition, "determined under section 83(a)" (26 CFR 1.422-1(b)(2)(i)).
  // An election under section 83(b) does not count for the regular tax here (Example 2).
  function Clause_421_b_Income(f: Facts, on: Day): seq<Income> {
    match ACTIVE_UNVESTED_RULE.chosen
    case ValueAtExercise => [Income(Clause_422_c_2_Limited(f, Pos(f.valueAtTransfer - f.amountPaid)), on.year)]
    case ValueWhenVested =>
      if LeftBeforeVesting(f) then Section83(f, false, Clause_1_422_1_b_2_i_PriceForWages(f))
      else
        var worth := match f.vesting case Later(_, value) => value case _ => f.valueAtTransfer;
        [Income(Clause_422_c_2_Limited(f, Pos(worth - f.amountPaid)), on.year)]
  }

  // Section 423(c): a purchase plan with a price below the value at grant. On a disposition after the
  // holding periods, or at death at any time, the lesser of two amounts is compensation.
  function Clause_423_c_Income(f: Facts): seq<Income> {
    match f.award
    case PurchasePlanOption(valueAtGrant, priceAtGrant) =>
      var discount := Pos(valueAtGrant - priceAtGrant);
      (match f.disposition
       case StillHeld => []
       case Sold(on, price, _, _, _) => [Income(Min(Pos(price - f.amountPaid), discount), on.year)]
       case GivenAway(on, value, _) => [Income(Min(Pos(value - f.amountPaid), discount), on.year)]
       case DiedOwning(on, value) => [Income(Min(Pos(value - f.amountPaid), discount), on.year)]
       case Forfeited(on, received) => [Income(Min(Pos(received - f.amountPaid), discount), on.year)])
    case _ => []
  }

  // ---------------------------------------------------------------------------
  // The regular tax
  // ---------------------------------------------------------------------------

  // Section 1001(b), and 26 CFR 1.263(a)-1(e)(1): commissions "reduce the amount realized".
  function Clause_1001_b_AmountRealized(f: Facts): Cents {
    match f.disposition
    case Sold(_, price, sellingCosts, _, _) => price - sellingCosts
    case _ => 0
  }

  // The wages of the lot, with their years: Form W-2 box 1, or Schedule 1 line 8k when no W-2 has them.
  function RegularWages(f: Facts): seq<Income> {
    if !Clause_421_a_OptionCounts(f) then
      Section83(f, Clause_83_b_2_ElectionCounts(f, f.election83b), Clause_1001_b_AmountRealized(f))
    else if Clause_421_b_Disqualified(f) then
      match DisposalDay(f)
      case On(on) => Clause_421_b_Income(f, on)
      case Never => []
    else Clause_423_c_Income(f)
  }

  datatype Result = Result(ordinary: Cents, capital: Cents)

  // The basis: "the amount paid for the property increased by the amount included in gross income"
  // (26 CFR 1.83-2(a), 1.83-4(b)(1), 1.422-5(b)(3)). For the sale of the shares every inclusion comes before it.
  function Clause_1_83_4_b_Basis(f: Facts, wages: seq<Income>): Cents {
    BasisOfPayment(f) + Total(wages)
  }

  // Shares that go back to the corporation.
  function Clause_1_83_2_a_Forfeiture(f: Facts, received: Cents, wages: seq<Income>, elected: bool): Result {
    var basis := Clause_1_83_4_b_Basis(f, wages);
    if LeftBeforeVesting(f) then
      // 26 CFR 1.83-2(a): after an election the loss is the amount paid over the amount received, and
      // the income included at the transfer brings no deduction (section 83(b)(1)).
      if elected then Result(0, -Pos(f.amountPaid - received))
      // 26 CFR 1.83-1(b)(2): with no election, "an ordinary gain or loss".
      else Result(received - f.amountPaid, 0)
    else if elected then Result(0, received - basis)
    else
      // 26 CFR 1.83-1(e): after the shares vested, an ordinary loss up to the income included.
      var ordinaryLoss := Min(Pos(basis - received), Total(wages));
      Result(-ordinaryLoss, received - basis + ordinaryLoss)
  }

  // The gain or loss when the shares leave, beside the wages. `held421`: section 421(a) still applies.
  function GainOrLoss(f: Facts, wages: seq<Income>, elected: bool, held421: bool): Result {
    match f.disposition
    case Sold(_, _, _, _, _) => Result(0, Clause_1001_b_AmountRealized(f) - Clause_1_83_4_b_Basis(f, wages))
    case Forfeited(_, received) =>
      if held421 then Result(0, received - Clause_1_83_4_b_Basis(f, wages))
      else Clause_1_83_2_a_Forfeiture(f, received, wages, elected)
    case _ => Result(0, 0)
  }

  function RegularGain(f: Facts): Result {
    var held421 := Clause_421_a_OptionCounts(f) && !Clause_421_b_Disqualified(f);
    var elected := !Clause_421_a_OptionCounts(f) && Clause_83_b_2_ElectionCounts(f, f.election83b);
    GainOrLoss(f, RegularWages(f), elected, held421)
  }

  // Section 83(f) and 26 CFR 1.83-4(a): the period starts when the shares vest, or at the transfer
  // after an election. On an early sale of option shares it starts when they vest (26 CFR
  // 1.422-1(b)(3), Example 2). For option shares held long enough, see 422-LATE-VESTING-TERM. Shares
  // that came for old shares take over the old period (26 CFR 1.422-5(b)(3)(i), section 1223).
  function Clause_83_f_HeldFrom(f: Facts): When {
    var counts := Clause_421_a_OptionCounts(f);
    match f.payment
    case OldShares(_, heldFrom) => On(heldFrom)
    case Money =>
      if counts && !Clause_421_b_Disqualified(f) then
        match ACTIVE_LATE_VESTING_RULE.chosen
        case HeldFromTransfer => On(f.transferDate)
        case HeldFromVesting => VestedOn(f)
      else if !counts && Clause_83_b_2_ElectionCounts(f, f.election83b) then On(f.transferDate)
      else if LeftBeforeVesting(f) then Never
      else VestedOn(f)
  }

  // Section 1222(3): "held for more than 1 year".
  predicate Clause_1222_3_IsLongTerm(f: Facts, sold: Day) {
    match Clause_83_f_HeldFrom(f)
    case Never => false
    case On(start) => IsAfter(sold, Anniversary(start, 1))
  }

  // ---------------------------------------------------------------------------
  // Section 56(b)(3): the minimum tax
  // ---------------------------------------------------------------------------

  // "Section 422(c)(2) shall apply in any case where the disposition and the inclusion for purposes of
  // this part are within the same taxable year and such section shall not apply in any other case."
  function Clause_56_b_3_Limited(f: Facts, included: Income): Income {
    var sameYear := match ACTIVE_SAME_YEAR_RULE.chosen
      case SaleInYearOfInclusion => DisposedInYear(f, included.year)
      case SaleInYearOfExercise => DisposedInYear(f, f.transferDate.year);
    var conditionsMet := match ACTIVE_AMT_CAP_RULE.chosen
      case WithItsOwnConditions => Clause_422_a_1_LeftTooSoon(f)
      case InEverySaleOfThatYear => true;
    if sameYear && conditionsMet then included.(amount := Clause_422_c_2_Limited(f, included.amount)) else included
  }

  // "Section 421 shall not apply to the transfer of stock acquired pursuant to the exercise of an
  // incentive stock option": so section 83 does. An option that section 421 never reached, and a
  // purchase plan, are the same for both taxes.
  function Clause_56_b_3_AmtIncome(f: Facts): seq<Income> {
    if !IsIncentivePart(f) || !Clause_421_a_OptionCounts(f) then RegularWages(f)
    else
      var incomes := Section83(f, Clause_83_b_2_ElectionCounts(f, f.amtElection), Clause_1_422_1_b_2_i_PriceForWages(f));
      if |incomes| == 1 then [Clause_56_b_3_Limited(f, incomes[0])] else incomes
  }

  // "The adjusted basis of any stock so acquired shall be determined on the basis of the treatment
  // prescribed by this paragraph."
  function Clause_56_b_3_AmtGain(f: Facts): Result {
    if !IsIncentivePart(f) || !Clause_421_a_OptionCounts(f) then RegularGain(f)
    else GainOrLoss(f, Clause_56_b_3_AmtIncome(f), Clause_83_b_2_ElectionCounts(f, f.amtElection), false)
  }

  // The shares left too soon, in this year or before it.
  predicate DisqualifiedBy(f: Facts, year: int) {
    Clause_421_b_Disqualified(f)
    && (match DisposalDay(f) case Never => false case On(day) => day.year <= year)
  }

  // Line 2i, one part: what the exercise adds to the income of the minimum tax. When the shares leave
  // too soon in the year of the inclusion, both taxes have the same wages, and "no adjustment is
  // required". What is left of a difference goes on line 2k.
  function Clause_56_b_3_Line2i(f: Facts, year: int): Cents {
    if !IsIncentivePart(f) || !Clause_421_a_OptionCounts(f) then 0
    else
      var sameTreatment := match ACTIVE_SAME_YEAR_RULE.chosen
        case SaleInYearOfInclusion => true
        case SaleInYearOfExercise => f.transferDate.year == year;
      if DisqualifiedBy(f, year) && sameTreatment then 0
      else InYear(Clause_56_b_3_AmtIncome(f), year)
  }

  // Line 2k, item 3: the ordinary income of a disposition, minimum tax less regular tax, without what
  // line 2i has.
  function Clause_56_b_3_Line2kOrdinary(f: Facts, year: int): Cents {
    var fromResult := if DisposedInYear(f, year) then Clause_56_b_3_AmtGain(f).ordinary - RegularGain(f).ordinary else 0;
    InYear(Clause_56_b_3_AmtIncome(f), year) - InYear(RegularWages(f), year) - Clause_56_b_3_Line2i(f, year) + fromResult
  }

  // ---------------------------------------------------------------------------
  // The return: all lots together
  // ---------------------------------------------------------------------------

  // Form 1040 instructions: "drop amounts under 50 cents and increase amounts from 50 to 99 cents".
  function RoundDollars(amount: Cents): Dollars {
    if amount >= 0 then RoundRatio(amount, CENTS_PER_DOLLAR) else -RoundRatio(-amount, CENTS_PER_DOLLAR)
  }

  function PartsOfAll(lots: seq<Facts>): seq<Facts>
    requires forall i :: 0 <= i < |lots| ==> ValidFacts(lots[i])
  {
    if |lots| == 0 then [] else Clause_422_d_1_Parts(lots[0]) + PartsOfAll(lots[1..])
  }

  function Line2iOfAll(parts: seq<Facts>, year: int): Cents {
    if |parts| == 0 then 0 else Clause_56_b_3_Line2i(parts[0], year) + Line2iOfAll(parts[1..], year)
  }

  function Line2kOrdinaryOfAll(parts: seq<Facts>, year: int): Cents {
    if |parts| == 0 then 0
    else Clause_56_b_3_Line2kOrdinary(parts[0], year) + Line2kOrdinaryOfAll(parts[1..], year)
  }

  function CapitalOfAll(parts: seq<Facts>, year: int, minimumTax: bool): Cents {
    if |parts| == 0 then 0
    else
      var gain := if minimumTax then Clause_56_b_3_AmtGain(parts[0]) else RegularGain(parts[0]);
      (if DisposedInYear(parts[0], year) then gain.capital else 0) + CapitalOfAll(parts[1..], year, minimumTax)
  }

  // Section 1211(b): a net loss counts up to $3,000, or $1,500 on a separate return. The instructions
  // apply the limit "separately to the AMT loss".
  function Clause_1211_b_Counted(net: Cents, separate: bool): Cents {
    var limit := if separate then LOSS_LIMIT_SEPARATE_1211b.value else LOSS_LIMIT_1211b.value;
    Max(net, -(CENTS_PER_DOLLAR * limit))
  }

  // Line 2k: the ordinary difference, and the difference of the capital gain or loss that counts.
  // `otherGain` and `otherAmtGain`: the net of every other sale and carryover of the year.
  function Clause_56_b_3_Line2k(parts: seq<Facts>, year: int, separate: bool, otherGain: Cents, otherAmtGain: Cents): Cents {
    Line2kOrdinaryOfAll(parts, year)
    + Clause_1211_b_Counted(otherAmtGain + CapitalOfAll(parts, year, true), separate)
    - Clause_1211_b_Counted(otherGain + CapitalOfAll(parts, year, false), separate)
  }

  // ---------------------------------------------------------------------------
  // The completed return, and the checks
  // ---------------------------------------------------------------------------

  // `basis`: the right one, which is column (e) of Form 8949 less a code B amount in column (g).
  datatype SaleRow = NoSale | SaleRow(basis: Dollars, gain: Dollars, longTerm: bool)

  datatype PartSnapshot = PartSnapshot(
    wages: Dollars,                 // In Form W-2 box 1, or on Schedule 1 line 8k
    dividendsAsWages: Dollars,
    sale: SaleRow,                  // The row on Form 8949
    forfeitureOrdinary: Dollars,
    forfeitureCapital: Dollars
  )

  function SaleOf(f: Facts, year: int): SaleRow {
    match f.disposition
    case Sold(on, _, _, _, _) =>
      if on.year == year then
        SaleRow(
          RoundDollars(Clause_1_83_4_b_Basis(f, RegularWages(f))),
          RoundDollars(RegularGain(f).capital),
          Clause_1222_3_IsLongTerm(f, on)
        )
      else NoSale
    case _ => NoSale
  }

  function ForfeitureOf(f: Facts, year: int): Result {
    match f.disposition
    case Forfeited(on, _) => if on.year == year then RegularGain(f) else Result(0, 0)
    case _ => Result(0, 0)
  }

  predicate PartObeys(f: Facts, r: PartSnapshot) {
    && r.wages == RoundDollars(InYear(RegularWages(f), TAX_YEAR))
    && r.dividendsAsWages == RoundDollars(Clause_1_83_1_a_1_DividendsAsWages(f))
    && r.sale == SaleOf(f, TAX_YEAR)
    && r.forfeitureOrdinary == RoundDollars(ForfeitureOf(f, TAX_YEAR).ordinary)
    && r.forfeitureCapital == RoundDollars(ForfeitureOf(f, TAX_YEAR).capital)
  }

  predicate ReturnObeys_IRC_083_Shares(f: Facts, r: seq<PartSnapshot>)
    requires ValidFacts(f)
  {
    var parts := Clause_422_d_1_Parts(f);
    |parts| == |r| && forall i :: 0 <= i < |parts| ==> PartObeys(parts[i], r[i])
  }

  function CheckAmount(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_083", clause, reason, expected, actual)]
  }

  function CheckBool(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation> {
    CheckAmount(clause, reason, if expected then 1 else 0, if actual then 1 else 0)
  }

  function CheckSale(expected: SaleRow, actual: SaleRow): seq<ClauseViolation>
    ensures |CheckSale(expected, actual)| == 0 ==> expected == actual
  {
    match (expected, actual)
    case (NoSale, NoSale) => []
    case (SaleRow(_, _, _), SaleRow(_, _, _)) =>
      CheckAmount("8949 basis", "26 CFR 1.83-4(b), § 421(b), § 423(c): amount paid plus the wages of the lot", expected.basis, actual.basis)
      + CheckAmount("8949 gain", "§ 1001: price less costs and basis", expected.gain, actual.gain)
      + CheckBool("8949 term", "§§ 83(f) and 1222: more than 1 year", expected.longTerm, actual.longTerm)
    case _ => CheckBool("8949 row", "A sale of the year has a row", expected != NoSale, actual != NoSale)
  }

  function CheckPart(f: Facts, r: PartSnapshot): seq<ClauseViolation>
    ensures |CheckPart(f, r)| == 0 ==> PartObeys(f, r)
  {
    CheckAmount("wages", "§§ 83, 421(b), 422(c)(2), 423(c): the wages of the year", RoundDollars(InYear(RegularWages(f), TAX_YEAR)), r.wages)
    + CheckAmount("dividends", "26 CFR 1.83-1(a)(1): dividends before the shares vest are wages", RoundDollars(Clause_1_83_1_a_1_DividendsAsWages(f)), r.dividendsAsWages)
    + CheckSale(SaleOf(f, TAX_YEAR), r.sale)
    + CheckAmount("forfeiture ordinary", "26 CFR 1.83-1(b)(2) and (e)", RoundDollars(ForfeitureOf(f, TAX_YEAR).ordinary), r.forfeitureOrdinary)
    + CheckAmount("forfeiture capital", "26 CFR 1.83-2(a)", RoundDollars(ForfeitureOf(f, TAX_YEAR).capital), r.forfeitureCapital)
  }

  function CheckParts(parts: seq<Facts>, r: seq<PartSnapshot>): seq<ClauseViolation>
    requires |parts| == |r|
    ensures |CheckParts(parts, r)| == 0 ==> forall i :: 0 <= i < |parts| ==> PartObeys(parts[i], r[i])
  {
    if |parts| == 0 then []
    else
      var first := CheckPart(parts[0], r[0]);
      var others := CheckParts(parts[1..], r[1..]);
      assert |others| == 0 ==> forall i {:trigger r[i]} :: 1 <= i < |parts| ==> r[i] == r[1..][i - 1] && PartObeys(parts[i], r[i]);
      first + others
  }

  function Check_IRC_083_Shares(f: Facts, r: seq<PartSnapshot>): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_083_Shares(f, r)| == 0 ==> ReturnObeys_IRC_083_Shares(f, r)
  {
    var parts := Clause_422_d_1_Parts(f);
    if |parts| != |r| then
      [ClauseViolation("IRC_083", "422(d) parts", "The part of the option over $100,000 is a nonstatutory option", |parts|, |r|)]
    else CheckParts(parts, r)
  }

  function ExpectedLine2i(lots: seq<Facts>): Dollars
    requires forall i :: 0 <= i < |lots| ==> ValidFacts(lots[i])
  {
    RoundDollars(Line2iOfAll(PartsOfAll(lots), TAX_YEAR))
  }

  function Check_IRC_056_Line2i(lots: seq<Facts>, line2i: Dollars): seq<ClauseViolation>
    requires forall i :: 0 <= i < |lots| ==> ValidFacts(lots[i])
    ensures |Check_IRC_056_Line2i(lots, line2i)| == 0 ==> line2i == ExpectedLine2i(lots)
  {
    CheckAmount("6251 line 2i", "§ 56(b)(3): the income of the exercise for the minimum tax", ExpectedLine2i(lots), line2i)
  }

  function ExpectedLine2k(lots: seq<Facts>, separate: bool, otherGain: Cents, otherAmtGain: Cents): Dollars
    requires forall i :: 0 <= i < |lots| ==> ValidFacts(lots[i])
  {
    RoundDollars(Clause_56_b_3_Line2k(PartsOfAll(lots), TAX_YEAR, separate, otherGain, otherAmtGain))
  }

  function Check_IRC_056_Line2k(
    lots: seq<Facts>, separate: bool, otherGain: Cents, otherAmtGain: Cents, line2k: Dollars
  ): seq<ClauseViolation>
    requires forall i :: 0 <= i < |lots| ==> ValidFacts(lots[i])
    ensures |Check_IRC_056_Line2k(lots, separate, otherGain, otherAmtGain, line2k)| == 0
      ==> line2k == ExpectedLine2k(lots, separate, otherGain, otherAmtGain)
  {
    CheckAmount(
      "6251 line 2k", "§§ 56(b)(3) and 1211(b): wages and gains of the sales, minimum tax less regular tax",
      ExpectedLine2k(lots, separate, otherGain, otherAmtGain), line2k)
  }

  // ---------------------------------------------------------------------------
  // Theorems: what the rules mean together
  // ---------------------------------------------------------------------------

  // Section 422(d): in each year the shares within the limit are worth at most $100,000 at grant,
  // together with the options granted before.
  lemma Theorem_YearLimit(step: YearStep)
    requires step.valueAtGrant > 0 && step.earlierGrants >= 0 && step.boughtBefore >= 0
    ensures 0 <= Clause_422_d_StepWithinLimit(step) <= step.valueAtGrant
    ensures Clause_422_d_StepWithinLimit(step) > 0
      ==> step.earlierGrants + step.boughtBefore + Clause_422_d_StepWithinLimit(step) <= CENTS_PER_DOLLAR * YEAR_LIMIT_422d1.value
  {}

  predicate WithinEachYear(steps: seq<YearStep>) {
    forall i :: 0 <= i < |steps| ==>
      steps[i].earlierGrants + steps[i].boughtBefore + steps[i].valueAtGrant <= CENTS_PER_DOLLAR * YEAR_LIMIT_422d1.value
  }

  lemma EachYearHasItsOwnLimit(steps: seq<YearStep>)
    requires forall i :: 0 <= i < |steps| ==> steps[i].valueAtGrant > 0 && steps[i].earlierGrants >= 0 && steps[i].boughtBefore >= 0
    requires WithinEachYear(steps)
    ensures Clause_422_d_ValueWithinLimit(steps) == ValueOfSteps(steps)
  {
    if |steps| > 0 { EachYearHasItsOwnLimit(steps[1..]); }
  }

  // The usual schedule: a grant becomes exercisable over several years, never more than $100,000 in one
  // year, and all of it is exercised in one year. However large the grant is, no share is over the
  // limit. There are no wages, and line 2i has the whole spread.
  // Example: $90,000 a year for four years and a spread of $360,000. The sweep runs it.
  lemma Theorem_GrantExercisableOverYears(f: Facts, t: OptionTerms)
    requires ValidFacts(f) && f.award == IncentiveStockOption(t) && Clause_422_b_IsIncentiveOption(f, t)
    requires WithinEachYear(t.steps)
    requires Clause_422_a_2_WorkedLongEnough(f) && f.vesting == AtTransfer && f.amtElection == NoElection
    requires f.disposition == StillHeld
    ensures Clause_422_d_1_Parts(f) == [f]
    ensures RegularWages(f) == []
    ensures Clause_56_b_3_Line2i(f, f.transferDate.year) == Pos(f.valueAtTransfer - f.amountPaid)
  {
    EachYearHasItsOwnLimit(t.steps);
    StepsHaveValue(t.steps);
    OneIncome(Income(Pos(f.valueAtTransfer - f.amountPaid), f.transferDate.year), f.transferDate.year);
  }

  // The split of an option over the limit loses no cent: price paid, value and proceeds add up.
  lemma Theorem_PartsAddUp(f: Facts)
    requires ValidFacts(f) && |Clause_422_d_1_Parts(f)| > 1
    ensures |Clause_422_d_1_Parts(f)| == |[f, f]|
    ensures Clause_422_d_1_Parts(f)[0].amountPaid + Clause_422_d_1_Parts(f)[1].amountPaid == f.amountPaid
    ensures Clause_422_d_1_Parts(f)[0].valueAtTransfer + Clause_422_d_1_Parts(f)[1].valueAtTransfer == f.valueAtTransfer
    ensures Clause_1001_b_AmountRealized(Clause_422_d_1_Parts(f)[0]) + Clause_1001_b_AmountRealized(Clause_422_d_1_Parts(f)[1])
      == Clause_1001_b_AmountRealized(f)
  {}

  // Section 422(d) reaches the tax: shares over the limit that are vested at the exercise are wages of
  // the year of the exercise, and bring nothing to line 2i.
  lemma Theorem_OverTheLimitIsWages(f: Facts)
    requires ValidFacts(f) && |Clause_422_d_1_Parts(f)| > 1 && f.vesting == AtTransfer
    requires !Clause_83_b_2_ElectionCounts(f, f.election83b)
    requires f.deferral == NoDeferral
    ensures var over := Clause_422_d_1_Parts(f)[1];
      && RegularWages(over) == [Income(Pos(over.valueAtTransfer - over.amountPaid), f.transferDate.year)]
      && Clause_56_b_3_Line2i(over, f.transferDate.year) == 0
  {}

  // Section 422(a)(2): with the job ended too long before the exercise, the wages belong to the year
  // of the exercise, whenever the shares are sold. The minimum tax has the same, so line 2i is 0.
  lemma Theorem_JobEndedTooEarly(f: Facts)
    requires ValidFacts(f) && IsIncentivePart(f) && !Clause_422_a_2_WorkedLongEnough(f)
    requires f.vesting == AtTransfer && f.election83b == NoElection && f.deferral == NoDeferral
    ensures RegularWages(f) == [Income(Pos(f.valueAtTransfer - f.amountPaid), f.transferDate.year)]
    ensures Clause_56_b_3_Line2i(f, f.transferDate.year) == 0
  {}

  // Shares from a purchase plan, from another option or from restricted stock are the same for both
  // taxes: section 56(b)(3) names incentive stock options only.
  lemma Theorem_OnlyIncentiveOptionsAdjust(f: Facts, year: int)
    requires !IsIncentivePart(f)
    ensures Clause_56_b_3_Line2i(f, year) == 0 && Clause_56_b_3_Line2kOrdinary(f, year) == 0
    ensures Clause_56_b_3_AmtGain(f) == RegularGain(f)
  {}

  // Over all years, a sale brings the same total to both taxes: the price less costs and the basis of
  // what was paid. The minimum tax only moves income between years, and between wages and gain.
  lemma Theorem_SameTotalForBothTaxes(f: Facts)
    requires f.disposition.Sold?
    ensures Total(RegularWages(f)) + RegularGain(f).capital == Clause_1001_b_AmountRealized(f) - BasisOfPayment(f)
    ensures Total(Clause_56_b_3_AmtIncome(f)) + Clause_56_b_3_AmtGain(f).capital == Clause_1001_b_AmountRealized(f) - BasisOfPayment(f)
  {}

  // Vested shares of an incentive option, bought and sold in one year: no line 2i and no line 2k.
  lemma Theorem_SoldInYearOfExercise(f: Facts)
    requires ValidFacts(f) && IsIncentivePart(f) && Clause_421_a_OptionCounts(f)
    requires f.vesting == AtTransfer && f.disposition.Sold? && f.disposition.excuse == NoExcuse
    requires f.amtElection == NoElection && f.deferral == NoDeferral
    requires f.disposition.on.year == f.transferDate.year
    ensures Clause_56_b_3_AmtIncome(f) == RegularWages(f)
    ensures Clause_56_b_3_Line2i(f, f.transferDate.year) == 0
    ensures Clause_56_b_3_Line2kOrdinary(f, f.transferDate.year) == 0
  {
    assert Clause_422_a_1_LeftTooSoon(f);
  }

  // Section 422(c)(2): on a sale where a loss would count, the wages never exceed the gain before
  // costs, so wages never come with a capital loss larger than the costs.
  lemma Theorem_WagesNeverAboveGain(f: Facts)
    requires ValidFacts(f) && IsIncentivePart(f) && Clause_421_b_Disqualified(f)
    requires f.disposition.Sold? && f.disposition.lossCounts && f.payment == Money
    ensures 0 <= Total(RegularWages(f)) <= Pos(f.disposition.price - f.amountPaid)
    ensures f.disposition.price >= f.amountPaid ==> RegularGain(f).capital >= -f.disposition.sellingCosts
  {}

  // Section 83(b): after an election nothing depends on the value when the shares vest.
  lemma Theorem_ElectionFixesTheIncome(f: Facts, g: Facts, on: Day, value: Cents)
    requires f.award == RestrictedStock && Clause_83_b_2_ElectionCounts(f, f.election83b)
    requires g == f.(vesting := Later(on, value))
    ensures RegularWages(f) == RegularWages(g)
  {}

  // An election under section 83(b) does nothing for the regular tax of an incentive option.
  lemma Theorem_ElectionDoesNotMoveIncentiveOptions(f: Facts, days: int)
    requires IsIncentivePart(f) && Clause_421_a_OptionCounts(f)
    ensures RegularWages(f) == RegularWages(f.(election83b := FiledAfter(days)))
  {
    var g := f.(election83b := FiledAfter(days));
    assert Clause_421_a_OptionCounts(g);
    assert Section83(g, false, Clause_1_422_1_b_2_i_PriceForWages(g)) == Section83(f, false, Clause_1_422_1_b_2_i_PriceForWages(f));
  }

  // ---------------------------------------------------------------------------
  // The government's own examples
  // ---------------------------------------------------------------------------

  function InCents(dollars: StatuteNumber): Cents {
    CENTS_PER_DOLLAR * dollars.value
  }

  lemma OneIncome(income: Income, year: int)
    ensures Total([income]) == income.amount
    ensures InYear([income], year) == if income.year == year then income.amount else 0
  {
    assert [income][1..] == [];
  }

  // 26 CFR 1.422-1(b)(3): an option at $100, worth $200 at exercise.
  const EX_PRICE := StatuteNumber(100, "The option price is $100", IrsSourceIds.CFR_s1_422_1__b_3_ex1)
  const EX_VALUE := StatuteNumber(200, "(the date of transfer) is $200", IrsSourceIds.CFR_s1_422_1__b_3_ex1)
  const EX1_SOLD := StatuteNumber(250, "selling the share on June 1, 2007, for $250", IrsSourceIds.CFR_s1_422_1__b_3_ex1)
  const EX1_WAGES := StatuteNumber(100, "$100 as compensation and $50 as capital gain", IrsSourceIds.CFR_s1_422_1__b_3_ex1_p2)
  const EX1_GAIN := StatuteNumber(50, "$50 as capital gain", IrsSourceIds.CFR_s1_422_1__b_3_ex1_p2)
  const EX2_VESTED := StatuteNumber(225, "is $225 on February 1, 2007", IrsSourceIds.CFR_s1_422_1__b_3_ex2)
  const EX2_WAGES := StatuteNumber(125, "$125 of compensation income", IrsSourceIds.CFR_s1_422_1__b_3_ex2_p2)
  const EX2_GAIN := StatuteNumber(25, "$25 of capital gain", IrsSourceIds.CFR_s1_422_1__b_3_ex2_p2)
  const EX3_SOLD := StatuteNumber(150, "sells the share for $150", IrsSourceIds.CFR_s1_422_1__b_3_ex3)
  const EX3_WAGES := StatuteNumber(50, "A must include only $50", IrsSourceIds.CFR_s1_422_1__b_3_ex3)
  const EX3_WASH_WAGES := StatuteNumber(100, "A must include $100", IrsSourceIds.CFR_s1_422_1__b_3_ex3_p2)
  const EX3_LOW_SOLD := StatuteNumber(50, "A sells the share for $50", IrsSourceIds.CFR_s1_422_1__b_3_ex3_p3)
  const EX3_LOW_LOSS := StatuteNumber(50, "a capital loss of $50", IrsSourceIds.CFR_s1_422_1__b_3_ex3_p3)

  predicate IsEarlySaleOfTheExample(f: Facts, vesting: Vesting, price: StatuteNumber, lossCounts: bool) {
    && ValidFacts(f) && IsIncentivePart(f) && f.job == InTheJob
    && f.payment == Money && f.amountPaid == InCents(EX_PRICE) && f.valueAtTransfer == InCents(EX_VALUE) && f.vesting == vesting
    && f.disposition.Sold? && f.disposition.price == InCents(price) && f.disposition.sellingCosts == 0
    && f.disposition.lossCounts == lossCounts && f.disposition.excuse == NoExcuse
    && Clause_422_a_1_LeftTooSoon(f)
  }

  lemma Theorem_1_422_1_b_3_Example1(f: Facts)
    requires IsEarlySaleOfTheExample(f, AtTransfer, EX1_SOLD, true)
    ensures RegularWages(f) == [Income(InCents(EX1_WAGES), f.disposition.on.year)]
    ensures RegularGain(f) == Result(0, InCents(EX1_GAIN))
  {
    OneIncome(Income(InCents(EX1_WAGES), f.disposition.on.year), TAX_YEAR);
  }

  // The shares vest six months after the exercise, before the sale.
  lemma Theorem_1_422_1_b_3_Example2(f: Facts, vested: Day)
    requires IsEarlySaleOfTheExample(f, Later(vested, InCents(EX2_VESTED)), EX1_SOLD, true)
    requires !IsAfter(vested, f.disposition.on)
    ensures RegularWages(f) == [Income(InCents(EX2_WAGES), f.disposition.on.year)]
    ensures RegularGain(f) == Result(0, InCents(EX2_GAIN))
    ensures Clause_83_f_HeldFrom(f) == On(vested)
  {
    OneIncome(Income(InCents(EX2_WAGES), f.disposition.on.year), TAX_YEAR);
  }

  lemma Theorem_1_422_1_b_3_Example3(f: Facts)
    ensures IsEarlySaleOfTheExample(f, AtTransfer, EX3_SOLD, true)
      ==> RegularWages(f) == [Income(InCents(EX3_WAGES), f.disposition.on.year)] && RegularGain(f) == Result(0, 0)
    ensures IsEarlySaleOfTheExample(f, AtTransfer, EX3_SOLD, false)
      ==> RegularWages(f) == [Income(InCents(EX3_WASH_WAGES), f.disposition.on.year)]
    ensures IsEarlySaleOfTheExample(f, AtTransfer, EX3_LOW_SOLD, true)
      ==> RegularWages(f) == [Income(0, f.disposition.on.year)] && RegularGain(f) == Result(0, -InCents(EX3_LOW_LOSS))
  {
    if f.disposition.Sold? {
      OneIncome(Income(InCents(EX3_WAGES), f.disposition.on.year), TAX_YEAR);
      OneIncome(Income(0, f.disposition.on.year), TAX_YEAR);
    }
  }

  // 26 CFR 1.422-4(d), Example 3: options of $60,000, $50,000 and $40,000, in that order of grant.
  const EX4_FIRST := StatuteNumber(60000, "Option 1's $60,000", IrsSourceIds.CFR_s1_422_4__d_ex3_p2)
  const EX4_SECOND := StatuteNumber(50000, "Option 2's $50,000", IrsSourceIds.CFR_s1_422_4__d_ex3_p2)
  const EX4_SECOND_WITHIN := StatuteNumber(40000, "an incentive stock option for stock with a fair market value of $40,000", IrsSourceIds.CFR_s1_422_4__d_ex3_p2)

  lemma Theorem_1_422_4_d_Example3(step: YearStep)
    requires step.boughtBefore == 0
    ensures step.valueAtGrant == InCents(EX4_SECOND) && step.earlierGrants == InCents(EX4_FIRST)
      ==> Clause_422_d_StepWithinLimit(step) == InCents(EX4_SECOND_WITHIN)
    ensures step.valueAtGrant >= 0 && step.earlierGrants == InCents(EX4_FIRST) + InCents(EX4_SECOND)
      ==> Clause_422_d_StepWithinLimit(step) == 0
  {}

  // 26 CFR 1.423-2(k)(3), Examples 1 to 3: a purchase plan share worth $100 at grant.
  const PLAN_PRICE := StatuteNumber(85, "a share of GG stock for $85", IrsSourceIds.CFR_s1_423_2__k_3_ex1)
  const PLAN_VALUE := StatuteNumber(100, "on such date is $100 per share", IrsSourceIds.CFR_s1_423_2__k_3_ex1)
  const PLAN1_SOLD := StatuteNumber(150, "P sells the share for $150", IrsSourceIds.CFR_s1_423_2__k_3_ex1)
  const PLAN1_WAGES := StatuteNumber(15, "Compensation in the amount of $15", IrsSourceIds.CFR_s1_423_2__k_3_ex1)
  const PLAN1_GAIN := StatuteNumber(50, "P realizes a gain of $50", IrsSourceIds.CFR_s1_423_2__k_3_ex1_p2)
  const PLAN2_SOLD := StatuteNumber(75, "on January 1, 2014, for $75", IrsSourceIds.CFR_s1_423_2__k_3_ex2)
  const PLAN2_LOSS := StatuteNumber(10, "P realized a loss of $10", IrsSourceIds.CFR_s1_423_2__k_3_ex2)
  const PLAN3_PAID := StatuteNumber(108, "P pays $108", IrsSourceIds.CFR_s1_423_2__k_3_ex3)
  const PLAN3_PRICE_AT_GRANT := StatuteNumber(90, "computed as if the option had been exercised at such time ($90)", IrsSourceIds.CFR_s1_423_2__k_3_ex3)
  const PLAN3_WAGES := StatuteNumber(10, "Compensation in the amount of $10", IrsSourceIds.CFR_s1_423_2__k_3_ex3)
  const PLAN3_GAIN := StatuteNumber(32, "P realizes a gain of $32", IrsSourceIds.CFR_s1_423_2__k_3_ex3)

  predicate IsLateSaleOfPlanShare(f: Facts, paid: StatuteNumber, priceAtGrant: StatuteNumber, price: StatuteNumber) {
    && f.award == PurchasePlanOption(InCents(PLAN_VALUE), InCents(priceAtGrant)) && f.job == InTheJob
    && f.payment == Money && f.amountPaid == InCents(paid) && f.disposition.Sold? && f.disposition.price == InCents(price)
    && f.disposition.sellingCosts == 0 && !Clause_422_a_1_LeftTooSoon(f)
  }

  lemma Theorem_1_423_2_k_3_Examples(f: Facts)
    ensures IsLateSaleOfPlanShare(f, PLAN_PRICE, PLAN_PRICE, PLAN1_SOLD)
      ==> Total(RegularWages(f)) == InCents(PLAN1_WAGES) && RegularGain(f).capital == InCents(PLAN1_GAIN)
    ensures IsLateSaleOfPlanShare(f, PLAN_PRICE, PLAN_PRICE, PLAN2_SOLD)
      ==> Total(RegularWages(f)) == 0 && RegularGain(f).capital == -InCents(PLAN2_LOSS)
    ensures IsLateSaleOfPlanShare(f, PLAN3_PAID, PLAN3_PRICE_AT_GRANT, PLAN1_SOLD)
      ==> Total(RegularWages(f)) == InCents(PLAN3_WAGES) && RegularGain(f).capital == InCents(PLAN3_GAIN)
  {}

  // 26 CFR 1.83-1(c): $50 paid, sold to a wife for $10 when worth $100, vested at $120.
  const GIFT_PAID := StatuteNumber(50, "pays $50 for a share of stock", IrsSourceIds.CFR_s1_83_1__c_p2)
  const GIFT_VALUE := StatuteNumber(100, "which has a fair market value of $100", IrsSourceIds.CFR_s1_83_1__c_p2)
  const GIFT_RECEIVED := StatuteNumber(10, "to his wife for $10", IrsSourceIds.CFR_s1_83_1__c_p2)
  const GIFT_VESTED := StatuteNumber(120, "has a fair market value of $120", IrsSourceIds.CFR_s1_83_1__c_p2)
  const GIFT_LATER_WAGES := StatuteNumber(60, "in the amount of $60", IrsSourceIds.CFR_s1_83_1__c_p2)

  lemma Theorem_1_83_1_c_Example(f: Facts, given: Day, vested: Day)
    requires f.award == RestrictedStock && f.election83b == NoElection && IsAfter(vested, given)
    requires f.amountPaid == InCents(GIFT_PAID) && f.vesting == Later(vested, InCents(GIFT_VESTED))
    requires f.disposition == GivenAway(given, InCents(GIFT_VALUE), InCents(GIFT_RECEIVED))
    ensures RegularWages(f) == [Income(InCents(GIFT_RECEIVED), given.year), Income(InCents(GIFT_LATER_WAGES), vested.year)]
  {}

  // 26 CFR 1.83-3(c)(4), Example 4: $90 was income, $50 comes back.
  const TAKEN_BACK_BASIS := StatuteNumber(90, "equals the amount of income recognized, $90", IrsSourceIds.CFR_s1_83_3__c_4_ex4_p2)
  const TAKEN_BACK_PAYMENT := StatuteNumber(50, "in redemption of the bonus stock, $50", IrsSourceIds.CFR_s1_83_3__c_4_ex4_p2)
  const TAKEN_BACK_LOSS := StatuteNumber(40, "the $40 loss E incurred upon forfeiture", IrsSourceIds.CFR_s1_83_3__c_4_ex4_p2)

  lemma Theorem_1_83_3_c_4_Example4(f: Facts, on: Day)
    requires f.award == RestrictedStock && f.election83b == NoElection && f.deferral == NoDeferral
    requires f.payment == Money && f.amountPaid == 0 && f.vesting == AtTransfer && f.valueAtTransfer == InCents(TAKEN_BACK_BASIS)
    requires f.disposition == Forfeited(on, InCents(TAKEN_BACK_PAYMENT))
    ensures RegularGain(f) == Result(-InCents(TAKEN_BACK_LOSS), 0)
  {
    OneIncome(Income(InCents(TAKEN_BACK_BASIS), f.transferDate.year), TAX_YEAR);
  }

  // Pub. 525, Example 7: shares that vest 20 days after the exercise. Line 2i is $700.
  const PUB7_VESTED := StatuteNumber(1600, "($1,600 value when your rights first became transferable", IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b03)
  const PUB7_PRICE := StatuteNumber(900, "minus $900 option price)", IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b03)
  const PUB7_LINE_2I := StatuteNumber(700, "You include $700", IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b03)

  lemma Theorem_Pub525_Example7(f: Facts, vested: Day)
    requires IsIncentivePart(f) && f.job == InTheJob && f.deferral == NoDeferral && f.amtElection == NoElection
    requires f.amountPaid == InCents(PUB7_PRICE) && f.vesting == Later(vested, InCents(PUB7_VESTED))
    requires f.disposition == StillHeld
    ensures Clause_56_b_3_Line2i(f, vested.year) == InCents(PUB7_LINE_2I)
    ensures RegularWages(f) == []
  {
    OneIncome(Income(InCents(PUB7_LINE_2I), vested.year), vested.year);
  }

  // The example of Form 6251 line 2k: two lots exercised the year before, one sold too early.
  const L2K_PAID := StatuteNumber(10000, "your $10,000 basis in the 100 shares", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04)
  const L2K_VALUE := StatuteNumber(100000, "your $100,000 AMT basis in the 100 shares", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04)
  const L2K_FIRST_SOLD := StatuteNumber(75000, "you sold 100 of the shares for $75,000", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04)
  const L2K_SECOND_SOLD := StatuteNumber(60000, "you sold the other 100 shares for $60,000", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04)
  const L2K_ADJUSTMENT := StatuteNumber(118000, "a total negative adjustment of $118,000", IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04)

  predicate IsLotOfLine2kExample(f: Facts, price: StatuteNumber) {
    && ValidFacts(f) && IsIncentivePart(f) && f.job == InTheJob && f.deferral == NoDeferral && f.amtElection == NoElection
    && f.payment == Money && f.amountPaid == InCents(L2K_PAID) && f.valueAtTransfer == InCents(L2K_VALUE) && f.vesting == AtTransfer
    && f.transferDate.year < TAX_YEAR && f.disposition.Sold? && f.disposition.on.year == TAX_YEAR
    && f.disposition.price == InCents(price) && f.disposition.sellingCosts == 0
    && f.disposition.lossCounts && f.disposition.excuse == NoExcuse
  }

  lemma Theorem_Form6251_Line2k_Example(early: Facts, late: Facts)
    requires IsLotOfLine2kExample(early, L2K_FIRST_SOLD) && Clause_422_a_1_LeftTooSoon(early)
    requires IsLotOfLine2kExample(late, L2K_SECOND_SOLD) && !Clause_422_a_1_LeftTooSoon(late)
    ensures Clause_56_b_3_Line2k([early, late], TAX_YEAR, false, 0, 0) == -InCents(L2K_ADJUSTMENT)
  {
    var spread := InCents(L2K_VALUE) - InCents(L2K_PAID);
    var wages := InCents(L2K_FIRST_SOLD) - InCents(L2K_PAID);
    OneIncome(Income(spread, early.transferDate.year), TAX_YEAR);
    OneIncome(Income(spread, late.transferDate.year), TAX_YEAR);
    OneIncome(Income(wages, TAX_YEAR), TAX_YEAR);
    assert Clause_56_b_3_AmtIncome(early) == [Income(spread, early.transferDate.year)];
    assert Clause_56_b_3_AmtIncome(late) == [Income(spread, late.transferDate.year)];
    assert RegularWages(early) == [Income(wages, TAX_YEAR)];
    assert RegularWages(late) == [];
    assert Clause_56_b_3_Line2kOrdinary(early, TAX_YEAR) == -wages;
    assert Clause_56_b_3_Line2kOrdinary(late, TAX_YEAR) == 0;
    assert [early, late][1..] == [late] && [late][1..] == [];
    assert Line2kOrdinaryOfAll([late], TAX_YEAR) == 0;
    assert CapitalOfAll([late], TAX_YEAR, true) == InCents(L2K_SECOND_SOLD) - InCents(L2K_VALUE);
    assert CapitalOfAll([late], TAX_YEAR, false) == InCents(L2K_SECOND_SOLD) - InCents(L2K_PAID);
  }

  // The corporation takes unvested shares back at cost in the year of the exercise. The election for the
  // minimum tax then brings no income, as section 56(b)(3) limits it.
  lemma Theorem_TakenBackInYearOfElection(f: Facts, on: Day)
    requires ValidFacts(f) && IsIncentivePart(f) && f.job == InTheJob && f.vesting == NotYet
    requires Clause_83_b_2_ElectionCounts(f, f.amtElection) && on.year == f.transferDate.year
    requires f.disposition == Forfeited(on, f.amountPaid)
    ensures RegularWages(f) == [] && RegularGain(f) == Result(0, 0)
    ensures Clause_56_b_3_Line2i(f, on.year) == 0 && Clause_56_b_3_Line2kOrdinary(f, on.year) == 0
    ensures Clause_56_b_3_AmtGain(f) == Result(0, 0)
  {
    assert Clause_422_a_1_LeftTooSoon(f);
    OneIncome(Income(0, on.year), on.year);
  }

  // 26 CFR 1.422-5(e): 100 shares bought at $10 with 40 old shares of $5 basis, worth $25 each. The
  // sale of 75 shares at $30 is 60 shares with nothing paid and 15 that came for old shares.
  const SWAP_VALUE_75 := StatuteNumber(1875, "$1,875 (75 shares at $25 per share)", IrsSourceIds.CFR_s1_422_5__e_ex2)
  const SWAP_PAID_15 := StatuteNumber(375, "$375 (60 shares at $0 per share plus 15 shares at $25 per share)", IrsSourceIds.CFR_s1_422_5__e_ex2)
  const SWAP_WAGES := StatuteNumber(1500, "disqualifying disposition of 75 shares is $1,500", IrsSourceIds.CFR_s1_422_5__e_ex2)
  const SWAP_SOLD_15 := StatuteNumber(450, "$450, the amount realized from the sale of 15 shares", IrsSourceIds.CFR_s1_422_5__e_ex2_p2)
  const SWAP_BASIS_15 := StatuteNumber(75, "less A's basis of $75", IrsSourceIds.CFR_s1_422_5__e_ex2_p2)
  const SWAP_GAIN_15 := StatuteNumber(375, "which consists of $375", IrsSourceIds.CFR_s1_422_5__e_ex2_p2)
  const SWAP_SOLD_60 := StatuteNumber(1800, "$1,800, the amount realized from the sale of 60 shares", IrsSourceIds.CFR_s1_422_5__e_ex2_p2)
  const SWAP_GAIN_60 := StatuteNumber(300, "plus $300", IrsSourceIds.CFR_s1_422_5__e_ex2_p2)

  predicate IsEarlySwapLot(f: Facts) {
    ValidFacts(f) && IsIncentivePart(f) && f.job == InTheJob && f.vesting == AtTransfer && Clause_422_a_1_LeftTooSoon(f)
  }

  lemma Theorem_1_422_5_e_Example2(free: Facts, swapped: Facts, on: Day, heldFrom: Day)
    requires IsEarlySwapLot(free) && free.payment == Money && free.amountPaid == 0
    requires free.valueAtTransfer == InCents(SWAP_VALUE_75) - InCents(SWAP_PAID_15)
    requires free.disposition == Sold(on, InCents(SWAP_SOLD_60), 0, true, NoExcuse)
    requires IsEarlySwapLot(swapped) && swapped.payment == OldShares(InCents(SWAP_BASIS_15), heldFrom)
    requires swapped.amountPaid == InCents(SWAP_PAID_15) && swapped.valueAtTransfer == InCents(SWAP_PAID_15)
    requires swapped.disposition == Sold(on, InCents(SWAP_SOLD_15), 0, true, NoExcuse)
    ensures Total(RegularWages(free)) + Total(RegularWages(swapped)) == InCents(SWAP_WAGES)
    ensures RegularGain(free) == Result(0, InCents(SWAP_GAIN_60))
    ensures RegularGain(swapped) == Result(0, InCents(SWAP_GAIN_15))
    ensures Clause_83_f_HeldFrom(swapped) == On(heldFrom)
  {
    OneIncome(Income(InCents(SWAP_WAGES), on.year), on.year);
    OneIncome(Income(0, on.year), on.year);
  }

  // Example 3: the same 75 shares pay for another incentive option instead. The wages are the same, and
  // no gain is recognized. Example 4: they pay for a nonstatutory option, which is no disposition, and
  // the 25 further shares are wages of $750. Example 5: unvested shares are given for vested ones.
  const SWAP4_WAGES := StatuteNumber(750, "$750 (25 shares at $30 per share)", IrsSourceIds.CFR_s1_422_5__e_ex4)
  const SWAP5_REALIZED := StatuteNumber(1000, "the amount realized upon such disposition, $1,000", IrsSourceIds.CFR_s1_422_5__e_ex5_p2)
  const SWAP5_PAID := StatuteNumber(200, "the amount paid for the stock, $200", IrsSourceIds.CFR_s1_422_5__e_ex5_p2)
  const SWAP5_WAGES := StatuteNumber(800, "as compensation $800", IrsSourceIds.CFR_s1_422_5__e_ex5_p2)

  lemma Theorem_1_422_5_e_Examples3To5(f: Facts, on: Day, value: Cents)
    ensures IsEarlySwapLot(f) && f.payment == Money && f.amountPaid == 0
      && f.valueAtTransfer == InCents(SWAP_WAGES) && f.disposition == GivenAway(on, value, 0)
      ==> RegularWages(f) == [Income(InCents(SWAP_WAGES), on.year)] && RegularGain(f) == Result(0, 0)
    ensures f.award == NonstatutoryOption && f.election83b == NoElection && f.deferral == NoDeferral
      && f.vesting == AtTransfer && f.amountPaid == 0 && f.payment == Money && f.valueAtTransfer == InCents(SWAP4_WAGES)
      && f.disposition == StillHeld
      ==> RegularWages(f) == [Income(InCents(SWAP4_WAGES), f.transferDate.year)]
    ensures f.award == NonstatutoryOption && f.election83b == NoElection && f.deferral == NoDeferral
      && f.vesting == NotYet && f.payment == Money && f.amountPaid == InCents(SWAP5_PAID)
      && f.disposition == Sold(on, InCents(SWAP5_REALIZED), 0, true, NoExcuse)
      ==> RegularWages(f) == [Income(InCents(SWAP5_WAGES), on.year)]
  {}

  // 26 CFR 1.424-1(c)(4), Example 2: held long enough. Example 9: half a share sold too early in a merger.
  const KEPT_PAID := StatuteNumber(10000, "($13,000 minus E's basis of $10,000)", IrsSourceIds.CFR_s1_424_1__c_4_ex2)
  const KEPT_SOLD := StatuteNumber(13000, "E sells the 100 shares of X Corporation stock for $13,000", IrsSourceIds.CFR_s1_424_1__c_4_ex2)
  const KEPT_GAIN := StatuteNumber(3000, "E realizes a gain of $3,000", IrsSourceIds.CFR_s1_424_1__c_4_ex2)
  const HALF_SOLD := StatuteNumber(25, "purchases E's one-half share for $25", IrsSourceIds.CFR_s1_424_1__c_4_ex9)
  const HALF_WAGES := StatuteNumber(5, "E must recognize compensation income of $5", IrsSourceIds.CFR_s1_424_1__c_4_ex9_p2)
  const HALF_VALUE := StatuteNumber(10, "the date of exercise of the option, or $10", IrsSourceIds.CFR_s1_424_1__c_4_ex9_p2)
  const HALF_PAID := StatuteNumber(5, "one-half of the exercise price per share, or $5", IrsSourceIds.CFR_s1_424_1__c_4_ex9_p2)
  const HALF_GAIN := StatuteNumber(15, "E recognizes an additional gain of $15", IrsSourceIds.CFR_s1_424_1__c_4_ex9_p2)

  lemma Theorem_1_424_1_c_4_Examples(f: Facts, on: Day)
    requires ValidFacts(f) && IsIncentivePart(f) && f.job == InTheJob && f.vesting == AtTransfer && f.payment == Money
    ensures !Clause_422_a_1_LeftTooSoon(f) && f.amountPaid == InCents(KEPT_PAID)
      && f.disposition == Sold(on, InCents(KEPT_SOLD), 0, true, NoExcuse)
      ==> RegularWages(f) == [] && RegularGain(f) == Result(0, InCents(KEPT_GAIN))
    ensures Clause_422_a_1_LeftTooSoon(f) && f.amountPaid == InCents(HALF_PAID) && f.valueAtTransfer == InCents(HALF_VALUE)
      && f.disposition == Sold(on, InCents(HALF_SOLD), 0, true, NoExcuse)
      ==> RegularWages(f) == [Income(InCents(HALF_WAGES), on.year)] && RegularGain(f) == Result(0, InCents(HALF_GAIN))
  {
    OneIncome(Income(InCents(HALF_WAGES), on.year), on.year);
  }

  // ---------------------------------------------------------------------------
  // Coverage of the text
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_83_a_IncomeWhenVested", [
        IrsSourceIds.CFR_s1_422_5__e_ex4,
        IrsSourceIds.CFR_s1_422_5__e_ex4_p2,
        IrsSourceIds.USC_s83__a,
        IrsSourceIds.USC_s83__c,
        IrsSourceIds.USC_s83__e,
        IrsSourceIds.CFR_s1_83_1__a_1,
        IrsSourceIds.CFR_s1_83_1__a_1_i,
        IrsSourceIds.CFR_s1_83_1__a_1_ii,
        IrsSourceIds.CFR_s1_83_1__f_ex1,
        IrsSourceIds.CFR_s1_83_1__f_ex2,
        IrsSourceIds.CFR_s1_83_3__b,
        IrsSourceIds.CFR_s1_83_3__e,
        IrsSourceIds.CFR_s1_83_3__g,
        IrsSourceIds.CFR_s1_83_7__a,
        IrsSourceIds.CFR_s1_83_7__a_p2,
        IrsSourceIds.CORPUS_irs_pub_525_2025__nonstatutory_stock_options__b03,
        IrsSourceIds.CORPUS_irs_pub_525_2025__restricted_property__b01
      ]),
      ClauseCitation("Clause_83_b_2_ElectionCounts", [
        IrsSourceIds.USC_s83__b,
        IrsSourceIds.USC_s83__i_4_B,
        IrsSourceIds.USC_s83__i_7,
        IrsSourceIds.CFR_s1_83_2__b,
        IrsSourceIds.CFR_s1_83_7__a_p2,
        IrsSourceIds.CORPUS_irs_pub_525_2025__example_13_the_redwood_corporation__b02
      ]),
      ClauseCitation("Clause_83_b_1_IncomeAtTransfer", [
        IrsSourceIds.USC_s83__b,
        IrsSourceIds.CFR_s1_83_2__a,
        IrsSourceIds.CFR_s1_83_2__a_p2
      ]),
      ClauseCitation("Clause_83_i_1_YearOfInclusion", [
        IrsSourceIds.USC_s83__i_1,
        IrsSourceIds.USC_s83__i_1_A,
        IrsSourceIds.USC_s83__i_1_B,
        IrsSourceIds.CORPUS_irs_pub_525_2025__qualified_equity_grants__b03
      ]),
      ClauseCitation("Clause_1_83_1_b_1_SoldBeforeVesting", [
        IrsSourceIds.USC_s83__a,
        IrsSourceIds.CFR_s1_83_1__b_1,
        IrsSourceIds.CFR_s1_83_1__f_ex3
      ]),
      ClauseCitation("Clause_1_83_1_c_GivenBeforeVesting", [
        IrsSourceIds.CFR_s1_83_1__c,
        IrsSourceIds.CFR_s1_83_1__c_p2,
        IrsSourceIds.CORPUS_irs_pub_525_2025__example_13_the_redwood_corporation__b05
      ]),
      ClauseCitation("Clause_1_83_1_a_1_DividendsAsWages", [
        IrsSourceIds.CFR_s1_83_1__a_1_ii,
        IrsSourceIds.CORPUS_irs_pub_525_2025__restricted_property__b03,
        IrsSourceIds.CORPUS_irs_pub_525_2025__example_13_the_redwood_corporation__b03,
        IrsSourceIds.CORPUS_irs_pub_525_2025__example_13_the_redwood_corporation__b04
      ]),
      ClauseCitation("Clause_1_83_2_a_Forfeiture", [
        IrsSourceIds.USC_s83__b,
        IrsSourceIds.CFR_s1_83_1__b_2,
        IrsSourceIds.CFR_s1_83_1__e,
        IrsSourceIds.CFR_s1_83_2__a_p2,
        IrsSourceIds.CFR_s1_83_2__a_1,
        IrsSourceIds.CFR_s1_83_2__a_2,
        IrsSourceIds.CFR_s1_83_3__c_4_ex4,
        IrsSourceIds.CFR_s1_83_3__c_4_ex4_p2
      ]),
      ClauseCitation("Clause_1_83_4_b_Basis", [
        IrsSourceIds.CFR_s1_83_4__b,
        IrsSourceIds.CFR_s1_83_2__a_p2,
        IrsSourceIds.USC_s423__c_cont,
        IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b23,
        IrsSourceIds.CORPUS_irs_8949_inst_2025__part_ii__b31,
        IrsSourceIds.USC_s422__c_4,
        IrsSourceIds.CFR_s1_422_5__b_1,
        IrsSourceIds.CFR_s1_422_5__b_3,
        IrsSourceIds.CFR_s1_422_5__b_3_i,
        IrsSourceIds.CFR_s1_422_5__b_3_ii,
        IrsSourceIds.CFR_s1_422_5__e_ex1,
        IrsSourceIds.CFR_s1_422_5__e_ex1_p2,
        IrsSourceIds.CFR_s1_422_5__e_ex2,
        IrsSourceIds.CFR_s1_422_5__e_ex2_p2,
        IrsSourceIds.CFR_s1_422_5__e_ex5,
        IrsSourceIds.CFR_s1_422_5__e_ex5_p2,
        IrsSourceIds.CFR_s1_424_1__c_4_ex1,
        IrsSourceIds.CFR_s1_424_1__c_4_ex2,
        IrsSourceIds.CFR_s1_424_1__c_4_ex7
      ]),
      ClauseCitation("Clause_83_f_HeldFrom", [
        IrsSourceIds.USC_s83__e,
        IrsSourceIds.USC_s83__f,
        IrsSourceIds.CFR_s1_422_5__e_ex3_p3,
        IrsSourceIds.CFR_s1_83_4__a,
        IrsSourceIds.CFR_s1_422_1__b_3_ex2,
        IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b05
      ]),
      ClauseCitation("Clause_1222_3_IsLongTerm", [
        IrsSourceIds.USC_s1222__3,
        IrsSourceIds.USC_s1222__4
      ]),
      ClauseCitation("Clause_1001_b_AmountRealized", [
        IrsSourceIds.USC_s1001__b,
        IrsSourceIds.CFR_s1_263_a__1__e_1
      ]),
      ClauseCitation("Clause_422_b_2_GrantedInTime", [
        IrsSourceIds.USC_s422__b_2
      ]),
      ClauseCitation("Clause_422_b_3_ShortEnough", [
        IrsSourceIds.USC_s422__b_3
      ]),
      ClauseCitation("Clause_422_b_4_PriceHighEnough", [
        IrsSourceIds.USC_s422__b_4,
        IrsSourceIds.USC_s422__c_1,
        IrsSourceIds.USC_s422__c_7
      ]),
      ClauseCitation("Clause_422_b_6_OwnerRuleMet", [
        IrsSourceIds.USC_s422__b_6,
        IrsSourceIds.USC_s422__c_5,
        IrsSourceIds.CFR_s1_422_2__f_1
      ]),
      ClauseCitation("Clause_422_b_IsIncentiveOption", [
        IrsSourceIds.USC_s422__b,
        IrsSourceIds.USC_s422__b_1,
        IrsSourceIds.USC_s422__b_5,
        IrsSourceIds.USC_s422__b_cont,
        IrsSourceIds.CORPUS_irs_3921_inst_2025__specific_instructions_for_form_3921__b01
      ]),
      ClauseCitation("Clause_422_d_StepWithinLimit", [
        IrsSourceIds.USC_s422__d,
        IrsSourceIds.CFR_s1_422_4__a,
        IrsSourceIds.CFR_s1_422_4__b_2,
        IrsSourceIds.CFR_s1_422_4__b_3,
        IrsSourceIds.CFR_s1_422_4__c,
        IrsSourceIds.CFR_s1_422_4__d_ex3,
        IrsSourceIds.CFR_s1_422_4__d_ex3_p2
      ]),
      ClauseCitation("Clause_422_d_ValueWithinLimit", [
        IrsSourceIds.USC_s422__d,
        IrsSourceIds.CFR_s1_422_4__a,
        IrsSourceIds.CFR_s1_422_4__d_ex1
      ]),
      ClauseCitation("Clause_422_d_1_Parts", [
        IrsSourceIds.USC_s422__d,
        IrsSourceIds.USC_s423__d,
        IrsSourceIds.CFR_s1_422_4__c,
        IrsSourceIds.CFR_s1_422_4__d_ex6
      ]),
      ClauseCitation("Clause_421_a_OptionCounts", [
        IrsSourceIds.USC_s421__a,
        IrsSourceIds.USC_s422__a,
        IrsSourceIds.USC_s423__a,
        IrsSourceIds.CFR_s1_421_2__a_1,
        IrsSourceIds.CFR_s1_421_2__a_2,
        IrsSourceIds.CFR_s1_422_1__c,
        IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b01
      ]),
      ClauseCitation("Clause_422_a_2_WorkedLongEnough", [
        IrsSourceIds.USC_s422__a,
        IrsSourceIds.USC_s422__c_6,
        IrsSourceIds.CFR_s1_422_1__a_1,
        IrsSourceIds.CFR_s1_422_1__a_3
      ]),
      ClauseCitation("Clause_423_a_2_WorkedLongEnough", [
        IrsSourceIds.USC_s423__a,
        IrsSourceIds.CFR_s1_423_1__a
      ]),
      ClauseCitation("Clause_422_a_1_LeftTooSoon", [
        IrsSourceIds.USC_s422__a,
        IrsSourceIds.USC_s423__a,
        IrsSourceIds.USC_s424__c_1,
        IrsSourceIds.USC_s424__c_3,
        IrsSourceIds.USC_s424__c_4,
        IrsSourceIds.CFR_s1_424_1__c_1,
        IrsSourceIds.CFR_s1_424_1__c_3,
        IrsSourceIds.CFR_s1_424_1__c_4_ex3,
        IrsSourceIds.CFR_s1_424_1__c_4_ex4,
        IrsSourceIds.CFR_s1_424_1__c_4_ex5,
        IrsSourceIds.CFR_s1_424_1__c_4_ex6,
        IrsSourceIds.CFR_s1_422_5__b_2,
        IrsSourceIds.CFR_s1_422_5__e_ex3,
        IrsSourceIds.CFR_s1_422_5__e_ex4,
        IrsSourceIds.CFR_s1_421_2__b_1_ii_ex1,
        IrsSourceIds.CFR_s1_421_2__b_2,
        IrsSourceIds.CFR_s1_421_2__d,
        IrsSourceIds.CFR_s1_422_1__a_1,
        IrsSourceIds.CFR_s1_423_1__a
      ]),
      ClauseCitation("Clause_422_c_3_Excused", [
        IrsSourceIds.USC_s421__d,
        IrsSourceIds.USC_s422__c_3,
        IrsSourceIds.CFR_s1_422_1__a_2_i,
        IrsSourceIds.CFR_s1_422_1__a_2_ii,
        IrsSourceIds.CFR_s1_422_1__a_2_iii
      ]),
      ClauseCitation("Clause_421_b_Disqualified", [
        IrsSourceIds.USC_s421__b,
        IrsSourceIds.CFR_s1_421_2__b_1_i
      ]),
      ClauseCitation("Clause_421_b_Income", [
        IrsSourceIds.CFR_s1_424_1__c_4_ex8,
        IrsSourceIds.CFR_s1_424_1__c_4_ex9,
        IrsSourceIds.CFR_s1_424_1__c_4_ex9_p2,
        IrsSourceIds.CFR_s1_422_5__e_ex3,
        IrsSourceIds.CFR_s1_422_5__e_ex3_p2,
        IrsSourceIds.USC_s421__b,
        IrsSourceIds.CFR_s1_421_2__b_1_i,
        IrsSourceIds.CFR_s1_421_2__b_1_i_p2,
        IrsSourceIds.CFR_s1_421_2__b_1_ii_ex1,
        IrsSourceIds.CFR_s1_421_2__b_1_ii_ex1_p2,
        IrsSourceIds.CFR_s1_421_2__b_1_ii_ex2,
        IrsSourceIds.CFR_s1_421_2__b_1_ii_ex2_p2,
        IrsSourceIds.CFR_s1_422_1__b_1,
        IrsSourceIds.CFR_s1_422_1__b_3_ex1,
        IrsSourceIds.CFR_s1_422_1__b_3_ex1_p2,
        IrsSourceIds.CFR_s1_422_1__b_3_ex2,
        IrsSourceIds.CFR_s1_422_1__b_3_ex2_p2,
        IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b11
      ]),
      ClauseCitation("Clause_422_c_2_Limited", [
        IrsSourceIds.USC_s422__c_2,
        IrsSourceIds.CFR_s1_83_2__a_p2,
        IrsSourceIds.CFR_s1_422_1__b_2_i,
        IrsSourceIds.CFR_s1_422_1__b_2_ii,
        IrsSourceIds.CFR_s1_422_1__b_3_ex3,
        IrsSourceIds.CFR_s1_422_1__b_3_ex3_p2,
        IrsSourceIds.CFR_s1_422_1__b_3_ex3_p3,
        IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b05
      ]),
      ClauseCitation("Clause_1_422_1_b_2_i_PriceForWages", [
        IrsSourceIds.CFR_s1_422_1__b_2_i,
        IrsSourceIds.CFR_s1_421_2__b_1_i,
        IrsSourceIds.USC_s422__c_2
      ]),
      ClauseCitation("Clause_423_c_Income", [
        IrsSourceIds.USC_s423__c,
        IrsSourceIds.USC_s423__c_1,
        IrsSourceIds.USC_s423__c_2,
        IrsSourceIds.USC_s423__c_cont,
        IrsSourceIds.CFR_s1_423_2__k_1_i,
        IrsSourceIds.CFR_s1_423_2__k_1_ii,
        IrsSourceIds.CFR_s1_423_2__k_3_ex1,
        IrsSourceIds.CFR_s1_423_2__k_3_ex2,
        IrsSourceIds.CFR_s1_423_2__k_3_ex3,
        IrsSourceIds.CORPUS_irs_3921_inst_2025__box_7_date_legal_title_transferred__b01
      ]),
      ClauseCitation("Clause_56_b_3_AmtIncome", [
        IrsSourceIds.USC_s56__b_3,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b01
      ]),
      ClauseCitation("Clause_56_b_3_Limited", [
        IrsSourceIds.USC_s56__b_3,
        IrsSourceIds.USC_s422__c_2,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02
      ]),
      ClauseCitation("Clause_56_b_3_AmtGain", [
        IrsSourceIds.USC_s56__b_3,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04
      ]),
      ClauseCitation("Clause_56_b_3_Line2i", [
        IrsSourceIds.USC_s56__b_3,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b03,
        IrsSourceIds.CORPUS_irs_pub_525_2025__statutory_stock_options__b03
      ]),
      ClauseCitation("Clause_56_b_3_Line2kOrdinary", [
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b01,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b03,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04
      ]),
      ClauseCitation("Clause_56_b_3_Line2k", [
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b03,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b05
      ]),
      ClauseCitation("Clause_1211_b_Counted", [
        IrsSourceIds.USC_s1211__b,
        IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b02
      ])
    ]
  }

  // Section 56 belongs to IRC_055_AMT, which leaves section 56(b)(3) to this module. Of 26 CFR 1.423-2
  // only paragraph (k) decides an amount; the rest is about the plan.
  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_083_422_EquityComp",
      [
        IrsSourceIds.SEC_USC_s83,
        IrsSourceIds.SEC_USC_s421,
        IrsSourceIds.SEC_USC_s422,
        IrsSourceIds.SEC_USC_s423,
        IrsSourceIds.SEC_USC_s424,
        IrsSourceIds.SEC_CFR_s1_83_1,
        IrsSourceIds.SEC_CFR_s1_83_2,
        IrsSourceIds.SEC_CFR_s1_83_3,
        IrsSourceIds.SEC_CFR_s1_83_4,
        IrsSourceIds.SEC_CFR_s1_83_7,
        IrsSourceIds.SEC_CFR_s1_421_2,
        IrsSourceIds.SEC_CFR_s1_422_1,
        IrsSourceIds.SEC_CFR_s1_422_4,
        IrsSourceIds.SEC_CFR_s1_422_5,
        IrsSourceIds.SEC_CFR_s1_423_1,
        IrsSourceIds.SEC_CFR_s1_424_1
      ],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s83__d_1, "A restriction that never ends sets the value by a formula, and its removal can be income. Not covered yet; the engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__d_2, "A restriction that never ends sets the value by a formula, and its removal can be income. Not covered yet; the engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__g, "A tax-free exchange for shares under the same restrictions goes on as the same lot, with the same facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__h, "The deduction of the employer, not a line of the individual return."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_A, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_B, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_i, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_ii, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_iii, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_iv, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3_A, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3_B, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_A, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_i, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_ii, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_iii, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_iv, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_5, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_6, "Who may defer under section 83(i), and what the corporation must do. The corporation certifies the shares (paragraph (6)); the election is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s421__c_1, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.USC_s421__c_2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.USC_s421__c_3, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_1, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_2, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_3, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_4, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_5, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_6, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_7, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_8, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_9, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s423__b_cont, "A term that the purchase plan must have. The corporation files Form 3922 for a plan that meets section 423(b), and no fact here or in the engine holds plan terms."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__a, "A new corporation takes over an option, or the stockholders vote later. The grant date is a fact, stated with these rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__b, "Shares received in a split or a tax-free exchange count as the shares bought. The facts state the lot after it."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__c_2, "Joint ownership is not a disposition until it ends for the other owner. The disposition is a fact here."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__d, "Whose shares count for the 10 percent rule, and which corporations are related. Both are facts that the corporation knows."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__e, "Whose shares count for the 10 percent rule, and which corporations are related. Both are facts that the corporation knows."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__f, "Whose shares count for the 10 percent rule, and which corporations are related. Both are facts that the corporation knows."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__g, "Whose shares count for the 10 percent rule, and which corporations are related. Both are facts that the corporation knows."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__h_1, "A changed option is a new grant. The grant date and the value at grant are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__h_2, "A changed option is a new grant. The grant date and the value at grant are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__h_3, "A changed option is a new grant. The grant date and the value at grant are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__i, "A new corporation takes over an option, or the stockholders vote later. The grant date is a fact, stated with these rules."),
        OutOfScopeBlock(IrsSourceIds.USC_s424__j, "A pointer to the reporting rules of section 6039."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__a_2, "The cost of life insurance protection, a section 61 rule for another benefit."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__a_3, "A pointer to other rules or to the examples."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__b_3, "Shares exchanged for other shares that can still be lost go on as the same lot, with the same facts."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__d, "Income after a death belongs to the estate or heir (section 691). `LeftBeforeVesting` leaves it out of this return."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__f, "A pointer to other rules or to the examples."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__c, "How to write and send the election. That it was made, and when, is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__d, "How to write and send the election. That it was made, and when, is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__e, "How to write and send the election. That it was made, and when, is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__f, "An election can be taken back only with consent of the Commissioner. An election taken back is `NoElection` here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__g, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_1, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_2, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_3, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_4, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_5, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_6, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex1, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex2, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex3, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex4, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex5, "Says when a transfer of shares has happened. The day of the transfer is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_1, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_1_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_2_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_3, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_3_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex1, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex3, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex5, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex6, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex6_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex7, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex7_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__d, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__e_p2, "Life insurance contracts as property, outside share awards."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__f, "Says what is transferred for services. The award is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__h, "Names restrictions that lapse and those that never do. The values are facts, stated without regard to a restriction that lapses."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__i, "Names restrictions that lapse and those that never do. The values are facts, stated without regard to a restriction that lapses."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_1, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex1, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex1_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex3, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4_p2, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4_p3, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__k, "Says when shares can still be lost or cannot be transferred. The day they vest is a fact here, and in the engine for an incentive option."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__l, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_4__c, "A forgiven debt for the price is income in the year of the forgiveness. Not covered yet; the engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_4__d, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a_1, "Who is related for the sale of an option itself. The sale of an option is not covered yet; the engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a_2, "Who is related for the sale of an option itself. The sale of an option is not covered yet; the engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_1, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_2, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_i, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_ii, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_iii, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_p2, "When an option has a value that is known at grant. Then the grant is the income and the exercise is not. Not covered: it needs an option that trades on a market."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__c, "Reserved: no text."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__d, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__b_1_ii, "The heading of the paragraphs or examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__b_3, "A pointer to the rules on paying with other shares, which `OldShares` covers."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_1, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_1_p2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_1_p3, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_3_i, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_3_ii, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_3_ii_ex1, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_3_ii_ex1_p2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_i_a, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_i_a_p2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_i_b, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_i_c, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_ii, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex1, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex1_p2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex3, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex4, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__c_4_iii_ex4_p2, "An option that the estate or an heir exercises. Not covered here. The engine has no fact for it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__e, "Option terms can stand in the plan. A rule on papers, not on tax."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_421_2__f, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_1__b_3, "The heading of the paragraphs or examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b, "The heading of the paragraphs or examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b_1, "Which earlier options count in a year. The value of those that count is a fact, `earlierGrants`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b_4, "Which earlier options count in a year. The value of those that count is a fact, `earlierGrants`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b_4_p2, "Which earlier options count in a year. The value of those that count is a fact, `earlierGrants`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b_5, "Which earlier options count in a year. The value of those that count is a fact, `earlierGrants`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__b_6, "Which earlier options count in a year. The value of those that count is a fact, `earlierGrants`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d, "The heading of the paragraphs or examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex2, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex2_p2, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex4, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex4_p2, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex5, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex5_p2, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_4__d_ex5_p3, "An example on which options count in a year. The arithmetic is that of Example 3; the sweep runs each amount."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__a, "Terms that an incentive option may have, or that end it. Whether the option is one is a fact, from Form 3921."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__c, "Extra pay at the exercise is ordinary wages (section 61), beside the shares. Form W-2 has it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__d_1, "Terms that an incentive option may have, or that end it. Whether the option is one is a fact, from Form 3921."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__d_2, "Terms that an incentive option may have, or that end it. Whether the option is one is a fact, from Form 3921."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__d_3, "Terms that an incentive option may have, or that end it. Whether the option is one is a fact, from Form 3921."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__e, "The heading of the examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__f_1, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_422_5__f_2, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_423_1__b, "Pointers to other sections."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_423_1__c, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_1, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex1, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex10, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex11, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex11_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex2_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex3, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex3_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex4, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex4_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex5, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex6, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex6_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex7, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex7_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex8, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex8_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex9, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_10_ex9_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_3, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_4_i, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_4_ii, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_4_iii, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5_i, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5_ii, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5_iii, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5_iv, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_5_v, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_6, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_7, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_8, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_9, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__a_9_p2, "A new corporation takes over an option after a merger or a split. The grant date, price and value at grant are facts, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__b_1, "Shares received in a split or a tax-free exchange count as the shares bought. The facts state the lot after it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__b_2, "Shares received in a split or a tax-free exchange count as the shares bought. The facts state the lot after it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__c_2, "Joint ownership is not a disposition until it ends for the other owner. The disposition is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__c_2_p2, "Joint ownership is not a disposition until it ends for the other owner. The disposition is a fact here."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__c_4, "The heading of the examples below it."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__d, "Whose shares count for the 10 percent rule. The answer is a fact, `ownsOverTenPercent`."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_1, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_2, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_3, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_i, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_ii, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_iii, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_iii_p2, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_iv, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_v, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_vi, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_vii, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_4_viii, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_5, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_6, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_7, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_7_ex1, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_7_ex2, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__e_7_ex3, "When a changed option is a new grant. The grant date and the value at grant (for a purchase plan the highest of the values) are facts, stated after the change."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__f, "Which corporations are related. The job is a fact here, stated with this rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__g_1, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__g_2, "An effective date or an old transition rule. It changes nothing for 2025."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_424_1__g_3, "An effective date or an old transition rule. It changes nothing for 2025.")
      ]
    )
  }
}
