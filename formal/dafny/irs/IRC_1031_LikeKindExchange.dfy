/*
 * OpenReturn Blind Statute-Up Return Checker
 * Statute: IRC § 1031 — Like-Kind Exchanges of Real Property (Form 8824, TY 2025)
 *
 * Blindly authored strictly from:
 *   - formal/dafny/packets/IRC_1031_LikeKindExchange.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * All dollar amounts are exact unbounded mathematical integers (`Dollars`).
 * Zero floating-point (`real`), zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1031_LikeKindExchange {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // In-code Statutory Override / Ambiguity Records (CONFLICTS.md)
  // ---------------------------------------------------------------------------

  const RECAPTURE_OVERRIDES_BOOT_CAP: RuleOverride := RuleOverride(
    "1031-RECAPTURE-BOOT-CAP",
    IrsSourceIds.USC_s1031__b,
    IrsSourceIds.CORPUS_irs_8824_inst_2025__line_21__b01 + ";" + IrsSourceIds.CORPUS_irs_8824_inst_2025__line_24__b03,
    "Line 21 ordinary income recapture under § 1245(b)(4) / § 1250(d)(4) exceeds Line 20 boot-limited gain",
    "Literal § 1031(b) caps recognized gain at boot (money + other property received), whereas Form 8824 line 23 = line 21 + line 22 allows § 1245(b)(4) recapture to exceed boot when § 1245 real property is exchanged for non-§ 1245 like-kind real property (Taylor alternative example: $40,000 boot, $50,000 recapture and recognized gain)."
  )

  const EXCHANGE_EXPENSES_ORDER: RuleOverride := RuleOverride(
    "1031-EXCHANGE-EXPENSES-OFFSET",
    IrsSourceIds.USC_s1031__b,
    IrsSourceIds.CORPUS_irs_8824_face_2025__face_part_iii__b01 + ";" + IrsSourceIds.CORPUS_irs_8824_inst_2025__lines_15_and_15a__b01 + ";" + IrsSourceIds.CORPUS_irs_8824_inst_2025__line_18__b01,
    "Taxpayer incurs exchange expenses (exchangeExpenses > 0)",
    "IRC § 1031(b) does not specify offsetting exchange expenses against boot received; Form 8824 reduces line 15 boot (not below zero) by exchange expenses first, and adds any unused remainder to line 18 basis."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        RECAPTURE_OVERRIDES_BOOT_CAP.id,
        "IRC_1031_LikeKindExchange",
        "partial_override",
        "Form 8824 Line 23 = Line 21 + Line 22 (recapture may exceed boot)",
        "Literal IRC § 1031(b) cap at boot received",
        RECAPTURE_OVERRIDES_BOOT_CAP.overrideSource,
        RECAPTURE_OVERRIDES_BOOT_CAP.baseSource,
        RECAPTURE_OVERRIDES_BOOT_CAP.whenDesc,
        RECAPTURE_OVERRIDES_BOOT_CAP.reason
      ),
      RuleConflictRecord(
        EXCHANGE_EXPENSES_ORDER.id,
        "IRC_1031_LikeKindExchange",
        "partial_override",
        "Offset exchange expenses against Line 15 boot first (floor 0), excess to Line 18 basis",
        "No explicit expense-offset order in IRC § 1031(b)/(d)",
        EXCHANGE_EXPENSES_ORDER.overrideSource,
        EXCHANGE_EXPENSES_ORDER.baseSource,
        EXCHANGE_EXPENSES_ORDER.whenDesc,
        EXCHANGE_EXPENSES_ORDER.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Typed Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    // Property & nonrecognition qualification (§ 1031(a)(1), (a)(2))
    givenUpIsRealProperty: bool,
    receivedIsRealProperty: bool,
    givenUpHeldForBusinessOrInvestment: bool,
    receivedHeldForBusinessOrInvestment: bool,
    givenUpHeldPrimarilyForSale: bool,
    givenUpSolelyPersonalResidence: bool,
    isLikeKind: bool,

    // Deferred exchange timing requirements (§ 1031(a)(3), Form 8824 line 5 & 6)
    isDeferredExchange: bool,
    writtenIdRequirementMet: bool,
    daysToIdentify: int,
    daysToReceive: int,
    daysToReturnDueDateWithExt: int,

    // Related-party rules (§ 1031(f), Form 8824 lines 7, 9, 10, 11)
    isRelatedPartyExchange: bool,
    relatedPartyDisposedWithin2Years: bool,
    taxpayerDisposedWithin2Years: bool,
    relatedPartyExceptionApplies: bool,
    structuredToAvoidRelatedPartyRule: bool,

    // Form 8824 Lines 12-13: Other (non-like-kind) property given up
    otherPropertyGivenUpFmv: Dollars,
    otherPropertyGivenUpBasis: Dollars,

    // Form 8824 Lines 15-18 inputs
    cashReceived: Dollars,
    otherPropertyReceivedFmv: Dollars,
    liabilitiesAssumedByOtherParty: Dollars,
    liabilitiesAssumedByTaxpayer: Dollars,
    cashPaidByTaxpayer: Dollars,
    exchangeExpenses: Dollars,
    likeKindPropertyReceivedFmv: Dollars,
    likeKindPropertyGivenUpBasis: Dollars,

    // Optional § 121 exclusion (property used previously/partly as main home)
    sec121Exclusion: Dollars,

    // Optional Line 21 ordinary income recapture inputs (§§ 1245, 1250, 1252-1255)
    sec1245DeprAllowed: Dollars,
    nonSec1245LikeKindReceivedFmv: Dollars,
    sec1250AdditionalDeprec: Dollars,
    sec1250LikeKindReceivedFmv: Dollars,
    sec1252To1255Recapture: Dollars,

    // Optional Lines 25a/25b/25c FMV breakdown of like-kind property received
    likeKind1250ReceivedFmv: Dollars,
    likeKind1245GroupReceivedFmv: Dollars,
    likeKindIntangibleReceivedFmv: Dollars
  )

  predicate ValidFacts(f: Facts) {
    f.daysToIdentify >= 0 &&
    f.daysToReceive >= 0 &&
    f.daysToReturnDueDateWithExt >= 0 &&
    f.otherPropertyGivenUpFmv >= 0 &&
    f.otherPropertyGivenUpBasis >= 0 &&
    f.cashReceived >= 0 &&
    f.otherPropertyReceivedFmv >= 0 &&
    f.liabilitiesAssumedByOtherParty >= 0 &&
    f.liabilitiesAssumedByTaxpayer >= 0 &&
    f.cashPaidByTaxpayer >= 0 &&
    f.exchangeExpenses >= 0 &&
    f.likeKindPropertyReceivedFmv >= 0 &&
    f.likeKindPropertyGivenUpBasis >= 0 &&
    f.sec121Exclusion >= 0 &&
    f.sec1245DeprAllowed >= 0 &&
    f.nonSec1245LikeKindReceivedFmv >= 0 &&
    f.sec1250AdditionalDeprec >= 0 &&
    f.sec1250LikeKindReceivedFmv >= 0 &&
    f.sec1252To1255Recapture >= 0 &&
    f.likeKind1250ReceivedFmv >= 0 &&
    f.likeKind1245GroupReceivedFmv >= 0 &&
    f.likeKindIntangibleReceivedFmv >= 0 &&
    f.likeKind1250ReceivedFmv + f.likeKind1245GroupReceivedFmv + f.likeKindIntangibleReceivedFmv
      <= f.likeKindPropertyReceivedFmv
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    qualifiesForNonrecognition: bool,
    relatedPartyGainTriggered: bool,
    line12OtherGivenUpFmv: Dollars,
    line13OtherGivenUpBasis: Dollars,
    line14OtherGivenUpGainLoss: Dollars,
    line15NetBootReceived: Dollars,
    line16LikeKindReceivedFmv: Dollars,
    line17TotalReceived: Dollars,
    line18AdjustedBasisAndPaid: Dollars,
    line19RealizedGainLoss: Dollars,
    line20TentativeRecognizedGain: Dollars,
    line21OrdinaryRecapture: Dollars,
    line22RemainingRecognizedGain: Dollars,
    line23RecognizedGain: Dollars,
    line24DeferredGainLoss: Dollars,
    line25BasisOfLikeKindReceived: Dollars,
    line25aBasisSec1250: Dollars,
    line25bBasisSec1245Group: Dollars,
    line25cBasisIntangible: Dollars
  )

  // ---------------------------------------------------------------------------
  // Part A — Qualification & Timing Decision Predicates (§ 1031(a), (f))
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s1031::a-1; irs-8824-inst-2025::sec::general-instructions::b01
  predicate Clause_1031_a_1_RealPropertyOnly(f: Facts) {
    f.givenUpIsRealProperty && f.receivedIsRealProperty
  }

  // usc-26-2025::sec::s1031::a-1
  predicate Clause_1031_a_1_QualifiedUse(f: Facts) {
    f.givenUpHeldForBusinessOrInvestment && f.receivedHeldForBusinessOrInvestment
  }

  // usc-26-2025::sec::s1031::a-1
  predicate Clause_1031_a_1_IsLikeKind(f: Facts) {
    f.isLikeKind
  }

  // usc-26-2025::sec::s1031::a-2
  predicate Clause_1031_a_2_NotHeldForSale(f: Facts) {
    !f.givenUpHeldPrimarilyForSale
  }

  // irs-8824-inst-2025::sec::property-used-as-home::b01
  predicate Clause_8824_NotSolelyPersonalResidence(f: Facts) {
    !f.givenUpSolelyPersonalResidence
  }

  // usc-26-2025::sec::s1031::a-3 (45-day identification deadline)
  // irs-8824-inst-2025::sec::line-5::b01 (written identification requirement)
  predicate Clause_1031_a_3_A_IdentifiedWithin45Days(f: Facts) {
    !f.isDeferredExchange || (f.writtenIdRequirementMet && f.daysToIdentify <= 45)
  }

  // usc-26-2025::sec::s1031::a-3 (180-day receipt deadline)
  function Clause_1031_a_3_B_ReceiptDeadlineDays(f: Facts): int {
    Min(180, f.daysToReturnDueDateWithExt)
  }

  // usc-26-2025::sec::s1031::a-3 (B)(i)
  predicate Clause_1031_a_3_B_i_Within180Days(f: Facts) {
    !f.isDeferredExchange || f.daysToReceive <= 180
  }

  // usc-26-2025::sec::s1031::a-3 (B)(ii)
  predicate Clause_1031_a_3_B_ii_WithinReturnDueDate(f: Facts) {
    !f.isDeferredExchange || f.daysToReceive <= f.daysToReturnDueDateWithExt
  }

  // usc-26-2025::sec::s1031::a-3 (combined timing predicate using 45-day ID and Min(180, due date) receipt deadline)
  predicate Clause_1031_a_3_TimingRequirementsMet(f: Facts) {
    Clause_1031_a_3_A_IdentifiedWithin45Days(f) &&
    Clause_1031_a_3_B_i_Within180Days(f) &&
    Clause_1031_a_3_B_ii_WithinReturnDueDate(f) &&
    (!f.isDeferredExchange || f.daysToReceive <= Clause_1031_a_3_B_ReceiptDeadlineDays(f))
  }

  // usc-26-2025::sec::s1031::f-4
  predicate Clause_1031_f_4_NotStructuredToAvoid(f: Facts) {
    !f.structuredToAvoidRelatedPartyRule
  }

  // usc-26-2025::sec::s1031::a-1, a-2, a-3, f-4
  predicate Clause_1031_QualifiesForNonrecognition(f: Facts) {
    Clause_1031_a_1_RealPropertyOnly(f) &&
    Clause_1031_a_1_QualifiedUse(f) &&
    Clause_1031_a_1_IsLikeKind(f) &&
    Clause_1031_a_2_NotHeldForSale(f) &&
    Clause_8824_NotSolelyPersonalResidence(f) &&
    Clause_1031_a_3_TimingRequirementsMet(f) &&
    Clause_1031_f_4_NotStructuredToAvoid(f)
  }

  // usc-26-2025::sec::s1031::f-1, f-2, f-3; irs-8824-face-2025::sec::face-part-ii::b01
  predicate Clause_1031_f_1_RelatedPartyGainTriggered(f: Facts) {
    Clause_1031_QualifiesForNonrecognition(f) &&
    f.isRelatedPartyExchange &&
    (f.relatedPartyDisposedWithin2Years || f.taxpayerDisposedWithin2Years) &&
    !f.relatedPartyExceptionApplies
  }

  // ---------------------------------------------------------------------------
  // Part B — Form 8824 Part III, Lines 12–14 (Other Property Given Up)
  // ---------------------------------------------------------------------------

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 12)
  function Clause_8824_L12_OtherGivenUpFmv(f: Facts): Dollars {
    f.otherPropertyGivenUpFmv
  }

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 13)
  function Clause_8824_L13_OtherGivenUpBasis(f: Facts): Dollars {
    f.otherPropertyGivenUpBasis
  }

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 14)
  function Clause_8824_L14_OtherGivenUpGainLoss(f: Facts): Dollars {
    Clause_8824_L12_OtherGivenUpFmv(f) - Clause_8824_L13_OtherGivenUpBasis(f)
  }

  // ---------------------------------------------------------------------------
  // Part C — Form 8824 Part III, Lines 15–19 (Boot, Basis, Realized Gain/Loss)
  // ---------------------------------------------------------------------------

  // irs-8824-inst-2025::sec::lines-15-and-15a::b01; usc-26-2025::sec::s1031::d-p2
  function Clause_8824_L15_NetLiabilitiesAssumedByOther(f: Facts): Dollars {
    Pos(
      f.liabilitiesAssumedByOtherParty -
      (f.liabilitiesAssumedByTaxpayer + f.cashPaidByTaxpayer + f.otherPropertyGivenUpFmv)
    )
  }

  // irs-8824-inst-2025::sec::lines-15-and-15a::b01 (gross boot before exchange expenses)
  function Clause_8824_L15_GrossBootBeforeExpenses(f: Facts): Dollars {
    f.cashReceived + f.otherPropertyReceivedFmv + Clause_8824_L15_NetLiabilitiesAssumedByOther(f)
  }

  // irs-8824-inst-2025::sec::lines-15-and-15a::b01 (expenses applied to reduce boot, floored at 0)
  function Clause_8824_L15_ExpensesUsedOnLine15(f: Facts): Dollars {
    Min(Clause_8824_L15_GrossBootBeforeExpenses(f), f.exchangeExpenses)
  }

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 15)
  // usc-26-2025::sec::s1031::b, d-p2
  function Clause_8824_L15_NetBootReceived(f: Facts): Dollars {
    Pos(Clause_8824_L15_GrossBootBeforeExpenses(f) - f.exchangeExpenses)
  }

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 16)
  function Clause_8824_L16_LikeKindReceivedFmv(f: Facts): Dollars {
    f.likeKindPropertyReceivedFmv
  }

  // irs-8824-face-2025::sec::face-part-iii::b01 (Line 17)
  function Clause_8824_L17_TotalReceived(f: Facts): Dollars {
    Clause_8824_L15_NetBootReceived(f) + Clause_8824_L16_LikeKindReceivedFmv(f)
  }

  // irs-8824-inst-2025::sec::line-18::b01 (net amount paid to other party)
  function Clause_8824_L18_NetAmountPaidToOther(f: Facts): Dollars {
    Pos(
      (f.liabilitiesAssumedByTaxpayer + f.cashPaidByTaxpayer + f.otherPropertyGivenUpFmv) -
      f.liabilitiesAssumedByOtherParty
    )
  }

  // irs-8824-inst-2025::sec::line-18::b01 (exchange expenses not used on line 15)
  function Clause_8824_L18_UnusedExchangeExpenses(f: Facts): Dollars {
    f.exchangeExpenses - Clause_8824_L15_ExpensesUsedOnLine15(f)
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 18)
  function Clause_8824_L18_AdjustedBasisAndPaid(f: Facts): Dollars {
    f.likeKindPropertyGivenUpBasis +
    Clause_8824_L18_NetAmountPaidToOther(f) +
    Clause_8824_L18_UnusedExchangeExpenses(f)
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 19)
  // irs-8824-inst-2025::sec::line-19::b02 (do not reduce by § 121 exclusion)
  function Clause_8824_L19_RealizedGainLoss(f: Facts): Dollars {
    Clause_8824_L17_TotalReceived(f) - Clause_8824_L18_AdjustedBasisAndPaid(f)
  }

  // ---------------------------------------------------------------------------
  // Part D — Form 8824 Part III, Lines 20–25 (Recognized, Deferred, Basis)
  // ---------------------------------------------------------------------------

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 20)
  // irs-8824-inst-2025::sec::property-used-as-home::b01 (§ 121 exclusion adjustment)
  // usc-26-2025::sec::s1031::b, c
  function Clause_8824_L20_TentativeRecognizedGain(f: Facts): Dollars {
    var line15 := Clause_8824_L15_NetBootReceived(f);
    var line19 := Clause_8824_L19_RealizedGainLoss(f);
    Pos(Min(line15 - f.sec121Exclusion, line19))
  }

  // irs-8824-inst-2025::sec::line-21::b01 (§ 1245 real property recapture)
  function Clause_8824_L21_Sec1245Recapture(f: Facts): Dollars {
    if f.sec1245DeprAllowed == 0 then 0
    else
      var line19Gain := Pos(Clause_8824_L19_RealizedGainLoss(f));
      var line20 := Clause_8824_L20_TentativeRecognizedGain(f);
      Min(Min(f.sec1245DeprAllowed, line19Gain), line20 + f.nonSec1245LikeKindReceivedFmv)
  }

  // irs-8824-inst-2025::sec::line-21::b01 (§ 1250 property recapture)
  function Clause_8824_L21_Sec1250Recapture(f: Facts): Dollars {
    if f.sec1250AdditionalDeprec == 0 then 0
    else
      var line19Gain := Pos(Clause_8824_L19_RealizedGainLoss(f));
      var line20 := Clause_8824_L20_TentativeRecognizedGain(f);
      var gainFromAddlDepr := Min(f.sec1250AdditionalDeprec, line19Gain);
      Min(gainFromAddlDepr, Max(line20, Pos(gainFromAddlDepr - f.sec1250LikeKindReceivedFmv)))
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 21)
  // irs-8824-inst-2025::sec::line-21::b01 (capped at realized gain)
  function Clause_8824_L21_OrdinaryRecapture(f: Facts): Dollars {
    var line19Gain := Pos(Clause_8824_L19_RealizedGainLoss(f));
    var sumRecapture :=
      Clause_8824_L21_Sec1245Recapture(f) +
      Clause_8824_L21_Sec1250Recapture(f) +
      f.sec1252To1255Recapture;
    Min(sumRecapture, line19Gain)
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 22)
  function Clause_8824_L22_RemainingRecognizedGain(f: Facts): Dollars {
    Pos(Clause_8824_L20_TentativeRecognizedGain(f) - Clause_8824_L21_OrdinaryRecapture(f))
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 23)
  // usc-26-2025::sec::s1031::b, c
  function Clause_8824_L23_RecognizedGain(f: Facts): Dollars {
    Clause_8824_L21_OrdinaryRecapture(f) + Clause_8824_L22_RemainingRecognizedGain(f)
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 24)
  // irs-8824-inst-2025::sec::line-24::b01
  function Clause_8824_L24_DeferredGainLoss(f: Facts): Dollars {
    Clause_8824_L19_RealizedGainLoss(f) - Clause_8824_L23_RecognizedGain(f)
  }

  // irs-8824-face-2025::sec::face-part-iii::b02 (Line 25)
  // irs-8824-inst-2025::sec::property-used-as-home::b01 (+ § 121 exclusion)
  // usc-26-2025::sec::s1031::d
  function Clause_8824_L25_BasisOfLikeKindReceived(f: Facts): Dollars {
    Clause_8824_L18_AdjustedBasisAndPaid(f) +
    Clause_8824_L23_RecognizedGain(f) -
    Clause_8824_L15_NetBootReceived(f) +
    f.sec121Exclusion
  }

  // irs-8824-inst-2025::sec::lines-25a-25b-and-25c::b01
  function Clause_8824_L25_TotalAllocatedFmv(f: Facts): Dollars {
    f.likeKind1250ReceivedFmv + f.likeKind1245GroupReceivedFmv + f.likeKindIntangibleReceivedFmv
  }

  // irs-8824-inst-2025::sec::lines-25a-25b-and-25c::b01 (Line 25a)
  function Clause_8824_L25a_BasisSec1250(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var total := Clause_8824_L25_TotalAllocatedFmv(f);
    if total == 0 then 0
    else RoundRatio(Clause_8824_L25_BasisOfLikeKindReceived(f) * f.likeKind1250ReceivedFmv, total)
  }

  // irs-8824-inst-2025::sec::lines-25a-25b-and-25c::b01 (Line 25b)
  function Clause_8824_L25b_BasisSec1245Group(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var total := Clause_8824_L25_TotalAllocatedFmv(f);
    if total == 0 then 0
    else RoundRatio(Clause_8824_L25_BasisOfLikeKindReceived(f) * f.likeKind1245GroupReceivedFmv, total)
  }

  // irs-8824-inst-2025::sec::lines-25a-25b-and-25c::b01 (Line 25c)
  function Clause_8824_L25c_BasisIntangible(f: Facts): Dollars
    requires ValidFacts(f)
  {
    var total := Clause_8824_L25_TotalAllocatedFmv(f);
    if total == 0 then 0
    else RoundRatio(Clause_8824_L25_BasisOfLikeKindReceived(f) * f.likeKindIntangibleReceivedFmv, total)
  }

  // ---------------------------------------------------------------------------
  // Part E — Declarative Specification & Sound Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_1031(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
  {
    r.qualifiesForNonrecognition == Clause_1031_QualifiesForNonrecognition(f) &&
    r.relatedPartyGainTriggered == Clause_1031_f_1_RelatedPartyGainTriggered(f) &&
    r.line12OtherGivenUpFmv == Clause_8824_L12_OtherGivenUpFmv(f) &&
    r.line13OtherGivenUpBasis == Clause_8824_L13_OtherGivenUpBasis(f) &&
    r.line14OtherGivenUpGainLoss == Clause_8824_L14_OtherGivenUpGainLoss(f) &&
    r.line15NetBootReceived == Clause_8824_L15_NetBootReceived(f) &&
    r.line16LikeKindReceivedFmv == Clause_8824_L16_LikeKindReceivedFmv(f) &&
    r.line17TotalReceived == Clause_8824_L17_TotalReceived(f) &&
    r.line18AdjustedBasisAndPaid == Clause_8824_L18_AdjustedBasisAndPaid(f) &&
    r.line19RealizedGainLoss == Clause_8824_L19_RealizedGainLoss(f) &&
    r.line20TentativeRecognizedGain == Clause_8824_L20_TentativeRecognizedGain(f) &&
    r.line21OrdinaryRecapture == Clause_8824_L21_OrdinaryRecapture(f) &&
    r.line22RemainingRecognizedGain == Clause_8824_L22_RemainingRecognizedGain(f) &&
    r.line23RecognizedGain == Clause_8824_L23_RecognizedGain(f) &&
    r.line24DeferredGainLoss == Clause_8824_L24_DeferredGainLoss(f) &&
    r.line25BasisOfLikeKindReceived == Clause_8824_L25_BasisOfLikeKindReceived(f) &&
    r.line25aBasisSec1250 == Clause_8824_L25a_BasisSec1250(f) &&
    r.line25bBasisSec1245Group == Clause_8824_L25b_BasisSec1245Group(f) &&
    r.line25cBasisIntangible == Clause_8824_L25c_BasisIntangible(f)
  }

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_1031", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckDollars(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC_1031", clause, reason, expected, actual)]
  }

  function Check_IRC_1031(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_1031(f, r)| == 0 ==> ReturnObeys_IRC_1031(f, r)
    ensures ReturnObeys_IRC_1031(f, r) ==> |Check_IRC_1031(f, r)| == 0
  {
    CheckBool(
      "Clause_1031_QualifiesForNonrecognition",
      "Nonrecognition qualification mismatch under § 1031(a)(1)-(3) and (f)(4)",
      Clause_1031_QualifiesForNonrecognition(f),
      r.qualifiesForNonrecognition
    ) +
    CheckBool(
      "Clause_1031_f_1_RelatedPartyGainTriggered",
      "Related-party 2-year disposition trigger mismatch under § 1031(f)(1)-(2)",
      Clause_1031_f_1_RelatedPartyGainTriggered(f),
      r.relatedPartyGainTriggered
    ) +
    CheckDollars(
      "Clause_8824_L12_OtherGivenUpFmv",
      "Form 8824 line 12 (FMV of other property given up) mismatch",
      Clause_8824_L12_OtherGivenUpFmv(f),
      r.line12OtherGivenUpFmv
    ) +
    CheckDollars(
      "Clause_8824_L13_OtherGivenUpBasis",
      "Form 8824 line 13 (adjusted basis of other property given up) mismatch",
      Clause_8824_L13_OtherGivenUpBasis(f),
      r.line13OtherGivenUpBasis
    ) +
    CheckDollars(
      "Clause_8824_L14_OtherGivenUpGainLoss",
      "Form 8824 line 14 (gain/loss on other property given up = line 12 - line 13) mismatch",
      Clause_8824_L14_OtherGivenUpGainLoss(f),
      r.line14OtherGivenUpGainLoss
    ) +
    CheckDollars(
      "Clause_8824_L15_NetBootReceived:" + EXCHANGE_EXPENSES_ORDER.id,
      "Form 8824 line 15 (net boot received after exchange expenses, floored at 0) mismatch",
      Clause_8824_L15_NetBootReceived(f),
      r.line15NetBootReceived
    ) +
    CheckDollars(
      "Clause_8824_L16_LikeKindReceivedFmv",
      "Form 8824 line 16 (FMV of like-kind property received) mismatch",
      Clause_8824_L16_LikeKindReceivedFmv(f),
      r.line16LikeKindReceivedFmv
    ) +
    CheckDollars(
      "Clause_8824_L17_TotalReceived",
      "Form 8824 line 17 (line 15 + line 16) mismatch",
      Clause_8824_L17_TotalReceived(f),
      r.line17TotalReceived
    ) +
    CheckDollars(
      "Clause_8824_L18_AdjustedBasisAndPaid",
      "Form 8824 line 18 (basis given up + net paid + unused exchange expenses) mismatch",
      Clause_8824_L18_AdjustedBasisAndPaid(f),
      r.line18AdjustedBasisAndPaid
    ) +
    CheckDollars(
      "Clause_8824_L19_RealizedGainLoss",
      "Form 8824 line 19 (realized gain/loss = line 17 - line 18) mismatch",
      Clause_8824_L19_RealizedGainLoss(f),
      r.line19RealizedGainLoss
    ) +
    CheckDollars(
      "Clause_8824_L20_TentativeRecognizedGain",
      "Form 8824 line 20 (min(line 15 - sec121Exclusion, line 19), floor 0) mismatch",
      Clause_8824_L20_TentativeRecognizedGain(f),
      r.line20TentativeRecognizedGain
    ) +
    CheckDollars(
      "Clause_8824_L21_OrdinaryRecapture",
      "Form 8824 line 21 (ordinary income recapture under §§ 1245/1250/1252-1255) mismatch",
      Clause_8824_L21_OrdinaryRecapture(f),
      r.line21OrdinaryRecapture
    ) +
    CheckDollars(
      "Clause_8824_L22_RemainingRecognizedGain",
      "Form 8824 line 22 (max(0, line 20 - line 21)) mismatch",
      Clause_8824_L22_RemainingRecognizedGain(f),
      r.line22RemainingRecognizedGain
    ) +
    CheckDollars(
      "Clause_8824_L23_RecognizedGain:" + RECAPTURE_OVERRIDES_BOOT_CAP.id,
      "Form 8824 line 23 (recognized gain = line 21 + line 22; recapture overrides boot cap) mismatch",
      Clause_8824_L23_RecognizedGain(f),
      r.line23RecognizedGain
    ) +
    CheckDollars(
      "Clause_8824_L24_DeferredGainLoss",
      "Form 8824 line 24 (deferred gain/loss = line 19 - line 23) mismatch",
      Clause_8824_L24_DeferredGainLoss(f),
      r.line24DeferredGainLoss
    ) +
    CheckDollars(
      "Clause_8824_L25_BasisOfLikeKindReceived",
      "Form 8824 line 25 (basis of like-kind property received per § 1031(d)) mismatch",
      Clause_8824_L25_BasisOfLikeKindReceived(f),
      r.line25BasisOfLikeKindReceived
    ) +
    CheckDollars(
      "Clause_8824_L25a_BasisSec1250",
      "Form 8824 line 25a (§ 1250 basis allocation proportionate to FMV) mismatch",
      Clause_8824_L25a_BasisSec1250(f),
      r.line25aBasisSec1250
    ) +
    CheckDollars(
      "Clause_8824_L25b_BasisSec1245Group",
      "Form 8824 line 25b (§§ 1245/1252/1254/1255 basis allocation proportionate to FMV) mismatch",
      Clause_8824_L25b_BasisSec1245Group(f),
      r.line25bBasisSec1245Group
    ) +
    CheckDollars(
      "Clause_8824_L25c_BasisIntangible",
      "Form 8824 line 25c (intangible real property basis allocation proportionate to FMV) mismatch",
      Clause_8824_L25c_BasisIntangible(f),
      r.line25cBasisIntangible
    )
  }

  // ---------------------------------------------------------------------------
  // Part F — Machine-Checked Z3 Lemmas
  // ---------------------------------------------------------------------------

  // 1. Fundamental § 1031(d) Basis Identity:
  //    line16 - deferredGain == line18 - boot + recognizedGain (exact up to § 121 exclusion).
  lemma Lemma_BasisIdentity(f: Facts)
    requires ValidFacts(f)
    ensures
      var line15 := Clause_8824_L15_NetBootReceived(f);
      var line16 := Clause_8824_L16_LikeKindReceivedFmv(f);
      var line18 := Clause_8824_L18_AdjustedBasisAndPaid(f);
      var line23 := Clause_8824_L23_RecognizedGain(f);
      var line24 := Clause_8824_L24_DeferredGainLoss(f);
      var line25 := Clause_8824_L25_BasisOfLikeKindReceived(f);
      line25 == line16 - line24 + f.sec121Exclusion &&
      line25 == line18 - line15 + line23 + f.sec121Exclusion &&
      (f.sec121Exclusion == 0 ==> line16 - line24 == line18 - line15 + line23)
  {}

  // 2. Zero Boot ⇒ Zero Recognized Gain (when no recapture applies).
  lemma Lemma_ZeroBootZeroRecognizedGain(f: Facts)
    requires ValidFacts(f)
    requires Clause_8824_L15_NetBootReceived(f) == 0
    requires f.sec1245DeprAllowed == 0 && f.sec1250AdditionalDeprec == 0 && f.sec1252To1255Recapture == 0
    ensures Clause_8824_L20_TentativeRecognizedGain(f) == 0
    ensures Clause_8824_L21_OrdinaryRecapture(f) == 0
    ensures Clause_8824_L22_RemainingRecognizedGain(f) == 0
    ensures Clause_8824_L23_RecognizedGain(f) == 0
    ensures Clause_8824_L24_DeferredGainLoss(f) == Clause_8824_L19_RealizedGainLoss(f)
    ensures Clause_8824_L25_BasisOfLikeKindReceived(f) ==
      Clause_8824_L18_AdjustedBasisAndPaid(f) + f.sec121Exclusion
  {}

  // 3. Realized Loss (or Break-Even) ⇒ Zero Recognized Gain/Loss (§ 1031(c)).
  lemma Lemma_RealizedLossZeroRecognized(f: Facts)
    requires ValidFacts(f)
    requires Clause_8824_L19_RealizedGainLoss(f) <= 0
    ensures Clause_8824_L20_TentativeRecognizedGain(f) == 0
    ensures Clause_8824_L21_OrdinaryRecapture(f) == 0
    ensures Clause_8824_L22_RemainingRecognizedGain(f) == 0
    ensures Clause_8824_L23_RecognizedGain(f) == 0
    ensures Clause_8824_L24_DeferredGainLoss(f) == Clause_8824_L19_RealizedGainLoss(f)
  {}

  // 4. Statutory Bounds & Non-Negativity: line 15, 20, 21, 22, 23, and 25 are always >= 0,
  //    and recognized gain never exceeds realized gain (if positive).
  lemma Lemma_BoundsAndNonNegativeBasis(f: Facts)
    requires ValidFacts(f)
    ensures Clause_8824_L15_NetBootReceived(f) >= 0
    ensures Clause_8824_L18_AdjustedBasisAndPaid(f) >= 0
    ensures Clause_8824_L20_TentativeRecognizedGain(f) >= 0
    ensures Clause_8824_L21_OrdinaryRecapture(f) >= 0
    ensures Clause_8824_L22_RemainingRecognizedGain(f) >= 0
    ensures Clause_8824_L23_RecognizedGain(f) >= 0
    ensures Clause_8824_L23_RecognizedGain(f) <= Pos(Clause_8824_L19_RealizedGainLoss(f))
    ensures Clause_8824_L25_BasisOfLikeKindReceived(f) >= 0
  {
    var line15 := Clause_8824_L15_NetBootReceived(f);
    var line16 := Clause_8824_L16_LikeKindReceivedFmv(f);
    var line18 := Clause_8824_L18_AdjustedBasisAndPaid(f);
    var line19 := Clause_8824_L19_RealizedGainLoss(f);
    var line20 := Clause_8824_L20_TentativeRecognizedGain(f);
    var line21 := Clause_8824_L21_OrdinaryRecapture(f);
    var line23 := Clause_8824_L23_RecognizedGain(f);
    assert line23 == Max(line20, line21);
    assert line19 == line15 + line16 - line18;
    if line19 < 0 {
      assert line18 > line15 + line16 >= line15;
    } else if line15 - f.sec121Exclusion <= line19 {
      assert line20 >= line15 - f.sec121Exclusion;
      assert line23 + f.sec121Exclusion >= line15;
    } else {
      assert line20 == line19;
      assert line23 >= line15 + line16 - line18;
    }
  }

  // 5. Boot Cap without Recapture (IRC § 1031(b) exact formula when sec121Exclusion == 0).
  lemma Lemma_BootCapWhenNoRecapture(f: Facts)
    requires ValidFacts(f)
    requires f.sec1245DeprAllowed == 0 && f.sec1250AdditionalDeprec == 0 && f.sec1252To1255Recapture == 0
    ensures Clause_8824_L23_RecognizedGain(f) <= Clause_8824_L15_NetBootReceived(f)
    ensures f.sec121Exclusion == 0 ==>
      Clause_8824_L23_RecognizedGain(f) ==
        Min(Pos(Clause_8824_L19_RealizedGainLoss(f)), Clause_8824_L15_NetBootReceived(f))
  {}

  // 6. Exchange Expenses Conservation across Lines 15 and 18.
  lemma Lemma_ExchangeExpensesConserved(f: Facts)
    requires ValidFacts(f)
    ensures Clause_8824_L15_ExpensesUsedOnLine15(f) + Clause_8824_L18_UnusedExchangeExpenses(f)
      == f.exchangeExpenses
    ensures Clause_8824_L15_ExpensesUsedOnLine15(f) >= 0
    ensures Clause_8824_L18_UnusedExchangeExpenses(f) >= 0
  {}

  // 7. Deferred Exchange Timing Enforcement (§ 1031(a)(3)).
  lemma Lemma_DeferredTimingEnforced(f: Facts)
    requires ValidFacts(f)
    requires f.isDeferredExchange
    requires !f.writtenIdRequirementMet || f.daysToIdentify > 45 ||
             f.daysToReceive > 180 || f.daysToReceive > f.daysToReturnDueDateWithExt
    ensures !Clause_1031_QualifiesForNonrecognition(f)
    ensures !Clause_1031_f_1_RelatedPartyGainTriggered(f)
  {}

  // 8. Uniqueness (No Loophole): at most one compliant ReturnSnapshot exists per Facts.
  lemma Lemma_ReturnObeysUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_1031(f, r1)
    requires ReturnObeys_IRC_1031(f, r2)
    ensures r1 == r2
  {}

  // 9. Official 2025 Form 8824 Instruction Witness — Taylor & Finley Examples
  //    (irs-8824-inst-2025::sec::summary-of-facts::b01/b02, line-24::b02/b03/b04,
  //     lines-25a-25b-and-25c::b02/b03).
  lemma Lemma_TaylorAndFinleyExamples2025()
  {
    // Taylor with § 1245 depreciation = $35,000 (case 1)
    var taylor1 := Facts(
      true, true, true, true, false, false, true,
      false, true, 0, 0, 180,
      false, false, false, false, false,
      0, 0,
      40000, 0, 80000, 150000, 0, 0, 250000, 100000,
      0,
      35000, 250000, 0, 250000, 0,
      250000, 0, 0
    );
    assert ValidFacts(taylor1);
    assert Clause_8824_L15_NetBootReceived(taylor1) == 40000;
    assert Clause_8824_L16_LikeKindReceivedFmv(taylor1) == 250000;
    assert Clause_8824_L17_TotalReceived(taylor1) == 290000;
    assert Clause_8824_L18_AdjustedBasisAndPaid(taylor1) == 170000;
    assert Clause_8824_L19_RealizedGainLoss(taylor1) == 120000;
    assert Clause_8824_L20_TentativeRecognizedGain(taylor1) == 40000;
    assert Clause_8824_L21_OrdinaryRecapture(taylor1) == 35000;
    assert Clause_8824_L22_RemainingRecognizedGain(taylor1) == 5000;
    assert Clause_8824_L23_RecognizedGain(taylor1) == 40000;
    assert Clause_8824_L24_DeferredGainLoss(taylor1) == 80000;
    assert Clause_8824_L25_BasisOfLikeKindReceived(taylor1) == 170000;
    assert Clause_8824_L25a_BasisSec1250(taylor1) == 170000;

    // Taylor alternative with § 1245 depreciation = $50,000 (recapture exceeds boot!)
    var taylor2 := taylor1.(sec1245DeprAllowed := 50000);
    assert ValidFacts(taylor2);
    assert Clause_8824_L21_OrdinaryRecapture(taylor2) == 50000;
    assert Clause_8824_L22_RemainingRecognizedGain(taylor2) == 0;
    assert Clause_8824_L23_RecognizedGain(taylor2) == 50000;
    assert Clause_8824_L24_DeferredGainLoss(taylor2) == 70000;
    assert Clause_8824_L25_BasisOfLikeKindReceived(taylor2) == 180000;

    // Finley with § 1250 additional depreciation = $35,000 and 25a/25b split
    var finley := Facts(
      true, true, true, true, false, false, true,
      false, true, 0, 0, 180,
      false, false, false, false, false,
      0, 0,
      0, 0, 150000, 80000, 40000, 0, 220000, 175000,
      0,
      0, 0, 35000, 165000, 0,
      165000, 55000, 0
    );
    assert ValidFacts(finley);
    assert Clause_8824_L15_NetBootReceived(finley) == 30000;
    assert Clause_8824_L16_LikeKindReceivedFmv(finley) == 220000;
    assert Clause_8824_L17_TotalReceived(finley) == 250000;
    assert Clause_8824_L18_AdjustedBasisAndPaid(finley) == 175000;
    assert Clause_8824_L19_RealizedGainLoss(finley) == 75000;
    assert Clause_8824_L20_TentativeRecognizedGain(finley) == 30000;
    assert Clause_8824_L21_OrdinaryRecapture(finley) == 30000;
    assert Clause_8824_L22_RemainingRecognizedGain(finley) == 0;
    assert Clause_8824_L23_RecognizedGain(finley) == 30000;
    assert Clause_8824_L24_DeferredGainLoss(finley) == 45000;
    assert Clause_8824_L25_BasisOfLikeKindReceived(finley) == 175000;
    assert Clause_8824_L25a_BasisSec1250(finley) == 131250;
    assert Clause_8824_L25b_BasisSec1245Group(finley) == 43750;
    assert Clause_8824_L25c_BasisIntangible(finley) == 0;
  }

  // ---------------------------------------------------------------------------
  // Part G — Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1031_a_1_RealPropertyOnly", [IrsSourceIds.USC_s1031__a_1]),
      ClauseCitation("Clause_1031_a_1_QualifiedUse", [IrsSourceIds.USC_s1031__a_1]),
      ClauseCitation("Clause_1031_a_1_IsLikeKind", [IrsSourceIds.USC_s1031__a_1]),
      ClauseCitation("Clause_1031_a_2_NotHeldForSale", [IrsSourceIds.USC_s1031__a_2]),
      ClauseCitation("Clause_1031_a_3_A_IdentifiedWithin45Days", [IrsSourceIds.USC_s1031__a_3]),
      ClauseCitation("Clause_1031_a_3_B_ReceiptDeadlineDays", [IrsSourceIds.USC_s1031__a_3]),
      ClauseCitation("Clause_1031_a_3_B_i_Within180Days", [IrsSourceIds.USC_s1031__a_3]),
      ClauseCitation("Clause_1031_a_3_B_ii_WithinReturnDueDate", [IrsSourceIds.USC_s1031__a_3]),
      ClauseCitation("Clause_1031_a_3_TimingRequirementsMet", [IrsSourceIds.USC_s1031__a_3]),
      ClauseCitation("Clause_1031_f_4_NotStructuredToAvoid", [IrsSourceIds.USC_s1031__f_4]),
      ClauseCitation("Clause_1031_f_1_RelatedPartyGainTriggered", [IrsSourceIds.USC_s1031__f_1, IrsSourceIds.USC_s1031__f_2, IrsSourceIds.USC_s1031__f_3]),
      ClauseCitation("Clause_8824_L15_NetLiabilitiesAssumedByOther", [IrsSourceIds.USC_s1031__d_p2]),
      ClauseCitation("Clause_8824_L15_NetBootReceived", [IrsSourceIds.USC_s1031__b, IrsSourceIds.USC_s1031__d_p2]),
      ClauseCitation("Clause_8824_L20_TentativeRecognizedGain", [IrsSourceIds.USC_s1031__b, IrsSourceIds.USC_s1031__c]),
      ClauseCitation("Clause_8824_L23_RecognizedGain", [IrsSourceIds.USC_s1031__b, IrsSourceIds.USC_s1031__c]),
      ClauseCitation("Clause_8824_L25_BasisOfLikeKindReceived", [IrsSourceIds.USC_s1031__d])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1031_LikeKindExchange",
      coveredSections := [IrsSourceIds.SEC_USC_s1031],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1031__e, "Partnership election out of subchapter K under § 761(a) treated as direct asset interest; entity classification handled upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1031__g, "Suspension of the 2-year related-party holding period during substantial diminution of risk; period tolled upstream in disposition flags."),
        OutOfScopeBlock(IrsSourceIds.USC_s1031__h, "Foreign vs. U.S. real property non-like-kind rule; geographic like-kind determination supplied upstream via Facts.isLikeKind.")
      ]
    )
  }
}
