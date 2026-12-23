/*
 * IRC § 170 — an individual's gifts to charity: Schedule A (Form 1040) lines 11 to 14, tax year 2025
 *
 * What it computes, in the order of the statute:
 *   1. The amount of each gift of property: § 170(e)(1) (reduction for gain), (e)(2), (o)(2),
 *      (f)(12) (vehicles), (f)(16) (clothing), 26 CFR § 1.170A-1(h)(3) (state tax credits).
 *   2. Which gifts give no deduction for want of proof: § 170(f)(11).
 *   3. The limits of § 170(b)(1) by percentage of the contribution base, with the gifts carried
 *      over from earlier years (§ 170(d)(1)) inside each limit.
 *   4. What carries to the next year.
 *
 * Which law. The Code text in the library is the text after Pub. L. 119-21 (July 4, 2025). Section
 * 70425 of that Act changed § 170(b)(1)(B) and (G) and added (b)(1)(I) and (d)(1)(C), for "taxable
 * years beginning after December 31, 2025" (§ 70425(c)). A 2025 return follows the text before the
 * Act, which the library does not hold. CONFLICT_ADJUDICATIONS.md quotes it and links both texts.
 *
 * Amounts are in cents, so that a percentage of a whole-dollar contribution base is exact. Each form
 * line rounds once, at the end.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_170_MultiTierCharity {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Numbers, each as its own block prints it (checked by checkNumbers.mjs)
  // ---------------------------------------------------------------------------

  // Subsection (b)(1): the limits by percentage of the contribution base.
  const LIMIT_b1A := StatuteNumber(50, "does not exceed 50 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_A_cont)
  const LIMIT_b1Bi := StatuteNumber(30, "(i) 30 percent of the taxpayer’s contribution base for the taxable year", IrsSourceIds.USC_s170__b_1_B)
  const LIMIT_b1Bii := StatuteNumber(50, "(ii) the excess of 50 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_B)
  const CASH_DISREGARDED_b1BiiII := StatuteNumber(10, "as does not exceed 10 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_B)
  const LIMIT_b1Ci := StatuteNumber(30, "shall not exceed 30 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_C_i)
  const LIMIT_b1DiI := StatuteNumber(20, "(I) 20 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_D_i)
  const LIMIT_b1DiII := StatuteNumber(30, "(II) the excess of 30 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_D_i)
  const LIMIT_b1Ei := StatuteNumber(50, "the excess of 50 percent of the taxpayer’s contribution base over the amount of all other charitable contributions", IrsSourceIds.USC_s170__b_1_E_i)
  const LIMIT_b1Gi := StatuteNumber(60, "(I) 60 percent of the taxpayer’s contribution base", IrsSourceIds.USC_s170__b_1_G_i)
  const LIMIT_REG_8c2i := StatuteNumber(20, "(i) 20 percent of the individual's contribution base", IrsSourceIds.CFR_s1_170a_8__c_2_i)

  // The years a gift over its limit carries to.
  const CARRYOVER_YEARS_d1A := StatuteNumber(5, "paid in each of the 5 succeeding taxable years", IrsSourceIds.USC_s170__d_1_A)
  const CARRYOVER_YEARS_b1Eii := StatuteNumber(15, "in each of the 15 succeeding years", IrsSourceIds.USC_s170__b_1_E_ii)

  // The last year of the law before the Act. Its § 70425(c) reads "taxable years beginning after
  // December 31, 2025". No block prints that sentence, so the number cites the publication that
  // states the limits for 2025 returns. The ledger links the Act.
  const LAST_YEAR_BEFORE_ACT := StatuteNumber(2025, "For use in preparing 2025 Returns", IrsSourceIds.CORPUS_irs_pub_526_2025__preamble__b01)

  // Subsection (b)(1)(I): "0.5 percent" is one half of 1 percent.
  const HALVES: int := 1 + 1

  // Subsections (f)(11), (f)(12) and (f)(16): proof.
  const DESCRIPTION_OVER_f11B := StatuteNumber(500, "for which a deduction of more than $500 is claimed, the requirements", IrsSourceIds.USC_s170__f_11_B)
  const APPRAISAL_OVER_f11C := StatuteNumber(5000, "for which a deduction of more than $5,000 is claimed", IrsSourceIds.USC_s170__f_11_C)
  const ATTACH_APPRAISAL_OVER_f11D := StatuteNumber(500000, "for which a deduction of more than $500,000 is claimed", IrsSourceIds.USC_s170__f_11_D)
  const VEHICLE_OVER_f12A := StatuteNumber(500, "a qualified vehicle the claimed value of which exceeds $500", IrsSourceIds.USC_s170__f_12_A)
  const CLOTHING_OVER_f16C := StatuteNumber(500, "for which a deduction of more than $500 is claimed", IrsSourceIds.USC_s170__f_16_C)

  // Subsection (e)(1)(B)(i)(II): "applicable property", which (e)(7)(C) defines by § 6050L(a)(2)(A).
  const APPLICABLE_PROPERTY_OVER := StatuteNumber(5000, "(plus the claimed value of all similar items of property donated by the donor to 1 or more donees) exceeds $5,000", IrsSourceIds.USC_s6050l__a_2)

  // 26 CFR § 1.170A-1(h)(3)(vi): a small state tax credit does not reduce the gift.
  const SMALL_CREDIT_REG_h3vi := StatuteNumber(15, "15 percent or less of the fair market value of the property transferred", IrsSourceIds.CFR_s1_170a_1__h_3_vi)

  // One dollar is 100 cents.
  const CENTS_PER_DOLLAR: int := PERCENT

  // ---------------------------------------------------------------------------
  // Conflicts between official texts
  // ---------------------------------------------------------------------------

  // Three conflicts of the same kind: the library's text of § 170 is newer than the law of a 2025 return.
  datatype AmendmentReading = FromTheActsEffectiveDate | AtOnce

  const ACTIVE_CASH_ORDER_RULE: RuleChoice<AmendmentReading> := RuleChoice(
    "170MT-G-ORDER",
    FromTheActsEffectiveDate,
    AtOnce,
    "Pub. L. 119-21 § 70425(b)(1), (c); 2025 Pub. 526 Worksheet 2, lines 12 to 17",
    IrsSourceIds.USC_s170__b_1_G_i,
    "Which gifts to public charities come first: cash or property. The library's (b)(1)(G)(i) limits cash to 60 percent less the contributions under (A), so property comes first. The Act added those words for years after 2025. For 2025, (G)(i) limits cash to 60 percent alone, and (G)(iii)(II) reduces the 50 percent limit of (A) by the cash allowed, so cash comes first. Pub. 526 Worksheet 2 does the same. The Joint Committee (JCS-1-18, footnote 253) wanted property first and said that a technical correction may be needed; Congress enacted it for years after 2025 only."
  )

  const ACTIVE_B1B_OFFSET_RULE: RuleChoice<AmendmentReading> := RuleChoice(
    "170MT-B1B-OFFSET",
    FromTheActsEffectiveDate,
    AtOnce,
    "Pub. L. 119-21 § 70425(b)(2)(B), (c); 2025 Pub. 526 Worksheet 2, lines 19 to 24",
    IrsSourceIds.USC_s170__b_1_B,
    "How much cash to public charities takes from the 50 percent room for gifts to other donees. The library's (b)(1)(B)(ii)(II) leaves out cash up to 10 percent of the contribution base. The Act added that clause for years after 2025. For 2025 all the cash counts, as on Worksheet 2 line 20."
  )

  const ACTIVE_FLOOR_RULE: RuleChoice<AmendmentReading> := RuleChoice(
    "170MT-EFFDATE-FLOOR",
    FromTheActsEffectiveDate,
    AtOnce,
    "Pub. L. 119-21 § 70425(a)(1), (c); 2025 Pub. 526, Limits on Deductions",
    IrsSourceIds.USC_s170__b_1_I,
    "Whether the first 0.5 percent of the contribution base gives no deduction. The Act added subparagraph (I) for years after 2025. The 2025 publication and the 2025 Schedule A have no such floor."
  )

  // § 170(d)(1)(A)(i): how much of this year's capital gain property takes room from a carryover.
  datatype CapitalGainRoomReading = WithinThe30PercentLimit | WholeContribution

  const ACTIVE_CARRYOVER_ROOM_RULE: RuleChoice<CapitalGainRoomReading> := RuleChoice(
    "170-D1A-CAPITAL-GAIN-ROOM",
    WithinThe30PercentLimit,
    WholeContribution,
    IrsSourceIds.CFR_s1_170a_10__b_2_iii_cont,
    IrsSourceIds.USC_s170__d_1_A_i,
    "The room for a 50 percent carryover is 50 percent of the base less the contributions to public charities made in the year. The statute says the sum of those contributions, which includes capital gain property above its own 30 percent limit. The regulation counts such property only after the 30 percent limit is applied, so the part that is carried forward takes no room this year."
  )

  // § 170(b)(1)(B)(ii): how much carried-over capital gain property takes room from other donees.
  datatype CarriedCapitalGainReading = WholeCarryover | AmountTreatedAsPaid

  const ACTIVE_CARRIED_GAIN_RULE: RuleChoice<CarriedCapitalGainReading> := RuleChoice(
    "170-B1B-CARRIED-CAPITAL-GAIN",
    WholeCarryover,
    AmountTreatedAsPaid,
    IrsSourceIds.CFR_s1_170a_8__f_ex12_p3,
    IrsSourceIds.USC_s170__d_1_A,
    "The limit for other donees subtracts the contributions allowable under (A) without regard to (C). The regulation decides the case: it subtracts them without applying the 30-percent limitation (1.170A-8(c)(2)(ii)), and in Example 12 the whole carryover of $20,000 fills the 50 percent of a $40,000 base, although only $12,000 of it is deducted. Pub. 526, Carryovers, Example 2 also subtracts the sum of current and carryover contributions. By the words of (d)(1)(A) alone, a carryover is a contribution of this year only to the extent that it is treated as paid this year."
  )

  // § 170(b)(1)(B) as the regulations state it: the law before the Tax Reform Act of 1984.
  datatype OtherDoneeReading = StatuteAsAmendedIn1984 | RegulationOf1970Law

  const ACTIVE_OTHER_DONEE_RULE: RuleChoice<OtherDoneeReading> := RuleChoice(
    "170-B1B-REGULATION-OUTDATED",
    StatuteAsAmendedIn1984,
    RegulationOf1970Law,
    IrsSourceIds.USC_s170__b_1_B,
    IrsSourceIds.CFR_s1_170a_8__c_2_i,
    "The regulations still limit gifts to other donees to 20 percent (1.170A-8(c)(2)(i)) and allow no carryover for them (1.170A-10(a)(1)). The statute now says 30 percent and a carryover of 5 years."
  )

  // § 170(b)(1)(C)(iii): which gifts the election reduces.
  datatype ElectionScopeReading = AllCapitalGainProperty | OnlyGiftsToPublicCharities

  const ACTIVE_ELECTION_SCOPE_RULE: RuleChoice<ElectionScopeReading> := RuleChoice(
    "170-B1C3-ELECTION-SCOPE",
    AllCapitalGainProperty,
    OnlyGiftsToPublicCharities,
    IrsSourceIds.USC_s170__b_1_C_iii,
    IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b04,
    "The election applies subsection (e)(1) to all contributions of capital gain property made during the year. Pub. 526 says that the choice applies to all capital gain property contributed to 50 percent limit organizations. They differ when the taxpayer also gives appreciated property to another donee. Pub. L. 98-369 section 301(c)(2)(B) limited the heading and clause (i) of (C) to contributions described in subparagraph (A) in 1984, and left clause (iii) unchanged. No court or ruling was found that applies clause (iii) to another donee after 1984. OPEN: for a tax professional to confirm."
  )

  // § 170(f)(11)(B): the $500 test for Form 8283.
  datatype DescriptionTestReading = EachPropertyWithSimilarItems | TotalOfAllProperty

  const ACTIVE_DESCRIPTION_RULE: RuleChoice<DescriptionTestReading> := RuleChoice(
    "170-F11B-500-TEST",
    EachPropertyWithSimilarItems,
    TotalOfAllProperty,
    IrsSourceIds.USC_s170__f_11_F,
    IrsSourceIds.CORPUS_irs_8283_face_2025__face_header__b01,
    "The statute tests each property, with all similar items as one property. The header of Form 8283 tests the total of all contributed property. Two unlike gifts of $300 need the form under the header only. No line of Schedule A differs."
  )

  // § 170(f)(12)(A): which amount of a vehicle is compared with $500.
  datatype ClaimedValueReading = DeductionClaimed | FairMarketValueClaimed

  const ACTIVE_CLAIMED_VALUE_RULE: RuleChoice<ClaimedValueReading> := RuleChoice(
    "170-F12A-CLAIMED-VALUE",
    DeductionClaimed,
    FairMarketValueClaimed,
    "Notice 2005-44, sections 3, 4 and Example 4; Instructions for Form 1098-C; 26 U.S.C. § 170(f)(12)(A)",
    IrsSourceIds.CORPUS_irs_pub_526_2025__cars_boats_and_airplanes__b01,
    "The rules for a vehicle start when its claimed value exceeds $500. Notice 2005-44 reads that as the deduction claimed: it divides vehicles into deductions in excess of $500 and deductions of $500 or less, and its Example 4 allows up to $500 for a car worth $800 with only the acknowledgment of (f)(8). The Instructions for Form 1098-C say that without the form the donor cannot claim a deduction of more than $500. Pub. 526 says a claimed FMV of more than $500, and that with no form the donor cannot deduct the contribution."
  )

  function AmendmentLabel(reading: AmendmentReading): string {
    match reading
    case FromTheActsEffectiveDate => "The Act's text applies to years after 2025"
    case AtOnce => "The library's text applies to 2025"
  }

  function AmendmentConflict(rule: RuleChoice<AmendmentReading>, whenScope: string): RuleConflictRecord {
    RuleConflictRecord(
      rule.id, "IRC_170_MultiTierCharity", "effective_date",
      AmendmentLabel(rule.chosen), AmendmentLabel(rule.rejected),
      rule.chosenSource, rule.rejectedSource, whenScope, rule.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [
      AmendmentConflict(ACTIVE_CASH_ORDER_RULE, "Cash and property to public charities that together pass 50 percent of the contribution base"),
      AmendmentConflict(ACTIVE_B1B_OFFSET_RULE, "Cash to a public charity and a gift to another donee"),
      AmendmentConflict(ACTIVE_FLOOR_RULE, "Every return with a gift"),
      RuleConflictRecord(
        ACTIVE_CARRYOVER_ROOM_RULE.id, "IRC_170_MultiTierCharity", "full_conflict",
        "Count capital gain property after its 30 percent limit", "Count the whole contribution",
        ACTIVE_CARRYOVER_ROOM_RULE.chosenSource, ACTIVE_CARRYOVER_ROOM_RULE.rejectedSource,
        "A 50 percent carryover in a year with capital gain property above 30 percent of the base",
        ACTIVE_CARRYOVER_ROOM_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CARRIED_GAIN_RULE.id, "IRC_170_MultiTierCharity", "partial_conflict",
        "Count the whole carryover", "Count the carryover treated as paid this year",
        ACTIVE_CARRIED_GAIN_RULE.chosenSource, ACTIVE_CARRIED_GAIN_RULE.rejectedSource,
        "A gift to another donee, and a capital gain carryover above 30 percent of the base",
        ACTIVE_CARRIED_GAIN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_OTHER_DONEE_RULE.id, "IRC_170_MultiTierCharity", "full_conflict",
        "30 percent limit, with a carryover", "20 percent limit, no carryover",
        ACTIVE_OTHER_DONEE_RULE.chosenSource, ACTIVE_OTHER_DONEE_RULE.rejectedSource,
        "Gifts to other donees above 20 percent of the base, or carried over",
        ACTIVE_OTHER_DONEE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ELECTION_SCOPE_RULE.id, "IRC_170_MultiTierCharity", "partial_conflict",
        "The election reduces every gift of capital gain property", "The election reduces gifts to public charities only",
        ACTIVE_ELECTION_SCOPE_RULE.chosenSource, ACTIVE_ELECTION_SCOPE_RULE.rejectedSource,
        "The election is made, and appreciated property goes to another donee",
        ACTIVE_ELECTION_SCOPE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DESCRIPTION_RULE.id, "IRC_170_MultiTierCharity", "partial_conflict",
        "Over $500 for one property with its similar items", "Over $500 for all property together",
        ACTIVE_DESCRIPTION_RULE.chosenSource, ACTIVE_DESCRIPTION_RULE.rejectedSource,
        "Unlike gifts of $500 or less each that total more than $500",
        ACTIVE_DESCRIPTION_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CLAIMED_VALUE_RULE.id, "IRC_170_MultiTierCharity", "partial_conflict",
        "The deduction claimed for the vehicle", "The fair market value of the vehicle",
        ACTIVE_CLAIMED_VALUE_RULE.chosenSource, ACTIVE_CLAIMED_VALUE_RULE.rejectedSource,
        "A vehicle worth more than $500, with no Form 1098-C on the return",
        ACTIVE_CLAIMED_VALUE_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype PropertyKind =
    | ListedStock                // § 6050L(a)(2)(B), and § 170(e)(5)(B): "any stock of a corporation"
    | OtherListedSecurity        // § 6050L(a)(2)(B): a listed bond, for example
    | QualifiedVehicle           // § 170(f)(12)(E): a car, a boat or an airplane
    | ClothingOrHouseholdItem    // § 170(f)(16)
    | Inventory                  // § 1221(a)(1)
    | IntellectualProperty       // § 170(e)(1)(B)(iii)
    | ConservationContribution   // § 170(h)(1)
    | OtherTangiblePersonal      // art, collectibles, equipment
    | OtherProperty              // land, buildings, other securities, digital assets

  // § 170(o)(4): a later gift of a fraction of the same tangible property.
  datatype Fraction = FirstOrOnlyGift | LaterFraction(valueAtFirstGift: Cents)

  // § 170(f)(12)(A)(ii): what the donee did with a vehicle, from Form 1098-C.
  datatype VehicleUse = SoldByDonee(grossProceeds: Cents) | UsedOrImprovedByDonee

  datatype PropertyGift = PropertyGift(
    kind: PropertyKind,
    toPublicCharity: bool,              // To (not for the use of) an organization of § 170(b)(1)(A)
    toPrivateFoundation: bool,          // § 170(e)(1)(B)(ii): a foundation not described in (b)(1)(F)
    fairMarketValue: Cents,
    fraction: Fraction,
    amountReceived: Cents,              // What the donee paid (a bargain sale)
    basis: Cents,                       // Basis of the interest given or sold
    heldOverOneYear: bool,              // § 1222: long-term
    madeByDonor: bool,                  // § 1221(a)(3), or taxidermy of § 170(e)(1)(B)(iv)
    ordinaryGainOnSale: Cents,          // Gain that §§ 1245 and 1250 would tax as ordinary income
    unrelatedUse: bool,                 // § 170(e)(1)(B)(i)(I)
    disposedWithoutCertification: bool, // § 170(e)(1)(B)(i)(II)
    vehicleUse: VehicleUse,
    vehicleAcknowledged: bool,          // § 170(f)(12)(B): Form 1098-C goes with the return
    goodUsedCondition: bool,            // § 170(f)(16)(A)
    stateTaxCredit: Cents,              // The credit received or expected for the gift
    similarItems: int,                  // § 170(f)(11)(F): gifts with one number are one property
    qualifiedAppraisal: bool,           // § 170(f)(11)(C)
    appraisalAttached: bool,            // § 170(f)(11)(D)
    reasonableCause: bool,              // § 170(f)(11)(A)(ii)(II)
    givenByEntity: bool                 // § 170(f)(11)(G): the entity met the requirements on its return
  )

  // An excess of an earlier year, after any reduction of § 170(d)(1)(B), that is still unused.
  datatype Carryover = Carryover(year: int, amount: Cents)

  // The same for capital gain property. The last two amounts are for the election of § 170(b)(1)(C)(iii).
  datatype CapitalGainCarryover = CapitalGainCarryover(
    year: int,
    amount: Cents,
    contributionAfterReduction: Cents,  // The contribution as § 170(e)(1) would have reduced it
    deductedBefore: Cents               // What earlier returns deducted
  )

  // Each list is in order of time, the oldest first.
  datatype Carryovers = Carryovers(
    cash: seq<Carryover>,                       // § 170(b)(1)(G)(ii)
    property: seq<Carryover>,                   // § 170(d)(1)(A)
    capitalGain: seq<CapitalGainCarryover>,     // § 170(b)(1)(C)(ii)
    otherDonees: seq<Carryover>,                // § 170(b)(1)(B), last sentence
    otherDoneesCapitalGain: seq<Carryover>,     // § 170(b)(1)(D)(ii)
    conservation: seq<Carryover>                // § 170(b)(1)(E)(ii)
  )

  // 26 CFR § 1.170A-1(h)(3)(i) also reduces "a payment" of cash by a state tax credit. The engine takes
  // the cash as one amount (`charitable.cash`) and asks for no credit on it, so the two cash fields hold
  // the amount after that reduction. Nothing in this module or in the engine checks it.
  datatype Facts = Facts(
    contributionBase: Dollars,          // § 170(b)(1)(H): adjusted gross income (IRC_062_Adjustments), before any loss carryback
    cashToPublicCharities: Cents,       // Both cash amounts are after any state tax credit (see below)
    cashToOtherDonees: Cents,           // To other organizations, or for the use of any
    cashFromEntities: Cents,            // Schedule K-1 cash gifts to public charities that the basis limit allows (IRC_1366_704d_PassThroughBasis)
    propertyStatedAsTotal: Cents,       // Property to public charities stated as one amount, with no list of gifts
    gifts: seq<PropertyGift>,
    electsReduction: bool,              // § 170(b)(1)(C)(iii)
    carryovers: Carryovers,
    carryoverOfForm8283Gift: bool       // 26 CFR § 1.170A-16(f)(3)
  )

  // What carries to the next year. No 2025 form prints it, so a return can leave it unstated.
  datatype NextYear = NotStated | Stated(carryovers: NextYearTotals)
  datatype NextYearTotals = NextYearTotals(
    cash: Cents,
    property: Cents,
    capitalGain: Cents,
    otherDonees: Cents,
    otherDoneesCapitalGain: Cents,
    conservation: Cents
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    line11Cash: Dollars,
    line12Property: Dollars,
    line13Carryover: Dollars,
    line14Total: Dollars,
    form8283Attached: bool,
    nextYear: NextYear
  )

  // ---------------------------------------------------------------------------
  // 1. The amount of one gift of property
  // ---------------------------------------------------------------------------

  // § 170(o)(2): "In the case of any additional contribution, the fair market value of such
  // contribution shall be determined by using the lesser of" the first value and today's.
  function Clause_170o2_Value(g: PropertyGift): Cents {
    match g.fraction
    case FirstOrOnlyGift => g.fairMarketValue
    case LaterFraction(valueAtFirstGift) => Min(g.fairMarketValue, valueAtFirstGift)
  }

  // The part given: the value less what the donee paid.
  function ValueGiven(g: PropertyGift): Cents {
    Pos(Clause_170o2_Value(g) - g.amountReceived)
  }

  // § 170(e)(2): in a bargain sale the basis is "allocated between the interest contributed and any
  // interest not contributed", by value.
  function Clause_170e2_BasisGiven(g: PropertyGift): Cents {
    if g.amountReceived > 0 && Clause_170o2_Value(g) > 0
    then RoundRatio(g.basis * ValueGiven(g), Clause_170o2_Value(g))
    else g.basis
  }

  function GainOnSale(g: PropertyGift): Cents {
    Pos(ValueGiven(g) - Clause_170e2_BasisGiven(g))
  }

  // § 170(e)(1)(A): "the amount of gain which would not have been long-term capital gain".
  function Clause_170e1A_OtherGain(g: PropertyGift): Cents {
    if !g.heldOverOneYear || g.madeByDonor || g.kind == Inventory
    then GainOnSale(g)
    else Min(GainOnSale(g), g.ordinaryGainOnSale)
  }

  function LongTermGain(g: PropertyGift): Cents {
    GainOnSale(g) - Clause_170e1A_OtherGain(g)
  }

  // § 170(b)(1)(C)(iv): a capital asset "the sale of which at its fair market value ... would have
  // resulted in gain which would have been long-term capital gain".
  predicate Clause_170b1Civ_CapitalGainProperty(g: PropertyGift) {
    LongTermGain(g) > 0
  }

  predicate TangiblePersonalProperty(g: PropertyGift) {
    g.kind == QualifiedVehicle || g.kind == ClothingOrHouseholdItem || g.kind == Inventory
      || g.kind == OtherTangiblePersonal
  }

  // § 6050L(a)(2)(A): "the claimed value of such property (plus the claimed value of all similar items
  // of property donated by the donor to 1 or more donees)".
  function Clause_6050La2A_ClaimedValue(gifts: seq<PropertyGift>, similarItems: int): Cents {
    if |gifts| == 0 then 0
    else
      (if gifts[0].similarItems == similarItems then ValueGiven(gifts[0]) else 0)
      + Clause_6050La2A_ClaimedValue(gifts[1..], similarItems)
  }

  // § 170(e)(1)(B)(i): tangible personal property put to an unrelated use, or disposed of in the
  // year with no certification. A donee that sells a vehicle puts it to an unrelated use. Here and
  // below, `all` is every gift of property of the return.
  predicate Clause_170e1Bi_UseReducesGift(g: PropertyGift, all: seq<PropertyGift>) {
    TangiblePersonalProperty(g)
      && (g.unrelatedUse
          || (g.kind == QualifiedVehicle && g.vehicleUse.SoldByDonee?)
          || (g.disposedWithoutCertification
              && Clause_6050La2A_ClaimedValue(all, g.similarItems) > APPLICABLE_PROPERTY_OVER.value * CENTS_PER_DOLLAR))
  }

  // § 170(e)(1)(B)(ii), with (e)(5)(A): a private foundation, "other than a private foundation
  // described in subsection (b)(1)(F)"; not "qualified appreciated stock".
  predicate Clause_170e1Bii_FoundationReducesGift(g: PropertyGift) {
    g.toPrivateFoundation && !g.toPublicCharity && !Clause_170e5B_QualifiedAppreciatedStock(g)
  }

  // § 170(e)(5)(B): "any stock of a corporation" with market quotations that is capital gain property. A
  // bond is a listed security and is not stock.
  predicate Clause_170e5B_QualifiedAppreciatedStock(g: PropertyGift) {
    g.kind == ListedStock && Clause_170b1Civ_CapitalGainProperty(g)
  }

  // § 170(e)(1)(B): the cases that lose the long-term gain too. Clause (iv), taxidermy by the donor,
  // is in `madeByDonor`, which removes all the gain.
  predicate Clause_170e1B_Applies(g: PropertyGift, all: seq<PropertyGift>) {
    Clause_170e1Bi_UseReducesGift(g, all)
      || Clause_170e1Bii_FoundationReducesGift(g)
      || g.kind == IntellectualProperty
  }

  // § 170(b)(1)(C)(iii): "subsection (e)(1) shall apply to all contributions of capital gain property
  // (to which subsection (e)(1)(B) does not otherwise apply) made by the taxpayer".
  predicate Clause_170b1Ciii_ElectionReducesGift(g: PropertyGift, elects: bool, scope: ElectionScopeReading) {
    elects && g.kind != ConservationContribution
      && match scope
         case AllCapitalGainProperty => true
         case OnlyGiftsToPublicCharities => g.toPublicCharity
  }

  predicate LosesLongTermGain(g: PropertyGift, all: seq<PropertyGift>, elects: bool) {
    Clause_170e1B_Applies(g, all)
      || Clause_170b1Ciii_ElectionReducesGift(g, elects, ACTIVE_ELECTION_SCOPE_RULE.chosen)
  }

  // § 170(e)(1): the contribution "shall be reduced by the sum of" (A) and (B).
  function Clause_170e1_ReducedContribution(g: PropertyGift, all: seq<PropertyGift>, elects: bool): Cents {
    ValueGiven(g)
      - Clause_170e1A_OtherGain(g)
      - (if LosesLongTermGain(g, all, elects) then LongTermGain(g) else 0)
  }

  // § 170(f)(12)(A): the vehicle has a "claimed value of which exceeds $500". `amount` is the deduction
  // that the donor can claim for it before this rule.
  predicate Clause_170f12A_Applies(g: PropertyGift, amount: Cents, reading: ClaimedValueReading) {
    var claimed := match reading case DeductionClaimed => amount case FairMarketValueClaimed => g.fairMarketValue;
    g.kind == QualifiedVehicle && claimed > VEHICLE_OVER_f12A.value * CENTS_PER_DOLLAR
  }

  // § 170(f)(12)(A)(i): with no acknowledgment of the donee on the return, "no deduction shall be
  // allowed" for a claim over $500. A claim of $500 is not over $500, so $500 is what is left.
  function Clause_170f12Ai_WithoutAcknowledgment(reading: ClaimedValueReading): Cents {
    match reading
    case DeductionClaimed => VEHICLE_OVER_f12A.value * CENTS_PER_DOLLAR
    case FairMarketValueClaimed => 0
  }

  // § 170(f)(12)(A): over $500, a vehicle needs the donee's acknowledgment, and a vehicle that the
  // donee sells deducts no more than the gross proceeds. A low sale price still leaves $500 (Pub. 526,
  // "Deduction $500 or less").
  function Clause_170f12A_Vehicle(g: PropertyGift, amount: Cents): Cents {
    var threshold := VEHICLE_OVER_f12A.value * CENTS_PER_DOLLAR;
    var reading := ACTIVE_CLAIMED_VALUE_RULE.chosen;
    if !Clause_170f12A_Applies(g, amount, reading) then amount
    else if !g.vehicleAcknowledged then Clause_170f12Ai_WithoutAcknowledgment(reading)
    else
      match g.vehicleUse
      case UsedOrImprovedByDonee => amount
      case SoldByDonee(grossProceeds) => Min(amount, Max(grossProceeds, threshold))
  }

  // 26 CFR § 1.170A-1(h)(3)(i) and (vi): the deduction "is reduced by the amount of any state or local
  // tax credit", unless the credits are "15 percent or less of the fair market value".
  function Clause_Reg170A1h3_StateTaxCredit(g: PropertyGift, amount: Cents): Cents {
    if g.stateTaxCredit * PERCENT <= SMALL_CREDIT_REG_h3vi.value * g.fairMarketValue
    then amount
    else Pos(amount - g.stateTaxCredit)
  }

  // § 170(f)(16)(A) and (C): clothing and household items must be in good used condition, unless a
  // deduction of more than $500 is claimed for the item and the appraisal goes with the return.
  function Clause_170f16_Clothing(g: PropertyGift, amount: Cents): Cents {
    if g.kind == ClothingOrHouseholdItem && !g.goodUsedCondition
       && !(amount > CLOTHING_OVER_f16C.value * CENTS_PER_DOLLAR && g.appraisalAttached)
    then 0
    else amount
  }

  // The deduction claimed for one gift, before the proof of (f)(11) and the limits of (b)(1).
  function ClaimedDeduction(g: PropertyGift, all: seq<PropertyGift>, elects: bool): Cents {
    Clause_170f16_Clothing(g,
      Clause_Reg170A1h3_StateTaxCredit(g,
        Clause_170f12A_Vehicle(g,
          Clause_170e1_ReducedContribution(g, all, elects))))
  }

  // ---------------------------------------------------------------------------
  // 2. Proof: § 170(f)(11)
  // ---------------------------------------------------------------------------

  // § 170(f)(11)(F): "property and all similar items of property donated to 1 or more donees shall be
  // treated as 1 property."
  function Clause_170f11F_SimilarItemsClaimed(gifts: seq<PropertyGift>, all: seq<PropertyGift>, similarItems: int, elects: bool): Cents {
    if |gifts| == 0 then 0
    else
      (if gifts[0].similarItems == similarItems then ClaimedDeduction(gifts[0], all, elects) else 0)
      + Clause_170f11F_SimilarItemsClaimed(gifts[1..], all, similarItems, elects)
  }

  // § 170(f)(11)(A)(ii)(I): readily valued property, to which (C) and (D) do not apply.
  predicate Clause_170f11AiiI_ReadilyValued(g: PropertyGift) {
    g.kind == ListedStock || g.kind == OtherListedSecurity || g.kind == Inventory || g.kind == IntellectualProperty
      || (g.kind == QualifiedVehicle && g.vehicleUse.SoldByDonee? && g.vehicleAcknowledged)
  }

  // § 170(f)(11)(C): over $5,000, a qualified appraisal.
  predicate Clause_170f11C_AppraisalMet(g: PropertyGift, claimed: Cents) {
    claimed <= APPRAISAL_OVER_f11C.value * CENTS_PER_DOLLAR || g.qualifiedAppraisal
  }

  // § 170(f)(11)(D): over $500,000, the appraisal attached to the return.
  predicate Clause_170f11D_AppraisalAttachedMet(g: PropertyGift, claimed: Cents) {
    claimed <= ATTACH_APPRAISAL_OVER_f11D.value * CENTS_PER_DOLLAR || g.appraisalAttached
  }

  // § 170(f)(11)(A) and (G): "no deduction shall be allowed" without the proof, unless the failure is
  // due to reasonable cause. For an entity's gift the entity meets the requirements.
  predicate Clause_170f11A_Proved(g: PropertyGift, claimed: Cents) {
    g.reasonableCause || g.givenByEntity || Clause_170f11AiiI_ReadilyValued(g)
      || (Clause_170f11C_AppraisalMet(g, claimed) && Clause_170f11D_AppraisalAttachedMet(g, claimed))
  }

  // The contribution that the limits of (b)(1) take. A gift with no proof is not in it, so it neither
  // deducts this year nor carries over.
  function Contribution(g: PropertyGift, gifts: seq<PropertyGift>, elects: bool): Cents {
    if Clause_170f11A_Proved(g, Clause_170f11F_SimilarItemsClaimed(gifts, gifts, g.similarItems, elects))
    then ClaimedDeduction(g, gifts, elects)
    else 0
  }

  // One gift needs the description of (f)(11)(B), which is Form 8283.
  predicate GiftNeedsDescription(g: PropertyGift, gifts: seq<PropertyGift>, elects: bool) {
    Contribution(g, gifts, elects) > 0 && !g.reasonableCause
      && Clause_170f11F_SimilarItemsClaimed(gifts, gifts, g.similarItems, elects)
         > DESCRIPTION_OVER_f11B.value * CENTS_PER_DOLLAR
  }

  function TotalContributions(gifts: seq<PropertyGift>, all: seq<PropertyGift>, elects: bool): Cents {
    if |gifts| == 0 then 0
    else Contribution(gifts[0], all, elects) + TotalContributions(gifts[1..], all, elects)
  }

  // § 170(f)(11)(B): the return "includes with the return ... a description of such property". Property
  // stated as one total names no gift, so the test of each property does not reach it.
  predicate Clause_170f11B_NeedsForm8283(f: Facts, test: DescriptionTestReading) {
    match test
    case EachPropertyWithSimilarItems =>
      exists i :: 0 <= i < |f.gifts| && GiftNeedsDescription(f.gifts[i], f.gifts, f.electsReduction)
    case TotalOfAllProperty =>
      f.propertyStatedAsTotal + TotalContributions(f.gifts, f.gifts, f.electsReduction)
        > DESCRIPTION_OVER_f11B.value * CENTS_PER_DOLLAR
  }

  // 26 CFR § 1.170A-16(f)(3): the proof rules "also apply to the return for any carryover year".
  predicate Clause_Reg170A16f3_CarryoverNeedsForm8283(f: Facts) {
    f.carryoverOfForm8283Gift
  }

  // ---------------------------------------------------------------------------
  // 3. The limits of § 170(b)(1)
  // ---------------------------------------------------------------------------

  datatype Category =
    | PropertyToPublicCharity       // (A)
    | CapitalGainToPublicCharity    // (C)
    | PropertyToOtherDonee          // (B)
    | CapitalGainToOtherDonee       // (D)
    | Conservation                  // (E)

  // Which subparagraph limits a gift of property.
  // (E)(iii): conservation contributions are not under (A), (B), (C) or (D).
  // (C)(i) is only for capital gain property "to which subsection (e)(1)(B) does not apply", and the
  // election turns it off. (D)(i) has no such exception: it takes all "capital gain property" to
  // other donees, also when (e)(1)(B) reduced it to its basis. Pub. 526 Worksheet 2 says the same:
  // lines 8 and 9 divide such property by its deduction at fair market value, and line 6 does not.
  function Clause_170b1_CategoryOf(g: PropertyGift, all: seq<PropertyGift>, elects: bool): Category {
    if g.kind == ConservationContribution then Conservation
    else if g.toPublicCharity then
      if Clause_170b1Civ_CapitalGainProperty(g) && !LosesLongTermGain(g, all, elects)
      then CapitalGainToPublicCharity
      else PropertyToPublicCharity
    else if Clause_170b1Civ_CapitalGainProperty(g) then CapitalGainToOtherDonee
    else PropertyToOtherDonee
  }

  function ContributionsIn(category: Category, gifts: seq<PropertyGift>, all: seq<PropertyGift>, elects: bool): Cents {
    if |gifts| == 0 then 0
    else
      (if Clause_170b1_CategoryOf(gifts[0], all, elects) == category then Contribution(gifts[0], all, elects) else 0)
      + ContributionsIn(category, gifts[1..], all, elects)
  }

  function SumCarried(xs: seq<Carryover>): Cents {
    if |xs| == 0 then 0 else xs[0].amount + SumCarried(xs[1..])
  }

  // § 170(b)(1)(C)(iii), last clause: with the election, an earlier year's capital gain contributions
  // are "reduced as if subsection (e)(1) had applied to such contributions in the year in which made",
  // less what was deducted, and carry as other property (26 CFR § 1.170A-8(d)(2)(i)(B)).
  function Clause_170b1Ciii_RefiguredCarryovers(xs: seq<CapitalGainCarryover>): seq<Carryover> {
    if |xs| == 0 then []
    else
      [Carryover(xs[0].year, Pos(xs[0].contributionAfterReduction - xs[0].deductedBefore))]
      + Clause_170b1Ciii_RefiguredCarryovers(xs[1..])
  }

  function AsCarryovers(xs: seq<CapitalGainCarryover>): seq<Carryover> {
    if |xs| == 0 then [] else [Carryover(xs[0].year, xs[0].amount)] + AsCarryovers(xs[1..])
  }

  // One category of contributions: those made this year, and those carried over.
  datatype Pool = Pool(now: Cents, carried: Cents)
  datatype Pools = Pools(cash: Pool, property: Pool, capitalGain: Pool, other: Pool, otherGain: Pool, conservation: Pool)

  function PoolsOf(f: Facts): Pools {
    var e := f.electsReduction;
    var c := f.carryovers;
    Pools(
      cash := Pool(f.cashToPublicCharities + f.cashFromEntities, SumCarried(c.cash)),
      property := Pool(
        f.propertyStatedAsTotal + ContributionsIn(PropertyToPublicCharity, f.gifts, f.gifts, e),
        SumCarried(c.property) + (if e then SumCarried(Clause_170b1Ciii_RefiguredCarryovers(c.capitalGain)) else 0)),
      capitalGain := Pool(
        ContributionsIn(CapitalGainToPublicCharity, f.gifts, f.gifts, e),
        if e then 0 else SumCarried(AsCarryovers(c.capitalGain))),
      other := Pool(
        f.cashToOtherDonees + ContributionsIn(PropertyToOtherDonee, f.gifts, f.gifts, e),
        Clause_170b1B_CarryoverAllowed(SumCarried(c.otherDonees), ACTIVE_OTHER_DONEE_RULE.chosen)),
      otherGain := Pool(
        ContributionsIn(CapitalGainToOtherDonee, f.gifts, f.gifts, e),
        SumCarried(c.otherDoneesCapitalGain)),
      conservation := Pool(
        ContributionsIn(Conservation, f.gifts, f.gifts, e),
        SumCarried(c.conservation))
    )
  }

  // Pub. L. 119-21 § 70425(c): "The amendments made by this section shall apply to taxable years
  // beginning after December 31, 2025."
  predicate Clause_70425c_Applies(reading: AmendmentReading, taxYear: int) {
    match reading
    case FromTheActsEffectiveDate => taxYear > LAST_YEAR_BEFORE_ACT.value
    case AtOnce => true
  }

  // § 170(b)(1)(H): the contribution base is adjusted gross income. A base below 0 gives no limit above 0.
  // The result is in cents: a percent of a dollar is a cent.
  opaque function Clause_170b1H_PercentOfBase(percent: int, contributionBase: Dollars): Cents {
    percent * Pos(contributionBase)
  }

  // § 170(d)(1)(A): this year's contributions first, then the carryovers, "only to the extent" that the
  // limit "exceeds the sum of" this year's.
  function Clause_170d1A_Take(pool: Pool, limit: Cents): Pool {
    var now := Min(pool.now, limit);
    Pool(now, Min(pool.carried, limit - now))
  }

  function Taken(p: Pool): Cents { p.now + p.carried }

  // § 170(b)(1)(G)(i): cash to public charities. For 2025, 60 percent. After the Act, 60 percent
  // less "contributions taken into account under subparagraph (A)".
  function Clause_170b1Gi_CashLimit(base: Dollars, takenUnderA: Cents, taxYear: int): Cents {
    var sixty := Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base);
    if Clause_70425c_Applies(ACTIVE_CASH_ORDER_RULE.chosen, taxYear) then Pos(sixty - takenUnderA) else sixty
  }

  // § 170(b)(1)(A) and (G)(iii)(II): 50 percent, reduced "(but not below zero) ... by the aggregate
  // contributions allowed under" (G). After the Act, (G)(i) counts (A) first, so the order turns
  // round: this module then applies the 50 percent to (A) alone. It checks 2025 returns only.
  function Clause_170b1Giii_PublicCharityLimit(base: Dollars, cashAllowed: Cents, taxYear: int): Cents {
    var fifty := Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base);
    if Clause_70425c_Applies(ACTIVE_CASH_ORDER_RULE.chosen, taxYear) then fifty else Pos(fifty - cashAllowed)
  }

  // § 170(d)(1)(A)(i): the room for carried-over property is the limit less "the sum of the charitable
  // contributions described in subsection (b)(1)(A) payment of which is made ... within such succeeding
  // taxable year", capital gain property included.
  function Clause_170d1Ai_PropertyCarryoverRoom(
    limit: Cents, property: Cents, capitalGain: Cents, capitalGainLimit: Cents, reading: CapitalGainRoomReading
  ): Cents {
    match reading
    case WithinThe30PercentLimit => Pos(limit - property - Min(capitalGain, capitalGainLimit))
    case WholeContribution => Pos(limit - property - capitalGain)
  }

  datatype PublicCharityGifts = PublicCharityGifts(property: Pool, capitalGain: Pool)

  // § 170(b)(1)(A) and (C)(i) within one limit. The order: this year's property; this year's capital
  // gain property, up to 30 percent; property carried over; capital gain property carried over, up to
  // what is left of the 30 percent (26 CFR § 1.170A-10(c)(2)).
  function Clause_170b1C_PublicCharityGifts(p: Pools, base: Dollars, limit: Cents): PublicCharityGifts {
    var thirty := Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base);
    var property := Min(p.property.now, limit);
    var gain := Min(p.capitalGain.now, Min(thirty, limit - property));
    var propertyCarried := Min(
      p.property.carried,
      Clause_170d1Ai_PropertyCarryoverRoom(
        limit, property, p.capitalGain.now, thirty, ACTIVE_CARRYOVER_ROOM_RULE.chosen));
    var gainCarried := Min(
      p.capitalGain.carried,
      Min(thirty - gain, Pos(limit - property - gain - propertyCarried)));
    PublicCharityGifts(Pool(property, propertyCarried), Pool(gain, gainCarried))
  }

  // § 170(b)(1)(B)(ii)(I): the contributions "allowable under subparagraph (A) (determined without
  // regard to subparagraph (C))": capital gain property counts above its 30 percent limit too, this
  // year's and carried over (26 CFR § 1.170A-8(c)(2)(ii) and (f) Example 12).
  function Clause_170b1BiiI_AllowableUnderA(
    p: Pools, public: PublicCharityGifts, limit: Cents, reading: CarriedCapitalGainReading
  ): Cents {
    var gainCarried :=
      match reading
      case WholeCarryover => p.capitalGain.carried
      case AmountTreatedAsPaid => public.capitalGain.carried;
    Min(limit, public.property.now + p.capitalGain.now + public.property.carried + gainCarried)
  }

  // § 170(b)(1)(B)(i): 30 percent of the contribution base.
  function Clause_170b1Bi_Limit(base: Dollars, reading: OtherDoneeReading): Cents {
    match reading
    case StatuteAsAmendedIn1984 => Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base)
    case RegulationOf1970Law => Clause_170b1H_PercentOfBase(LIMIT_REG_8c2i.value, base)
  }

  // § 170(b)(1)(B), last sentence: the excess carries to "each of the 5 succeeding taxable years".
  function Clause_170b1B_CarryoverAllowed(carried: Cents, reading: OtherDoneeReading): Cents {
    match reading
    case StatuteAsAmendedIn1984 => carried
    case RegulationOf1970Law => 0
  }

  // § 170(b)(1)(B)(ii): 50 percent less the gifts to public charities. After the Act, cash up to 10
  // percent of the base does not count.
  function Clause_170b1Bii_Room(base: Dollars, allowableUnderA: Cents, cashAllowed: Cents, taxYear: int): Cents {
    var fifty := Clause_170b1H_PercentOfBase(LIMIT_b1Bii.value, base);
    var disregarded :=
      if Clause_70425c_Applies(ACTIVE_B1B_OFFSET_RULE.chosen, taxYear)
      then Min(cashAllowed, Clause_170b1H_PercentOfBase(CASH_DISREGARDED_b1BiiII.value, base))
      else 0;
    Pos(fifty - (allowableUnderA + cashAllowed - disregarded))
  }

  // § 170(b)(1)(D)(i): the lesser of 20 percent and 30 percent less "the amount of the contributions of
  // capital gain property to which subparagraph (C) applies". Such property is also under (B), "after
  // all other charitable contributions", so it takes only what (B) leaves.
  function Clause_170b1D_CapitalGainLimit(base: Dollars, underC: Cents, leftUnderB: Cents): Cents {
    Min(
      leftUnderB,
      Min(
        Clause_170b1H_PercentOfBase(LIMIT_b1DiI.value, base),
        Pos(Clause_170b1H_PercentOfBase(LIMIT_b1DiII.value, base) - underC)))
  }

  // § 170(b)(1)(E)(i): "the excess of 50 percent of the taxpayer's contribution base over the amount of
  // all other charitable contributions allowable under this paragraph."
  function Clause_170b1E_ConservationLimit(base: Dollars, allOthers: Cents): Cents {
    Pos(Clause_170b1H_PercentOfBase(LIMIT_b1Ei.value, base) - allOthers)
  }

  // The deduction of each category before the floor of (b)(1)(I).
  function Clause_170b1_Limits(p: Pools, base: Dollars, taxYear: int): Pools {
    var cashFirst := !Clause_70425c_Applies(ACTIVE_CASH_ORDER_RULE.chosen, taxYear);
    var cashAlone := Clause_170d1A_Take(p.cash, Clause_170b1Gi_CashLimit(base, 0, taxYear));
    var limitA := Clause_170b1Giii_PublicCharityLimit(base, Taken(cashAlone), taxYear);
    var public := Clause_170b1C_PublicCharityGifts(p, base, limitA);
    var cash :=
      if cashFirst then cashAlone
      else Clause_170d1A_Take(p.cash,
        Clause_170b1Gi_CashLimit(base, Taken(public.property) + Taken(public.capitalGain), taxYear));
    var allowableA := Clause_170b1BiiI_AllowableUnderA(p, public, limitA, ACTIVE_CARRIED_GAIN_RULE.chosen);
    var limitB := Min(
      Clause_170b1Bi_Limit(base, ACTIVE_OTHER_DONEE_RULE.chosen),
      Clause_170b1Bii_Room(base, allowableA, Taken(cash), taxYear));
    var other := Clause_170d1A_Take(p.other, limitB);
    var otherGain := Clause_170d1A_Take(p.otherGain,
      Clause_170b1D_CapitalGainLimit(
        base, Taken(p.capitalGain), limitB - Taken(other)));
    var conservation := Clause_170d1A_Take(p.conservation,
      Clause_170b1E_ConservationLimit(
        base,
        Taken(cash) + Taken(public.property) + Taken(public.capitalGain) + Taken(other) + Taken(otherGain)));
    Pools(cash, public.property, public.capitalGain, other, otherGain, conservation)
  }

  function TotalTaken(p: Pools): Cents {
    Taken(p.cash) + Taken(p.property) + Taken(p.capitalGain) + Taken(p.other) + Taken(p.otherGain) + Taken(p.conservation)
  }

  // § 170(b)(1)(I): "allowed only to the extent that the aggregate of such contributions exceeds 0.5
  // percent of the taxpayer's contribution base", for years after 2025.
  function Clause_170b1I_Floor(base: Dollars, taxYear: int): Cents {
    if Clause_70425c_Applies(ACTIVE_FLOOR_RULE.chosen, taxYear)
    then RoundRatio(Clause_170b1H_PercentOfBase(1, base), HALVES)
    else 0
  }

  // What the floor takes from one category, this year's gifts first, and what is left of the floor.
  function LessFloor(p: Pool, floor: Cents): Pool {
    Pool(Pos(p.now - floor), Pos(p.carried - Pos(floor - p.now)))
  }

  function FloorLeft(p: Pool, floor: Cents): Cents { Pos(floor - Taken(p)) }

  // § 170(b)(1)(I)(i) to (vi): the floor falls on (D), then (C), (B), (E), (A) and (G).
  function Clause_170b1I_AfterFloor(p: Pools, floor: Cents): Pools {
    var afterD := FloorLeft(p.otherGain, floor);
    var afterC := FloorLeft(p.capitalGain, afterD);
    var afterB := FloorLeft(p.other, afterC);
    var afterE := FloorLeft(p.conservation, afterB);
    var afterA := FloorLeft(p.property, afterE);
    Pools(
      cash := LessFloor(p.cash, afterA),
      property := LessFloor(p.property, afterE),
      capitalGain := LessFloor(p.capitalGain, afterD),
      other := LessFloor(p.other, afterC),
      otherGain := LessFloor(p.otherGain, floor),
      conservation := LessFloor(p.conservation, afterB)
    )
  }

  // § 170(a)(1): the deduction of each category.
  function Clause_170a1_Deduction(f: Facts, taxYear: int): Pools {
    Clause_170b1I_AfterFloor(
      Clause_170b1_Limits(PoolsOf(f), f.contributionBase, taxYear),
      Clause_170b1I_Floor(f.contributionBase, taxYear))
  }

  // ---------------------------------------------------------------------------
  // Schedule A lines 11 to 14
  // ---------------------------------------------------------------------------

  function ToDollars(amount: Cents): Dollars { RoundRatio(amount, CENTS_PER_DOLLAR) }

  // (B) limits cash and property to other donees as one amount, and no text says which part is on
  // line 11 and which on line 12. Cash takes it first. Line 14 is the same either way.
  function CashOfOther(f: Facts, d: Pools): Cents { Min(d.other.now, f.cashToOtherDonees) }

  function Line11(f: Facts, d: Pools): Dollars { ToDollars(d.cash.now + CashOfOther(f, d)) }

  function Line12(f: Facts, d: Pools): Dollars {
    ToDollars(d.property.now + d.capitalGain.now + (d.other.now - CashOfOther(f, d)) + d.otherGain.now + d.conservation.now)
  }

  function Line13(d: Pools): Dollars {
    ToDollars(d.cash.carried + d.property.carried + d.capitalGain.carried
      + d.other.carried + d.otherGain.carried + d.conservation.carried)
  }

  // ---------------------------------------------------------------------------
  // 4. What carries to the next year: § 170(d)(1)(A) and the carryover rules of (b)(1)
  // ---------------------------------------------------------------------------

  // § 170(d)(1)(A)(ii): "the portion of such excess not treated ... as a charitable contribution". The
  // oldest year is used first, and a year whose last year is this one does not carry further.
  function Clause_170d1Aii_UnusedCarryover(xs: seq<Carryover>, used: Cents, years: int, taxYear: int): Cents {
    if |xs| == 0 then 0
    else
      var usedHere := Min(xs[0].amount, used);
      (if xs[0].year + years > taxYear then xs[0].amount - usedHere else 0)
      + Clause_170d1Aii_UnusedCarryover(xs[1..], used - usedHere, years, taxYear)
  }

  // This year's excess over its limit, and what is left of the earlier years.
  function CarriesOver(pool: Pool, taken: Pool, xs: seq<Carryover>, years: int, taxYear: int): Cents {
    pool.now - taken.now + Clause_170d1Aii_UnusedCarryover(xs, taken.carried, years, taxYear)
  }

  function PropertyCarryovers(f: Facts): seq<Carryover> {
    if f.electsReduction
    then InOrderOfTime(f.carryovers.property, Clause_170b1Ciii_RefiguredCarryovers(f.carryovers.capitalGain))
    else f.carryovers.property
  }

  // Two lists in order of time, as one.
  function InOrderOfTime(xs: seq<Carryover>, ys: seq<Carryover>): seq<Carryover> {
    if |xs| == 0 then ys
    else if |ys| == 0 then xs
    else if xs[0].year <= ys[0].year then [xs[0]] + InOrderOfTime(xs[1..], ys)
    else [ys[0]] + InOrderOfTime(xs, ys[1..])
  }

  function CarriedToNextYear(f: Facts, taxYear: int): NextYearTotals {
    var p := PoolsOf(f);
    var t := Clause_170b1_Limits(p, f.contributionBase, taxYear);
    var c := f.carryovers;
    var five := CARRYOVER_YEARS_d1A.value;
    NextYearTotals(
      cash := CarriesOver(p.cash, t.cash, c.cash, five, taxYear),
      property := CarriesOver(p.property, t.property, PropertyCarryovers(f), five, taxYear),
      capitalGain := CarriesOver(p.capitalGain, t.capitalGain,
        if f.electsReduction then [] else AsCarryovers(c.capitalGain), five, taxYear),
      otherDonees := Clause_170b1B_CarryoverAllowed(
        CarriesOver(p.other, t.other, c.otherDonees, five, taxYear), ACTIVE_OTHER_DONEE_RULE.chosen),
      otherDoneesCapitalGain := CarriesOver(p.otherGain, t.otherGain, c.otherDoneesCapitalGain, five, taxYear),
      conservation := CarriesOver(p.conservation, t.conservation, c.conservation,
        CARRYOVER_YEARS_b1Eii.value, taxYear)
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate NonNegativeGift(g: PropertyGift) {
    && g.fairMarketValue >= 0 && g.amountReceived >= 0 && g.basis >= 0
    && g.ordinaryGainOnSale >= 0 && g.stateTaxCredit >= 0
    && (g.fraction.LaterFraction? ==> g.fraction.valueAtFirstGift >= 0)
    && (g.vehicleUse.SoldByDonee? ==> g.vehicleUse.grossProceeds >= 0)
  }

  // § 170(d)(1)(A): "in each of the 5 succeeding taxable years in order of time".
  predicate Clause_170d1A_InOrderOfTime(xs: seq<Carryover>, years: int, taxYear: int) {
    && (forall i :: 0 <= i < |xs| ==> xs[i].amount >= 0 && xs[i].year < taxYear <= xs[i].year + years)
    && (forall i :: 0 < i < |xs| ==> xs[i - 1].year <= xs[i].year)
  }

  predicate ValidCarryovers(c: Carryovers, taxYear: int) {
    var five := CARRYOVER_YEARS_d1A.value;
    && Clause_170d1A_InOrderOfTime(c.cash, five, taxYear)
    && Clause_170d1A_InOrderOfTime(c.property, five, taxYear)
    && Clause_170d1A_InOrderOfTime(AsCarryovers(c.capitalGain), five, taxYear)
    && Clause_170d1A_InOrderOfTime(c.otherDonees, five, taxYear)
    && Clause_170d1A_InOrderOfTime(c.otherDoneesCapitalGain, five, taxYear)
    && Clause_170d1A_InOrderOfTime(c.conservation, CARRYOVER_YEARS_b1Eii.value, taxYear)
  }

  predicate ValidGifts(f: Facts) {
    && f.cashToPublicCharities >= 0 && f.cashToOtherDonees >= 0
    && f.cashFromEntities >= 0 && f.propertyStatedAsTotal >= 0
    && (forall i :: 0 <= i < |f.gifts| ==> NonNegativeGift(f.gifts[i]))
  }

  predicate ValidFacts(f: Facts) {
    ValidGifts(f) && ValidCarryovers(f.carryovers, TAX_YEAR)
  }

  predicate HasTheForm8283ItNeeds(f: Facts, r: ReturnSnapshot) {
    r.form8283Attached
      || (!Clause_170f11B_NeedsForm8283(f, ACTIVE_DESCRIPTION_RULE.chosen)
          && !Clause_Reg170A16f3_CarryoverNeedsForm8283(f))
  }

  predicate ReturnObeys_IRC_170(f: Facts, r: ReturnSnapshot) {
    var d := Clause_170a1_Deduction(f, TAX_YEAR);
    && ValidFacts(f)
    && r.line11Cash == Line11(f, d)
    && r.line12Property == Line12(f, d)
    && r.line13Carryover == Line13(d)
    && r.line14Total == r.line11Cash + r.line12Property + r.line13Carryover
    && HasTheForm8283ItNeeds(f, r)
    && (r.nextYear.Stated? ==> r.nextYear.carryovers == CarriedToNextYear(f, TAX_YEAR))
  }

  function CheckAmount(clause: string, reason: string, expected: int, actual: int): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation("IRC_170", clause, reason, expected, actual)]
  }

  function CheckRule(clause: string, reason: string, holds: bool): seq<ClauseViolation> {
    if holds then [] else [ClauseViolation("IRC_170", clause, reason, 1, 0)]
  }

  function CheckNextYear(expected: NextYearTotals, actual: NextYearTotals): seq<ClauseViolation>
    ensures |CheckNextYear(expected, actual)| == 0 ==> actual == expected
  {
    CheckAmount("170(b)(1)(G)(ii)", "Cash carried to next year (cents)", expected.cash, actual.cash)
    + CheckAmount("170(d)(1)(A)", "Property carried to next year (cents)", expected.property, actual.property)
    + CheckAmount("170(b)(1)(C)(ii)", "Capital gain property carried to next year (cents)", expected.capitalGain, actual.capitalGain)
    + CheckAmount("170(b)(1)(B)/carryover", "Gifts to other donees carried to next year (cents)", expected.otherDonees, actual.otherDonees)
    + CheckAmount("170(b)(1)(D)(ii)", "Capital gain property to other donees carried to next year (cents)", expected.otherDoneesCapitalGain, actual.otherDoneesCapitalGain)
    + CheckAmount("170(b)(1)(E)(ii)", "Conservation contributions carried to next year (cents)", expected.conservation, actual.conservation)
  }

  function Check_IRC_170(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_170(f, r)| == 0 ==> ReturnObeys_IRC_170(f, r)
  {
    var d := Clause_170a1_Deduction(f, TAX_YEAR);
    CheckRule("facts/gifts", "An amount in the facts is below 0", ValidGifts(f))
    + CheckRule("170(d)(1)(A)/years", "A carryover is too old, is below 0 or is out of order", ValidCarryovers(f.carryovers, TAX_YEAR))
    + CheckAmount("170(b)(1)/line 11", "Gifts by cash or check", Line11(f, d), r.line11Cash)
    + CheckAmount("170(b)(1)/line 12", "Gifts other than by cash or check", Line12(f, d), r.line12Property)
    + CheckAmount("170(d)(1)/line 13", "Carryover from earlier years", Line13(d), r.line13Carryover)
    + CheckAmount("170(a)(1)/line 14", "Total gifts", r.line11Cash + r.line12Property + r.line13Carryover, r.line14Total)
    + CheckRule("170(f)(11)(B)", "A gift needs Form 8283, and the return has none", HasTheForm8283ItNeeds(f, r))
    + (if r.nextYear.Stated? then CheckNextYear(CarriedToNextYear(f, TAX_YEAR), r.nextYear.carryovers) else [])
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Compiled Citations
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_170o2_Value", [IrsSourceIds.USC_s170__o_2, IrsSourceIds.USC_s170__o_4]),
      ClauseCitation("Clause_170e2_BasisGiven", [IrsSourceIds.USC_s170__e_2]),
      ClauseCitation("Clause_170e1A_OtherGain", [IrsSourceIds.USC_s170__e_1_A, IrsSourceIds.USC_s170__e_1_cont]),
      ClauseCitation("Clause_170b1Civ_CapitalGainProperty", [IrsSourceIds.USC_s170__b_1_C_iv]),
      ClauseCitation("Clause_6050La2A_ClaimedValue", [IrsSourceIds.USC_s6050l__a_2, IrsSourceIds.USC_s170__e_7_C]),
      ClauseCitation("Clause_170e1Bi_UseReducesGift", [
        IrsSourceIds.USC_s170__e_1_B_i,
        IrsSourceIds.USC_s170__e_7_C,
        IrsSourceIds.USC_s6050l__a_2,
        IrsSourceIds.CORPUS_irs_pub_526_2025__capital_gain_property__b03,
        IrsSourceIds.CORPUS_irs_pub_526_2025__capital_gain_property__b04
      ]),
      ClauseCitation("Clause_170e1Bii_FoundationReducesGift", [IrsSourceIds.USC_s170__e_1_B_ii, IrsSourceIds.USC_s170__e_5_A]),
      ClauseCitation("Clause_170e5B_QualifiedAppreciatedStock", [IrsSourceIds.USC_s170__e_5_B]),
      ClauseCitation("Clause_170e1B_Applies", [
        IrsSourceIds.USC_s170__e_1_B,
        IrsSourceIds.USC_s170__e_1_B_iii,
        IrsSourceIds.USC_s170__e_1_B_iv,
        IrsSourceIds.USC_s170__e_1_B_cont
      ]),
      ClauseCitation("Clause_170b1Ciii_ElectionReducesGift", [IrsSourceIds.USC_s170__b_1_C_iii]),
      ClauseCitation("Clause_170e1_ReducedContribution", [IrsSourceIds.USC_s170__e_1]),
      ClauseCitation("Clause_170f12A_Applies", [
        IrsSourceIds.USC_s170__f_12_A,
        IrsSourceIds.CORPUS_irs_pub_526_2025__cars_boats_and_airplanes__b01
      ]),
      ClauseCitation("Clause_170f12Ai_WithoutAcknowledgment", [IrsSourceIds.USC_s170__f_12_A]),
      ClauseCitation("Clause_170f12A_Vehicle", [
        IrsSourceIds.USC_s170__f_12_A,
        IrsSourceIds.CORPUS_irs_pub_526_2025__cars_boats_and_airplanes__b05
      ]),
      ClauseCitation("Clause_Reg170A1h3_StateTaxCredit", [
        IrsSourceIds.CFR_s1_170a_1__h_3_i,
        IrsSourceIds.CFR_s1_170a_1__h_3_vi
      ]),
      ClauseCitation("Clause_170f16_Clothing", [IrsSourceIds.USC_s170__f_16_A, IrsSourceIds.USC_s170__f_16_C]),
      ClauseCitation("Clause_170f11F_SimilarItemsClaimed", [IrsSourceIds.USC_s170__f_11_F]),
      ClauseCitation("Clause_170f11AiiI_ReadilyValued", [IrsSourceIds.USC_s170__f_11_A]),
      ClauseCitation("Clause_170f11C_AppraisalMet", [IrsSourceIds.USC_s170__f_11_C]),
      ClauseCitation("Clause_170f11D_AppraisalAttachedMet", [IrsSourceIds.USC_s170__f_11_D]),
      ClauseCitation("Clause_170f11A_Proved", [IrsSourceIds.USC_s170__f_11_A, IrsSourceIds.USC_s170__f_11_G]),
      ClauseCitation("Clause_170f11B_NeedsForm8283", [
        IrsSourceIds.USC_s170__f_11_B,
        IrsSourceIds.CORPUS_irs_8283_face_2025__face_header__b01,
        IrsSourceIds.CORPUS_irs_8283_inst_2025__who_must_file__b01
      ]),
      ClauseCitation("Clause_Reg170A16f3_CarryoverNeedsForm8283", [IrsSourceIds.CFR_s1_170a_16__f_3]),
      ClauseCitation("Clause_170b1_CategoryOf", [
        IrsSourceIds.USC_s170__b_1_A,
        IrsSourceIds.USC_s170__b_1_B,
        IrsSourceIds.USC_s170__b_1_C_i,
        IrsSourceIds.USC_s170__b_1_D_i,
        IrsSourceIds.USC_s170__b_1_E_iii,
        IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b02
      ]),
      ClauseCitation("Clause_170b1Ciii_RefiguredCarryovers", [
        IrsSourceIds.USC_s170__b_1_C_iii,
        IrsSourceIds.CFR_s1_170a_8__d_2_i_B
      ]),
      ClauseCitation("Clause_70425c_Applies", [IrsSourceIds.CORPUS_irs_pub_526_2025__preamble__b01]),
      ClauseCitation("Clause_170b1H_PercentOfBase", [IrsSourceIds.USC_s170__b_1_H]),
      ClauseCitation("Clause_170d1A_Take", [IrsSourceIds.USC_s170__d_1_A]),
      ClauseCitation("Clause_170b1Gi_CashLimit", [IrsSourceIds.USC_s170__b_1_G_i]),
      ClauseCitation("Clause_170b1Giii_PublicCharityLimit", [IrsSourceIds.USC_s170__b_1_A_cont, IrsSourceIds.USC_s170__b_1_G_iii]),
      ClauseCitation("Clause_170d1Ai_PropertyCarryoverRoom", [
        IrsSourceIds.USC_s170__d_1_A_i,
        IrsSourceIds.CFR_s1_170a_10__b_2_i,
        IrsSourceIds.CFR_s1_170a_10__b_2_iii_cont
      ]),
      ClauseCitation("Clause_170b1C_PublicCharityGifts", [
        IrsSourceIds.USC_s170__b_1_C_i,
        IrsSourceIds.USC_s170__b_1_C_ii,
        IrsSourceIds.CFR_s1_170a_10__c_2_i,
        IrsSourceIds.CFR_s1_170a_10__c_2_ii
      ]),
      ClauseCitation("Clause_170b1BiiI_AllowableUnderA", [
        IrsSourceIds.USC_s170__b_1_B,
        IrsSourceIds.CFR_s1_170a_8__c_2_ii,
        IrsSourceIds.CFR_s1_170a_8__f_ex12_p3
      ]),
      ClauseCitation("Clause_170b1Bi_Limit", [IrsSourceIds.USC_s170__b_1_B]),
      ClauseCitation("Clause_170b1B_CarryoverAllowed", [IrsSourceIds.USC_s170__b_1_B, IrsSourceIds.CFR_s1_170a_10__a_1]),
      ClauseCitation("Clause_170b1Bii_Room", [IrsSourceIds.USC_s170__b_1_B]),
      ClauseCitation("Clause_170b1D_CapitalGainLimit", [IrsSourceIds.USC_s170__b_1_D_i, IrsSourceIds.USC_s170__b_1_D_cont]),
      ClauseCitation("Clause_170b1E_ConservationLimit", [IrsSourceIds.USC_s170__b_1_E_i]),
      ClauseCitation("Clause_170b1_Limits", [IrsSourceIds.USC_s170__b_1]),
      ClauseCitation("Clause_170b1I_Floor", [IrsSourceIds.USC_s170__b_1_I]),
      ClauseCitation("Clause_170b1I_AfterFloor", [IrsSourceIds.USC_s170__b_1_I]),
      ClauseCitation("Clause_170a1_Deduction", [IrsSourceIds.USC_s170__a_1]),
      ClauseCitation("Clause_170d1Aii_UnusedCarryover", [
        IrsSourceIds.USC_s170__d_1_A_ii,
        IrsSourceIds.USC_s170__b_1_D_ii,
        IrsSourceIds.USC_s170__b_1_E_ii,
        IrsSourceIds.USC_s170__b_1_G_ii
      ]),
      ClauseCitation("Clause_170d1A_InOrderOfTime", [IrsSourceIds.USC_s170__d_1_A])
    ]
  }

  function ForOneReason(blockIds: seq<string>, reason: string): seq<OutOfScopeBlock> {
    if |blockIds| == 0 then [] else [OutOfScopeBlock(blockIds[0], reason)] + ForOneReason(blockIds[1..], reason)
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_170_MultiTierCharity",
      coveredSections := [IrsSourceIds.SEC_USC_s170],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScope()
    )
  }

  // Three kinds of reason. "Not a rule for an individual's return"; "A stated fact" (the engine takes
  // it as an input); "Not covered" (it can change a dollar, and this module does not check it).
  function OutOfScope(): seq<OutOfScopeBlock> {
    ForOneReason([
      IrsSourceIds.USC_s170__a_2, IrsSourceIds.USC_s170__b_2, IrsSourceIds.USC_s170__b_2_A,
      IrsSourceIds.USC_s170__b_2_B_cont, IrsSourceIds.USC_s170__b_2_B_i, IrsSourceIds.USC_s170__b_2_B_ii,
      IrsSourceIds.USC_s170__b_2_C, IrsSourceIds.USC_s170__b_2_D, IrsSourceIds.USC_s170__d_2_A,
      IrsSourceIds.USC_s170__d_2_B, IrsSourceIds.USC_s170__d_2_C, IrsSourceIds.USC_s170__d_2_D,
      IrsSourceIds.USC_s170__e_4_A, IrsSourceIds.USC_s170__e_4_B, IrsSourceIds.USC_s170__e_4_C, IrsSourceIds.USC_s170__e_4_D
    ], "Not a rule for an individual's return: it applies to corporations.")
    + ForOneReason([
      IrsSourceIds.USC_s170__b_1_A_i, IrsSourceIds.USC_s170__b_1_A_ii, IrsSourceIds.USC_s170__b_1_A_iii,
      IrsSourceIds.USC_s170__b_1_A_iv, IrsSourceIds.USC_s170__b_1_A_v, IrsSourceIds.USC_s170__b_1_A_vi,
      IrsSourceIds.USC_s170__b_1_A_vii, IrsSourceIds.USC_s170__b_1_A_viii, IrsSourceIds.USC_s170__b_1_A_ix,
      IrsSourceIds.USC_s170__b_1_A_x, IrsSourceIds.USC_s170__b_1_F, IrsSourceIds.USC_s170__b_1_F_i,
      IrsSourceIds.USC_s170__b_1_F_ii, IrsSourceIds.USC_s170__b_1_F_iii, IrsSourceIds.USC_s170__b_1_F_iii_p2
    ], "A stated fact: the taxpayer says whether a donee is a 50 percent limit organization (toPublicCharity).")
    + ForOneReason([
      IrsSourceIds.USC_s170__c, IrsSourceIds.USC_s170__c_1, IrsSourceIds.USC_s170__c_2,
      IrsSourceIds.USC_s170__c_2_A, IrsSourceIds.USC_s170__c_2_B, IrsSourceIds.USC_s170__c_2_C,
      IrsSourceIds.USC_s170__c_2_D, IrsSourceIds.USC_s170__c_2_cont, IrsSourceIds.USC_s170__c_3,
      IrsSourceIds.USC_s170__c_4, IrsSourceIds.USC_s170__c_5, IrsSourceIds.USC_s170__c_6,
      IrsSourceIds.USC_s170__c_cont, IrsSourceIds.USC_s170__f_1, IrsSourceIds.USC_s170__f_18
    ], "A stated fact: the engine takes each stated gift as a gift to a qualified organization.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_8_A, IrsSourceIds.USC_s170__f_8_B, IrsSourceIds.USC_s170__f_8_C,
      IrsSourceIds.USC_s170__f_8_D, IrsSourceIds.USC_s170__f_17
    ], "Not covered: a gift with no acknowledgment or bank record gives no deduction. The engine does not ask for these records; the intake must.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_11_E, IrsSourceIds.USC_s170__f_11_E_i, IrsSourceIds.USC_s170__f_11_E_ii,
      IrsSourceIds.USC_s170__f_11_E_iii, IrsSourceIds.USC_s170__f_11_H
    ], "A stated fact: whether an appraisal and its appraiser are qualified (qualifiedAppraisal).")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_12_B, IrsSourceIds.USC_s170__f_12_B_i, IrsSourceIds.USC_s170__f_12_B_ii,
      IrsSourceIds.USC_s170__f_12_B_iii, IrsSourceIds.USC_s170__f_12_B_iv, IrsSourceIds.USC_s170__f_12_B_v,
      IrsSourceIds.USC_s170__f_12_B_vi, IrsSourceIds.USC_s170__f_12_C, IrsSourceIds.USC_s170__f_12_D,
      IrsSourceIds.USC_s170__f_12_E, IrsSourceIds.USC_s170__f_12_F
    ], "A stated fact: the contents of the donee's acknowledgment for a vehicle, Form 1098-C (vehicleAcknowledged, vehicleUse).")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_16_B, IrsSourceIds.USC_s170__f_16_D, IrsSourceIds.USC_s170__f_16_E
    ], "A stated fact: what is a household item, and its condition (kind, goodUsedCondition).")
    + ForOneReason([
      IrsSourceIds.USC_s170__b_1_E_iv, IrsSourceIds.USC_s170__b_1_E_v
    ], "Not covered: the 100 percent limit of a qualified farmer or rancher. The engine reports a gap for a conservation gift above 20 percent of income on a return with Schedule F.")
    + ForOneReason([
      IrsSourceIds.USC_s170__d_1_B
    ], "A stated fact: a carryover comes in after this reduction (charitable.carryover_after_nol_carryback). The amounts carried to next year here do not apply it.")
    + ForOneReason([
      IrsSourceIds.USC_s170__d_1_C_i, IrsSourceIds.USC_s170__d_1_C_ii, IrsSourceIds.USC_s170__d_1_C_iii
    ], "Not in force for 2025: it carries forward what the 0.5 percent floor disallows, and the floor starts after 2025 (Pub. L. 119-21 section 70425(c)).")
    + ForOneReason([
      IrsSourceIds.USC_s170__p
    ], "Not in force for 2025: the deduction of a taxpayer who does not itemize starts after 2025 (Pub. L. 119-21 section 70424(b)).")
    + ForOneReason([
      IrsSourceIds.USC_s170__e_3_A, IrsSourceIds.USC_s170__e_3_A_i, IrsSourceIds.USC_s170__e_3_A_ii,
      IrsSourceIds.USC_s170__e_3_A_iii, IrsSourceIds.USC_s170__e_3_A_iv, IrsSourceIds.USC_s170__e_3_B,
      IrsSourceIds.USC_s170__e_3_C_cont, IrsSourceIds.USC_s170__e_3_C_i, IrsSourceIds.USC_s170__e_3_C_ii,
      IrsSourceIds.USC_s170__e_3_C_iii, IrsSourceIds.USC_s170__e_3_C_iv, IrsSourceIds.USC_s170__e_3_C_v,
      IrsSourceIds.USC_s170__e_3_C_vi, IrsSourceIds.USC_s170__e_3_D
    ], "Not covered: the larger deduction for food inventory of a business. The engine and this module deduct inventory at its basis.")
    + ForOneReason([
      IrsSourceIds.USC_s170__e_5_C
    ], "Not covered: gifts of more than 10 percent of a corporation's stock to a private foundation. The engine does not ask for the share.")
    + ForOneReason([
      IrsSourceIds.USC_s170__e_6, IrsSourceIds.USC_s170__k
    ], "Repealed: the block prints no rule.")
    + ForOneReason([
      IrsSourceIds.USC_s170__e_7_A, IrsSourceIds.USC_s170__e_7_B, IrsSourceIds.USC_s170__e_7_D,
      IrsSourceIds.USC_s170__o_3_A, IrsSourceIds.USC_s170__o_3_B
    ], "Not covered: income from the recapture of an earlier year's deduction. It is not on Schedule A lines 11 to 14.")
    + ForOneReason([
      IrsSourceIds.USC_s170__a_3, IrsSourceIds.USC_s170__f_2_A, IrsSourceIds.USC_s170__f_2_B,
      IrsSourceIds.USC_s170__f_2_C, IrsSourceIds.USC_s170__f_2_D, IrsSourceIds.USC_s170__f_3,
      IrsSourceIds.USC_s170__f_4, IrsSourceIds.USC_s170__f_7, IrsSourceIds.USC_s170__o_1
    ], "A stated fact: whether a future, trust or partial interest may be deducted, and its value (fairMarketValue).")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_5, IrsSourceIds.USC_s170__f_5_A, IrsSourceIds.USC_s170__f_5_B, IrsSourceIds.USC_s170__f_5_cont
    ], "Not covered: the reduction for a debt on the property and its prepaid interest. The engine does not ask for it.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_6, IrsSourceIds.USC_s170__f_9, IrsSourceIds.USC_s170__i,
      IrsSourceIds.USC_s170__j, IrsSourceIds.USC_s170__l
    ], "A stated fact: the cash gifts are the deductible amount, after the rules for expenses, mileage, travel, lobbying and athletic seats.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_10_A, IrsSourceIds.USC_s170__f_10_B, IrsSourceIds.USC_s170__f_10_C,
      IrsSourceIds.USC_s170__f_10_D, IrsSourceIds.USC_s170__f_10_E, IrsSourceIds.USC_s170__f_10_F_cont,
      IrsSourceIds.USC_s170__f_10_F_i, IrsSourceIds.USC_s170__f_10_F_ii, IrsSourceIds.USC_s170__f_10_F_iii,
      IrsSourceIds.USC_s170__f_10_F_iv, IrsSourceIds.USC_s170__f_10_G, IrsSourceIds.USC_s170__f_10_H,
      IrsSourceIds.USC_s170__f_10_I
    ], "Not covered: a gift tied to a personal benefit insurance contract gives no deduction. The engine does not ask about one.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_13, IrsSourceIds.USC_s170__f_14, IrsSourceIds.USC_s170__f_19_A,
      IrsSourceIds.USC_s170__f_19_B, IrsSourceIds.USC_s170__f_19_C, IrsSourceIds.USC_s170__h_1,
      IrsSourceIds.USC_s170__h_2, IrsSourceIds.USC_s170__h_3, IrsSourceIds.USC_s170__h_4_A,
      IrsSourceIds.USC_s170__h_4_B, IrsSourceIds.USC_s170__h_4_B_i, IrsSourceIds.USC_s170__h_4_B_ii,
      IrsSourceIds.USC_s170__h_4_B_iii, IrsSourceIds.USC_s170__h_4_C, IrsSourceIds.USC_s170__h_4_cont,
      IrsSourceIds.USC_s170__h_5, IrsSourceIds.USC_s170__h_6, IrsSourceIds.USC_s170__h_7_A,
      IrsSourceIds.USC_s170__h_7_B, IrsSourceIds.USC_s170__h_7_C, IrsSourceIds.USC_s170__h_7_D,
      IrsSourceIds.USC_s170__h_7_E, IrsSourceIds.USC_s170__h_7_F, IrsSourceIds.USC_s170__h_7_G
    ], "A stated fact: whether a gift is a qualified conservation contribution, and its value. The engine does not test these conditions.")
    + ForOneReason([
      IrsSourceIds.USC_s170__f_15
    ], "A stated fact: the basis of taxidermy is only the cost of preparing it (basis, with madeByDonor).")
    + ForOneReason([
      IrsSourceIds.USC_s170__g_1, IrsSourceIds.USC_s170__g_2, IrsSourceIds.USC_s170__g_3, IrsSourceIds.USC_s170__g_4,
      IrsSourceIds.USC_s170__n_1, IrsSourceIds.USC_s170__n_2, IrsSourceIds.USC_s170__n_3, IrsSourceIds.USC_s170__n_4
    ], "Not covered: the amounts for a student in the home and for a whaling captain. The engine has no question for them; the taxpayer states the result as cash.")
    + ForOneReason([
      IrsSourceIds.USC_s170__m_1, IrsSourceIds.USC_s170__m_2, IrsSourceIds.USC_s170__m_3, IrsSourceIds.USC_s170__m_4,
      IrsSourceIds.USC_s170__m_5, IrsSourceIds.USC_s170__m_6, IrsSourceIds.USC_s170__m_7, IrsSourceIds.USC_s170__m_8,
      IrsSourceIds.USC_s170__m_9, IrsSourceIds.USC_s170__m_10_A, IrsSourceIds.USC_s170__m_10_B,
      IrsSourceIds.USC_s170__m_10_C, IrsSourceIds.USC_s170__m_10_D
    ], "Not covered: the added deduction from the donee's income on intellectual property. The engine does not compute it.")
    + ForOneReason([
      IrsSourceIds.USC_s170__q_1, IrsSourceIds.USC_s170__q_2, IrsSourceIds.USC_s170__q_3, IrsSourceIds.USC_s170__q_4,
      IrsSourceIds.USC_s170__q_5, IrsSourceIds.USC_s170__q_6, IrsSourceIds.USC_s170__q_7, IrsSourceIds.USC_s170__q_8,
      IrsSourceIds.USC_s170__q_9
    ], "Cross-references to other sections: the block states no rule of its own.")
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  predicate NonNegativePool(p: Pool) { p.now >= 0 && p.carried >= 0 }

  predicate NonNegativePools(p: Pools) {
    && NonNegativePool(p.cash) && NonNegativePool(p.property) && NonNegativePool(p.capitalGain)
    && NonNegativePool(p.other) && NonNegativePool(p.otherGain) && NonNegativePool(p.conservation)
  }

  predicate PoolWithin(taken: Pool, given: Pool) {
    0 <= taken.now <= given.now && 0 <= taken.carried <= given.carried
  }

  // Each limit in steps of 10 percent. The proofs below then need no multiplication.
  lemma LimitsInTens(base: Dollars)
    ensures
      var ten := Clause_170b1H_PercentOfBase(CASH_DISREGARDED_b1BiiII.value, base);
      var twenty := ten + ten;
      && ten >= 0 && (base > 0 ==> ten > 0)
      && Clause_170b1H_PercentOfBase(LIMIT_b1DiI.value, base) == twenty
      && Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base) == twenty + ten
      && Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base) == twenty + twenty + ten
      && Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base) == twenty + twenty + twenty
  {
    reveal Clause_170b1H_PercentOfBase();
  }

  // No category deducts more than was given or carried into it, and none is below 0.
  lemma Theorem_NothingAboveWhatWasGiven(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      && PoolWithin(t.cash, p.cash) && PoolWithin(t.property, p.property)
      && PoolWithin(t.capitalGain, p.capitalGain) && PoolWithin(t.other, p.other)
      && PoolWithin(t.otherGain, p.otherGain) && PoolWithin(t.conservation, p.conservation)
  {
    LimitsInTens(base);
  }

  // The whole deduction, carryovers included, is at most 60 percent of the base; with no cash to
  // public charities it is at most 50 percent. Cash above 50 percent leaves no room for any other gift.
  lemma Theorem_OverallLimit(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      && TotalTaken(t) <= Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base)
      && TotalTaken(t) <= Max(Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base), Taken(t.cash))
  {
    LimitsInTens(base);
  }

  // The two 30 percent limits and the 20 percent limit hold with the carryovers inside them.
  lemma Theorem_CategoryLimits(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      && Taken(t.capitalGain) <= Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base)
      && Taken(t.other) + Taken(t.otherGain) <= Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base)
      && Taken(t.otherGain) <= Clause_170b1H_PercentOfBase(LIMIT_b1DiI.value, base)
      && Taken(t.capitalGain) + Taken(t.otherGain) <= Clause_170b1H_PercentOfBase(LIMIT_b1DiII.value, base)
  {
    LimitsInTens(base);
  }

  // Pub. 526, Limits on Deductions: "If your total contributions for the year are 20% or less of your
  // AGI ... The remaining limits discussed in this section don't apply to you."
  lemma Theorem_NoLimitAtTwentyPercentOfBase(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires TotalTaken(p) <= Clause_170b1H_PercentOfBase(LIMIT_b1DiI.value, base)
    ensures Clause_170b1_Limits(p, base, TAX_YEAR) == p
  {
    LimitsInTens(base);
  }

  // Pub. 526 Worksheet 2 (its lines 13, 17, 24, 30, 40, 45), which is for a year with no carryover.
  // The worksheet subtracts allowed amounts where the statute subtracts contributions; the results agree.
  function Worksheet2(p: Pools, base: Dollars): Pools {
    var line15 := Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base);
    var line22 := Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base);
    var line13 := Min(p.cash.now, Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base));
    var line17 := Min(p.property.now, Pos(line15 - line13));
    var line20 := p.capitalGain.now + p.property.now + p.cash.now;
    var line24 := Min(Pos(line15 - line20), Min(line22, p.other.now));
    var line28 := Pos(line15 - (p.property.now + p.cash.now));
    var line30 := Min(p.capitalGain.now, Min(line28, line22));
    var line34 := Pos(line15 - (line13 + line17 + line24 + line30));
    var line38 := Clause_170b1H_PercentOfBase(LIMIT_b1DiI.value, base);
    var line40 := Min(line34, Min(Pos(line22 - line24), Min(Pos(line22 - line30), Min(line38, p.otherGain.now))));
    var line45 := Min(p.conservation.now, Pos(line15 - (line13 + line17 + line24 + line30 + line40)));
    Pools(Pool(line13, 0), Pool(line17, 0), Pool(line30, 0), Pool(line24, 0), Pool(line40, 0), Pool(line45, 0))
  }

  predicate NoCarryover(p: Pools) {
    && p.cash.carried == 0 && p.property.carried == 0 && p.capitalGain.carried == 0
    && p.other.carried == 0 && p.otherGain.carried == 0 && p.conservation.carried == 0
  }

  lemma Theorem_Worksheet2(p: Pools, base: Dollars)
    requires NonNegativePools(p) && NoCarryover(p)
    ensures Clause_170b1_Limits(p, base, TAX_YEAR) == Worksheet2(p, base)
  {
    LimitsInTens(base);
  }

  // What a carryover list deducts and what it still carries add up to the list, when no year ends.
  lemma Theorem_CarryoverIsNotLost(xs: seq<Carryover>, used: Cents, years: int, taxYear: int)
    requires forall i :: 0 <= i < |xs| ==> xs[i].amount >= 0 && xs[i].year + years > taxYear
    requires 0 <= used <= SumCarried(xs)
    ensures Clause_170d1Aii_UnusedCarryover(xs, used, years, taxYear) == SumCarried(xs) - used
  {
    if |xs| > 0 {
      var usedHere := Min(xs[0].amount, used);
      if usedHere == used {
        SumCarriedNonNegative(xs[1..]);
      }
      Theorem_CarryoverIsNotLost(xs[1..], used - usedHere, years, taxYear);
    }
  }

  lemma SumCarriedNonNegative(xs: seq<Carryover>)
    requires forall i :: 0 <= i < |xs| ==> xs[i].amount >= 0
    ensures SumCarried(xs) >= 0
  {
    if |xs| > 0 {
      SumCarriedNonNegative(xs[1..]);
    }
  }

  // § 170(f)(11)(A): property with a claimed deduction over $5,000 that needs an appraisal and has none
  // is not a contribution, so it is in no limit and carries to no year.
  lemma Theorem_NoAppraisalNoDeduction(g: PropertyGift, elects: bool)
    requires g.kind == OtherTangiblePersonal || g.kind == OtherProperty
    requires !g.qualifiedAppraisal && !g.reasonableCause && !g.givenByEntity
    requires ClaimedDeduction(g, [g], elects) > APPRAISAL_OVER_f11C.value * CENTS_PER_DOLLAR
    ensures Contribution(g, [g], elects) == 0
    ensures ContributionsIn(Clause_170b1_CategoryOf(g, [g], elects), [g], [g], elects) == 0
  {
    assert Clause_170f11F_SimilarItemsClaimed([g][1..], [g], g.similarItems, elects) == 0;
    assert Clause_170f11F_SimilarItemsClaimed([g], [g], g.similarItems, elects) == ClaimedDeduction(g, [g], elects);
    assert ContributionsIn(Clause_170b1_CategoryOf(g, [g], elects), [g][1..], [g], elects) == 0;
  }

  // § 170(b)(1)(D) and (e)(1)(B)(ii): land held for years and given to a private foundation deducts its
  // basis, and it is still capital gain property under the 20 percent limit.
  lemma Theorem_ReducedGiftToFoundationIsCapitalGainProperty(g: PropertyGift, elects: bool)
    requires g.kind == OtherProperty && g.toPrivateFoundation && !g.toPublicCharity
    requires g.fraction == FirstOrOnlyGift && g.amountReceived == 0
    requires g.heldOverOneYear && !g.madeByDonor && g.ordinaryGainOnSale == 0
    requires 0 <= g.basis < g.fairMarketValue
    ensures Clause_170e1_ReducedContribution(g, [g], elects) == g.basis
    ensures Clause_170b1_CategoryOf(g, [g], elects) == CapitalGainToOtherDonee
  {}

  // § 170(e)(5)(B): listed stock given to a private foundation deducts its value, and a listed bond its basis.
  lemma Theorem_OnlyStockIsQualifiedAppreciatedStock(g: PropertyGift)
    requires g.toPrivateFoundation && !g.toPublicCharity
    requires g.fraction == FirstOrOnlyGift && g.amountReceived == 0
    requires g.heldOverOneYear && !g.madeByDonor && g.ordinaryGainOnSale == 0
    requires 0 <= g.basis < g.fairMarketValue
    ensures g.kind == ListedStock ==> Clause_170e1_ReducedContribution(g, [g], false) == g.fairMarketValue
    ensures g.kind == OtherListedSecurity ==> Clause_170e1_ReducedContribution(g, [g], false) == g.basis
  {}

  const NO_GIFTS := Pools(Pool(0, 0), Pool(0, 0), Pool(0, 0), Pool(0, 0), Pool(0, 0), Pool(0, 0))

  predicate Empty(p: Pool) { p.now == 0 && p.carried == 0 }

  // The limits of 2025 for the gifts to public charities and to other donees, stage by stage. The
  // proofs below use these equations in place of the whole definition.
  lemma StagesFor2025(p: Pools, base: Dollars)
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      var fifty := Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base);
      var limitA := Pos(fifty - Taken(t.cash));
      var public := Clause_170b1C_PublicCharityGifts(p, base, limitA);
      && t.cash == Clause_170d1A_Take(p.cash, Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base))
      && t.property == public.property && t.capitalGain == public.capitalGain
      && t.other == Clause_170d1A_Take(p.other,
          Min(Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base),
              Pos(Clause_170b1H_PercentOfBase(LIMIT_b1Bii.value, base)
                  - (Clause_170b1BiiI_AllowableUnderA(p, public, limitA, WholeCarryover) + Taken(t.cash)))))
  {
    hide Min, Max, Pos, Clause_170d1A_Take, Clause_170b1C_PublicCharityGifts, Clause_170b1BiiI_AllowableUnderA, Taken;
  }

  // Property alone, this year's and carried over, deducts in full up to 50 percent.
  lemma {:isolate_assertions} Theorem_PropertyWithinItsLimit(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires Empty(p.cash) && Empty(p.capitalGain) && Empty(p.other) && Empty(p.otherGain) && Empty(p.conservation)
    requires Taken(p.property) <= Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
    ensures TotalTaken(Clause_170b1_Limits(p, base, TAX_YEAR)) == Taken(p.property)
  {
    var t := Clause_170b1_Limits(p, base, TAX_YEAR);
    LimitsInTens(base);
    StagesFor2025(p, base);
    Theorem_NothingAboveWhatWasGiven(p, base);
    hide Clause_170b1_Limits;
    assert Empty(t.cash);
    assert t.property.now == p.property.now;
    assert t.property.carried == p.property.carried;
    assert Empty(t.capitalGain) && Empty(t.other) && Empty(t.otherGain) && Empty(t.conservation);
  }

  // Pub. 526, Carryovers: "A carryover of a contribution to a 50% limit organization must be used before
  // contributions in the current year to organizations other than 50% limit organizations." The whole
  // carryover takes the room, also the part above its own 30 percent limit that is not deducted.
  lemma {:isolate_assertions} Theorem_CarryoverBeforeOtherDonees(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires Empty(p.property) && Empty(p.otherGain) && Empty(p.conservation)
    requires p.cash.carried == 0 && p.capitalGain.now == 0 && p.other.carried == 0
    requires p.other.now <= Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base)
    requires p.cash.now + p.capitalGain.carried
      <= Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
      <= p.cash.now + p.capitalGain.carried + p.other.now
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      && t.capitalGain.carried == Min(p.capitalGain.carried, Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base))
      && t.other.now == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base) - p.cash.now - p.capitalGain.carried
      && TotalTaken(t) == p.cash.now + t.capitalGain.carried + t.other.now
  {
    var t := Clause_170b1_Limits(p, base, TAX_YEAR);
    LimitsInTens(base);
    StagesFor2025(p, base);
    Theorem_NothingAboveWhatWasGiven(p, base);
    hide Clause_170b1_Limits;
    assert t.cash == p.cash;
    assert Empty(t.property);
    assert t.capitalGain.now == 0;
    assert t.capitalGain.carried == Min(p.capitalGain.carried, Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base));
  }

  // This year's gifts to public charities come before property carried over, and that before capital gain
  // property carried over. When they fill the 50 percent limit, another donee's gift deducts nothing.
  lemma {:isolate_assertions} Theorem_OrderOfPublicCharityGifts(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires Empty(p.otherGain) && Empty(p.conservation)
    requires p.cash.carried == 0 && p.property.now == 0 && p.other.carried == 0
    requires p.capitalGain.now <= Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base)
    requires p.cash.now + p.capitalGain.now
      <= Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
      <= p.cash.now + p.capitalGain.now + p.property.carried
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      && t.property.carried == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base) - p.cash.now - p.capitalGain.now
      && t.capitalGain.now == p.capitalGain.now && t.capitalGain.carried == 0 && t.other.now == 0
      && TotalTaken(t) == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
  {
    var t := Clause_170b1_Limits(p, base, TAX_YEAR);
    LimitsInTens(base);
    StagesFor2025(p, base);
    Theorem_NothingAboveWhatWasGiven(p, base);
    hide Clause_170b1_Limits;
    assert t.cash == p.cash;
    assert t.property.now == 0 && t.capitalGain.now == p.capitalGain.now;
    assert t.property.carried == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base) - p.cash.now - p.capitalGain.now;
    assert t.capitalGain.carried == 0;
    assert Empty(t.other);
  }

  // Capital gain property above its 30 percent limit still takes the room of another donee: "determined
  // without regard to subparagraph (C)".
  lemma {:isolate_assertions} Theorem_WithoutRegardToTheCapitalGainLimit(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires Empty(p.property) && Empty(p.otherGain) && Empty(p.conservation)
    requires p.cash.carried == 0 && p.capitalGain.carried == 0 && p.other.carried == 0
    requires p.capitalGain.now >= Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base)
    requires p.cash.now + Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base)
      <= Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
      <= p.cash.now + p.capitalGain.now
    ensures
      var t := Clause_170b1_Limits(p, base, TAX_YEAR);
      t.other.now == 0 && TotalTaken(t) == p.cash.now + Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base)
  {
    var t := Clause_170b1_Limits(p, base, TAX_YEAR);
    LimitsInTens(base);
    StagesFor2025(p, base);
    Theorem_NothingAboveWhatWasGiven(p, base);
    hide Clause_170b1_Limits;
    assert t.cash == p.cash;
    assert t.capitalGain.now == Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, base);
    assert Empty(t.property) && Empty(t.other);
  }

  // Another donee's gift takes what property to public charities leaves of the 50 percent.
  lemma {:isolate_assertions} Theorem_OtherDoneeTakesWhatIsLeft(p: Pools, base: Dollars)
    requires NonNegativePools(p)
    requires Empty(p.capitalGain) && Empty(p.otherGain) && Empty(p.conservation)
    requires p.cash.carried == 0 && p.property.carried == 0 && p.other.carried == 0
    requires p.other.now <= Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, base)
    requires p.cash.now + p.property.now
      <= Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
      <= p.cash.now + p.property.now + p.other.now
    ensures TotalTaken(Clause_170b1_Limits(p, base, TAX_YEAR)) == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
  {
    var t := Clause_170b1_Limits(p, base, TAX_YEAR);
    LimitsInTens(base);
    StagesFor2025(p, base);
    Theorem_NothingAboveWhatWasGiven(p, base);
    hide Clause_170b1_Limits;
    assert t.cash == p.cash;
    assert t.property == p.property;
    assert Empty(t.capitalGain);
  }

  // ---------------------------------------------------------------------------
  // Where the readings of a conflict differ
  // ---------------------------------------------------------------------------

  // § 70425(c): no floor, no 10 percent rule and cash first for 2025; all three the next year.
  lemma Theorem_TheActStartsAfter2025(base: Dollars)
    requires base > 0
    ensures Clause_170b1I_Floor(base, TAX_YEAR) == 0
    ensures Clause_170b1I_Floor(base, TAX_YEAR + 1) > 0
    // Property of 50 percent and cash of 10 percent: 50 percent is allowed for 2025, 60 percent after it.
    ensures
      var p := NO_GIFTS.(
        property := Pool(Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base), 0),
        cash := Pool(Clause_170b1H_PercentOfBase(CASH_DISREGARDED_b1BiiII.value, base), 0));
      && TotalTaken(Clause_170b1_Limits(p, base, TAX_YEAR)) == Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base)
      && TotalTaken(Clause_170b1_Limits(p, base, TAX_YEAR + 1)) == Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, base)
    // Cash of 50 percent and a gift of 10 percent to a foundation: nothing for the foundation in 2025.
    ensures
      var p := NO_GIFTS.(
        cash := Pool(Clause_170b1H_PercentOfBase(LIMIT_b1A.value, base), 0),
        other := Pool(Clause_170b1H_PercentOfBase(CASH_DISREGARDED_b1BiiII.value, base), 0));
      && Taken(Clause_170b1_Limits(p, base, TAX_YEAR).other) == 0
      && Taken(Clause_170b1_Limits(p, base, TAX_YEAR + 1).other) == p.other.now
  {
    LimitsInTens(base);
    assert Clause_170b1H_PercentOfBase(1, base) == base by {
      reveal Clause_170b1H_PercentOfBase();
    }
    assert RoundRatio(base, HALVES) >= 1;
  }

  // 170-D1A-CAPITAL-GAIN-ROOM: the readings differ only when this year's capital gain property is
  // above its 30 percent limit.
  lemma Theorem_CapitalGainRoomReadings(limit: Cents, property: Cents, gain: Cents, thirty: Cents)
    ensures gain <= thirty ==>
      Clause_170d1Ai_PropertyCarryoverRoom(limit, property, gain, thirty, WithinThe30PercentLimit)
        == Clause_170d1Ai_PropertyCarryoverRoom(limit, property, gain, thirty, WholeContribution)
    ensures gain > thirty && limit > property + thirty ==>
      Clause_170d1Ai_PropertyCarryoverRoom(limit, property, gain, thirty, WithinThe30PercentLimit)
        > Clause_170d1Ai_PropertyCarryoverRoom(limit, property, gain, thirty, WholeContribution)
  {}

  // 170-B1B-CARRIED-CAPITAL-GAIN: the readings differ only when the carryover is not all used.
  lemma Theorem_CarriedCapitalGainReadings(p: Pools, public: PublicCharityGifts, limit: Cents)
    requires public.capitalGain.carried <= p.capitalGain.carried
    ensures public.capitalGain.carried == p.capitalGain.carried ==>
      Clause_170b1BiiI_AllowableUnderA(p, public, limit, AmountTreatedAsPaid)
        == Clause_170b1BiiI_AllowableUnderA(p, public, limit, WholeCarryover)
    ensures Clause_170b1BiiI_AllowableUnderA(p, public, limit, AmountTreatedAsPaid)
      <= Clause_170b1BiiI_AllowableUnderA(p, public, limit, WholeCarryover)
  {}

  // 170-B1C3-ELECTION-SCOPE: the readings differ only for a gift to another donee.
  lemma Theorem_ElectionScopeReadings(g: PropertyGift, elects: bool)
    ensures Clause_170b1Ciii_ElectionReducesGift(g, elects, AllCapitalGainProperty)
              != Clause_170b1Ciii_ElectionReducesGift(g, elects, OnlyGiftsToPublicCharities)
            <==> elects && !g.toPublicCharity && g.kind != ConservationContribution
  {}

  // ---------------------------------------------------------------------------
  // Worked examples of the IRS and of the regulations
  // ---------------------------------------------------------------------------

  function Cents_(dollars: StatuteNumber): Cents { dollars.value * CENTS_PER_DOLLAR }

  // Pub. 526, Carryovers, Example 1: cash this year and cash carried over, under 60 percent.
  const EX1_AGI := StatuteNumber(20000, "This year, your AGI is $20,000 and you made cash contributions of $9,500", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b08)
  const EX1_CASH := StatuteNumber(9500, "you made cash contributions of $9,500 to", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b08)
  const EX1_CARRYOVER := StatuteNumber(1000, "carried over $1,000 to this year", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b08)
  const EX1_TOTAL := StatuteNumber(10500, "$10,500 ($9,500 + $1,000)", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)

  function Carryover1Example(): Pools {
    NO_GIFTS.(cash := Pool(Cents_(EX1_CASH), Cents_(EX1_CARRYOVER)))
  }

  lemma Example_Pub526_Carryover1()
    ensures TotalTaken(Clause_170b1_Limits(Carryover1Example(), EX1_AGI.value, TAX_YEAR)) == Cents_(EX1_TOTAL)
  {
    var p := Carryover1Example();
    var t := Clause_170b1_Limits(p, EX1_AGI.value, TAX_YEAR);
    StagesFor2025(p, EX1_AGI.value);
    Theorem_NothingAboveWhatWasGiven(p, EX1_AGI.value);
    hide Clause_170b1_Limits;
    assert Clause_170b1H_PercentOfBase(LIMIT_b1Gi.value, EX1_AGI.value) >= Cents_(EX1_TOTAL) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    assert t.cash == p.cash;
  }

  // Pub. 526, Carryovers, Example 2: a capital gain carryover comes before this year's gift to another donee.
  const EX2_AGI := StatuteNumber(24000, "This year, your AGI is $24,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)
  const EX2_CASH := StatuteNumber(6000, "cash contributions of $6,000 to which the 60% limit", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)
  const EX2_OTHER := StatuteNumber(3000, "$3,000 to which the 30% limit applies", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)
  const EX2_CARRYOVER := StatuteNumber(5000, "carryover from last year of $5,000 for capital gain property", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)
  const EX2_OTHER_ALLOWED := StatuteNumber(1000, "$3,000 is limited to $1,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b12)
  const EX2_TOTAL := StatuteNumber(12000, "Your deduction is $12,000 ($6,000 + $1,000 + $5,000)", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b13)

  function Carryover2Example(): Pools {
    NO_GIFTS.(
      cash := Pool(Cents_(EX2_CASH), 0),
      other := Pool(Cents_(EX2_OTHER), 0),
      capitalGain := Pool(0, Cents_(EX2_CARRYOVER)))
  }

  lemma Example_Pub526_Carryover2()
    ensures
      var t := Clause_170b1_Limits(Carryover2Example(), EX2_AGI.value, TAX_YEAR);
      && t.other.now == Cents_(EX2_OTHER_ALLOWED)
      && t.capitalGain.carried == Cents_(EX2_CARRYOVER)
      && TotalTaken(t) == Cents_(EX2_TOTAL)
  {
    hide Clause_170b1_Limits;
    LimitsInTens(EX2_AGI.value);
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, EX2_AGI.value) == Cents_(EX2_TOTAL) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    Theorem_CarryoverBeforeOtherDonees(Carryover2Example(), EX2_AGI.value);
  }

  // Pub. 526, How To Figure Your Deduction: land to a church and cash to a foundation, first without
  // the election of § 170(b)(1)(C)(iii), then with it.
  const LAND_AGI := StatuteNumber(50000, "Your AGI is $50,000", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b03)
  const LAND_CASH := StatuteNumber(2000, "your place of worship $2,000 cash", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b03)
  const LAND_VALUE := StatuteNumber(28000, "land with an FMV of $28,000", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b03)
  const LAND_BASIS := StatuteNumber(22000, "a basis of $22,000", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b03)
  const LAND_FOUNDATION := StatuteNumber(5000, "You also gave $5,000 cash to a private", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b03)
  const LAND_TOTAL := StatuteNumber(17000, "limited to $17,000", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b04)
  const LAND_TOTAL_ELECTED := StatuteNumber(25000, "for the year is $25,000", IrsSourceIds.CORPUS_irs_pub_526_2025__how_to_figure_your_deduction_when__b05)

  function AppraisedLand(value: Cents, basis: Cents): PropertyGift {
    PropertyGift(
      kind := OtherProperty, toPublicCharity := true, toPrivateFoundation := false,
      fairMarketValue := value, fraction := FirstOrOnlyGift, amountReceived := 0, basis := basis,
      heldOverOneYear := true, madeByDonor := false, ordinaryGainOnSale := 0,
      unrelatedUse := false, disposedWithoutCertification := false,
      vehicleUse := UsedOrImprovedByDonee, vehicleAcknowledged := false, goodUsedCondition := true,
      stateTaxCredit := 0, similarItems := 0,
      qualifiedAppraisal := true, appraisalAttached := false, reasonableCause := false, givenByEntity := false)
  }

  const NO_CARRYOVERS := Carryovers([], [], [], [], [], [])

  function LandExample(elects: bool): Facts {
    Facts(
      contributionBase := LAND_AGI.value,
      cashToPublicCharities := Cents_(LAND_CASH), cashToOtherDonees := Cents_(LAND_FOUNDATION),
      cashFromEntities := 0, propertyStatedAsTotal := 0,
      gifts := [AppraisedLand(Cents_(LAND_VALUE), Cents_(LAND_BASIS))],
      electsReduction := elects, carryovers := NO_CARRYOVERS, carryoverOfForm8283Gift := false)
  }

  lemma OneGift(g: PropertyGift, elects: bool)
    requires g.kind == OtherProperty && g.qualifiedAppraisal
    requires ClaimedDeduction(g, [g], elects) <= ATTACH_APPRAISAL_OVER_f11D.value * CENTS_PER_DOLLAR
    ensures Contribution(g, [g], elects) == ClaimedDeduction(g, [g], elects)
    ensures forall category ::
      ContributionsIn(category, [g], [g], elects)
        == (if category == Clause_170b1_CategoryOf(g, [g], elects) then ClaimedDeduction(g, [g], elects) else 0)
  {
    assert Clause_170f11F_SimilarItemsClaimed([g], [g], g.similarItems, elects) == ClaimedDeduction(g, [g], elects);
    forall category
      ensures ContributionsIn(category, [g], [g], elects)
        == (if category == Clause_170b1_CategoryOf(g, [g], elects) then ClaimedDeduction(g, [g], elects) else 0)
    {
      assert ContributionsIn(category, [g][1..], [g], elects) == 0;
    }
  }

  // For 2025 there is no floor, so the deduction is what the limits allow.
  lemma NoFloorFor2025(f: Facts)
    requires NonNegativePools(PoolsOf(f))
    ensures Clause_170a1_Deduction(f, TAX_YEAR) == Clause_170b1_Limits(PoolsOf(f), f.contributionBase, TAX_YEAR)
  {
    Theorem_NothingAboveWhatWasGiven(PoolsOf(f), f.contributionBase);
    hide Clause_170b1_Limits, PoolsOf;
    NoFloorChangesNothing(Clause_170b1_Limits(PoolsOf(f), f.contributionBase, TAX_YEAR));
  }

  lemma NoFloorChangesNothing(p: Pools)
    requires NonNegativePools(p)
    ensures Clause_170b1I_AfterFloor(p, 0) == p
  {}

  lemma Example_Pub526_LandAndElection()
    ensures TotalTaken(Clause_170a1_Deduction(LandExample(false), TAX_YEAR)) == Cents_(LAND_TOTAL)
    ensures TotalTaken(Clause_170a1_Deduction(LandExample(true), TAX_YEAR)) == Cents_(LAND_TOTAL_ELECTED)
  {
    hide Clause_170b1_Limits, Clause_170a1_Deduction;
    var g := AppraisedLand(Cents_(LAND_VALUE), Cents_(LAND_BASIS));
    var b := LAND_AGI.value;
    LimitsInTens(b);
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, b) == Cents_(LAND_TOTAL_ELECTED) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    var cash := Pool(Cents_(LAND_CASH), 0);
    var other := Pool(Cents_(LAND_FOUNDATION), 0);

    OneGift(g, false);
    assert PoolsOf(LandExample(false))
      == NO_GIFTS.(cash := cash, capitalGain := Pool(Cents_(LAND_VALUE), 0), other := other);
    NoFloorFor2025(LandExample(false));
    Theorem_WithoutRegardToTheCapitalGainLimit(PoolsOf(LandExample(false)), b);

    OneGift(g, true);
    assert PoolsOf(LandExample(true))
      == NO_GIFTS.(cash := cash, property := Pool(Cents_(LAND_BASIS), 0), other := other);
    NoFloorFor2025(LandExample(true));
    Theorem_OtherDoneeTakesWhatIsLeft(PoolsOf(LandExample(true)), b);
  }

  // Pub. 526, Carryover of capital gain property: with the election, last year's carryover is refigured
  // from the basis.
  const REFIGURED_AGI := StatuteNumber(60000, "This year, your AGI is $60,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)
  const REFIGURED_VALUE := StatuteNumber(25000, "capital gain property valued at $25,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)
  const REFIGURED_BASIS := StatuteNumber(24000, "Your basis in the property is $24,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)
  const REFIGURED_OLD_CARRYOVER := StatuteNumber(12000, "you carried over $12,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b13)
  const REFIGURED_OLD_BASIS := StatuteNumber(20000, "$20,000 (the property’s basis)", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)
  const REFIGURED_OLD_DEDUCTION := StatuteNumber(15000, "instead of the $15,000 you actually deducted", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)
  const REFIGURED_TOTAL := StatuteNumber(29000, "Your total deduction this year is $29,000", IrsSourceIds.CORPUS_irs_pub_526_2025__worksheet_2_applying_the_deduction_limits__b14)

  function RefiguredExample(): Facts {
    Facts(
      contributionBase := REFIGURED_AGI.value,
      cashToPublicCharities := 0, cashToOtherDonees := 0, cashFromEntities := 0, propertyStatedAsTotal := 0,
      gifts := [AppraisedLand(Cents_(REFIGURED_VALUE), Cents_(REFIGURED_BASIS))],
      electsReduction := true,
      carryovers := NO_CARRYOVERS.(capitalGain := [CapitalGainCarryover(
        TAX_YEAR - 1, Cents_(REFIGURED_OLD_CARRYOVER), Cents_(REFIGURED_OLD_BASIS), Cents_(REFIGURED_OLD_DEDUCTION))]),
      carryoverOfForm8283Gift := false)
  }

  lemma Example_Pub526_RefiguredCarryover()
    ensures TotalTaken(Clause_170a1_Deduction(RefiguredExample(), TAX_YEAR)) == Cents_(REFIGURED_TOTAL)
  {
    hide Clause_170b1_Limits, Clause_170a1_Deduction;
    var f := RefiguredExample();
    var lastYear := f.carryovers.capitalGain;
    var refigured := Clause_170b1Ciii_RefiguredCarryovers(lastYear);
    var carried := Cents_(REFIGURED_OLD_BASIS) - Cents_(REFIGURED_OLD_DEDUCTION);
    assert Clause_170b1Ciii_RefiguredCarryovers(lastYear[1..]) == [];
    assert refigured == [Carryover(TAX_YEAR - 1, carried)];
    assert SumCarried(refigured) == refigured[0].amount + SumCarried(refigured[1..]);
    OneGift(f.gifts[0], true);
    var property := Pool(Cents_(REFIGURED_BASIS), carried);
    assert PoolsOf(f) == NO_GIFTS.(property := property);
    NoFloorFor2025(f);
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, REFIGURED_AGI.value) >= Cents_(REFIGURED_TOTAL) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    Theorem_PropertyWithinItsLimit(PoolsOf(f), REFIGURED_AGI.value);
  }

  // 26 CFR § 1.170A-8(f) Example 8: this year's gifts, property carried over, then capital gain property
  // carried over, and nothing for the other donee. (The cash is under (G) today; in 1972 it was under (A).)
  const REG8_BASE := StatuteNumber(11000, "contribution base for 1972 is $11,000", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_CASH := StatuteNumber(1000, "consisting of $1,000 in cash", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_GAIN := StatuteNumber(3000, "$3,000 in 30-percent capital gain property", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_OTHER := StatuteNumber(2000, "$2,000 in cash to an organization described in section 170(c)(4)", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_CARRIED := StatuteNumber(5000, "under section 170(d)(1) of $5,000", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_GAIN_CARRIED := StatuteNumber(6000, "under section 170(b)(1)(D)(ii) of $6,000", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_CARRIED_ALLOWED := StatuteNumber(1500, "and $1,500 (carryover of $5,000", IrsSourceIds.CFR_s1_170a_8__f_ex8)
  const REG8_TOTAL := StatuteNumber(5500, "deduction for 1972 of $5,500", IrsSourceIds.CFR_s1_170a_8__f_ex8)

  function Reg8Example(): Pools {
    NO_GIFTS.(
      cash := Pool(Cents_(REG8_CASH), 0),
      property := Pool(0, Cents_(REG8_CARRIED)),
      capitalGain := Pool(Cents_(REG8_GAIN), Cents_(REG8_GAIN_CARRIED)),
      other := Pool(Cents_(REG8_OTHER), 0))
  }

  lemma Example_Reg170A8_Example8()
    ensures
      var t := Clause_170b1_Limits(Reg8Example(), REG8_BASE.value, TAX_YEAR);
      && t.property.carried == Cents_(REG8_CARRIED_ALLOWED)
      && t.capitalGain.carried == 0 && t.other.now == 0
      && TotalTaken(t) == Cents_(REG8_TOTAL)
  {
    hide Clause_170b1_Limits;
    LimitsInTens(REG8_BASE.value);
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, REG8_BASE.value) == Cents_(REG8_TOTAL) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    Theorem_OrderOfPublicCharityGifts(Reg8Example(), REG8_BASE.value);
  }

  // 26 CFR § 1.170A-8(f) Example 12, the year 1971: the whole carryover fills the 50 percent, so the
  // foundation's cash deducts nothing, although only 30 percent of the base is deducted.
  const REG12_BASE := StatuteNumber(40000, "For 1971, B's contribution base is $40,000", IrsSourceIds.CFR_s1_170a_8__f_ex12)
  const REG12_OTHER := StatuteNumber(5000, "a charitable contribution of $5,000 in cash to such private foundation", IrsSourceIds.CFR_s1_170a_8__f_ex12)
  const REG12_CARRIED := StatuteNumber(20000, "B is allowed a carryover to 1971 of $20,000", IrsSourceIds.CFR_s1_170a_8__f_ex12_p2)
  const REG12_ALLOWED := StatuteNumber(12000, "a deduction for 1971 of $12,000 of 30-percent capital gain property", IrsSourceIds.CFR_s1_170a_8__f_ex12_p2)
  const REG12_CARRIED_ON := StatuteNumber(8000, "B is allowed a carryover to 1972 of $8,000", IrsSourceIds.CFR_s1_170a_8__f_ex12_p3)

  function Reg12Example(): Pools {
    NO_GIFTS.(other := Pool(Cents_(REG12_OTHER), 0), capitalGain := Pool(0, Cents_(REG12_CARRIED)))
  }

  lemma Example_Reg170A8_Example12()
    ensures
      var t := Clause_170b1_Limits(Reg12Example(), REG12_BASE.value, TAX_YEAR);
      && t.other.now == 0
      && t.capitalGain.carried == Cents_(REG12_ALLOWED)
      && TotalTaken(t) == Cents_(REG12_ALLOWED)
      && Reg12Example().capitalGain.carried - t.capitalGain.carried == Cents_(REG12_CARRIED_ON)
  {
    hide Clause_170b1_Limits;
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, REG12_BASE.value) == Cents_(REG12_CARRIED) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    assert Clause_170b1H_PercentOfBase(LIMIT_b1Ci.value, REG12_BASE.value) == Cents_(REG12_ALLOWED) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    assert Clause_170b1H_PercentOfBase(LIMIT_b1Bi.value, REG12_BASE.value) == Cents_(REG12_ALLOWED) by {
      reveal Clause_170b1H_PercentOfBase();
    }
    Theorem_CarryoverBeforeOtherDonees(Reg12Example(), REG12_BASE.value);
  }

  // 26 CFR § 1.170A-10(c)(2) Example, the year 1974: property carried over, then two years of capital
  // gain property carried over, the oldest first, up to the 50 percent limit.
  const REG10_FIFTY_PERCENT := StatuteNumber(16500, "contribution base for 1974 | 16,500", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_BASE := StatuteNumber(33000, "$33,000", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont2)
  const REG10_CASH := StatuteNumber(700, "organizations | 700 | 6,400", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_GAIN := StatuteNumber(6400, "organizations | 700 | 6,400", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_CARRIED_1973 := StatuteNumber(6500, "1973 | 6,500", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_GAIN_1970 := StatuteNumber(2000, "1970 | 0 | $2,000", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_GAIN_1972 := StatuteNumber(1800, "1972 | 0 | 1,800", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6)
  const REG10_PAID_1972 := StatuteNumber(900, "Amount treated as paid | 900", IrsSourceIds.CFR_s1_170a_10__c_2_iv_cont6_p3)

  lemma Example_Reg170A10_Year1974()
    ensures
      var p := NO_GIFTS.(
        cash := Pool(Cents_(REG10_CASH), 0),
        property := Pool(0, Cents_(REG10_CARRIED_1973)),
        capitalGain := Pool(Cents_(REG10_GAIN), Cents_(REG10_GAIN_1970) + Cents_(REG10_GAIN_1972)));
      var t := Clause_170b1_Limits(p, REG10_BASE.value, TAX_YEAR);
      && t.property.carried == Cents_(REG10_CARRIED_1973)
      && t.capitalGain.carried == Cents_(REG10_GAIN_1970) + Cents_(REG10_PAID_1972)
  {
    LimitsInTens(REG10_BASE.value);
    assert Clause_170b1H_PercentOfBase(LIMIT_b1A.value, REG10_BASE.value) == Cents_(REG10_FIFTY_PERCENT) by {
      reveal Clause_170b1H_PercentOfBase();
    }
  }
}
