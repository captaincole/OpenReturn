/*
 * IRC §§ 1231, 1245, 1250 — Sales of Business Property & Depreciation Recapture
 * (Form 4797 Parts I–III, Tax Year 2025)
 *
 * Strictly blind statute-up formalization from:
 *   - 26 U.S.C. §§ 1231, 1245, 1250 (federal.db)
 *   - 2025 Form 4797 face & instructions (corpus.db)
 *
 * Zero floats, zero assume, zero expect, zero {:verify false}.
 * All dollar amounts are exact unbounded integers (`Dollars` = `int`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1231_1245_1250_BusinessSales {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Domain Types & Input Facts
  // =========================================================================

  // irs-4797-face-2025::sec::face-part-i::b01
  // irs-4797-face-2025::sec::face-part-ii::b01
  // irs-4797-face-2025::sec::face-part-iii::b02
  datatype EntityKind =
    | Individual
    | PartnershipOrSCorp
    | Corporation

  // usc-26-2025::sec::s1250::a-1-B-i through s1250::a-1-B-v
  datatype Sec1250Class =
    | LowIncomeHousingPhaseout(fullMonthsHeld: int)  // clauses (i)-(iv): 100% - 1%/full mo > 100
    | OtherSec1250                                   // clause (v): 100%

  // irs-4797-face-2025::sec::face-part-iii::b01, b02
  datatype PartIIIPropertyKind =
    | Sec1245
    | Sec1250(
        propertyClass: Sec1250Class,
        isResidentialRental: bool,
        additionalDepAfter1975: Dollars,        // Form 4797, line 26a
        additionalDep1970To1975: Dollars,       // Form 4797, line 26d (floored at 0 per inst)
        sec291CorpAmount: Dollars               // Form 4797, line 26f (corporations only)
      )
    | Sec1252(
        soilWaterExpenses: Dollars,             // Form 4797, line 27a
        yearsHeldAfterAcq: int,                 // 1-5: 100%, 6: 80%, 7: 60%, 8: 40%, 9: 20%, 10+: 0%
        isPartnershipForm: bool                 // Form 4797 line 27 skipped for partnerships
      )
    | Sec1254(
        recapturableCosts: Dollars              // Form 4797, line 28a
      )
    | Sec1255(
        applicablePctExcludedPayments: Dollars, // Form 4797, line 29a
        priorOtherSecRecapture: Dollars         // ordinary gain on same property under §§ 1231-1254
      )

  // irs-4797-face-2025::sec::face-part-iii::b01
  // usc-26-2025::sec::s1245::a-1, s1245::a-2-B
  // Note: grossSalesPrice represents amount realized for a sale, exchange, or
  // involuntary conversion, or fair market value for any other disposition.
  // depreciationAllowed reflects allowed or allowable depreciation (or actual
  // allowed if established under § 1245(a)(2)(B)).
  datatype PartIIIProperty = PartIIIProperty(
    kind: PartIIIPropertyKind,
    grossSalesPrice: Dollars,      // line 20 (amount realized / FMV)
    costOrOtherBasis: Dollars,     // line 21 (cost or other basis plus expense of sale)
    depreciationAllowed: Dollars,  // line 22 (depreciation or depletion allowed or allowable)
    isCasualtyOrTheft: bool        // line 32 split: true -> Form 4684 line 33, false -> Part I line 6
  )

  datatype Facts = Facts(
    entityKind: EntityKind,

    // Part III dispositions (Form 4797, lines 19-32)
    // Generally property held > 1 year (24 mos cattle/horses) disposed of at a gain.
    partIIIProperties: seq<PartIIIProperty>,

    // Part I inputs (Form 4797, lines 2-5, 8)
    partILine2NetGainOrLoss: Dollars,          // line 2 col (g), incl. § 121 / QOF / DC / community exclusions
    form4684Line39Gain: Dollars,               // line 3: gain from Form 4684, line 39 (post-§ 1231(a)(4)(C) netting)
    form6252Line26Or37Sec1231Gain: Dollars,    // line 4: § 1231 gain from installment sales (Form 6252)
    form8824Sec1231GainOrLoss: Dollars,        // line 5: § 1231 gain or (loss) from like-kind exchanges (Form 8824)
    prior5YrNet1231Losses: Dollars,            // § 1231(c)(2)(A): aggregate net § 1231 losses in 5 prior years
    prior5YrAlreadyRecaptured: Dollars,        // § 1231(c)(2)(B): portion recaptured in those prior years

    // Part II inputs (Form 4797, lines 10, 14-16; Form 4684 line 35 col (b)(ii) for line 18a)
    partIILine10OrdinaryGainOrLoss: Dollars,   // line 10: ordinary gains/losses (incl. <= 1 yr & § 475(f))
    form4684Line31And38aNet: Dollars,          // line 14: net gain or (loss) from Form 4684, lines 31 and 38a
    form6252Line25Or36OrdinaryGain: Dollars,   // line 15: ordinary gain from installment sales (Form 6252)
    form8824OrdinaryGainOrLoss: Dollars,       // line 16: ordinary gain or (loss) from like-kind exchanges (Form 8824)
    form4684Line35biiIncomeProdLoss: Dollars   // Form 4684 line 35 col (b)(ii) loss magnitude (excl. employee)
  )

  predicate ValidPartIIIProperty(p: PartIIIProperty) {
    p.grossSalesPrice >= 0 &&
    p.costOrOtherBasis >= 0 &&
    p.depreciationAllowed >= 0 &&
    p.depreciationAllowed <= p.costOrOtherBasis &&
    match p.kind {
      case Sec1245 => true
      case Sec1250(cls, _, add75, add7075, sec291) =>
        add75 >= 0 &&
        add7075 >= 0 &&
        sec291 >= 0 &&
        (match cls {
          case LowIncomeHousingPhaseout(m) => m >= 0
          case OtherSec1250 => true
        })
      case Sec1252(exp, yrs, _) => exp >= 0 && yrs >= 0
      case Sec1254(costs) => costs >= 0
      case Sec1255(excl, prior) => excl >= 0 && prior >= 0
    }
  }

  predicate ValidFacts(f: Facts) {
    (forall i :: 0 <= i < |f.partIIIProperties| ==> ValidPartIIIProperty(f.partIIIProperties[i])) &&
    f.form4684Line39Gain >= 0 &&
    f.form6252Line26Or37Sec1231Gain >= 0 &&
    f.prior5YrNet1231Losses >= 0 &&
    f.prior5YrAlreadyRecaptured >= 0 &&
    f.form4684Line35biiIncomeProdLoss >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part III summary (Form 4797, lines 30-32)
    line30TotalPartIIIGains: Dollars,
    line31TotalOrdinaryRecapture: Dollars,
    line32TotalRemainingGain: Dollars,
    line32ToForm4684: Dollars,
    line32ToPartILine6: Dollars,

    // Part I (Form 4797, lines 6-9; Schedule D LTCG; § 1231(c)(2) carryforward)
    line6FromPartIII: Dollars,
    line7Net1231GainOrLoss: Dollars,
    line8Nonrecaptured1231Losses: Dollars,
    line9LongTermCapitalGain: Dollars,
    scheduleDLtcgFrom1231: Dollars,
    remaining1231LossCarryforward: Dollars,

    // Part II (Form 4797, lines 11-13, 17, 18a, 18b)
    line11LossFromLine7: Dollars,              // <= 0 (0 if line 7 >= 0 or pass-through)
    line12RecapturedGainFromPartI: Dollars,    // >= 0 (0 if line 7 <= 0 or pass-through)
    line13GainFromLine31: Dollars,             // >= 0
    line17NetOrdinaryGainOrLoss: Dollars,
    line18aLossToScheduleA: Dollars,           // >= 0 magnitude (individual only)
    line18bToSchedule1Line4: Dollars           // final net ordinary gain or (loss)
  )

  // =========================================================================
  // 2. Clause-Atomic Rules — Part III (IRC §§ 1245, 1250; Form 4797 lines 20-32)
  // =========================================================================

  // irs-4797-face-2025::sec::face-part-iii::b01 (line 23: subtract line 22 from line 21)
  function Clause_4797_Line23_AdjustedBasis(
    costOrOtherBasis: Dollars,
    depreciationAllowed: Dollars
  ): Dollars {
    Pos(costOrOtherBasis - depreciationAllowed)
  }

  // irs-4797-face-2025::sec::face-part-iii::b01 (line 24: subtract line 23 from line 20)
  function Clause_4797_Line24_TotalGain(p: PartIIIProperty): Dollars {
    var adjustedBasis := Clause_4797_Line23_AdjustedBasis(p.costOrOtherBasis, p.depreciationAllowed);
    Pos(p.grossSalesPrice - adjustedBasis)
  }

  // usc-26-2025::sec::s1245::a-2 (recomputed basis = adjusted basis + dep allowed/allowable)
  function Clause_s1245_a2_RecomputedBasis(
    adjustedBasis: Dollars,
    depreciationAllowed: Dollars
  ): Dollars {
    adjustedBasis + depreciationAllowed
  }

  // usc-26-2025::sec::s1245::a-1 (ordinary income = Pos(Min(recomputed, realized) - adjusted))
  function Clause_s1245_a1_Recapture(
    adjustedBasis: Dollars,
    depreciationAllowed: Dollars,
    amountRealizedOrFmv: Dollars
  ): Dollars {
    var recomputed := Clause_s1245_a2_RecomputedBasis(adjustedBasis, depreciationAllowed);
    Pos(Min(recomputed, amountRealizedOrFmv) - adjustedBasis)
  }

  // irs-4797-face-2025::sec::face-part-iii::b01 (line 25b: smaller of line 24 or line 25a)
  function Clause_4797_Line25b_Sec1245Recapture(
    line24Gain: Dollars,
    line25aDepreciationAllowed: Dollars
  ): Dollars {
    Pos(Min(line24Gain, line25aDepreciationAllowed))
  }

  // usc-26-2025::sec::s1250::a-1-B-i through s1250::a-1-B-v
  // Returns integer percentage in 0..100.
  function Clause_s1250_a1B_ApplicablePct(cls: Sec1250Class): int {
    match cls {
      case LowIncomeHousingPhaseout(fullMonthsHeld) =>
        Max(0, Min(100, 100 - Pos(fullMonthsHeld - 100)))
      case OtherSec1250 =>
        100
    }
  }

  // usc-26-2025::sec::s1250::a-1-A
  // irs-4797-face-2025::sec::face-part-iii::b01 (line 26b: applicable pct * Min(line 24, line 26a))
  function Clause_4797_Line26b_Post1975Recapture(
    line24Gain: Dollars,
    line26aAdditionalDepAfter1975: Dollars,
    applicablePct: int
  ): Dollars
    requires 0 <= applicablePct <= 100
  {
    var lower := Pos(Min(line24Gain, line26aAdditionalDepAfter1975));
    RoundRatio(applicablePct * lower, 100)
  }

  // irs-4797-face-2025::sec::face-part-iii::b01 (line 26c: line 24 - line 26a; skip if res. rental)
  function Clause_4797_Line26c_ExcessGainAfter1975(
    line24Gain: Dollars,
    line26aAdditionalDepAfter1975: Dollars,
    isResidentialRental: bool
  ): Dollars {
    if isResidentialRental || line24Gain <= line26aAdditionalDepAfter1975
    then 0
    else line24Gain - line26aAdditionalDepAfter1975
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 26e: smaller of line 26c or line 26d)
  // irs-4797-inst-2025::sec::line-26d::b01 (line 26d floored at 0)
  function Clause_4797_Line26e_Pre1976Recapture(
    line24Gain: Dollars,
    line26aAdditionalDepAfter1975: Dollars,
    line26dAdditionalDep1970To1975: Dollars,
    isResidentialRental: bool
  ): Dollars {
    if isResidentialRental || line24Gain <= line26aAdditionalDepAfter1975
    then 0
    else
      var line26c := Clause_4797_Line26c_ExcessGainAfter1975(
        line24Gain, line26aAdditionalDepAfter1975, isResidentialRental
      );
      Pos(Min(line26c, Pos(line26dAdditionalDep1970To1975)))
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 26f: Section 291 amount, corporations only)
  function Clause_4797_Line26f_Sec291(
    entityKind: EntityKind,
    sec291CorpAmount: Dollars
  ): Dollars {
    if entityKind == Corporation then Pos(sec291CorpAmount) else 0
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 26g: add lines 26b, 26e, 26f)
  // irs-4797-inst-2025::sec::line-26::b01 (0 for straight-line post-1986 MACRS real property)
  // Ordinary recapture is also bounded above by line 24 total gain (non-corp needs no cap;
  // proved below in Lemma_Sec1250_RecaptureBoundedForNonCorp).
  function Clause_4797_Line26g_Sec1250Recapture(
    line24Gain: Dollars,
    cls: Sec1250Class,
    isResidentialRental: bool,
    line26aAdditionalDepAfter1975: Dollars,
    line26dAdditionalDep1970To1975: Dollars,
    entityKind: EntityKind,
    sec291CorpAmount: Dollars
  ): Dollars {
    var pct := Clause_s1250_a1B_ApplicablePct(cls);
    var b := Clause_4797_Line26b_Post1975Recapture(line24Gain, line26aAdditionalDepAfter1975, pct);
    var e := Clause_4797_Line26e_Pre1976Recapture(
      line24Gain, line26aAdditionalDepAfter1975, line26dAdditionalDep1970To1975, isResidentialRental
    );
    var f := Clause_4797_Line26f_Sec291(entityKind, sec291CorpAmount);
    Min(Pos(line24Gain), b + e + f)
  }

  // irs-4797-inst-2025::sec::line-27::b01 (section 1252 applicable percentage table)
  function Clause_4797_Line27b_Sec1252Pct(yearsHeldAfterAcq: int): int {
    if yearsHeldAfterAcq >= 10 then 0
    else if yearsHeldAfterAcq == 9 then 20
    else if yearsHeldAfterAcq == 8 then 40
    else if yearsHeldAfterAcq == 7 then 60
    else if yearsHeldAfterAcq == 6 then 80
    else 100
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 27c: smaller of line 24 or line 27b)
  // irs-4797-inst-2025::sec::line-27::b01 (skip if partnership or 10th+ year)
  function Clause_4797_Line27c_Sec1252Recapture(
    line24Gain: Dollars,
    soilWaterExpenses: Dollars,
    yearsHeldAfterAcq: int,
    isPartnershipForm: bool
  ): Dollars {
    if isPartnershipForm || yearsHeldAfterAcq >= 10 then 0
    else
      var pct := Clause_4797_Line27b_Sec1252Pct(yearsHeldAfterAcq);
      var line27b := RoundRatio(pct * Pos(soilWaterExpenses), 100);
      Pos(Min(line24Gain, line27b))
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 28b: smaller of line 24 or line 28a)
  function Clause_4797_Line28b_Sec1254Recapture(
    line24Gain: Dollars,
    recapturableCosts: Dollars
  ): Dollars {
    Pos(Min(line24Gain, Pos(recapturableCosts)))
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 29b: smaller of line 24 or line 29a)
  // irs-4797-inst-2025::sec::line-29b::b01 (reduce line 24 by prior ordinary recapture under §§ 1231-1254)
  function Clause_4797_Line29b_Sec1255Recapture(
    line24Gain: Dollars,
    applicablePctExcludedPayments: Dollars,
    priorOtherSecRecapture: Dollars
  ): Dollars {
    var netGain := Pos(line24Gain - Pos(priorOtherSecRecapture));
    Pos(Min(netGain, Pos(applicablePctExcludedPayments)))
  }

  function PartIIIPropertyRecapture(p: PartIIIProperty, entityKind: EntityKind): Dollars {
    var line24 := Clause_4797_Line24_TotalGain(p);
    match p.kind {
      case Sec1245 =>
        if p.depreciationAllowed <= p.costOrOtherBasis then
          var adj := Clause_4797_Line23_AdjustedBasis(p.costOrOtherBasis, p.depreciationAllowed);
          Clause_s1245_a1_Recapture(adj, p.depreciationAllowed, p.grossSalesPrice)
        else
          Clause_4797_Line25b_Sec1245Recapture(line24, p.depreciationAllowed)
      case Sec1250(cls, isRes, add75, add7075, sec291) =>
        Clause_4797_Line26g_Sec1250Recapture(
          line24, cls, isRes, add75, add7075, entityKind, sec291
        )
      case Sec1252(exp, yrs, isPship) =>
        Clause_4797_Line27c_Sec1252Recapture(line24, exp, yrs, isPship)
      case Sec1254(costs) =>
        Clause_4797_Line28b_Sec1254Recapture(line24, costs)
      case Sec1255(excl, prior) =>
        Clause_4797_Line29b_Sec1255Recapture(line24, excl, prior)
    }
  }

  function PartIIIPropertyRemaining(p: PartIIIProperty, entityKind: EntityKind): Dollars {
    Clause_4797_Line24_TotalGain(p) - PartIIIPropertyRecapture(p, entityKind)
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 30: sum of line 24 across columns A-D+)
  function Clause_4797_Line30_TotalGains(props: seq<PartIIIProperty>): Dollars {
    if |props| == 0 then 0
    else Clause_4797_Line24_TotalGain(props[0]) + Clause_4797_Line30_TotalGains(props[1..])
  }

  // irs-4797-face-2025::sec::face-part-iii::b02 (line 31: sum of 25b, 26g, 27c, 28b, 29b)
  function Clause_4797_Line31_TotalRecapture(
    props: seq<PartIIIProperty>,
    entityKind: EntityKind
  ): Dollars {
    if |props| == 0 then 0
    else PartIIIPropertyRecapture(props[0], entityKind) + Clause_4797_Line31_TotalRecapture(props[1..], entityKind)
  }

  // irs-4797-face-2025::sec::face-part-iii::b03 (line 32: subtract line 31 from line 30)
  function Clause_4797_Line32_RemainingGain(line30: Dollars, line31: Dollars): Dollars {
    Pos(line30 - line31)
  }

  // irs-4797-face-2025::sec::face-part-iii::b03 (portion from casualty or theft -> Form 4684, line 33)
  function Clause_4797_Line32_CasualtyPortion(
    props: seq<PartIIIProperty>,
    entityKind: EntityKind
  ): Dollars {
    if |props| == 0 then 0
    else
      var rem := if props[0].isCasualtyOrTheft then PartIIIPropertyRemaining(props[0], entityKind) else 0;
      rem + Clause_4797_Line32_CasualtyPortion(props[1..], entityKind)
  }

  // irs-4797-face-2025::sec::face-part-iii::b03 (portion other than casualty/theft -> Form 4797, line 6)
  function Clause_4797_Line32_OtherPortion(
    props: seq<PartIIIProperty>,
    entityKind: EntityKind
  ): Dollars {
    if |props| == 0 then 0
    else
      var rem := if !props[0].isCasualtyOrTheft then PartIIIPropertyRemaining(props[0], entityKind) else 0;
      rem + Clause_4797_Line32_OtherPortion(props[1..], entityKind)
  }

  // =========================================================================
  // 3. Clause-Atomic Rules — Part I (§ 1231 Hotchpot & 5-Year Lookback)
  // =========================================================================

  // irs-4797-face-2025::sec::face-part-i::b01 (line 7: combine lines 2 through 6)
  // usc-26-2025::sec::s1231::c (net § 1231 gain or loss)
  function Clause_4797_Line7_Net1231GainOrLoss(
    line2: Dollars,
    line3Form4684Gain: Dollars,
    line4Form6252Gain: Dollars,
    line5Form8824Net: Dollars,
    line6FromPartIII: Dollars
  ): Dollars {
    line2 + line3Form4684Gain + line4Form6252Gain + line5Form8824Net + line6FromPartIII
  }

  // usc-26-2025::sec::s1231::c (paragraph (2): non-recaptured net § 1231 losses)
  // irs-4797-inst-2025::sec::line-8::b01
  function Clause_s1231_c2_NonRecapturedLosses(
    prior5YrNet1231Losses: Dollars,
    prior5YrAlreadyRecaptured: Dollars
  ): Dollars {
    Pos(prior5YrNet1231Losses - prior5YrAlreadyRecaptured)
  }

  // irs-4797-face-2025::sec::face-part-i::b01, b02 (line 8 skipped if pass-through or line 7 <= 0)
  function Clause_4797_Line8_LookbackInput(
    entityKind: EntityKind,
    line7: Dollars,
    nonRecapturedLosses: Dollars
  ): Dollars {
    if entityKind == PartnershipOrSCorp || line7 <= 0 then 0 else nonRecapturedLosses
  }

  // usc-26-2025::sec::s1231::a-1, s1231::c (line 9: subtract line 8 from line 7; if <= 0 enter 0)
  // irs-4797-face-2025::sec::face-part-i::b02
  function Clause_4797_Line9_Net1231Ltcg(
    entityKind: EntityKind,
    line7: Dollars,
    line8: Dollars
  ): Dollars {
    if entityKind == PartnershipOrSCorp || line7 <= 0 then 0 else Pos(line7 - line8)
  }

  // usc-26-2025::sec::s1231::a-2 (when gains do not exceed losses, line 7 -> line 11 ordinary loss)
  // irs-4797-face-2025::sec::face-part-i::b01, b02; face-part-ii::b01
  function Clause_4797_Line11_Net1231OrdinaryLoss(
    entityKind: EntityKind,
    line7: Dollars
  ): Dollars {
    if entityKind == PartnershipOrSCorp || line7 >= 0 then 0 else line7
  }

  // usc-26-2025::sec::s1231::c (paragraph (1): net § 1231 gain treated as ordinary up to line 8)
  // irs-4797-face-2025::sec::face-part-i::b02; face-part-ii::b01 (line 12)
  function Clause_4797_Line12_Recaptured1231OrdinaryGain(
    entityKind: EntityKind,
    line7: Dollars,
    line8: Dollars
  ): Dollars {
    if entityKind == PartnershipOrSCorp || line7 <= 0 then 0 else Min(line7, line8)
  }

  // irs-4797-inst-2025::sec::line-8::b03, line-9::b01 (post-recapture remaining 5-yr loss balance)
  function Clause_s1231_c2_CarryforwardRemaining(
    nonRecapturedLosses: Dollars,
    line12Recaptured: Dollars
  ): Dollars {
    Pos(nonRecapturedLosses - line12Recaptured)
  }

  // =========================================================================
  // 4. Clause-Atomic Rules — Part II (Ordinary Gains and Losses, lines 10-18b)
  // =========================================================================

  // irs-4797-face-2025::sec::face-part-ii::b01 (line 17: combine lines 10 through 16)
  function Clause_4797_Line17_CombinedOrdinaryGainOrLoss(
    line10: Dollars,
    line11: Dollars,
    line12: Dollars,
    line13: Dollars,
    line14: Dollars,
    line15: Dollars,
    line16: Dollars
  ): Dollars {
    line10 + line11 + line12 + line13 + line14 + line15 + line16
  }

  // irs-4797-face-2025::sec::face-part-ii::b01 (line 18a: individual returns only)
  // irs-4797-inst-2025::sec::line-18a::b01 (smaller of |line 11| or Form 4684 line 35 col (b)(ii)
  // loss when line 3 > 0, line 11 < 0, and Form 4684 line 35 col (b)(ii) > 0; returned as positive magnitude)
  function Clause_4797_Line18a_IncomeProdCasualtyLoss(
    entityKind: EntityKind,
    line3Form4684Gain: Dollars,
    line11Loss: Dollars,
    form4684Line35biiLoss: Dollars
  ): Dollars {
    if entityKind == Individual && line3Form4684Gain > 0 && line11Loss < 0 && form4684Line35biiLoss > 0
    then Min(-line11Loss, form4684Line35biiLoss)
    else 0
  }

  // irs-4797-face-2025::sec::face-part-ii::b01 (line 18b: redetermine line 17 excluding loss on line 18a)
  // Because the loss enters line 17 as a negative amount, excluding it adds back the positive magnitude.
  function Clause_4797_Line18b_Schedule1Line4(
    entityKind: EntityKind,
    line17: Dollars,
    line18aLossMag: Dollars
  ): Dollars {
    if entityKind == Individual then line17 + line18aLossMag else line17
  }

  // =========================================================================
  // 5. Canonical Return Computation
  // =========================================================================

  function ComputeReturn(f: Facts): ReturnSnapshot {
    // Part III
    var line30 := Clause_4797_Line30_TotalGains(f.partIIIProperties);
    var line31 := Clause_4797_Line31_TotalRecapture(f.partIIIProperties, f.entityKind);
    var line32 := Clause_4797_Line32_RemainingGain(line30, line31);
    var line32Cas := Clause_4797_Line32_CasualtyPortion(f.partIIIProperties, f.entityKind);
    var line32Oth := Clause_4797_Line32_OtherPortion(f.partIIIProperties, f.entityKind);

    // Part I
    var line6 := line32Oth;
    var line7 := Clause_4797_Line7_Net1231GainOrLoss(
      f.partILine2NetGainOrLoss,
      f.form4684Line39Gain,
      f.form6252Line26Or37Sec1231Gain,
      f.form8824Sec1231GainOrLoss,
      line6
    );
    var nonrecap := Clause_s1231_c2_NonRecapturedLosses(
      f.prior5YrNet1231Losses,
      f.prior5YrAlreadyRecaptured
    );
    var line8 := Clause_4797_Line8_LookbackInput(f.entityKind, line7, nonrecap);
    var line9 := Clause_4797_Line9_Net1231Ltcg(f.entityKind, line7, line8);

    // Part II
    var line11 := Clause_4797_Line11_Net1231OrdinaryLoss(f.entityKind, line7);
    var line12 := Clause_4797_Line12_Recaptured1231OrdinaryGain(f.entityKind, line7, line8);
    var line13 := line31;
    var carryRem := Clause_s1231_c2_CarryforwardRemaining(nonrecap, line12);
    var line17 := Clause_4797_Line17_CombinedOrdinaryGainOrLoss(
      f.partIILine10OrdinaryGainOrLoss,
      line11,
      line12,
      line13,
      f.form4684Line31And38aNet,
      f.form6252Line25Or36OrdinaryGain,
      f.form8824OrdinaryGainOrLoss
    );
    var line18a := Clause_4797_Line18a_IncomeProdCasualtyLoss(
      f.entityKind,
      f.form4684Line39Gain,
      line11,
      f.form4684Line35biiIncomeProdLoss
    );
    var line18b := Clause_4797_Line18b_Schedule1Line4(f.entityKind, line17, line18a);

    ReturnSnapshot(
      line30TotalPartIIIGains := line30,
      line31TotalOrdinaryRecapture := line31,
      line32TotalRemainingGain := line32,
      line32ToForm4684 := line32Cas,
      line32ToPartILine6 := line32Oth,
      line6FromPartIII := line6,
      line7Net1231GainOrLoss := line7,
      line8Nonrecaptured1231Losses := line8,
      line9LongTermCapitalGain := line9,
      scheduleDLtcgFrom1231 := line9,
      remaining1231LossCarryforward := carryRem,
      line11LossFromLine7 := line11,
      line12RecapturedGainFromPartI := line12,
      line13GainFromLine31 := line13,
      line17NetOrdinaryGainOrLoss := line17,
      line18aLossToScheduleA := line18a,
      line18bToSchedule1Line4 := line18b
    )
  }

  // =========================================================================
  // 6. Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_1231_1245_1250(f: Facts, r: ReturnSnapshot) {
    ValidFacts(f) &&
    r == ComputeReturn(f)
  }

  // =========================================================================
  // 7. Sound & Complete Runtime Checker
  // =========================================================================

  function CheckField(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_IRC_1231_1245_1250(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_1231_1245_1250(f, r)| == 0 ==> ReturnObeys_IRC_1231_1245_1250(f, r)
  {
    var e := ComputeReturn(f);
    CheckField("Form 4797", "line-30", "Part III total gains mismatch", e.line30TotalPartIIIGains, r.line30TotalPartIIIGains) +
    CheckField("IRC 1245/1250", "line-31", "Part III total ordinary recapture mismatch", e.line31TotalOrdinaryRecapture, r.line31TotalOrdinaryRecapture) +
    CheckField("Form 4797", "line-32", "Part III remaining gain (line 30 - line 31) mismatch", e.line32TotalRemainingGain, r.line32TotalRemainingGain) +
    CheckField("Form 4797", "line-32-4684", "Line 32 casualty/theft portion to Form 4684 mismatch", e.line32ToForm4684, r.line32ToForm4684) +
    CheckField("Form 4797", "line-32-6", "Line 32 non-casualty portion to Part I line 6 mismatch", e.line32ToPartILine6, r.line32ToPartILine6) +
    CheckField("Form 4797", "line-6", "Part I line 6 (from line 32) mismatch", e.line6FromPartIII, r.line6FromPartIII) +
    CheckField("IRC 1231(c)", "line-7", "Net section 1231 gain or loss mismatch", e.line7Net1231GainOrLoss, r.line7Net1231GainOrLoss) +
    CheckField("IRC 1231(c)(2)", "line-8", "Nonrecaptured prior 5-year section 1231 losses mismatch", e.line8Nonrecaptured1231Losses, r.line8Nonrecaptured1231Losses) +
    CheckField("IRC 1231(a)(1)", "line-9", "Line 9 long-term capital gain mismatch", e.line9LongTermCapitalGain, r.line9LongTermCapitalGain) +
    CheckField("IRC 1231(a)(1)", "sched-d-ltcg", "Schedule D long-term capital gain from § 1231 mismatch", e.scheduleDLtcgFrom1231, r.scheduleDLtcgFrom1231) +
    CheckField("IRC 1231(c)(2)", "lookback-cf", "Remaining 5-year § 1231 loss carryforward mismatch", e.remaining1231LossCarryforward, r.remaining1231LossCarryforward) +
    CheckField("IRC 1231(a)(2)", "line-11", "Ordinary loss from line 7 mismatch", e.line11LossFromLine7, r.line11LossFromLine7) +
    CheckField("IRC 1231(c)(1)", "line-12", "Recaptured § 1231 ordinary gain mismatch", e.line12RecapturedGainFromPartI, r.line12RecapturedGainFromPartI) +
    CheckField("Form 4797", "line-13", "Part II line 13 (from line 31) mismatch", e.line13GainFromLine31, r.line13GainFromLine31) +
    CheckField("Form 4797", "line-17", "Part II combined ordinary gain or loss mismatch", e.line17NetOrdinaryGainOrLoss, r.line17NetOrdinaryGainOrLoss) +
    CheckField("Form 4797", "line-18a", "Line 18a income-producing casualty loss to Schedule A mismatch", e.line18aLossToScheduleA, r.line18aLossToScheduleA) +
    CheckField("Form 4797", "line-18b", "Line 18b net ordinary gain or loss to Schedule 1 line 4 mismatch", e.line18bToSchedule1Line4, r.line18bToSchedule1Line4)
  }

  // =========================================================================
  // 8. Machine-Checked Z3 Theorems & Lemmas
  // =========================================================================

  // Helper lemma: property-level recapture is non-negative and bounded by line 24 gain.
  lemma Lemma_PartIIIProperty_Bounds(p: PartIIIProperty, ek: EntityKind)
    requires ValidPartIIIProperty(p)
    ensures 0 <= PartIIIPropertyRecapture(p, ek) <= Clause_4797_Line24_TotalGain(p)
    ensures PartIIIPropertyRemaining(p, ek) >= 0
  {
    var g := Clause_4797_Line24_TotalGain(p);
    assert g >= 0;
    match p.kind {
      case Sec1245 => {}
      case Sec1250(cls, isRes, add75, add7075, sec291) =>
        var pct := Clause_s1250_a1B_ApplicablePct(cls);
        assert 0 <= pct <= 100;
        var lower := Pos(Min(g, add75));
        assert 0 <= lower <= g;
        assert 0 <= pct * lower <= 100 * lower;
        RoundRatioNonNeg(pct * lower, 100);
        RoundRatioMonotone(pct * lower, 100 * lower, 100);
        assert RoundRatio(100 * lower, 100) == lower;
      case Sec1252(exp, yrs, isPship) =>
        if !isPship && yrs < 10 {
          var pct := Clause_4797_Line27b_Sec1252Pct(yrs);
          assert 0 <= pct <= 100;
          RoundRatioNonNeg(pct * Pos(exp), 100);
        }
      case Sec1254(costs) => {}
      case Sec1255(excl, prior) => {}
    }
  }

  // Theorem 1: § 1245 recapture is non-negative and bounded by Min(gain, depreciation).
  lemma Lemma_Sec1245_RecaptureBounded(
    line24Gain: Dollars,
    depreciationAllowed: Dollars
  )
    requires depreciationAllowed >= 0
    ensures 0 <= Clause_4797_Line25b_Sec1245Recapture(line24Gain, depreciationAllowed)
    ensures Clause_4797_Line25b_Sec1245Recapture(line24Gain, depreciationAllowed) <= Min(Pos(line24Gain), depreciationAllowed)
  {}

  // Theorem 2: Statutory § 1245(a)(1) recomputed-basis formula equals Form 4797 line 25b identically.
  lemma Lemma_Sec1245_RecomputedBasisEquivLine25b(
    p: PartIIIProperty
  )
    requires p.kind == Sec1245
    requires ValidPartIIIProperty(p)
    ensures Clause_s1245_a1_Recapture(
              Clause_4797_Line23_AdjustedBasis(p.costOrOtherBasis, p.depreciationAllowed),
              p.depreciationAllowed,
              p.grossSalesPrice
            ) ==
            Clause_4797_Line25b_Sec1245Recapture(
              Clause_4797_Line24_TotalGain(p),
              p.depreciationAllowed
            )
  {}

  // Theorem 3: For non-corporate taxpayers (line 26f = 0), § 1250 line 26g never exceeds
  // line 24 gain even without the outer Min cap, and straight-line post-1986 realty yields $0.
  lemma Lemma_Sec1250_RecaptureBoundedAndStraightLineZero(
    line24Gain: Dollars,
    cls: Sec1250Class,
    isResidentialRental: bool,
    add75: Dollars,
    add7075: Dollars,
    entityKind: EntityKind,
    sec291: Dollars
  )
    requires entityKind != Corporation
    requires line24Gain >= 0 && add75 >= 0 && add7075 >= 0
    ensures var pct := Clause_s1250_a1B_ApplicablePct(cls);
            var b := Clause_4797_Line26b_Post1975Recapture(line24Gain, add75, pct);
            var e := Clause_4797_Line26e_Pre1976Recapture(line24Gain, add75, add7075, isResidentialRental);
            0 <= b + e <= line24Gain
    ensures (add75 == 0 && add7075 == 0) ==>
            Clause_4797_Line26g_Sec1250Recapture(
              line24Gain, cls, isResidentialRental, add75, add7075, entityKind, sec291
            ) == 0
  {
    var pct := Clause_s1250_a1B_ApplicablePct(cls);
    assert 0 <= pct <= 100;
    var lower := Pos(Min(line24Gain, add75));
    assert 0 <= lower <= line24Gain && lower <= add75;
    assert 0 <= pct * lower <= 100 * lower;
    RoundRatioNonNeg(pct * lower, 100);
    RoundRatioMonotone(pct * lower, 100 * lower, 100);
    assert RoundRatio(100 * lower, 100) == lower;
    assert 0 <= RoundRatio(pct * lower, 100) <= lower;
    if add75 == 0 && add7075 == 0 {
      assert lower == 0;
      assert RoundRatio(0, 100) == 0;
    }
  }

  // Inductive helper for Part III sums.
  lemma Lemma_PartIII_SeqConservation(props: seq<PartIIIProperty>, ek: EntityKind)
    requires forall i :: 0 <= i < |props| ==> ValidPartIIIProperty(props[i])
    ensures 0 <= Clause_4797_Line31_TotalRecapture(props, ek) <= Clause_4797_Line30_TotalGains(props)
    ensures Clause_4797_Line32_RemainingGain(
              Clause_4797_Line30_TotalGains(props),
              Clause_4797_Line31_TotalRecapture(props, ek)
            ) ==
            Clause_4797_Line32_CasualtyPortion(props, ek) +
            Clause_4797_Line32_OtherPortion(props, ek)
    ensures Clause_4797_Line32_CasualtyPortion(props, ek) >= 0
    ensures Clause_4797_Line32_OtherPortion(props, ek) >= 0
  {
    if |props| > 0 {
      Lemma_PartIIIProperty_Bounds(props[0], ek);
      assert forall i :: 0 <= i < |props[1..]| ==> ValidPartIIIProperty(props[1..][i]);
      Lemma_PartIII_SeqConservation(props[1..], ek);
    }
  }

  // Theorem 4: Conservation of Part III gain split (line 30 = line 31 + line 32; line 32 split exact).
  lemma Lemma_PartIII_ConservationOfGainSplit(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1231_1245_1250(f, r)
    ensures r.line30TotalPartIIIGains == r.line31TotalOrdinaryRecapture + r.line32TotalRemainingGain
    ensures r.line32TotalRemainingGain == r.line32ToForm4684 + r.line32ToPartILine6
    ensures 0 <= r.line31TotalOrdinaryRecapture <= r.line30TotalPartIIIGains
    ensures r.line32ToForm4684 >= 0 && r.line32ToPartILine6 >= 0
  {
    Lemma_PartIII_SeqConservation(f.partIIIProperties, f.entityKind);
  }

  // Theorem 5: § 1231 net loss (or zero) produces $0 LTCG, full ordinary loss on line 11,
  // $0 recapture on line 12, and leaves the 5-year lookback balance unchanged.
  lemma Lemma_Sec1231_NetLossZeroLtcgFullOrdinary(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1231_1245_1250(f, r)
    requires f.entityKind != PartnershipOrSCorp
    requires r.line7Net1231GainOrLoss <= 0
    ensures r.scheduleDLtcgFrom1231 == 0
    ensures r.line9LongTermCapitalGain == 0
    ensures r.line12RecapturedGainFromPartI == 0
    ensures r.line11LossFromLine7 == r.line7Net1231GainOrLoss
    ensures r.remaining1231LossCarryforward ==
            Clause_s1231_c2_NonRecapturedLosses(f.prior5YrNet1231Losses, f.prior5YrAlreadyRecaptured)
  {}

  // Theorem 6: § 1231 net gain conservation: line 12 ordinary recapture + Schedule D LTCG == line 7,
  // both non-negative, and recapture consumes the 5-year lookback balance dollar-for-dollar.
  lemma Lemma_Sec1231_GainSplitConservation(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1231_1245_1250(f, r)
    requires f.entityKind != PartnershipOrSCorp
    requires r.line7Net1231GainOrLoss > 0
    ensures r.line12RecapturedGainFromPartI + r.scheduleDLtcgFrom1231 == r.line7Net1231GainOrLoss
    ensures r.line12RecapturedGainFromPartI >= 0 && r.scheduleDLtcgFrom1231 >= 0
    ensures r.line12RecapturedGainFromPartI <= r.line8Nonrecaptured1231Losses
    ensures r.line11LossFromLine7 == 0
    ensures r.line12RecapturedGainFromPartI + r.remaining1231LossCarryforward == r.line8Nonrecaptured1231Losses
  {}

  // Theorem 7: Monotonicity of § 1231(c) lookback — higher nonrecaptured prior losses
  // never reduce ordinary recapture (line 12) and never increase LTCG (line 9).
  lemma Lemma_Sec1231_MonotoneInPriorLosses(
    entityKind: EntityKind,
    line7: Dollars,
    nonRecapLow: Dollars,
    nonRecapHigh: Dollars
  )
    requires 0 <= nonRecapLow <= nonRecapHigh
    ensures Clause_4797_Line12_Recaptured1231OrdinaryGain(entityKind, line7, nonRecapLow) <=
            Clause_4797_Line12_Recaptured1231OrdinaryGain(entityKind, line7, nonRecapHigh)
    ensures Clause_4797_Line9_Net1231Ltcg(entityKind, line7, nonRecapLow) >=
            Clause_4797_Line9_Net1231Ltcg(entityKind, line7, nonRecapHigh)
  {}

  // Theorem 8: Part II line 18a/18b conservation — removing the income-producing casualty loss
  // to Schedule A line 16 never double-counts or loses dollars relative to line 17.
  lemma Lemma_PartII_Line18bConservation(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_IRC_1231_1245_1250(f, r)
    ensures r.line18bToSchedule1Line4 - r.line18aLossToScheduleA == r.line17NetOrdinaryGainOrLoss
    ensures r.line18aLossToScheduleA >= 0
    ensures f.entityKind != Individual ==> r.line18aLossToScheduleA == 0
  {}

  // Theorem 9: Uniqueness (no loophole) — at most one ReturnSnapshot obeys the statute.
  lemma Lemma_Uniqueness_NoLoophole(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1231_1245_1250(f, r1)
    requires ReturnObeys_IRC_1231_1245_1250(f, r2)
    ensures r1 == r2
  {}

  // Theorem 10: Completeness & soundness of the runtime checker.
  lemma Lemma_CheckCompleteAndSound(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    ensures |Check_IRC_1231_1245_1250(f, r)| == 0 <==> ReturnObeys_IRC_1231_1245_1250(f, r)
  {}

  // =========================================================================
  // 9. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_s1245_a2_RecomputedBasis", [IrsSourceIds.USC_s1245__a_2]),
      ClauseCitation("Clause_s1245_a1_Recapture", [IrsSourceIds.USC_s1245__a_1, IrsSourceIds.USC_s1245__a_2]),
      ClauseCitation("Clause_4797_Line25b_Sec1245Recapture", [IrsSourceIds.USC_s1245__a_1, IrsSourceIds.CORPUS_irs_4797_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_s1250_a1B_ApplicablePct", [
        IrsSourceIds.USC_s1250__a_1_B,
        IrsSourceIds.USC_s1250__a_1_B_i,
        IrsSourceIds.USC_s1250__a_1_B_ii,
        IrsSourceIds.USC_s1250__a_1_B_iii,
        IrsSourceIds.USC_s1250__a_1_B_iv,
        IrsSourceIds.USC_s1250__a_1_B_v
      ]),
      ClauseCitation("Clause_4797_Line26b_Post1975Recapture", [IrsSourceIds.USC_s1250__a, IrsSourceIds.USC_s1250__a_1_A]),
      ClauseCitation("Clause_4797_Line26e_Pre1976Recapture", [IrsSourceIds.USC_s1250__a_2_A]),
      ClauseCitation("Clause_4797_Line26f_Sec291", [IrsSourceIds.USC_s1250__a_5]),
      ClauseCitation("Clause_4797_Line26g_Sec1250Recapture", [IrsSourceIds.USC_s1250__a, IrsSourceIds.USC_s1250__a_1_A, IrsSourceIds.USC_s1250__a_2_A, IrsSourceIds.USC_s1250__a_5]),
      ClauseCitation("Clause_4797_Line7_Net1231GainOrLoss", [IrsSourceIds.USC_s1231__a_3, IrsSourceIds.USC_s1231__c]),
      ClauseCitation("Clause_s1231_c2_NonRecapturedLosses", [IrsSourceIds.USC_s1231__c]),
      ClauseCitation("Clause_4797_Line9_Net1231Ltcg", [IrsSourceIds.USC_s1231__a_1, IrsSourceIds.USC_s1231__c]),
      ClauseCitation("Clause_4797_Line11_Net1231OrdinaryLoss", [IrsSourceIds.USC_s1231__a_2]),
      ClauseCitation("Clause_4797_Line12_Recaptured1231OrdinaryGain", [IrsSourceIds.USC_s1231__c]),
      ClauseCitation("Clause_s1231_c2_CarryforwardRemaining", [IrsSourceIds.USC_s1231__c])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1231_1245_1250_BusinessSales",
      coveredSections := [IrsSourceIds.SEC_USC_s1231, IrsSourceIds.SEC_USC_s1245, IrsSourceIds.SEC_USC_s1250],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        // § 1231 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1231__a_4, "Special netting rules heading under § 1231(a)(4); casualty sub-hotchpot evaluated upstream on Form 4684."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__a_4_A, "Inclusion of recognized gains/losses only to the extent taken into account in gross/taxable income; upstream recognition."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__a_4_B, "Involuntary conversion losses treated as losses from conversions; classified upstream on Form 4684."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__a_4_C, "Fire/storm/theft casualty sub-hotchpot netting rule; computed upstream on Form 4684 line 39."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__b, "Definition heading for property used in the trade or business; asset classification performed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__b_1, "General >1-year business-use property definition and inventory/copyright exclusions; classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__b_2, "Timber, coal, and domestic iron ore under § 631; specialized natural-resource classification upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__b_3, "Livestock holding periods (24 months cattle/horses, 12 months other livestock); classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1231__b_4, "Unharvested crops sold with land used in trade or business; specialized farm classification upstream."),
        // § 1245 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3, "Section 1245 property definition heading; property kind classified upstream into PartIIIPropertyKind.Sec1245."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_A, "Personal property classification for § 1245 property; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_B, "Other tangible manufacturing/research/utility property classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_C, "Special amortizable real property (§§ 169, 179, 179D, etc.) classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_D, "Single-purpose agricultural or horticultural structures classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_E, "Petroleum storage facilities classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_F, "Railroad grading or tunnel bore classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__a_3_G, "Qualified production property (§ 168(n)(2)) classification for § 1245; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_1, "Gift exception to § 1245 recapture; non-recognition dispositions screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_2, "Transfer-at-death exception to § 1245 recapture; screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_3, "Carryover-basis tax-free corporate/partnership transfers (§§ 332/351/361/721/731); screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_4, "Like-kind exchange (§ 1031) and involuntary conversion (§ 1033) recapture limit; modeled in IRC_1031_LikeKindExchange."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_5, "Partnership-to-partner distribution basis/recomputed basis rule; entity-level distribution rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_6, "Transfers to tax-exempt organizations used in unrelated business; specialized exception out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_7, "Reforestation expenditure amortization (§ 194) recapture rule for timber property; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__b_8, "Aggregation of multiple amortizable § 197 intangibles disposed of together; upstream asset grouping."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__c, "Regulatory authority for basis adjustments reflecting § 1245 recapture; rulemaking delegation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1245__d, "Supremacy clause applying § 1245 notwithstanding other subtitle provisions; enforced by ordering Part III before Part I."),
        // § 1250 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_1_B_cont, "85% dwelling-unit occupancy test for low-income housing phaseout; classified upstream in Sec1250Class."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B, "1970-1975 applicable percentage heading; Form 4797 line 26e assumes 100% non-residential / 0% residential."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_cont, "Rehabilitation expenditure exclusion from pre-1976 phaseout clauses; historical pre-1976 property out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_i, "Pre-July 24, 1969 binding contract phaseout percentage; historical pre-1976 property out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_ii, "1970-1975 National Housing Act insured mortgage phaseout; historical pre-1976 property out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_iii, "1970-1975 residential rental 100-month phaseout (now 0% for >200 months held in 2025); handled via isResidentialRental."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_iv, "1970-1975 § 167(k) rehabilitation expenditure phaseout; historical pre-1976 property out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_2_B_v, "1970-1975 other § 1250 property 100% applicable percentage; reflected in Line 26e for non-residential property."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_3, "Pre-1970 additional depreciation recapture (0% after 120 full months held); obsolete for TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__a_4, "Historical § 167(k) and § 167(j)(2)(B) pre-1990 statutory cross-reference rule; obsolete historical rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b, "Additional depreciation definition heading; computed upstream into additionalDepAfter1975 / additionalDep1970To1975."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b_1, "Definition of additional depreciation (excess over straight-line); computed upstream from depreciation schedules."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b_2, "Leasehold renewal-period straight-line adjustment rule for lessees; computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b_3, "Definition of depreciation adjustments allowed or allowable; computed upstream in depreciation schedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b_4, "Additional depreciation attributable to § 167(k) rehabilitation expenditures; historical rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__b_5, "Method of computing hypothetical straight-line depreciation adjustments; computed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__c, "Definition of § 1250 depreciable real property; classified upstream into PartIIIPropertyKind.Sec1250."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_1, "Gift exception to § 1250 recapture; non-recognition dispositions screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_2, "Transfer-at-death exception to § 1250 recapture; screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_3, "Carryover-basis tax-free corporate/partnership transfers; screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_4_A, "Like-kind exchange (§ 1031) and involuntary conversion (§ 1033) recognition limit; modeled in IRC_1031_LikeKindExchange."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_4_B, "Increase in § 1250(d)(4) limit for corporate stock acquired in § 1033 replacement; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_4_C, "Adjustment where insufficient § 1250 property is acquired in § 1031/1033; modeled in IRC_1031_LikeKindExchange."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_4_D, "Basis allocation for § 1033(a)(2) replacement § 1250 property; involuntary conversion rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_4_E, "Carryover of remaining additional depreciation to replacement § 1250 property; tracked upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_5, "Partnership-to-partner distribution § 1250 basis/additional-depreciation rule; entity-level rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_6, "Transfers to tax-exempt organizations for unrelated business use; specialized exception out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__d_7, "Foreclosure disposition holding-period cutoff rule; reflected upstream in fullMonthsHeld."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__e, "Special § 1250 holding-period rules excluding § 1223 tacking; reflected upstream in fullMonthsHeld."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_1, "Substantially improved property element-by-element ordinary income allocation; multi-element split upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_2, "Ordinary income attributable to each separate improvement element; multi-element split upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_3, "Multi-element additional depreciation pro-rata allocation rule; multi-element split upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_4, "Definition heading for substantially improved property; multi-element split upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_4_A, "36-month separate improvement threshold tests (25% adj basis / 10% unadj basis / $5,000); upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_4_B, "Annual de minimis improvement exception ($2,000 or 1% of unadjusted basis); upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__f_4_C, "Definition of capital-account improvement for § 1250(f); upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__g, "Regulatory authority for basis adjustments reflecting § 1250 recapture; rulemaking delegation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1250__h, "Supremacy clause applying § 1250 notwithstanding other subtitle provisions; enforced by ordering Part III before Part I.")
      ]
    )
  }
}
