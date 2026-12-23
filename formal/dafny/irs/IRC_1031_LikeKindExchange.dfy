/*
 * IRC § 1031, exchanges of real property for real property of like kind (Form 8824 Parts I to III, 2025).
 *
 * The facts are the deal: what the taxpayer gave and received, the days, and what a related party did.
 * The module decides whether the section applies, tests each property received against the time limits,
 * and figures the gain of the exchange, the part taxed this year, the part put off, and the basis of the
 * property received. When the section does not apply, the whole gain or loss is taxed.
 *
 * Statute: § 1031, and where the gain on depreciated property meets it, §§ 1245(a)(1), 1245(b)(4) and
 * 1250(d)(4). Regulations: 26 CFR §§ 1.1031(a)-1 to 1.1031(k)-1, 1.1245-1, 1.1245-4, 1.1245-5, 1.1250-3.
 *
 * Not covered:
 *   - Two groups of like-kind property in one exchange: land in the United States and land abroad, each given
 *     for its own kind (26 CFR § 1.1031(j)-1(b)(2)). Several properties of one group are covered.
 *   - Property given up with both § 1245 parts and § 1250 recapture, or with § 1250 recapture and land. The
 *     taxpayer then chooses which property the money paid for (26 CFR § 1.1250-3(d)(6)(ii)(d)). The engine
 *     reports the first case as a gap. In the second it uses line 21 as if all of it were § 1250 property.
 *   - Property given up with §§ 1252, 1254 or 1255 recapture. The engine reports a gap.
 *   - The installment method (§ 453(f)(6)), and money that arrives in the next year (26 CFR
 *     § 1.1031(k)-1(j)(2)). The engine reports a gap when the installment method is stated.
 *   - A property used partly as a home and partly for business (two worksheets). The engine reports a gap.
 *   - The number and value of properties identified (26 CFR § 1.1031(k)-1(c)(4)). The engine does not ask.
 *   - The depreciation that the property received carries on (§ 1250(d)(4)(E), 26 CFR § 1.1245-2(c)(4)). No
 *     line of 2025 shows it. A later sale needs it.
 *   - What the titleholder of a parking arrangement must do (Rev. Proc. 2000-37). The module takes as a fact
 *     that the arrangement qualifies, and tests its 180 days. The engine does not ask, and lets each property
 *     received before the transfer pass.
 *   - Whether a loss is allowed, once it is recognized: § 267(a)(1) denies the loss of a sale to a related
 *     person, and § 165(c) the loss on a home.
 *   - Form 8824 Part IV (§ 1043).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1031_LikeKindExchange {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  const IDENTIFICATION_DAYS_a3A := StatuteNumber(45, "the day which is 45 days after the date on which the taxpayer transfers", IrsSourceIds.USC_s1031__a_3)
  const RECEIPT_DAYS_a3Bi := StatuteNumber(180, "the day which is 180 days after the date on which the taxpayer transfers", IrsSourceIds.USC_s1031__a_3)

  // Rev. Proc. 2000-37, section 4.02(6), as Publication 544 prints it: a property held by a titleholder.
  const PARKING_DAYS := StatuteNumber(180, "not be longer than 180 days", IrsSourceIds.CORPUS_irs_pub_544_2025__like_kind_exchanges_using_qualified__b05)

  // ---------------------------------------------------------------------------
  // Conflicts between the official texts
  // ---------------------------------------------------------------------------

  // § 1031(b) caps the gain at the money and other property. § 1245(b)(4)(B) and § 1250(d)(4)(C) go above it.
  datatype RecaptureReading = RecaptureCanExceedBoot | BootIsTheLimit

  const ACTIVE_RECAPTURE_RULE: RuleChoice<RecaptureReading> := RuleChoice(
    "1031-RECAPTURE-BOOT-CAP",
    RecaptureCanExceedBoot,
    BootIsTheLimit,
    IrsSourceIds.USC_s1245__b_4 + ";" + IrsSourceIds.USC_s1245__d + ";" + IrsSourceIds.USC_s1250__d_4_A + ";" + IrsSourceIds.USC_s1250__h,
    IrsSourceIds.USC_s1031__b,
    "Section 1031(b) limits the gain to the money and other property received. Sections 1245(b)(4) and 1250(d)(4) set their own, higher limits, and sections 1245(d) and 1250(h) say that they apply notwithstanding any other provision of the subtitle. 26 CFR 1.1245-5(a)(2) recognizes $2,500 with no money received."
  )

  // § 1031 does not say what a broker's commission does.
  datatype ExpenseReading = ExpensesReduceBootFirst | ExpensesReduceOnlyTheGain

  const ACTIVE_EXPENSE_RULE: RuleChoice<ExpenseReading> := RuleChoice(
    "1031-EXCHANGE-EXPENSES-OFFSET",
    ExpensesReduceBootFirst,
    ExpensesReduceOnlyTheGain,
    IrsSourceIds.CORPUS_irs_pub_544_2025__like_kind_exchanges__b05 + ";" + IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_15_and_15a__b01,
    IrsSourceIds.USC_s1031__b,
    "The statute limits the gain to the sum of the money received and does not name expenses. Pub. 544 takes the expenses off the money first, and line 18 adds the rest to basis. Read literally, the statute counts the money in full. The realized gain is the same."
  )

  // § 1031(b) and (d) count each liability taken over as money received. The regulation nets the two sides.
  datatype LiabilityReading = NetOfWhatTheTaxpayerGives | EachLiabilityIsMoney

  const ACTIVE_LIABILITY_RULE: RuleChoice<LiabilityReading> := RuleChoice(
    "1031-LIABILITY-NETTING",
    NetOfWhatTheTaxpayerGives,
    EachLiabilityIsMoney,
    IrsSourceIds.CFR_s1_1031_b__1__c + ";" + IrsSourceIds.CFR_s1_1031_d__2__ex2_p3,
    IrsSourceIds.USC_s1031__d_p2,
    "The last sentence of section 1031(d) counts a liability that the other party assumes as money received, with no offset. The regulation offsets it by the liabilities the taxpayer assumes, and by the cash and other property the taxpayer gives. Money received is not offset."
  )

  // Several properties of one kind: 26 CFR § 1.1031(j)-1 compares the values of the group.
  datatype SeveralPropertiesReading = GroupDeficiency | AllMoneyReceived

  const ACTIVE_SEVERAL_PROPERTIES_RULE: RuleChoice<SeveralPropertiesReading> := RuleChoice(
    "1031-SEVERAL-PROPERTIES-NETTING",
    GroupDeficiency,
    AllMoneyReceived,
    IrsSourceIds.CFR_s1_1031_j__1__b_2_iii + ";" + IrsSourceIds.CFR_s1_1031_j__1__b_3_i,
    IrsSourceIds.USC_s1031__b,
    "With more than one property on a side, the regulation limits the gain to the amount by which the like-kind property given is worth more than the like-kind property received. Money and other property given then offset money and other property received. The statute limits it to all the money and other property received."
  )

  // A former home: the gain left after the § 121 exclusion.
  datatype ExclusionReading = ExclusionComesOffGainAndBoot | ExclusionComesOffBootOnly

  const ACTIVE_EXCLUSION_RULE: RuleChoice<ExclusionReading> := RuleChoice(
    "1031-HOME-EXCLUSION-GAIN-LEFT",
    ExclusionComesOffGainAndBoot,
    ExclusionComesOffBootOnly,
    IrsSourceIds.USC_s121__a + ";" + IrsSourceIds.USC_s1031__b,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__property_used_as_home__b01,
    "Section 121(a) takes the excluded gain out of gross income, so only the rest of the gain can be recognized under section 1031(b). Rev. Proc. 2005-14, section 4.02(1), applies section 121 to the realized gain first. The instructions take the exclusion off line 15 but compare the result with line 19 in full. They differ when the money received is more than the realized gain."
  )

  // § 1245 parts of the property given up: their own gain and their own share of what was received.
  datatype PartsReading = PartsOnTheirOwn | WholeProperty

  const ACTIVE_PARTS_RULE: RuleChoice<PartsReading> := RuleChoice(
    "1031-1245-PARTS-OWN-LIMIT",
    PartsOnTheirOwn,
    WholeProperty,
    IrsSourceIds.USC_s1245__a_1 + ";" + IrsSourceIds.CFR_s1_1245_4__d_4_ii,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__line_21__b01,
    "Section 1245(a)(1) compares the adjustments with the gain on the section 1245 property, and 26 CFR 1.1245-1(a)(1) and (a)(5) figure it for that property alone. 26 CFR 1.1245-4(d)(4) treats section 1245 property received as paid for the section 1245 property given up first. Line 21 uses the gain of the whole exchange and all the other property received."
  )

  // § 1245 property given for § 1245 property and other property: the basis of each.
  datatype PartsBasisReading = OtherPropertyTakesItsValue | EachTakesItsShare

  const ACTIVE_PARTS_BASIS_RULE: RuleChoice<PartsBasisReading> := RuleChoice(
    "1031-1245-BASIS-RESIDUE",
    OtherPropertyTakesItsValue,
    EachTakesItsShare,
    IrsSourceIds.CFR_s1_1245_5__a,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_25a_25b_and_25c__b01,
    "26 CFR 1.1245-5(a)(2) gives the property received that is not section 1245 property a basis of its fair market value, and the residue to the section 1245 property. The Form 8824 instructions share the basis by fair market value. The regulation's example gives section 1245 property alone. When other property was given up too, no text says how the residue is found, and the module shares by value."
  )

  // § 1031(f)(2) lists what does not count "for purposes of paragraph (1)(C)". The form uses the list for (f)(4) too.
  datatype StructuredExceptionReading = OnlyNoTaxAvoidance | AnyLine11Box

  const ACTIVE_STRUCTURED_EXCEPTION_RULE: RuleChoice<StructuredExceptionReading> := RuleChoice(
    "1031-F4-EXCEPTIONS",
    OnlyNoTaxAvoidance,
    AnyLine11Box,
    IrsSourceIds.USC_s1031__f_2 + ";" + IrsSourceIds.USC_s1031__f_4,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__line_7__b03,
    "Paragraph (2) takes a death or an involuntary conversion out of paragraph (1)(C) only. Paragraph (4) asks whether the exchange was structured to avoid the subsection, so a showing that tax avoidance was not a principal purpose answers it, and a death does not. The instructions for line 7 let each exception of line 11 save an exchange into which a related person sold property."
  )

  // § 1250 recapture that was put off: the basis of the building received.
  datatype BasisSplitReading = PutOffRecaptureLowersTheBuilding | ByFairMarketValue

  const ACTIVE_BASIS_SPLIT_RULE: RuleChoice<BasisSplitReading> := RuleChoice(
    "1031-1250-BASIS-SPLIT",
    PutOffRecaptureLowersTheBuilding,
    ByFairMarketValue,
    IrsSourceIds.USC_s1250__d_4_D + ";" + IrsSourceIds.CFR_s1_1250_3__d_4 + ";" + IrsSourceIds.CFR_s1_1250_3__d_2_iii,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_25a_25b_and_25c__b03,
    "When section 1250(d)(4) puts off recapture, the regulation counts the section 1250 property received at its value less the recapture put off, and then shares the basis. The Form 8824 instructions share it by fair market value, also in the example of Finley, who puts off $5,000."
  )

  // A related person sells within 2 years, and part of the gain was excluded under § 121.
  datatype TriggeredGainReading = OnlyTheGainPutOff | AllOfLine24

  const ACTIVE_TRIGGERED_GAIN_RULE: RuleChoice<TriggeredGainReading> := RuleChoice(
    "1031-F1-EXCLUDED-GAIN",
    OnlyTheGainPutOff,
    AllOfLine24,
    IrsSourceIds.USC_s1031__f_1 + ";" + IrsSourceIds.USC_s121__a,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__line_7__b02,
    "Section 1031(f)(1) ends the nonrecognition under section 1031 only. A gain that section 121 excluded stays excluded. The instructions report line 24, and line 24 still holds the excluded gain, because line 19 is not reduced by it."
  )

  function Conflict<T>(rule: RuleChoice<T>, kind: string, chosen: string, rejected: string, scope: string): RuleConflictRecord {
    RuleConflictRecord(rule.id, "IRC_1031_LikeKindExchange", kind, chosen, rejected, rule.chosenSource, rule.rejectedSource, scope, rule.reason)
  }

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      Conflict(ACTIVE_RECAPTURE_RULE, "choice",
        "Recapture up to the limits of §§ 1245(b)(4) and 1250(d)(4)", "Never more than the money and other property",
        "Depreciated § 1245 real property exchanged for other real property with little or no money"),
      Conflict(ACTIVE_EXPENSE_RULE, "partial_conflict",
        "Expenses reduce the money first, the rest goes to basis", "The money counts in full, all expenses go to basis",
        "The taxpayer pays exchange expenses and receives money or other property"),
      Conflict(ACTIVE_LIABILITY_RULE, "partial_conflict",
        "Liabilities net of what the taxpayer gives", "Each liability the other party assumes is money received",
        "The other party assumes a liability, and the taxpayer assumes one or gives cash or other property"),
      Conflict(ACTIVE_SEVERAL_PROPERTIES_RULE, "partial_conflict",
        "The shortfall in like-kind value", "All money and other property received",
        "More than one property on a side, and money or other property in both directions"),
      Conflict(ACTIVE_EXCLUSION_RULE, "partial_conflict",
        "The gain left after the exclusion, and the money above the exclusion", "The money above the exclusion, and all of line 19",
        "A former home, with money received above the realized gain"),
      Conflict(ACTIVE_PARTS_RULE, "partial_conflict",
        "The § 1245 parts by themselves", "The whole exchange",
        "§ 1245 parts and other property given up, and § 1245 property received, or parts worth less than their depreciation"),
      Conflict(ACTIVE_PARTS_BASIS_RULE, "partial_conflict",
        "Other property takes its value, § 1245 property the residue", "By fair market value",
        "§ 1245 property alone given up, for § 1245 property and other real property"),
      Conflict(ACTIVE_STRUCTURED_EXCEPTION_RULE, "partial_conflict",
        "Only a showing of no tax avoidance", "Each exception of line 11",
        "A related person sold property into the exchange, and line 11a or 11b is checked"),
      Conflict(ACTIVE_BASIS_SPLIT_RULE, "partial_conflict",
        "The building's value less the recapture put off", "Fair market value",
        "§ 1250 recapture that is put off, and other like-kind property received with the building"),
      Conflict(ACTIVE_TRIGGERED_GAIN_RULE, "partial_conflict",
        "Line 24 less the excluded gain", "All of line 24",
        "A former home exchanged with a related person, who sells within 2 years")
    ]
  }

  // ---------------------------------------------------------------------------
  // Facts and return
  // ---------------------------------------------------------------------------

  datatype PropertyUse = BusinessOrRental | Investment | HeldForSale | PersonalResidence

  // Days are counted from the day the taxpayer transferred the property given up (day 0), the first one if
  // there are several: 26 CFR § 1.1031(k)-1(b)(2)(iii). A day before it is negative.
  datatype Identification = NotIdentified | IdentifiedOnDay(day: int)

  datatype ReplacementProperty = ReplacementProperty(
    fairMarketValue: Dollars,
    isRealProperty: bool,
    use: PropertyUse,
    inUnitedStates: bool,
    identification: Identification,
    dayReceived: int,
    // Received before the transfer: held by a titleholder under Rev. Proc. 2000-37, as changed by 2004-51.
    // The day received is then the day that the titleholder took it.
    parked: bool,
    // Parts of the fair market value, for lines 21 and 25a to 25c. Land is in none of them.
    section1250Value: Dollars,
    section1245Value: Dollars,
    section1252To1255Value: Dollars,
    intangibleValue: Dollars
  )

  // What an earlier depreciation deduction does to the property given up.
  datatype Recapture =
    | NoRecapture
    // Depreciation on the § 1245 parts, their adjusted basis and value, and the value of the rest.
    | Section1245Parts(adjustments: Dollars, adjustedBasis: Dollars, fairMarketValue: Dollars, valueOfTheRest: Dollars)
    // All of it is § 1250 property: the ordinary income under § 1250(a) if it were sold (Form 4797 line 26g).
    | AllSection1250(ordinaryIncomeIfSold: Dollars)

  // § 1031(f)(2)(A), (B) and (C): Form 8824 line 11.
  datatype DispositionException = NoException | AfterADeath | InvoluntaryConversion | NoTaxAvoidance

  // The dispositions are those in 2025 and before the end of the 2 years (Form 8824 lines 9 and 10).
  datatype OtherParty =
    | Unrelated
    | Related(
        relatedPersonDisposed: bool,
        taxpayerDisposed: bool,
        soldReplacementIntoExchange: bool,
        exception: DispositionException
      )

  datatype Facts = Facts(
    yearOfTransfer: int,
    // The property given up. With several, the totals.
    severalGivenUp: bool,
    givenUpIsRealProperty: bool,
    givenUpUse: PropertyUse,
    givenUpHeldMoreThanOneYear: bool,
    givenUpInUnitedStates: bool,
    adjustedBasis: Dollars,
    recapture: Recapture,
    // The due date of the return for the year of the transfer, with an extension if there is one.
    dayReturnIsDue: int,
    received: seq<ReplacementProperty>,
    // The rest of the deal.
    cashReceived: Dollars,
    otherPropertyReceived: Dollars,
    liabilitiesOtherPartyAssumed: Dollars,
    liabilitiesTaxpayerAssumed: Dollars,
    cashPaid: Dollars,
    otherPropertyGivenValue: Dollars,
    otherPropertyGivenBasis: Dollars,
    otherPropertyGivenUse: PropertyUse,
    otherPropertyGivenHeldMoreThanOneYear: bool,
    exchangeExpenses: Dollars,
    // § 121, figured by IRC_121_HomeSaleExclusion. It leaves out the gain from depreciation (§ 121(d)(6)).
    homeGainExcluded: Dollars,
    otherParty: OtherParty
  )

  datatype PartIII =
    | NotCompleted
    | Completed(
        line12: Dollars, line13: Dollars, line14: Dollars,
        line15: Dollars, line16: Dollars, line17: Dollars, line18: Dollars, line19: Dollars,
        line20: Dollars, line21: Dollars, line22: Dollars, line23: Dollars, line24: Dollars,
        line25: Dollars, line25a: Dollars, line25b: Dollars, line25c: Dollars
      )

  predicate ValidProperty(p: ReplacementProperty) {
    p.fairMarketValue >= 0
    && p.section1250Value >= 0 && p.section1245Value >= 0 && p.section1252To1255Value >= 0 && p.intangibleValue >= 0
    && p.section1250Value + p.section1245Value + p.section1252To1255Value + p.intangibleValue <= p.fairMarketValue
  }

  predicate ValidRecapture(r: Recapture) {
    match r
    case NoRecapture => true
    case Section1245Parts(adjustments, basis, value, rest) =>
      adjustments >= 0 && basis >= 0 && value >= 0 && rest >= 0 && value + rest > 0
    case AllSection1250(income) => income >= 0
  }

  predicate ValidFacts(f: Facts) {
    f.adjustedBasis >= 0
    && ValidRecapture(f.recapture)
    && (forall i :: 0 <= i < |f.received| ==> ValidProperty(f.received[i]))
    && f.cashReceived >= 0 && f.otherPropertyReceived >= 0
    && f.liabilitiesOtherPartyAssumed >= 0 && f.liabilitiesTaxpayerAssumed >= 0
    && f.cashPaid >= 0 && f.otherPropertyGivenValue >= 0 && f.otherPropertyGivenBasis >= 0
    && f.exchangeExpenses >= 0
    // § 121(a) excludes gain, so it cannot exclude more than the gain.
    && 0 <= f.homeGainExcluded <= Pos(RealizedGain(f))
  }

  // ---------------------------------------------------------------------------
  // § 1031(a), (f)(4) and (h): does the section apply, and to which property received
  // ---------------------------------------------------------------------------

  predicate ForBusinessOrInvestment(use: PropertyUse) { use == BusinessOrRental || use == Investment }

  // (a)(1): real property held for productive use in a trade or business or for investment.
  // (a)(2): not property held primarily for sale. A home alone is not such property.
  predicate Clause_1031_a_1_and_2_GivenUpQualifies(f: Facts) {
    f.givenUpIsRealProperty && ForBusinessOrInvestment(f.givenUpUse)
  }

  // (a)(3)(A): identified on or before day 45. 26 CFR § 1.1031(k)-1(c)(1): property received before the
  // end of that period "will in all events be treated as identified".
  predicate Clause_1031_a_3_A_Identified(p: ReplacementProperty) {
    p.dayReceived <= IDENTIFICATION_DAYS_a3A.value
    || (p.identification.IdentifiedOnDay? && p.identification.day <= IDENTIFICATION_DAYS_a3A.value)
  }

  // (a)(3)(B): received on or before the earlier of day 180 and the due date of the return.
  predicate Clause_1031_a_3_B_ReceivedInTime(f: Facts, p: ReplacementProperty) {
    p.dayReceived <= Min(RECEIPT_DAYS_a3Bi.value, f.dayReturnIsDue)
  }

  // 26 CFR § 1.1031(k)-1(a): the taxpayer transfers property "and subsequently receives" the replacement.
  // Pub. 544: the rules "do not generally apply" when the new property comes first, except through a
  // titleholder, who may hold it for 180 days at most. A trade on one day is an exchange.
  predicate Clause_1031_k_1_a_ReceivedInTheExchange(p: ReplacementProperty) {
    p.dayReceived >= 0 || (p.parked && -p.dayReceived <= PARKING_DAYS.value)
  }

  // (h): real property in the United States and real property outside it are not of a like kind.
  predicate Clause_1031_h_SameSideOfTheBorder(f: Facts, p: ReplacementProperty) {
    f.givenUpInUnitedStates == p.inUnitedStates
  }

  // (a)(3) is applied "separately to each replacement property": 26 CFR § 1.1031(k)-1(d)(1).
  predicate Clause_1031_a_LikeKind(f: Facts, p: ReplacementProperty) {
    p.isRealProperty
    && ForBusinessOrInvestment(p.use)
    && Clause_1031_h_SameSideOfTheBorder(f, p)
    && Clause_1031_k_1_a_ReceivedInTheExchange(p)
    && Clause_1031_a_3_A_Identified(p)
    && Clause_1031_a_3_B_ReceivedInTime(f, p)
  }

  function LikeKindOf(f: Facts, ps: seq<ReplacementProperty>): seq<ReplacementProperty> {
    if |ps| == 0 then []
    else (if Clause_1031_a_LikeKind(f, ps[0]) then [ps[0]] else []) + LikeKindOf(f, ps[1..])
  }

  // Not like-kind property: "other property" under § 1031(b).
  function OtherValueOf(f: Facts, ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0
    else (if Clause_1031_a_LikeKind(f, ps[0]) then 0 else ps[0].fairMarketValue) + OtherValueOf(f, ps[1..])
  }

  function ValueOf(ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0 else ps[0].fairMarketValue + ValueOf(ps[1..])
  }

  // (f)(4): the section does not apply to an exchange structured to avoid subsection (f). The engine asks
  // whether the related person sold the replacement property into the exchange, and for a line 11 exception.
  predicate Clause_1031_f_4_NotStructured(exception: DispositionException) {
    match ACTIVE_STRUCTURED_EXCEPTION_RULE.chosen
    case OnlyNoTaxAvoidance => exception == NoTaxAvoidance
    case AnyLine11Box => exception != NoException
  }

  predicate Clause_1031_f_4_StructuredToAvoid(f: Facts) {
    f.otherParty.Related? && f.otherParty.soldReplacementIntoExchange && !Clause_1031_f_4_NotStructured(f.otherParty.exception)
  }

  predicate Clause_1031_a_SectionApplies(f: Facts) {
    Clause_1031_a_1_and_2_GivenUpQualifies(f)
    && |LikeKindOf(f, f.received)| > 0
    && !Clause_1031_f_4_StructuredToAvoid(f)
  }

  // ---------------------------------------------------------------------------
  // The deal: what was received, what was given, and the gain realized
  // ---------------------------------------------------------------------------

  // Money, liabilities that count as money (§ 1031(d), last sentence), and other property.
  function MoneyAndOtherProperty(f: Facts): Dollars {
    f.cashReceived + f.otherPropertyReceived + OtherValueOf(f, f.received)
  }

  function AddedByTaxpayer(f: Facts): Dollars {
    f.liabilitiesTaxpayerAssumed + f.cashPaid + f.otherPropertyGivenValue
  }

  // What was received for the property given up, less what the taxpayer added and the expenses.
  function AmountRealized(f: Facts): Dollars {
    f.cashReceived + f.otherPropertyReceived + ValueOf(f.received) + f.liabilitiesOtherPartyAssumed
    - AddedByTaxpayer(f) - f.exchangeExpenses
  }

  function RealizedGain(f: Facts): Dollars { AmountRealized(f) - f.adjustedBasis }

  // 26 CFR § 1.1031(j)-1(a)(1): more than one property given up or received within the exchange group.
  predicate SeveralProperties(f: Facts) {
    f.severalGivenUp || |LikeKindOf(f, f.received)| > 1
  }

  predicate NetsBothDirections(f: Facts) {
    SeveralProperties(f) && ACTIVE_SEVERAL_PROPERTIES_RULE.chosen == GroupDeficiency
  }

  // ---------------------------------------------------------------------------
  // Form 8824 lines 12 to 19
  // ---------------------------------------------------------------------------

  // 26 CFR § 1.1031(d)-1(e): other property given up is sold for its fair market value.
  function Clause_1031_d_1_e_OtherPropertyGivenGain(f: Facts): Dollars {
    f.otherPropertyGivenValue - f.otherPropertyGivenBasis
  }

  // § 1031(b): "the sum of such money and the fair market value of such other property", before expenses.
  function Clause_1031_b_Boot(f: Facts): Dollars {
    if NetsBothDirections(f) then
      Pos(MoneyAndOtherProperty(f) + f.liabilitiesOtherPartyAssumed - AddedByTaxpayer(f))
    else
      MoneyAndOtherProperty(f) + Clause_1031_d_LiabilitiesAsMoney(f)
  }

  // § 1031(d), last sentence, with 26 CFR §§ 1.1031(b)-1(c) and 1.1031(d)-2.
  function Clause_1031_d_LiabilitiesAsMoney(f: Facts): Dollars {
    match ACTIVE_LIABILITY_RULE.chosen
    case NetOfWhatTheTaxpayerGives => Pos(f.liabilitiesOtherPartyAssumed - AddedByTaxpayer(f))
    case EachLiabilityIsMoney => f.liabilitiesOtherPartyAssumed
  }

  // What the taxpayer added that did not offset anything on line 15: the additional consideration of
  // 26 CFR § 1.1031(d)-1(a).
  function Clause_1031_d_1_a_AdditionalConsideration(f: Facts): Dollars {
    Clause_1031_b_Boot(f) + AddedByTaxpayer(f) - MoneyAndOtherProperty(f) - f.liabilitiesOtherPartyAssumed
  }

  function ExpensesOnLine15(f: Facts): Dollars {
    match ACTIVE_EXPENSE_RULE.chosen
    case ExpensesReduceBootFirst => Min(Clause_1031_b_Boot(f), f.exchangeExpenses)
    case ExpensesReduceOnlyTheGain => 0
  }

  function Line15(f: Facts): Dollars { Clause_1031_b_Boot(f) - ExpensesOnLine15(f) }

  function Line16(f: Facts): Dollars { ValueOf(LikeKindOf(f, f.received)) }

  function Line18(f: Facts): Dollars {
    f.adjustedBasis + Clause_1031_d_1_a_AdditionalConsideration(f) + f.exchangeExpenses - ExpensesOnLine15(f)
  }

  function Line19(f: Facts): Dollars { Line15(f) + Line16(f) - Line18(f) }

  // ---------------------------------------------------------------------------
  // Form 8824 lines 20 to 25: the gain recognized, the gain put off, the basis
  // ---------------------------------------------------------------------------

  // § 1031(b): the gain is recognized, "but in an amount not in excess of" the boot. (c): no loss is.
  function Clause_1031_b_c_GainRecognized(f: Facts): Dollars {
    match ACTIVE_EXCLUSION_RULE.chosen
    case ExclusionComesOffGainAndBoot => Pos(Min(Line15(f), Line19(f)) - f.homeGainExcluded)
    case ExclusionComesOffBootOnly => Pos(Min(Line15(f) - f.homeGainExcluded, Line19(f)))
  }

  function Received1245(ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0 else ps[0].section1245Value + Received1245(ps[1..])
  }

  function Received1250(ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0 else ps[0].section1250Value + Received1250(ps[1..])
  }

  function Received1252To1255(ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0 else ps[0].section1252To1255Value + Received1252To1255(ps[1..])
  }

  function ReceivedIntangible(ps: seq<ReplacementProperty>): Dollars {
    if |ps| == 0 then 0 else ps[0].intangibleValue + ReceivedIntangible(ps[1..])
  }

  // 26 CFR §§ 1.1245-1(a)(5) and 1.1245-4(d)(4)(i): the amount realized is shared by fair market value.
  function Clause_1245_4_d_4_i_AmountRealizedOnParts(f: Facts, parts: Recapture): Dollars
    requires parts.Section1245Parts? && ValidRecapture(parts)
  {
    RoundRatio(Pos(AmountRealized(f)) * parts.fairMarketValue, parts.fairMarketValue + parts.valueOfTheRest)
  }

  // § 1245(a)(1): the lower of the recomputed basis or the amount realized, less the adjusted basis.
  function Clause_1245_a_1_OrdinaryIncomeOfASale(f: Facts, parts: Recapture): Dollars
    requires parts.Section1245Parts? && ValidRecapture(parts)
  {
    match ACTIVE_PARTS_RULE.chosen
    case PartsOnTheirOwn =>
      Min(parts.adjustments, Pos(Clause_1245_4_d_4_i_AmountRealizedOnParts(f, parts) - parts.adjustedBasis))
    case WholeProperty => Min(parts.adjustments, Pos(Line19(f)))
  }

  // § 1245(b)(4): (A) the gain recognized without this section, plus (B) the value of the property acquired
  // that is not § 1245 property and not counted in (A).
  // When other property was given up too, 26 CFR § 1.1245-4(d)(4)(ii) says what the § 1245 parts brought:
  // § 1245 property first, then other property. (A) plus (B) is then what is left after the § 1245 property.
  function Clause_1245_b_4_Limit(f: Facts, parts: Recapture): Dollars
    requires parts.Section1245Parts? && ValidRecapture(parts)
  {
    var likeKind := LikeKindOf(f, f.received);
    if ACTIVE_PARTS_RULE.chosen == PartsOnTheirOwn && parts.valueOfTheRest > 0 then
      Pos(Clause_1245_4_d_4_i_AmountRealizedOnParts(f, parts) - Received1245(likeKind))
    else
      Clause_1031_b_c_GainRecognized(f) + Line16(f) - Received1245(likeKind)
  }

  // § 1250(d)(4)(A): the greater of (i) the gain recognized without this section, or (ii) subparagraph (C):
  // the recapture of a sale less the value of the § 1250 property acquired.
  function Clause_1250_d_4_Limit(f: Facts, incomeIfSold: Dollars): Dollars {
    Max(Clause_1031_b_c_GainRecognized(f), Pos(incomeIfSold - Received1250(LikeKindOf(f, f.received))))
  }

  function RecaptureWithinItsLimit(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    match f.recapture
    case NoRecapture => 0
    case Section1245Parts(_, _, _, _) =>
      Min(Clause_1245_a_1_OrdinaryIncomeOfASale(f, f.recapture), Clause_1245_b_4_Limit(f, f.recapture))
    case AllSection1250(income) => Min(income, Clause_1250_d_4_Limit(f, income))
  }

  function Line21(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    match ACTIVE_RECAPTURE_RULE.chosen
    case RecaptureCanExceedBoot => RecaptureWithinItsLimit(f)
    case BootIsTheLimit => Min(RecaptureWithinItsLimit(f), Clause_1031_b_c_GainRecognized(f))
  }

  function Line22(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  { Pos(Clause_1031_b_c_GainRecognized(f) - Line21(f)) }

  function Line23(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  { Line21(f) + Line22(f) }

  function Line24(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  { Line19(f) - Line23(f) }

  // § 1031(d): the basis given up, less money, plus gain recognized. Other property received takes its value
  // first. Rev. Proc. 2005-14, section 4.03, counts a gain excluded under § 121 as recognized here.
  function Clause_1031_d_Basis(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  { Line18(f) + Line23(f) - Line15(f) + f.homeGainExcluded }

  // The recapture that § 1250(d)(4) puts off.
  function PutOffRecapture(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  { if f.recapture.AllSection1250? then f.recapture.ordinaryIncomeIfSold - Line21(f) else 0 }

  // The value that a building counts for when the basis is shared: § 1250(d)(4)(D), 26 CFR § 1.1250-3(d)(2)(iii), (d)(4).
  function Clause_1250_d_4_D_ReducedValue(section1250Value: Dollars, putOff: Dollars): Dollars {
    match ACTIVE_BASIS_SPLIT_RULE.chosen
    case PutOffRecaptureLowersTheBuilding => Pos(section1250Value - putOff)
    case ByFairMarketValue => section1250Value
  }

  function Share(basis: Dollars, value: Dollars, total: Dollars): Dollars {
    if total <= 0 then 0 else RoundRatio(basis * value, total)
  }

  // Line 25a. A building that is the only property received takes all the basis.
  function Clause_1031_d_BasisOfSection1250(basis: Dollars, section1250Value: Dollars, putOff: Dollars, allValue: Dollars): Dollars {
    if section1250Value == allValue then (if allValue > 0 then basis else 0)
    else
      var reduced := Clause_1250_d_4_D_ReducedValue(section1250Value, putOff);
      Share(basis, reduced, allValue - section1250Value + reduced)
  }

  // Lines 25b and 25c.
  function Clause_1031_d_BasisOfOtherPart(basis: Dollars, partValue: Dollars, section1250Value: Dollars, putOff: Dollars, allValue: Dollars): Dollars {
    Share(basis, partValue, allValue - section1250Value + Clause_1250_d_4_D_ReducedValue(section1250Value, putOff))
  }

  // 26 CFR § 1.1245-5(a)(2): § 1245 property alone was given up, for § 1245 property and other property.
  predicate OtherPropertyTakesItsValueFirst(f: Facts) {
    ACTIVE_PARTS_BASIS_RULE.chosen == OtherPropertyTakesItsValue
    && f.recapture.Section1245Parts? && f.recapture.valueOfTheRest == 0
    && Received1245(LikeKindOf(f, f.received)) > 0
  }

  // The basis of all the like-kind property that is not § 1245 property. It cannot take more than there is.
  function Clause_1245_5_a_BasisOfOtherProperty(basis: Dollars, otherValue: Dollars): Dollars {
    Min(Pos(basis), otherValue)
  }

  datatype BasisOfParts = BasisOfParts(line25a: Dollars, line25b: Dollars, line25c: Dollars)

  function BasisByPart(f: Facts): BasisOfParts
    requires ValidRecapture(f.recapture)
  {
    var likeKind := LikeKindOf(f, f.received);
    var basis := Clause_1031_d_Basis(f);
    var building := Received1250(likeKind);
    if OtherPropertyTakesItsValueFirst(f) then
      var otherValue := Line16(f) - Received1245(likeKind);
      var other := Clause_1245_5_a_BasisOfOtherProperty(basis, otherValue);
      BasisOfParts(
        Share(other, building, otherValue),
        basis - other + Share(other, Received1252To1255(likeKind), otherValue),
        Share(other, ReceivedIntangible(likeKind), otherValue))
    else
      var putOff := PutOffRecapture(f);
      BasisOfParts(
        Clause_1031_d_BasisOfSection1250(basis, building, putOff, Line16(f)),
        Clause_1031_d_BasisOfOtherPart(basis, Received1245(likeKind) + Received1252To1255(likeKind), building, putOff, Line16(f)),
        Clause_1031_d_BasisOfOtherPart(basis, ReceivedIntangible(likeKind), building, putOff, Line16(f)))
  }

  // ---------------------------------------------------------------------------
  // § 1031(f): a related person, and the gain of this year
  // ---------------------------------------------------------------------------

  // (f)(2): dispositions that do not count.
  predicate Clause_1031_f_2_DoesNotCount(exception: DispositionException) {
    exception != NoException
  }

  // (f)(1)(C): the related person disposes of the property, or the taxpayer does, before the date 2 years
  // after the last transfer. The engine takes both answers for 2025, with the 2 years and § 1031(g) in them.
  predicate Clause_1031_f_1_Triggered(f: Facts) {
    f.otherParty.Related?
    && (f.otherParty.relatedPersonDisposed || f.otherParty.taxpayerDisposed)
    && !Clause_1031_f_2_DoesNotCount(f.otherParty.exception)
  }

  // (f)(1): "there shall be no nonrecognition of gain or loss under this section".
  function Clause_1031_f_1_GainNoLongerPutOff(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    match ACTIVE_TRIGGERED_GAIN_RULE.chosen
    case OnlyTheGainPutOff => Line24(f) - f.homeGainExcluded
    case AllOfLine24 => Line24(f)
  }

  // The gain or loss of the exchange that 2025 takes into account. (f)(1): the gain that a disposition
  // brings back is taken into account "as of the date on which the disposition ... occurs".
  // An exchange outside § 1031 is a sale: all the gain or loss is recognized in the year of the transfer.
  function Clause_1031_GainOfTheYear(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    var thisYear := f.yearOfTransfer == TAX_YEAR;
    if f.yearOfTransfer > TAX_YEAR then 0
    else if !Clause_1031_a_SectionApplies(f) then (if thisYear then RealizedGain(f) - f.homeGainExcluded else 0)
    else
      (if thisYear then Line23(f) else 0)
      + (if Clause_1031_f_1_Triggered(f) then Clause_1031_f_1_GainNoLongerPutOff(f) else 0)
  }

  // The ordinary income of a sale: § 1245(a)(1) and § 1250(a), with no limit from an exchange.
  function OrdinaryIncomeOfASale(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    match f.recapture
    case NoRecapture => 0
    case Section1245Parts(_, _, _, _) => Clause_1245_a_1_OrdinaryIncomeOfASale(f, f.recapture)
    case AllSection1250(income) => income
  }

  // The part of the year's gain that is recapture. §§ 1245(b)(4) and 1250(d)(4) limit it only while gain is
  // not recognized under § 1031, so a sale outside § 1031 has all of it, and so has an exchange that a
  // related person's disposition ends.
  function Clause_1245_1250_RecaptureOfTheYear(f: Facts): Dollars
    requires ValidRecapture(f.recapture)
  {
    var thisYear := f.yearOfTransfer == TAX_YEAR;
    if f.yearOfTransfer > TAX_YEAR then 0
    else if !Clause_1031_a_SectionApplies(f) then (if thisYear then OrdinaryIncomeOfASale(f) else 0)
    else
      (if thisYear then Line21(f) else 0)
      + (if Clause_1031_f_1_Triggered(f) then OrdinaryIncomeOfASale(f) - Line21(f) else 0)
  }

  // The four lines that a gain of an exchange can reach.
  datatype Gains = Gains(
    shortTerm: Dollars,    // Schedule D line 4
    longTerm: Dollars,     // Schedule D line 11
    section1231: Dollars,  // Form 4797 line 5
    ordinary: Dollars      // Form 4797 line 16
  )

  function Add(a: Gains, b: Gains): Gains {
    Gains(a.shortTerm + b.shortTerm, a.longTerm + b.longTerm, a.section1231 + b.section1231, a.ordinary + b.ordinary)
  }

  // §§ 1222(1) to (4) for a capital asset, and § 1231(b)(1) for real property used in a trade or business.
  // Business property held for 1 year or less, and property held for sale, is neither: its gain is ordinary.
  function Clause_1222_1231_KindOfGain(use: PropertyUse, moreThanOneYear: bool, amount: Dollars): Gains {
    match use
    case Investment | PersonalResidence => if moreThanOneYear then Gains(0, amount, 0, 0) else Gains(amount, 0, 0, 0)
    case BusinessOrRental => if moreThanOneYear then Gains(0, 0, amount, 0) else Gains(0, 0, 0, amount)
    case HeldForSale => Gains(0, 0, 0, amount)
  }

  // Part III is completed in the year of the exchange, and in a later year of a disposition that counts.
  predicate Clause_8824_CompletesPartIII(f: Facts) {
    Clause_1031_a_SectionApplies(f)
    && (f.yearOfTransfer == TAX_YEAR || (f.yearOfTransfer < TAX_YEAR && Clause_1031_f_1_Triggered(f)))
  }

  function ExpectedPartIII(f: Facts): PartIII
    requires ValidFacts(f)
  {
    if !Clause_8824_CompletesPartIII(f) then NotCompleted
    else
      var parts := BasisByPart(f);
      Completed(
        f.otherPropertyGivenValue, f.otherPropertyGivenBasis, Clause_1031_d_1_e_OtherPropertyGivenGain(f),
        Line15(f), Line16(f), Line15(f) + Line16(f), Line18(f), Line19(f),
        Clause_1031_b_c_GainRecognized(f), Line21(f), Line22(f), Line23(f), Line24(f),
        Clause_1031_d_Basis(f), parts.line25a, parts.line25b, parts.line25c)
  }

  // ---------------------------------------------------------------------------
  // Checks
  // ---------------------------------------------------------------------------

  function Dollar(clause: string, reason: string, law: Dollars, onReturn: Dollars): seq<ClauseViolation> {
    if law == onReturn then [] else [ClauseViolation("IRC_1031", clause, reason, law, onReturn)]
  }

  // One exchange and its Form 8824.
  function Check_IRC_1031(f: Facts, r: PartIII): seq<ClauseViolation>
    ensures |Check_IRC_1031(f, r)| == 0 ==> ValidFacts(f) && r == ExpectedPartIII(f)
  {
    if !ValidFacts(f) then
      [ClauseViolation("IRC_1031", "facts", "An amount is below 0, the parts are worth more than the property, or the exclusion is more than the gain", 0, 0)]
    else
      var law := ExpectedPartIII(f);
      if law.NotCompleted? != r.NotCompleted? then
        [ClauseViolation("IRC_1031", "8824 Part III", "1: Part III is completed. 0: it is not", if law.NotCompleted? then 0 else 1, if r.NotCompleted? then 0 else 1)]
      else if law.NotCompleted? then []
      else
        Dollar("8824 line 12", "Value of other property given up", law.line12, r.line12)
        + Dollar("8824 line 13", "Basis of other property given up", law.line13, r.line13)
        + Dollar("8824 line 14", "26 CFR 1.1031(d)-1(e): gain or loss on other property given up", law.line14, r.line14)
        + Dollar("8824 line 15", "1031(b): money and other property received", law.line15, r.line15)
        + Dollar("8824 line 16", "Value of the like-kind property received", law.line16, r.line16)
        + Dollar("8824 line 17", "Lines 15 and 16", law.line17, r.line17)
        + Dollar("8824 line 18", "1031(d): basis given up and what was added", law.line18, r.line18)
        + Dollar("8824 line 19", "Realized gain or loss", law.line19, r.line19)
        + Dollar("8824 line 20", "1031(b) and (c): gain recognized up to the money and other property", law.line20, r.line20)
        + Dollar("8824 line 21", "1245(b)(4) and 1250(d)(4): ordinary income", law.line21, r.line21)
        + Dollar("8824 line 22", "The rest of the gain recognized", law.line22, r.line22)
        + Dollar("8824 line 23", "Gain recognized", law.line23, r.line23)
        + Dollar("8824 line 24", "Gain or loss put off", law.line24, r.line24)
        + Dollar("8824 line 25", "1031(d): basis of the like-kind property received", law.line25, r.line25)
        + Dollar("8824 line 25a", "Basis of the section 1250 property received", law.line25a, r.line25a)
        + Dollar("8824 line 25b", "Basis of the section 1245, 1252, 1254 and 1255 property received", law.line25b, r.line25b)
        + Dollar("8824 line 25c", "Basis of the intangible property received", law.line25c, r.line25c)
  }

  // One exchange: its recapture, the rest of its gain, and the other property given up.
  function GainsOfExchange(f: Facts): Gains
    requires ValidFacts(f)
  {
    var recapture := Clause_1245_1250_RecaptureOfTheYear(f);
    var rest := Clause_1031_GainOfTheYear(f) - recapture;
    var other := if f.yearOfTransfer == TAX_YEAR then Clause_1031_d_1_e_OtherPropertyGivenGain(f) else 0;
    Add(Gains(0, 0, 0, recapture),
      Add(Clause_1222_1231_KindOfGain(f.givenUpUse, f.givenUpHeldMoreThanOneYear, rest),
        Clause_1222_1231_KindOfGain(f.otherPropertyGivenUse, f.otherPropertyGivenHeldMoreThanOneYear, other)))
  }

  function GainsOfReturn(exchanges: seq<Facts>): Gains
    requires forall i :: 0 <= i < |exchanges| ==> ValidFacts(exchanges[i])
  {
    if |exchanges| == 0 then Gains(0, 0, 0, 0)
    else Add(GainsOfExchange(exchanges[0]), GainsOfReturn(exchanges[1..]))
  }

  // All the exchanges of a return, line by line. `fromElsewhere` is what the same lines take from another
  // form, or from Part IV of this one.
  function Check_IRC_1031_Return(exchanges: seq<Facts>, fromElsewhere: Gains, onReturn: Gains): seq<ClauseViolation> {
    if !(forall i :: 0 <= i < |exchanges| ==> ValidFacts(exchanges[i])) then
      [ClauseViolation("IRC_1031", "facts", "The facts of an exchange are not valid", 0, 0)]
    else
      var law := Add(GainsOfReturn(exchanges), fromElsewhere);
      Dollar("Schedule D line 4", "1031(b), (c) and (f)(1): short-term capital gain of this year", law.shortTerm, onReturn.shortTerm)
      + Dollar("Schedule D line 11", "1031(b), (c) and (f)(1): long-term capital gain of this year", law.longTerm, onReturn.longTerm)
      + Dollar("Form 4797 line 5", "1031(b), (c) and (f)(1): section 1231 gain of this year", law.section1231, onReturn.section1231)
      + Dollar("Form 4797 line 16", "1245(a)(1), (b)(4) and 1250(d)(4): ordinary income of this year", law.ordinary, onReturn.ordinary)
  }

  // ---------------------------------------------------------------------------
  // What the rules mean
  // ---------------------------------------------------------------------------

  lemma LikeKindAndOtherMakeTheWhole(f: Facts, ps: seq<ReplacementProperty>)
    ensures ValueOf(LikeKindOf(f, ps)) + OtherValueOf(f, ps) == ValueOf(ps)
  {
    if |ps| > 0 {
      LikeKindAndOtherMakeTheWhole(f, ps[1..]);
      var rest := LikeKindOf(f, ps[1..]);
      if Clause_1031_a_LikeKind(f, ps[0]) {
        assert ([ps[0]] + rest)[1..] == rest;
      } else {
        assert [] + rest == rest;
      }
    }
  }

  // Basis is conserved. The basis of all that the taxpayer received, with money at its face, is the basis of
  // what he gave, plus what he added, the expenses, the gain recognized and the gain excluded: § 1031(d).
  lemma Lemma_BasisIsConserved(f: Facts)
    requires ValidFacts(f)
    ensures Clause_1031_d_Basis(f) + MoneyAndOtherProperty(f) + f.liabilitiesOtherPartyAssumed
      == f.adjustedBasis + AddedByTaxpayer(f) + f.exchangeExpenses + Line23(f) + f.homeGainExcluded
  {}

  // The realized gain is the gain of the whole deal, whatever the reading of lines 15 and 18.
  lemma Lemma_Line19IsTheRealizedGain(f: Facts)
    ensures Line19(f) == RealizedGain(f)
  { LikeKindAndOtherMakeTheWhole(f, f.received); }

  // No gain is lost and none is taxed twice: what is recognized now, what is excluded, and what a sale of the
  // new property at its value would bring, make the realized gain.
  lemma Lemma_GainIsPutOffNotLost(f: Facts)
    requires ValidFacts(f)
    ensures Line23(f) + f.homeGainExcluded + (Line16(f) - Clause_1031_d_Basis(f)) == RealizedGain(f)
  { Lemma_Line19IsTheRealizedGain(f); }

  // After a related person's sale, nothing is left to tax: the basis, with the gain brought back, is the value.
  lemma Lemma_AfterATriggerTheBasisIsTheValue(f: Facts)
    requires ValidFacts(f)
    ensures Clause_1031_d_Basis(f) + Clause_1031_f_1_GainNoLongerPutOff(f) == Line16(f)
  {}

  // ... and the two amounts are the gain of a sale, less the part that § 121 excludes.
  lemma Lemma_TriggeredExchangeIsTaxedAsASale(f: Facts)
    requires ValidFacts(f) && f.yearOfTransfer == TAX_YEAR && Clause_1031_f_1_Triggered(f)
    ensures Clause_1031_GainOfTheYear(f) == RealizedGain(f) - f.homeGainExcluded
  { Lemma_Line19IsTheRealizedGain(f); }

  // § 1031(b) and (c), with no recapture: never more than the money and other property, never more than the
  // gain that § 121 leaves, and nothing on a loss.
  lemma Lemma_RecognizedWithinBootAndGain(f: Facts)
    requires ValidFacts(f) && f.recapture.NoRecapture?
    ensures 0 <= Line23(f) <= Clause_1031_b_Boot(f)
    ensures Line23(f) <= Pos(RealizedGain(f) - f.homeGainExcluded)
    ensures RealizedGain(f) <= 0 ==> Line23(f) == 0 && Line24(f) == RealizedGain(f)
  {
    Lemma_Line19IsTheRealizedGain(f);
    LikeKindAndOtherMakeTheWhole(f, f.received);
    OtherValueIsNotNegative(f, f.received);
  }

  lemma OtherValueIsNotNegative(f: Facts, ps: seq<ReplacementProperty>)
    requires forall i :: 0 <= i < |ps| ==> ValidProperty(ps[i])
    ensures OtherValueOf(f, ps) >= 0
  { if |ps| > 0 { OtherValueIsNotNegative(f, ps[1..]); } }

  // § 1250(d)(4) puts recapture off, and never off more than the building received can carry: the reduced
  // value of the building is not cut at 0.
  lemma Lemma_BuildingCarriesTheRecapture(f: Facts)
    requires ValidFacts(f) && f.recapture.AllSection1250?
    ensures 0 <= PutOffRecapture(f)
    ensures PutOffRecapture(f) <= Pos(Received1250(LikeKindOf(f, f.received)))
  {}

  // The four lines of the return hold the whole gain of the year, and no more.
  lemma Lemma_TheFourLinesHoldTheWholeGain(f: Facts)
    requires ValidFacts(f) && f.yearOfTransfer == TAX_YEAR
    ensures var g := GainsOfExchange(f);
      g.shortTerm + g.longTerm + g.section1231 + g.ordinary
      == Clause_1031_GainOfTheYear(f) + Clause_1031_d_1_e_OtherPropertyGivenGain(f)
  {}

  // The instructions never take less than the law on line 20, and take more only when the money is above the gain.
  lemma Lemma_InstructionsLine20ForAHome(f: Facts)
    requires ValidFacts(f)
    ensures var form := Pos(Min(Line15(f) - f.homeGainExcluded, Line19(f)));
      Clause_1031_b_c_GainRecognized(f) <= form
      && (Line15(f) <= Line19(f) ==> Clause_1031_b_c_GainRecognized(f) == form)
  {}

  // § 1031(a)(3) and (h), and 26 CFR § 1.1031(k)-1(a) and (b)(1): when the one property received comes too
  // late, too early or from across the border, there is no exchange under § 1031. All the gain is recognized, and a loss too.
  lemma Lemma_FailedExchangeIsASale(f: Facts, p: ReplacementProperty)
    requires ValidFacts(f) && f.received == [p] && f.yearOfTransfer == TAX_YEAR
    requires p.dayReceived > RECEIPT_DAYS_a3Bi.value || p.dayReceived > f.dayReturnIsDue
      || (p.dayReceived < 0 && !p.parked) || -p.dayReceived > PARKING_DAYS.value
      || f.givenUpInUnitedStates != p.inUnitedStates
      || (p.dayReceived > IDENTIFICATION_DAYS_a3A.value
          && (p.identification.NotIdentified? || p.identification.day > IDENTIFICATION_DAYS_a3A.value))
    ensures ExpectedPartIII(f) == NotCompleted
    ensures Clause_1031_GainOfTheYear(f) == RealizedGain(f) - f.homeGainExcluded
  {
    assert !Clause_1031_a_LikeKind(f, p);
    assert LikeKindOf(f, f.received[1..]) == [];
    assert LikeKindOf(f, f.received) == [];
  }

  // One property on time and one late: the exchange stands, and the late one is other property. Its value is
  // boot, a loss is still not recognized, and its basis is its value.
  lemma Lemma_OneLatePropertyIsBoot(f: Facts, onTime: ReplacementProperty, late: ReplacementProperty)
    requires ValidFacts(f) && f.received == [onTime, late] && !f.severalGivenUp
    requires Clause_1031_a_LikeKind(f, onTime) && !Clause_1031_a_LikeKind(f, late)
    ensures Line16(f) == onTime.fairMarketValue
    ensures Clause_1031_b_Boot(f) >= late.fairMarketValue
  {
    assert f.received[1..] == [late];
    assert LikeKindOf(f, [late]) == [];
    assert [onTime] + [] == [onTime];
    assert LikeKindOf(f, f.received) == [onTime];
    assert [onTime][1..] == [];
    assert ValueOf([onTime]) == onTime.fairMarketValue;
    assert [late][1..] == [];
    assert OtherValueOf(f, [late]) == late.fairMarketValue;
  }

  // With several properties the rule differs only when money or other property goes both ways.
  lemma Lemma_NettingMattersOnlyBothWays(f: Facts)
    requires ValidFacts(f)
    requires MoneyAndOtherProperty(f) == 0 || AddedByTaxpayer(f) <= f.liabilitiesOtherPartyAssumed
    ensures Clause_1031_b_Boot(f) == Clause_1031_b_Boot(f.(severalGivenUp := !f.severalGivenUp))
  {
    SameKindWhenOnlyTheCountChanges(f, !f.severalGivenUp, f.received);
    OtherValueIsNotNegative(f, f.received);
  }

  lemma SameKindWhenOnlyTheCountChanges(f: Facts, several: bool, ps: seq<ReplacementProperty>)
    ensures LikeKindOf(f.(severalGivenUp := several), ps) == LikeKindOf(f, ps)
    ensures OtherValueOf(f.(severalGivenUp := several), ps) == OtherValueOf(f, ps)
  { if |ps| > 0 { SameKindWhenOnlyTheCountChanges(f, several, ps[1..]); } }

  // ---------------------------------------------------------------------------
  // The worked examples of the regulations and of the IRS
  // ---------------------------------------------------------------------------

  function Land(value: Dollars): ReplacementProperty {
    ReplacementProperty(value, true, Investment, true, NotIdentified, 0, false, 0, 0, 0, 0)
  }

  // Land for land on one day, between strangers.
  function Swap(basis: Dollars, value: Dollars): Facts {
    Facts(TAX_YEAR, false, true, Investment, true, true, basis, NoRecapture, RECEIPT_DAYS_a3Bi.value,
      [Land(value)], 0, 0, 0, 0, 0, 0, 0, Investment, true, 0, 0, Unrelated)
  }

  lemma OneProperty(f: Facts, p: ReplacementProperty)
    requires f.received == [p] && Clause_1031_a_LikeKind(f, p)
    ensures LikeKindOf(f, f.received) == [p]
    ensures ValueOf(LikeKindOf(f, f.received)) == ValueOf(f.received) == p.fairMarketValue
    ensures OtherValueOf(f, f.received) == 0
    ensures Received1245(LikeKindOf(f, f.received)) == p.section1245Value
    ensures Received1250(LikeKindOf(f, f.received)) == p.section1250Value
    ensures Received1252To1255(LikeKindOf(f, f.received)) == p.section1252To1255Value
    ensures ReceivedIntangible(LikeKindOf(f, f.received)) == p.intangibleValue
  {
    assert f.received[1..] == [];
    assert [p] + [] == [p];
    assert LikeKindOf(f, []) == [];
  }

  // 26 CFR § 1.1031(d)-2, Example 1: B.
  const B_BASIS := StatuteNumber(500000, "Less: Adjusted basis of property transferred | 500,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_MORTGAGE := StatuteNumber(150000, "Liabilities subject to which old property was transferred | 150,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_CASH := StatuteNumber(50000, "Cash | 50,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_VALUE := StatuteNumber(600000, "Value of property received | $600,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_GAIN := StatuteNumber(300000, "Gain realized | 300,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_RECOGNIZED := StatuteNumber(200000, "Plus: Amount of gain recognized upon the exchange | 200,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)
  const B_NEW_BASIS := StatuteNumber(500000, "Basis of property acquired upon the exchange | 500,000", IrsSourceIds.CFR_s1_1031_d__2__ex1)

  lemma Lemma_LiabilityExample1()
    ensures var b := Swap(B_BASIS.value, B_VALUE.value).(cashReceived := B_CASH.value, liabilitiesOtherPartyAssumed := B_MORTGAGE.value);
      Line19(b) == B_GAIN.value && Line23(b) == B_RECOGNIZED.value && Clause_1031_d_Basis(b) == B_NEW_BASIS.value
  {
    var b := Swap(B_BASIS.value, B_VALUE.value).(cashReceived := B_CASH.value, liabilitiesOtherPartyAssumed := B_MORTGAGE.value);
    OneProperty(b, Land(B_VALUE.value));
  }

  // Example 2: D and E trade apartment houses, each with a mortgage, and E pays cash.
  const D_BASIS := StatuteNumber(100000, "Adjusted basis of property transferred | $100,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const D_MORTGAGE := StatuteNumber(80000, "Liabilities subject to which old property was transferred | 80,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const E_MORTGAGE := StatuteNumber(150000, "Liabilities to which new property is subject | 150,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const E_HOUSE := StatuteNumber(250000, "Value of property received | $250,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const E_CASH := StatuteNumber(40000, "Cash | 40,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const D_GAIN := StatuteNumber(120000, "Gain realized | 120,000", IrsSourceIds.CFR_s1_1031_d__2__ex2)
  const D_RECOGNIZED := StatuteNumber(40000, "Plus: Amount of gain recognized upon the exchange | 40,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p2)
  const D_NEW_BASIS := StatuteNumber(170000, "Basis of property acquired upon the exchange | 170,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p2)
  const D_HOUSE := StatuteNumber(220000, "Value of property received | $220,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p2)
  const E_BASIS := StatuteNumber(175000, "Adjusted basis of property transferred | $175,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p3)
  const E_GAIN := StatuteNumber(75000, "Gain realized | 75,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p3)
  const E_RECOGNIZED := StatuteNumber(30000, "Plus: Amount of gain recognized upon the exchange | 30,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p4)
  const E_NEW_BASIS := StatuteNumber(175000, "Basis of property acquired upon the exchange | 175,000", IrsSourceIds.CFR_s1_1031_d__2__ex2_p4)

  // D and E are Taylor and Finley of the Form 8824 instructions, with the same amounts.
  function TheDealOfD(house: ReplacementProperty): Facts {
    Swap(D_BASIS.value, 0).(received := [house], cashReceived := E_CASH.value,
      liabilitiesOtherPartyAssumed := D_MORTGAGE.value, liabilitiesTaxpayerAssumed := E_MORTGAGE.value)
  }

  function TheDealOfE(house: ReplacementProperty): Facts {
    Swap(E_BASIS.value, 0).(received := [house], cashPaid := E_CASH.value,
      liabilitiesOtherPartyAssumed := E_MORTGAGE.value, liabilitiesTaxpayerAssumed := D_MORTGAGE.value)
  }

  lemma Lemma_LiabilityExample2()
    ensures var d := TheDealOfD(Land(E_HOUSE.value));
      Line19(d) == D_GAIN.value && Line23(d) == D_RECOGNIZED.value && Clause_1031_d_Basis(d) == D_NEW_BASIS.value
    ensures var e := TheDealOfE(Land(D_HOUSE.value));
      Line19(e) == E_GAIN.value && Line23(e) == E_RECOGNIZED.value && Clause_1031_d_Basis(e) == E_NEW_BASIS.value
  {
    OneProperty(TheDealOfD(Land(E_HOUSE.value)), Land(E_HOUSE.value));
    OneProperty(TheDealOfE(Land(D_HOUSE.value)), Land(D_HOUSE.value));
  }

  // Taylor's § 1245 assets, and Finley's recapture under § 1250(a).
  const TAYLOR_PARTS_VALUE := StatuteNumber(55000, "section 1245 real property assets have an FMV of $55,000", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b01)
  const TAYLOR_DEPRECIATION := StatuteNumber(35000, "total depreciation allowed or allowable on the section 1245 property is $35,000", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b01)
  const TAYLOR_REST := StatuteNumber(165000, "FMV - 1250 Property $165,000", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b02)
  const TAYLOR_LINE_22 := StatuteNumber(5000, "and enters $5,000 on line 22", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03)
  const TAYLOR_LINE_24 := StatuteNumber(80000, "enters the deferred gain on the exchange, $80,000, on line 24", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03)
  const TAYLOR_SECOND_DEPRECIATION := StatuteNumber(50000, "basis and allowed or allowable depreciation of $50,000 instead of", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03)
  const TAYLOR_SECOND_LINE_23 := StatuteNumber(50000, "the sum of lines 21 and 22, $50,000, on line 23", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03)
  const TAYLOR_SECOND_LINE_24 := StatuteNumber(70000, "$70,000, on line 24", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03)

  function Building(value: Dollars, parts1245: Dollars): ReplacementProperty
  { Land(value).(section1250Value := value - parts1245, section1245Value := parts1245) }

  function Taylor(depreciation: Dollars): Facts {
    TheDealOfD(Building(E_HOUSE.value, 0)).(recapture := Section1245Parts(depreciation, 0, TAYLOR_PARTS_VALUE.value, TAYLOR_REST.value))
  }

  lemma Lemma_TaylorOfTheInstructions()
    ensures var t := Taylor(TAYLOR_DEPRECIATION.value);
      Line21(t) == TAYLOR_DEPRECIATION.value && Line22(t) == TAYLOR_LINE_22.value && Line24(t) == TAYLOR_LINE_24.value
    ensures var t := Taylor(TAYLOR_SECOND_DEPRECIATION.value);
      Line21(t) == TAYLOR_SECOND_DEPRECIATION.value && Line22(t) == 0
      && Line23(t) == TAYLOR_SECOND_LINE_23.value && Line24(t) == TAYLOR_SECOND_LINE_24.value
  {
    OneProperty(Taylor(TAYLOR_DEPRECIATION.value), Building(E_HOUSE.value, 0));
    OneProperty(Taylor(TAYLOR_SECOND_DEPRECIATION.value), Building(E_HOUSE.value, 0));
  }

  // Finley: line 21 is $30,000 of $35,000. The regulation then counts the building for $5,000 less than its
  // value, so lines 25a and 25b are not the $131,250 and $43,750 of the instructions.
  const FINLEY_INCOME_IF_SOLD := StatuteNumber(35000, "$35,000 (Section 1250(a)(1)(A) recapture on Finley’s property)", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b05)
  const FINLEY_LINE_21 := StatuteNumber(30000, "Finley enters $30,000 on line 21 as ordinary", IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b04)
  const FINLEY_PUT_OFF := StatuteNumber(5000, "remaining $5,000 in potential section 1250 depreciation recapture", IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_25a_25b_and_25c__b03)
  const FINLEY_LINE_25A := StatuteNumber(131250, "Finley allocates $131,250 ($165,000/$220,000", IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_25a_25b_and_25c__b03)

  function Finley(): Facts {
    TheDealOfE(Building(D_HOUSE.value, TAYLOR_PARTS_VALUE.value)).(recapture := AllSection1250(FINLEY_INCOME_IF_SOLD.value))
  }

  lemma Lemma_FinleyOfTheInstructions()
    ensures var f := Finley();
      Line21(f) == FINLEY_LINE_21.value && Line22(f) == 0 && PutOffRecapture(f) == FINLEY_PUT_OFF.value
  { OneProperty(Finley(), Building(D_HOUSE.value, TAYLOR_PARTS_VALUE.value)); }

  lemma Lemma_FinleysBasisInTheInstructions()
    ensures RoundRatio(E_NEW_BASIS.value * TAYLOR_REST.value, D_HOUSE.value) == FINLEY_LINE_25A.value
    ensures Clause_1031_d_BasisOfSection1250(E_NEW_BASIS.value, TAYLOR_REST.value, FINLEY_PUT_OFF.value, D_HOUSE.value)
      < FINLEY_LINE_25A.value
  {}

  // 26 CFR § 1.1250-3(d)(2)(v), Example 1: $90,000 of property for a basis of $30,000, with $10,000 put off.
  const SPLIT_BASIS := StatuteNumber(30000, "the total basis of the acquired properties (other than the stock) is $30,000", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1)
  const SPLIT_BUILDING := StatuteNumber(42000, "of which $42,000 is for section 1250 property and $48,000 is for land", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1)
  const SPLIT_LAND := StatuteNumber(48000, "of which $42,000 is for section 1250 property and $48,000 is for land", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1)
  const SPLIT_PUT_OFF := StatuteNumber(10000, "by reason of the application of section 1250(d)(4)(A) ($10,000)", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1_p2)
  const SPLIT_BUILDING_BASIS := StatuteNumber(12000, "the basis of the section 1250 property is $12,000 (32/80 of $30,000)", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1_p2)
  const SPLIT_LAND_BASIS := StatuteNumber(18000, "the basis of the land is $18,000 (48/80 of $30,000)", IrsSourceIds.CFR_s1_1250_3__d_2_v_ex1_p2)

  lemma Lemma_PutOffRecaptureLowersTheBuilding()
    ensures var all := SPLIT_BUILDING.value + SPLIT_LAND.value;
      Clause_1031_d_BasisOfSection1250(SPLIT_BASIS.value, SPLIT_BUILDING.value, SPLIT_PUT_OFF.value, all) == SPLIT_BUILDING_BASIS.value
      && Clause_1031_d_BasisOfOtherPart(SPLIT_BASIS.value, SPLIT_LAND.value, SPLIT_BUILDING.value, SPLIT_PUT_OFF.value, all) == SPLIT_LAND_BASIS.value
  {}

  // 26 CFR § 1.1245-4(d)(5): Smith gives A (§ 1245) and X, and adds $10,000. He receives B (§ 1245) and Y.
  const SMITH_A_VALUE := StatuteNumber(30000, "section 1245 property A with a fair market value of $30,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_X_VALUE := StatuteNumber(20000, "non-section 1245 property X with a fair market value of $20,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_ADDED := StatuteNumber(10000, "plus additional cash of $10,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_B_VALUE := StatuteNumber(15000, "Property B is section 1245 property with a fair market value of $15,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_Y_VALUE := StatuteNumber(35000, "property Y is non-section 1245 property with a fair market value of $35,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_REALIZED_ON_A := StatuteNumber(24000, "the amount considered realized in respect of A is $24,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1)
  const SMITH_A_BASIS := StatuteNumber(5000, "A has an adjusted basis of $5,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1_p2)
  const SMITH_A_RECOMPUTED := StatuteNumber(40000, "a recomputed basis of $40,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1_p2)
  const SMITH_INCOME_OF_A_SALE := StatuteNumber(19000, "is $19,000, that is, the amount realized ($24,000) minus the adjusted basis ($5,000)", IrsSourceIds.CFR_s1_1245_4__d_5_ex1_p2)
  const SMITH_LIMIT := StatuteNumber(9000, "limits the amount of gain taken into account under section 1245(a)(1) to $9,000", IrsSourceIds.CFR_s1_1245_4__d_5_ex1_p2)

  // The example gives no basis for X, and the result does not depend on it.
  lemma Lemma_Section1245PropertyIsReplacedFirst(basisOfX: Dollars)
    requires basisOfX >= 0
    ensures var parts := Section1245Parts(SMITH_A_RECOMPUTED.value - SMITH_A_BASIS.value, SMITH_A_BASIS.value, SMITH_A_VALUE.value, SMITH_X_VALUE.value);
      var received := Building(SMITH_B_VALUE.value + SMITH_Y_VALUE.value, SMITH_B_VALUE.value);
      var smith := Swap(SMITH_A_BASIS.value + basisOfX, 0).(received := [received], cashPaid := SMITH_ADDED.value, recapture := parts);
      Clause_1245_4_d_4_i_AmountRealizedOnParts(smith, parts) == SMITH_REALIZED_ON_A.value
      && Clause_1245_a_1_OrdinaryIncomeOfASale(smith, parts) == SMITH_INCOME_OF_A_SALE.value
      && Clause_1245_b_4_Limit(smith, parts) == SMITH_LIMIT.value
      && Line21(smith) == SMITH_LIMIT.value
  {
    var received := Building(SMITH_B_VALUE.value + SMITH_Y_VALUE.value, SMITH_B_VALUE.value);
    var parts := Section1245Parts(SMITH_A_RECOMPUTED.value - SMITH_A_BASIS.value, SMITH_A_BASIS.value, SMITH_A_VALUE.value, SMITH_X_VALUE.value);
    OneProperty(Swap(SMITH_A_BASIS.value + basisOfX, 0).(received := [received], cashPaid := SMITH_ADDED.value, recapture := parts), received);
  }

  // 26 CFR § 1.1245-5(a)(2): Jones gives § 1245 property alone. $2,500 is recognized with no money received.
  const JONES_BASIS := StatuteNumber(10000, "section 1245 property with an adjusted basis of $10,000", IrsSourceIds.CFR_s1_1245_5__a)
  const JONES_B_VALUE := StatuteNumber(9000, "property B, which has a fair market value of $9,000", IrsSourceIds.CFR_s1_1245_5__a)
  const JONES_C_VALUE := StatuteNumber(3500, "property C, which has a fair market value of $3,500", IrsSourceIds.CFR_s1_1245_5__a)
  const JONES_RECOGNIZED := StatuteNumber(2500, "Upon the exchange $2,500 gain is recognized under section 1245(a)(1)", IrsSourceIds.CFR_s1_1245_5__a)
  const JONES_NEW_BASIS := StatuteNumber(12500, "the basis of the properties received in the exchange is $12,500", IrsSourceIds.CFR_s1_1245_5__a)

  // Jones, with the basis of the example or a lower one. With a lower basis, B takes over the basis of A, and C has its value.
  function Jones(basis: Dollars, adjustments: Dollars): Facts {
    var all := JONES_B_VALUE.value + JONES_C_VALUE.value;
    Swap(basis, 0).(received := [Building(all, JONES_B_VALUE.value)], recapture := Section1245Parts(adjustments, basis, all, 0))
  }

  lemma Lemma_RecaptureWithNoMoney(adjustments: Dollars)
    requires adjustments >= JONES_RECOGNIZED.value
    ensures var jones := Jones(JONES_BASIS.value, adjustments);
      Line20IsZero(jones) && Line23(jones) == JONES_RECOGNIZED.value && Clause_1031_d_Basis(jones) == JONES_NEW_BASIS.value
      && BasisByPart(jones) == BasisOfParts(JONES_C_VALUE.value, JONES_B_VALUE.value, 0)
  { OneProperty(Jones(JONES_BASIS.value, adjustments), Building(JONES_B_VALUE.value + JONES_C_VALUE.value, JONES_B_VALUE.value)); }

  lemma Lemma_OtherPropertyTakesItsValue(basis: Dollars, adjustments: Dollars)
    requires 0 <= basis <= JONES_B_VALUE.value && adjustments >= JONES_B_VALUE.value + JONES_C_VALUE.value - basis
    ensures var jones := Jones(basis, adjustments);
      Line21(jones) == JONES_C_VALUE.value
      && BasisByPart(jones) == BasisOfParts(JONES_C_VALUE.value, basis, 0)
  { OneProperty(Jones(basis, adjustments), Building(JONES_B_VALUE.value + JONES_C_VALUE.value, JONES_B_VALUE.value)); }

  predicate Line20IsZero(f: Facts) { Clause_1031_b_c_GainRecognized(f) == 0 }

  // 26 CFR § 1.1031(d)-1(c): other property received takes its value first. (e): other property given up.
  const CAR_BASIS := StatuteNumber(10000, "which he purchased in 1940 for $10,000 in exchange for", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const CAR_LAND := StatuteNumber(9000, "which has a fair market value of $9,000", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const CAR_VALUE := StatuteNumber(2000, "an automobile which has a fair market value of $2,000", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const CAR_CASH := StatuteNumber(1500, "and $1,500 in cash", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const CAR_GAIN := StatuteNumber(2500, "A realizes a gain of $2,500, all of which is recognized", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const CAR_LAND_BASIS := StatuteNumber(9000, "the basis of the real estate received being the remainder, $9,000", IrsSourceIds.CFR_s1_1031_d__1__c_ex1)
  const STOCK_LAND_BASIS := StatuteNumber(10000, "has an adjusted basis of $10,000 and a fair market value of $11,000", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)
  const STOCK_BASIS := StatuteNumber(4000, "has an adjusted basis of $4,000 and a fair market value of $2,000", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)
  const STOCK_VALUE := StatuteNumber(2000, "has an adjusted basis of $4,000 and a fair market value of $2,000", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)
  const STOCK_LAND_RECEIVED := StatuteNumber(13000, "The real estate acquired has a fair market value of $13,000", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)
  const STOCK_LOSS := StatuteNumber(2000, "A $2,000 loss is recognized under section 1002", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)
  const STOCK_NEW_BASIS := StatuteNumber(12000, "Basis of real estate acquired upon the exchange | 12,000", IrsSourceIds.CFR_s1_1031_d__1__e_ex1)

  lemma Lemma_OtherPropertyExamples()
    ensures var a := Swap(CAR_BASIS.value, CAR_LAND.value).(cashReceived := CAR_CASH.value, otherPropertyReceived := CAR_VALUE.value);
      Line19(a) == CAR_GAIN.value && Line23(a) == CAR_GAIN.value && Clause_1031_d_Basis(a) == CAR_LAND_BASIS.value
    ensures var a := Swap(STOCK_LAND_BASIS.value, STOCK_LAND_RECEIVED.value)
        .(otherPropertyGivenValue := STOCK_VALUE.value, otherPropertyGivenBasis := STOCK_BASIS.value);
      Clause_1031_d_1_e_OtherPropertyGivenGain(a) == -STOCK_LOSS.value && Line23(a) == 0
      && Clause_1031_d_Basis(a) == STOCK_NEW_BASIS.value
  {
    OneProperty(Swap(CAR_BASIS.value, CAR_LAND.value).(cashReceived := CAR_CASH.value, otherPropertyReceived := CAR_VALUE.value), Land(CAR_LAND.value));
    OneProperty(Swap(STOCK_LAND_BASIS.value, STOCK_LAND_RECEIVED.value)
      .(otherPropertyGivenValue := STOCK_VALUE.value, otherPropertyGivenBasis := STOCK_BASIS.value), Land(STOCK_LAND_RECEIVED.value));
  }

  // 26 CFR § 1.1031(k)-1(j)(3), Example 2: with one property on each side, cash paid does not offset cash
  // received. Example 3: the taxpayer could take the cash, so it is a sale.
  const DEFERRED_BASIS := StatuteNumber(40000, "B's adjusted basis in real property X is $40,000", IrsSourceIds.CFR_s1_1031_k__1__j_3)
  const DEFERRED_VALUE := StatuteNumber(100000, "C purchases real property S for $100,000", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex2)
  const DEFERRED_CASH_RECEIVED := StatuteNumber(10000, "The $10,000 received by B is “money or other property”", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex2)
  const DEFERRED_CASH_PAID := StatuteNumber(10000, "On the same day, B transfers $10,000 to C", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex2)
  const DEFERRED_RECOGNIZED := StatuteNumber(10000, "B recognizes gain in the amount of $10,000", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex2)
  const DEFERRED_NEW_BASIS := StatuteNumber(50000, "B's basis in real property S is $50,000", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex2)
  const DEFERRED_SALE_GAIN := StatuteNumber(60000, "the $60,000 gain realized by B in the transaction", IrsSourceIds.CFR_s1_1031_k__1__j_3_ex3)

  lemma Lemma_DeferredExchangeExamples()
    ensures var b := Swap(DEFERRED_BASIS.value, DEFERRED_VALUE.value).(cashReceived := DEFERRED_CASH_RECEIVED.value, cashPaid := DEFERRED_CASH_PAID.value);
      Line23(b) == DEFERRED_RECOGNIZED.value && Clause_1031_d_Basis(b) == DEFERRED_NEW_BASIS.value
    // The land of the examples, identified in time and received one day late: all $60,000 is taxed.
    ensures var late := Land(DEFERRED_VALUE.value).(identification := IdentifiedOnDay(0), dayReceived := RECEIPT_DAYS_a3Bi.value + 1);
      var b := Swap(DEFERRED_BASIS.value, 0).(received := [late]);
      ValidFacts(b) && ExpectedPartIII(b) == NotCompleted && Clause_1031_GainOfTheYear(b) == DEFERRED_SALE_GAIN.value
  {
    OneProperty(Swap(DEFERRED_BASIS.value, DEFERRED_VALUE.value)
      .(cashReceived := DEFERRED_CASH_RECEIVED.value, cashPaid := DEFERRED_CASH_PAID.value), Land(DEFERRED_VALUE.value));
    var late := Land(DEFERRED_VALUE.value).(identification := IdentifiedOnDay(0), dayReceived := RECEIPT_DAYS_a3Bi.value + 1);
    var b := Swap(DEFERRED_BASIS.value, 0).(received := [late]);
    assert b.received[1..] == [];
    assert ValueOf(b.received) == DEFERRED_VALUE.value;
    Lemma_FailedExchangeIsASale(b, late);
  }

  // 26 CFR § 1.1031(j)-1(d), Example 5: U gives two properties and a grader for one property and a railroad
  // car, and takes over a debt. V is the other side.
  const U_BASIS := StatuteNumber(10000, "over the aggregate adjusted basis ($10,000)", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p3)
  const U_GRADER := StatuteNumber(2000, "Grader A | 500 | 2000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_GRADER_BASIS := StatuteNumber(500, "Grader A | 500 | 2000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_GRADER_GAIN := StatuteNumber(1500, "that is not in the exchange group or the residual group ($750), or $1500", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p4)
  const U_DEBT := StatuteNumber(7000, "Real Estate R | $20,000 | $26,500 | $7000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_CAR := StatuteNumber(1000, "Railroad car R | 1200 | 1000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_CAR_BASIS := StatuteNumber(1200, "Railroad car R | 1200 | 1000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_LAND := StatuteNumber(26500, "Real Estate R | $20,000 | $26,500 | $7000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5)
  const U_GAIN := StatuteNumber(8500, "over the aggregate adjusted basis ($10,000), or $8500", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p3)
  const U_NEW_BASIS := StatuteNumber(18000, "($7000), or $18,000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p4)
  const V_BASIS := StatuteNumber(20000, "over its adjusted basis ($20,000), or $6500", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p6)
  const V_LAND := StatuteNumber(18500, "aggregate fair market value of real estate A and B ($18,500)", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p5)
  const V_DEFICIENCY := StatuteNumber(8000, "The exchange group has an exchange group deficiency of $8000", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p5)
  const V_RECOGNIZED := StatuteNumber(6500, "the exchange group deficiency ($8000), or $6500", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p6)
  const V_NEW_BASIS := StatuteNumber(18500, "decreased by the amount of the exchange group deficiency ($8000), or $18,500", IrsSourceIds.CFR_s1_1031_j__1__d_ex5_p7)

  function SideU(): Facts {
    Swap(U_BASIS.value, U_LAND.value).(severalGivenUp := true, otherPropertyReceived := U_CAR.value,
      liabilitiesTaxpayerAssumed := U_DEBT.value, otherPropertyGivenValue := U_GRADER.value, otherPropertyGivenBasis := U_GRADER_BASIS.value)
  }

  // V receives two properties. One stands here for both, with the answer that there are several.
  function SideV(): Facts {
    Swap(V_BASIS.value, V_LAND.value).(severalGivenUp := true, otherPropertyReceived := U_GRADER.value,
      liabilitiesOtherPartyAssumed := U_DEBT.value, otherPropertyGivenValue := U_CAR.value, otherPropertyGivenBasis := U_CAR_BASIS.value)
  }

  lemma Lemma_SeveralPropertiesExample5()
    ensures Line19(SideU()) == U_GAIN.value && Line23(SideU()) == 0 && Clause_1031_d_Basis(SideU()) == U_NEW_BASIS.value
    ensures Clause_1031_d_1_e_OtherPropertyGivenGain(SideU()) == U_GRADER_GAIN.value
    ensures Clause_1031_b_Boot(SideV()) == V_DEFICIENCY.value
    ensures Line23(SideV()) == V_RECOGNIZED.value && Clause_1031_d_Basis(SideV()) == V_NEW_BASIS.value
    // With one property on each side, U would have to count the railroad car.
    ensures Line23(SideU().(severalGivenUp := false)) == U_CAR.value
  {
    OneProperty(SideU(), Land(U_LAND.value));
    OneProperty(SideV(), Land(V_LAND.value));
    OneProperty(SideU().(severalGivenUp := false), Land(U_LAND.value));
  }

  // Pub. 544: $10,000 of cash and $5,000 of exchange expenses.
  const PUB_BASIS := StatuteNumber(80000, "Minus: Adjusted basis of property you transferred . . . . . (80,000)", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)
  const PUB_VALUE := StatuteNumber(100000, "The FMV of the real estate you received was $100,000", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)
  const PUB_CASH := StatuteNumber(10000, "You also received $10,000 in cash", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)
  const PUB_EXPENSES := StatuteNumber(5000, "You paid $5,000 in ex-", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)
  const PUB_GAIN := StatuteNumber(25000, "Although the total gain realized on the transaction is $25,000", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)
  const PUB_RECOGNIZED := StatuteNumber(5000, "the recognized (taxable) gain is only $5,000", IrsSourceIds.CORPUS_irs_pub_544_2025__partially_nontaxable_exchanges__b02)

  lemma Lemma_ExchangeExpensesExample()
    ensures var f := Swap(PUB_BASIS.value, PUB_VALUE.value).(cashReceived := PUB_CASH.value, exchangeExpenses := PUB_EXPENSES.value);
      Line19(f) == PUB_GAIN.value && Line23(f) == PUB_RECOGNIZED.value
  {
    OneProperty(Swap(PUB_BASIS.value, PUB_VALUE.value).(cashReceived := PUB_CASH.value, exchangeExpenses := PUB_EXPENSES.value), Land(PUB_VALUE.value));
  }

  // ---------------------------------------------------------------------------
  // Coverage of § 1031
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1031_a_1_and_2_GivenUpQualifies", [IrsSourceIds.USC_s1031__a_1, IrsSourceIds.USC_s1031__a_2]),
      ClauseCitation("Clause_1031_a_LikeKind", [IrsSourceIds.USC_s1031__a_1, IrsSourceIds.USC_s1031__a_3, IrsSourceIds.CFR_s1_1031_k__1__d_1]),
      ClauseCitation("Clause_1031_a_3_A_Identified", [IrsSourceIds.USC_s1031__a_3, IrsSourceIds.CFR_s1_1031_k__1__c_1]),
      ClauseCitation("Clause_1031_a_3_B_ReceivedInTime", [IrsSourceIds.USC_s1031__a_3, IrsSourceIds.CFR_s1_1031_k__1__b_2]),
      ClauseCitation("Clause_1031_a_SectionApplies", [IrsSourceIds.USC_s1031__a_1, IrsSourceIds.CFR_s1_1031_k__1__b_1]),
      ClauseCitation("Clause_1031_b_Boot", [IrsSourceIds.USC_s1031__b, IrsSourceIds.CFR_s1_1031_j__1__b_2_iv]),
      ClauseCitation("Clause_1031_b_c_GainRecognized", [IrsSourceIds.USC_s1031__b, IrsSourceIds.USC_s1031__c]),
      ClauseCitation("Clause_1031_d_LiabilitiesAsMoney", [IrsSourceIds.USC_s1031__d_p2, IrsSourceIds.CFR_s1_1031_b__1__c]),
      ClauseCitation("Clause_1031_d_1_a_AdditionalConsideration", [IrsSourceIds.CFR_s1_1031_d__1__a]),
      ClauseCitation("Clause_1031_d_1_e_OtherPropertyGivenGain", [IrsSourceIds.CFR_s1_1031_d__1__e]),
      ClauseCitation("Clause_1031_d_Basis", [IrsSourceIds.USC_s1031__d]),
      ClauseCitation("Clause_1031_d_BasisOfSection1250", [IrsSourceIds.USC_s1031__d, IrsSourceIds.CFR_s1_1250_3__d_4]),
      ClauseCitation("Clause_1031_d_BasisOfOtherPart", [IrsSourceIds.USC_s1031__d, IrsSourceIds.CFR_s1_1250_3__d_4]),
      ClauseCitation("Clause_1250_d_4_D_ReducedValue", [IrsSourceIds.USC_s1250__d_4_D, IrsSourceIds.CFR_s1_1250_3__d_2_iii]),
      ClauseCitation("Clause_1031_k_1_a_ReceivedInTheExchange", [IrsSourceIds.CFR_s1_1031_k__1__a, IrsSourceIds.CORPUS_irs_pub_544_2025__like_kind_exchanges_using_qualified__b01]),
      ClauseCitation("Clause_1245_5_a_BasisOfOtherProperty", [IrsSourceIds.CFR_s1_1245_5__a]),
      ClauseCitation("Clause_1245_1250_RecaptureOfTheYear", [IrsSourceIds.USC_s1245__a_1, IrsSourceIds.USC_s1245__b_4, IrsSourceIds.USC_s1250__d_4_A]),
      ClauseCitation("Clause_1222_1231_KindOfGain", [IrsSourceIds.USC_s1222__1, IrsSourceIds.USC_s1222__3, IrsSourceIds.USC_s1231__b_1, IrsSourceIds.CORPUS_irs_8824_inst_2025__line_22__b01]),
      ClauseCitation("Clause_1031_f_1_Triggered", [IrsSourceIds.USC_s1031__f_1, IrsSourceIds.USC_s1031__f_3]),
      ClauseCitation("Clause_1031_f_1_GainNoLongerPutOff", [IrsSourceIds.USC_s1031__f_1]),
      ClauseCitation("Clause_1031_f_2_DoesNotCount", [IrsSourceIds.USC_s1031__f_2]),
      ClauseCitation("Clause_1031_f_4_NotStructured", [IrsSourceIds.USC_s1031__f_2, IrsSourceIds.USC_s1031__f_4]),
      ClauseCitation("Clause_1031_f_4_StructuredToAvoid", [IrsSourceIds.USC_s1031__f_4, IrsSourceIds.CORPUS_irs_8824_inst_2025__line_7__b03]),
      ClauseCitation("Clause_1031_GainOfTheYear", [IrsSourceIds.USC_s1031__f_1]),
      ClauseCitation("Clause_1031_h_SameSideOfTheBorder", [IrsSourceIds.USC_s1031__h]),
      ClauseCitation("Clause_1245_4_d_4_i_AmountRealizedOnParts", [IrsSourceIds.CFR_s1_1245_4__d_4_i, IrsSourceIds.CFR_s1_1245_1__a_5]),
      ClauseCitation("Clause_1245_a_1_OrdinaryIncomeOfASale", [IrsSourceIds.USC_s1245__a_1]),
      ClauseCitation("Clause_1245_b_4_Limit", [IrsSourceIds.USC_s1245__b_4, IrsSourceIds.CFR_s1_1245_4__d_4_ii]),
      ClauseCitation("Clause_1250_d_4_Limit", [IrsSourceIds.USC_s1250__d_4_A, IrsSourceIds.USC_s1250__d_4_C]),
      ClauseCitation("Clause_8824_CompletesPartIII", [IrsSourceIds.CORPUS_irs_8824_inst_2025__line_7__b02])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1031_LikeKindExchange",
      coveredSections := [IrsSourceIds.SEC_USC_s1031],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1031__e, "Not covered: an interest in a partnership that elected out of subchapter K. The engine asks for no such interest: its fact describes real property."),
        OutOfScopeBlock(IrsSourceIds.USC_s1031__g, "The 2 years stop while the risk of loss is reduced. The engine takes the answers to Form 8824 lines 9 and 10, which hold the 2 years and this rule, and asks for no date.")
      ]
    )
  }
}
