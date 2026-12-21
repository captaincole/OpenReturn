/*
 * California R&TC §§ 18151, 18152.5 (former), 18155 — California Capital Gains & Losses
 * (2025 California Schedule D (540) & Schedule D-1)
 *
 * Strictly blind Pass-1 formalization from:
 *   formal/dafny/packets/ca/CA_RTC_18151_CapitalGains.md
 *
 * Key California rules modeled:
 *   1. Subchapter P conformity "except as otherwise provided" (R&TC § 18151).
 *   2. No short-term vs long-term preferential rate split: all net CA capital gains
 *      are taxed as ordinary income (IRC § 1(h) is in Subchapter A Part I, not Subchapter P).
 *   3. Capital loss deduction limit: $3,000 ($1,500 if MFS/RDP filing separately) against
 *      ordinary income, with unlimited carryforward of CA-specific capital loss carryovers.
 *   4. No QSBS exclusion in California: CA does not conform to IRC § 1202 (former R&TC
 *      § 18152.5 invalidated by Cutler v. FTB and sunsetted) — 100% of federal § 1202
 *      excluded gain is taxable in CA.
 *   5. California Capital Loss Carryover Worksheet to 2026 (including negative Form 540
 *      taxable income preservation).
 *   6. Schedule CA (540), Part I, Section A, line 7a column B/C adjustments (lines 12a/12b).
 *   7. Schedule D-1 (Sales of Business Property / IRC § 1231, Part II ordinary gains/losses,
 *      Part III recapture summary, and Schedule CA line 4 adjustment).
 *
 * Missing from blind packet (flagged for Pass-2 / law-db check):
 *   - Verbatim statutory text of former R&TC § 18152.5 (QSBS) and § 18155 (no carryback).
 *   - Verbatim statutory text of R&TC § 17041 / § 17024.5 conformity carve-outs and IRC § 1202/1211/1212.
 *   - FTB Pub. 1100 multi-year nonresident carryover recalculation formula (modeled as input fact).
 *   - Schedule D (540) Line 1 detailed instructions / worksheet (column (d)/(e) face text only).
 *   - Schedule D-1 Part III lines 23-29g (only lines 30-35 summary present in packet).
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_18151_CapitalGains {
  import opened TaxCore
  import CaSourceIds

  // ---------------------------------------------------------------------------
  // Constants (2025 California Schedule D (540))
  // ---------------------------------------------------------------------------
  const STATUTE_TAG: string := "CA-RTC-18151"
  const LOSS_CAP_STANDARD: Dollars := 3000  // ca-540-sched-d-face-2025::sec::face-page-4::b01
  const LOSS_CAP_MFS: Dollars := 1500       // ca-540-sched-d-face-2025::sec::face-page-4::b01

  // ---------------------------------------------------------------------------
  // Conflict & Ambiguity Rule Choices (Single Source of Truth)
  // ---------------------------------------------------------------------------
  datatype QsbsTreatment =
    | FullCaInclusion
    | ConformIrc1202

  datatype Line9ComparisonMode =
    | CompareLossMagnitudes
    | CompareSignedValues

  datatype CarryoverMode =
    | WorksheetTaxableIncomeRule
    | NaiveCapSubtraction

  datatype RateSplitMode =
    | AllOrdinaryIncome
    | FederalPreferentialRates

  const ACTIVE_QSBS_RULE: RuleChoice<QsbsTreatment> := RuleChoice(
    "CA-18151-QSBS-NONCONFORMITY",
    FullCaInclusion,
    ConformIrc1202,
    CaSourceIds.CA_RTC_s18151__text,
    CaSourceIds.CA_RTC_s18151__text,
    "R&TC § 18151 incorporates IRC Subchapter P 'except as otherwise provided.' California does not conform to IRC § 1202 (former R&TC § 18152.5 invalidated by Cutler and sunsetted), so 100% of federal § 1202 excluded gain is taxable in CA. Verbatim § 18152.5 text is absent from the blind packet."
  )

  const ACTIVE_LINE9_SIGN_RULE: RuleChoice<Line9ComparisonMode> := RuleChoice(
    "CA-18151-LINE9-MAGNITUDE",
    CompareLossMagnitudes,
    CompareSignedValues,
    CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01,
    CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__line_9__b01,
    "Same wording on form face and instructions: 'the smaller of: the loss on line 8 or $3,000 ($1,500 if MFS).' 'Smaller' compares positive loss magnitudes (matching Carryover Worksheet line 1 'as a positive number' and line 12 examples), not signed negative integers."
  )

  const ACTIVE_CARRYOVER_RULE: RuleChoice<CarryoverMode> := RuleChoice(
    "CA-18151-CARRYOVER-TAXABLE-INCOME",
    WorksheetTaxableIncomeRule,
    NaiveCapSubtraction,
    CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__california_capital_loss_carryover_worksheet__b01,
    CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__line_9__b01,
    "Partial conflict zone: identical whenever Form 540 line 17 >= line 18 (non-negative CA taxable income before capital loss limit). When line 17 < line 18, the official FTB Capital Loss Carryover Worksheet preserves unused loss that produced zero tax benefit."
  )

  const ACTIVE_RATE_SPLIT_RULE: RuleChoice<RateSplitMode> := RuleChoice(
    "CA-18151-NO-ST-LT-RATE-SPLIT",
    AllOrdinaryIncome,
    FederalPreferentialRates,
    CaSourceIds.CA_RTC_s18151__text,
    CaSourceIds.CA_RTC_s18151__text,
    "R&TC § 18151 incorporates IRC Subchapter P (defining capital gains/losses), NOT IRC § 1(h) preferential capital gain rates (Subchapter A, Part I). All net California capital gains are taxed as ordinary income with no short-term vs long-term rate split."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_QSBS_RULE.id,
        "CA_RTC_18151_CapitalGains",
        "choice",
        "FullCaInclusion",
        "ConformIrc1202",
        ACTIVE_QSBS_RULE.chosenSource,
        ACTIVE_QSBS_RULE.rejectedSource,
        "Whenever federal IRC § 1202 excluded QSBS gain > 0",
        ACTIVE_QSBS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE9_SIGN_RULE.id,
        "CA_RTC_18151_CapitalGains",
        "choice",
        "CompareLossMagnitudes",
        "CompareSignedValues",
        ACTIVE_LINE9_SIGN_RULE.chosenSource,
        ACTIVE_LINE9_SIGN_RULE.rejectedSource,
        "Whenever net CA capital loss < 0 and net CA loss != -$3,000 (-$1,500 MFS)",
        ACTIVE_LINE9_SIGN_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_CARRYOVER_RULE.id,
        "CA_RTC_18151_CapitalGains",
        "choice",
        "WorksheetTaxableIncomeRule",
        "NaiveCapSubtraction",
        ACTIVE_CARRYOVER_RULE.chosenSource,
        ACTIVE_CARRYOVER_RULE.rejectedSource,
        "Whenever net CA loss < 0 and Form 540 line 17 < line 18",
        ACTIVE_CARRYOVER_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_RATE_SPLIT_RULE.id,
        "CA_RTC_18151_CapitalGains",
        "choice",
        "AllOrdinaryIncome",
        "FederalPreferentialRates",
        ACTIVE_RATE_SPLIT_RULE.chosenSource,
        ACTIVE_RATE_SPLIT_RULE.rejectedSource,
        "Whenever CA net capital gain > 0 and long-term holding period > 1 year",
        ACTIVE_RATE_SPLIT_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Policy, Input Facts, and Return Snapshot
  // ---------------------------------------------------------------------------
  datatype Policy = Policy(
    qsbsTreatment: QsbsTreatment,
    line9Mode: Line9ComparisonMode,
    carryoverMode: CarryoverMode,
    rateSplitMode: RateSplitMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_QSBS_RULE.chosen,
    ACTIVE_LINE9_SIGN_RULE.chosen,
    ACTIVE_CARRYOVER_RULE.chosen,
    ACTIVE_RATE_SPLIT_RULE.chosen
  )

  // Schedule D (540) line 1 property transaction (using California basis)
  datatype CapTxn = CapTxn(
    description: string,
    isLongTerm: bool,     // tracked to prove holding-period irrelevance under CA law
    salesPrice: Dollars,  // column (b)
    caBasis: Dollars      // column (c)
  )

  datatype D1EntityType =
    | Individual540
    | SCorp100S
    | PartnershipOrLLC
    | CCorp100

  // Schedule D-1 inputs (Parts I, II, and Part III lines 33-35 summary)
  datatype D1Facts = D1Facts(
    enabled: bool,
    entityType: D1EntityType,
    // Part III summary (lines 33-35)
    line33TotalGains: Dollars,
    line34TotalRecapture: Dollars,
    line35CasualtyPortion: Dollars,
    // Part I § 1231 (lines 2-9)
    line2BusinessPropGainLoss: Dollars,
    line3Form4684Line39Gain: Dollars,
    line4Installment1231Gain: Dollars,
    line5LikeKind1231GainLoss: Dollars,
    line8NonrecapturedPrior1231Loss: Dollars,
    // Part II Section A (lines 10-18b)
    line10OrdinaryGainLoss: Dollars,
    line14Form4684OrdinaryNet: Dollars,
    line15InstallmentOrdinaryGain: Dollars,
    line16LikeKindOrdinaryGainLoss: Dollars,
    line18aForm4684LossMag: Dollars,
    // Part II Section B (line 19)
    line19FedSchedule1Line4: Dollars
  )

  function ZeroD1Facts(): D1Facts {
    D1Facts(
      false, Individual540,
      0, 0, 0,
      0, 0, 0, 0, 0,
      0, 0, 0, 0, 0,
      0
    )
  }

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // Schedule D (540), line 1 transactions (California basis, excluding QSBS add-back below)
    transactions: seq<CapTxn>,
    // Additional federal IRC § 1202 excluded QSBS gain not already in `transactions`
    qsbsExcludedGain1202: Dollars,
    // Schedule D (540), line 2: net gain or (loss) from CA Schedule(s) K-1 (100S, 541, 565, 568)
    k1NetGainLoss: Dollars,
    // Schedule D (540), line 3: capital gain distributions (Form 1099-DIV, box 2a)
    capGainDistributions1099Div2a: Dollars,
    // Schedule D (540), line 6: residency-adjusted 2024 CA capital loss carryover
    // (California ignores federal capital loss carryover; only CA-specific carryover enters Line 6)
    wasNonresidentInAnyGeneratingYear: bool,
    priorCaCarryover2024AsResident: Dollars,
    priorCaCarryover2024Pub1100: Dollars,
    // Schedule D (540), line 10: federal Form 1040 or 1040-SR, line 7a
    federalLine7a: Dollars,
    // Form 540 inputs for California Capital Loss Carryover Worksheet to 2026
    form540Line17: Dollars,  // CA AGI
    form540Line18: Dollars,  // CA standard or itemized deductions
    // Optional Schedule D-1 business property sales / § 1231
    d1: D1Facts
  )

  predicate ValidTxn(t: CapTxn) {
    t.salesPrice >= 0 && t.caBasis >= 0
  }

  predicate ValidD1Facts(d: D1Facts) {
    d.line33TotalGains >= 0 &&
    d.line34TotalRecapture >= 0 &&
    d.line34TotalRecapture <= d.line33TotalGains &&
    d.line35CasualtyPortion >= 0 &&
    d.line35CasualtyPortion <= d.line33TotalGains - d.line34TotalRecapture &&
    d.line3Form4684Line39Gain >= 0 &&
    d.line4Installment1231Gain >= 0 &&
    d.line8NonrecapturedPrior1231Loss >= 0 &&
    d.line15InstallmentOrdinaryGain >= 0 &&
    d.line18aForm4684LossMag >= 0
  }

  predicate ValidFacts(f: Facts) {
    (forall i :: 0 <= i < |f.transactions| ==> ValidTxn(f.transactions[i])) &&
    f.qsbsExcludedGain1202 >= 0 &&
    f.capGainDistributions1099Div2a >= 0 &&
    f.priorCaCarryover2024AsResident >= 0 &&
    f.priorCaCarryover2024Pub1100 >= 0 &&
    f.form540Line18 >= 0 &&
    ValidD1Facts(f.d1)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Schedule D (540)
    line1dLoss: Dollars,
    line1eGain: Dollars,
    line2K1NetGainLoss: Dollars,
    line3CapGainDist: Dollars,
    line4TotalGains: Dollars,
    line5LossCurrentYear: Dollars,
    line6Carryover2024: Dollars,
    line7TotalLoss: Dollars,
    line8NetGainOrLoss: Dollars,
    line9LossLimit: Dollars,
    line10FedLine7a: Dollars,
    line11CaGainOrLoss: Dollars,
    line12aSchCaColB: Dollars,
    line12bSchCaColC: Dollars,
    // Rate classification (no ST/LT split in CA)
    ordinaryRateCapGain: Dollars,
    preferentialRateCapGain: Dollars,
    // California Capital Loss Carryover Worksheet to 2026
    ws1Line11Pos: Dollars,
    ws2Form540Line17: Dollars,
    ws3Form540Line18: Dollars,
    ws4Diff: Dollars,
    ws5Combined: Dollars,
    ws6Line8Pos: Dollars,
    ws7Smaller: Dollars,
    ws8Carryover2026: Dollars,
    // Schedule D-1
    d1Line33: Dollars,
    d1Line34: Dollars,
    d1Line35Total: Dollars,
    d1Line35NonCasualty: Dollars,
    d1Line6: Dollars,
    d1Line7: Dollars,
    d1Line8: Dollars,
    d1Line9: Dollars,
    d1CapitalGainToSchD: Dollars,
    d1Line11: Dollars,
    d1Line12: Dollars,
    d1Line13: Dollars,
    d1Line17: Dollars,
    d1Line18a: Dollars,
    d1Line18b: Dollars,
    d1Line19: Dollars,
    d1Line20: Dollars,
    d1Line21aSchCaColB: Dollars,
    d1Line21bSchCaColC: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Helpers: Schedule D-1 (Business Property / IRC § 1231)
  // ---------------------------------------------------------------------------

  // ca-540-sched-d1-face-2025::sec::face-part-iii::b02 (line 33)
  function Clause_18151_D1_Line33(d: D1Facts): Dollars {
    if d.enabled then d.line33TotalGains else 0
  }

  // ca-540-sched-d1-face-2025::sec::face-part-iii::b02 (line 34 -> line 13)
  function Clause_18151_D1_Line34(d: D1Facts): Dollars {
    if d.enabled then d.line34TotalRecapture else 0
  }

  // ca-540-sched-d1-face-2025::sec::face-part-iii::b02 (line 35 = line 33 - line 34)
  function Clause_18151_D1_Line35Total(d: D1Facts): Dollars {
    if d.enabled then Pos(d.line33TotalGains - d.line34TotalRecapture) else 0
  }

  // ca-540-sched-d1-face-2025::sec::face-part-iii::b02 (line 35 non-casualty portion -> line 6)
  function Clause_18151_D1_Line35NonCasualty(d: D1Facts): Dollars {
    if d.enabled then Pos(Clause_18151_D1_Line35Total(d) - d.line35CasualtyPortion) else 0
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b02 (line 6)
  function Clause_18151_D1_Line6(d: D1Facts): Dollars {
    Clause_18151_D1_Line35NonCasualty(d)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b02 (line 7 = combine lines 2 through 6)
  function Clause_18151_D1_Line7(d: D1Facts): Dollars {
    if d.enabled then
      d.line2BusinessPropGainLoss +
      d.line3Form4684Line39Gain +
      d.line4Installment1231Gain +
      d.line5LikeKind1231GainLoss +
      Clause_18151_D1_Line6(d)
    else 0
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b03 (line 8: skipped for partnerships or line 7 <= 0)
  function Clause_18151_D1_Line8(d: D1Facts): Dollars {
    if !d.enabled || d.entityType == PartnershipOrLLC || Clause_18151_D1_Line7(d) <= 0 then 0
    else d.line8NonrecapturedPrior1231Loss
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b03 (line 9 = Pos(line 7 - line 8))
  function Clause_18151_D1_Line9(d: D1Facts): Dollars {
    var l7 := Clause_18151_D1_Line7(d);
    if !d.enabled || d.entityType == PartnershipOrLLC || l7 <= 0 then 0
    else Pos(l7 - d.line8NonrecapturedPrior1231Loss)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b03 & b04 (gain routed to Schedule D line 1)
  function Clause_18151_D1_CapitalGainToSchD(d: D1Facts): Dollars {
    var l7 := Clause_18151_D1_Line7(d);
    var l8 := Clause_18151_D1_Line8(d);
    if !d.enabled || d.entityType == PartnershipOrLLC || l7 <= 0 then 0
    else if l8 == 0 then l7
    else Pos(l7 - l8)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii::b01 (line 11: loss, if any, from line 7)
  function Clause_18151_D1_Line11(d: D1Facts): Dollars {
    var l7 := Clause_18151_D1_Line7(d);
    if !d.enabled || d.entityType == PartnershipOrLLC || l7 >= 0 then 0
    else l7
  }

  // ca-540-sched-d1-face-2025::sec::face-part-i::b03 & b04, face-part-ii::b01 (line 12: recapture ordinary gain)
  function Clause_18151_D1_Line12(d: D1Facts): Dollars {
    var l7 := Clause_18151_D1_Line7(d);
    var l8 := Clause_18151_D1_Line8(d);
    if !d.enabled || d.entityType == PartnershipOrLLC || l7 <= 0 || l8 == 0 then 0
    else if Pos(l7 - l8) > 0 then l8
    else l7
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii::b01 (line 13: gain, if any, from line 34)
  function Clause_18151_D1_Line13(d: D1Facts): Dollars {
    Clause_18151_D1_Line34(d)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii::b01 (line 17: combine lines 10 through 16)
  function Clause_18151_D1_Line17(d: D1Facts): Dollars {
    if !d.enabled then 0
    else
      d.line10OrdinaryGainLoss +
      Clause_18151_D1_Line11(d) +
      Clause_18151_D1_Line12(d) +
      Clause_18151_D1_Line13(d) +
      d.line14Form4684OrdinaryNet +
      d.line15InstallmentOrdinaryGain +
      d.line16LikeKindOrdinaryGainLoss
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii::b02 (line 18a: individual Form 4684 loss excluded from line 17)
  function Clause_18151_D1_Line18a(d: D1Facts): Dollars {
    var l11 := Clause_18151_D1_Line11(d);
    if !d.enabled || d.entityType != Individual540 || l11 >= 0 then 0
    else Min(d.line18aForm4684LossMag, -l11)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii::b02 (line 18b: redetermine line 17 excluding loss on line 18a)
  function Clause_18151_D1_Line18b(d: D1Facts): Dollars {
    if !d.enabled || d.entityType != Individual540 then 0
    else Clause_18151_D1_Line17(d) + Clause_18151_D1_Line18a(d)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii-2::b01 (line 19: federal Sch 1 line 4)
  function Clause_18151_D1_Line19(d: D1Facts): Dollars {
    if !d.enabled || d.entityType != Individual540 then 0 else d.line19FedSchedule1Line4
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii-2::b01 (line 20: CA ordinary gain/loss from line 18b)
  function Clause_18151_D1_Line20(d: D1Facts): Dollars {
    Clause_18151_D1_Line18b(d)
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii-2::b01 (line 21a: Sch CA line 4, col B)
  function Clause_18151_D1_Line21a(d: D1Facts): Dollars {
    Pos(Clause_18151_D1_Line19(d) - Clause_18151_D1_Line20(d))
  }

  // ca-540-sched-d1-face-2025::sec::face-part-ii-2::b01 (line 21b: Sch CA line 4, col C)
  function Clause_18151_D1_Line21b(d: D1Facts): Dollars {
    Pos(Clause_18151_D1_Line20(d) - Clause_18151_D1_Line19(d))
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Helpers: Schedule D (540) Lines 1–12b
  // ---------------------------------------------------------------------------

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 1, col (d): if (c) > (b), (c) - (b))
  function TxnLoss(t: CapTxn): Dollars {
    Pos(t.caBasis - t.salesPrice)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 1, col (e): if (b) > (c), (b) - (c))
  function TxnGain(t: CapTxn): Dollars {
    Pos(t.salesPrice - t.caBasis)
  }

  function SumTxnLosses(txns: seq<CapTxn>): Dollars {
    if |txns| == 0 then 0 else TxnLoss(txns[0]) + SumTxnLosses(txns[1..])
  }

  function SumTxnGains(txns: seq<CapTxn>): Dollars {
    if |txns| == 0 then 0 else TxnGain(txns[0]) + SumTxnGains(txns[1..])
  }

  // CA non-conformity to IRC § 1202 (former § 18152.5 invalidated & sunsetted)
  function Clause_18152_5_QsbsCaAddback(f: Facts, p: Policy): Dollars {
    match p.qsbsTreatment
    case FullCaInclusion => f.qsbsExcludedGain1202
    case ConformIrc1202 => 0
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 1, column (d) total loss)
  function Clause_18151_SchD_Line1d(f: Facts): Dollars {
    SumTxnLosses(f.transactions)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 1, column (e) total gain + QSBS + D-1 individual § 1231 gain)
  function Clause_18151_SchD_Line1e(f: Facts, p: Policy): Dollars {
    var d1Gain := if f.d1.enabled && f.d1.entityType == Individual540
                  then Clause_18151_D1_CapitalGainToSchD(f.d1)
                  else 0;
    SumTxnGains(f.transactions) + Clause_18152_5_QsbsCaAddback(f, p) + d1Gain
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 2: K-1 net gain or loss)
  function Clause_18151_SchD_Line2(f: Facts): Dollars {
    f.k1NetGainLoss
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 3: 1099-DIV box 2a)
  function Clause_18151_SchD_Line3(f: Facts): Dollars {
    f.capGainDistributions1099Div2a
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 4: total 2025 gains from all sources)
  function Clause_18151_SchD_Line4(f: Facts, p: Policy): Dollars {
    Clause_18151_SchD_Line1e(f, p) +
    Pos(Clause_18151_SchD_Line2(f)) +
    Clause_18151_SchD_Line3(f)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 5: 2025 loss, positive magnitude)
  function Clause_18151_SchD_Line5(f: Facts): Dollars {
    Clause_18151_SchD_Line1d(f) +
    Pos(-Clause_18151_SchD_Line2(f))
  }

  // ca-540-sched-d-inst-2025::sec::line-6-california-capital-loss-carryover-from-2024::b01 (line 6)
  function Clause_18151_SchD_Line6(f: Facts): Dollars {
    if f.wasNonresidentInAnyGeneratingYear then f.priorCaCarryover2024Pub1100
    else f.priorCaCarryover2024AsResident
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 7: total 2025 loss = line 5 + line 6)
  function Clause_18151_SchD_Line7(f: Facts): Dollars {
    Clause_18151_SchD_Line5(f) + Clause_18151_SchD_Line6(f)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 & inst line-8-net-gain-or-loss::b01 (line 8)
  function Clause_18151_SchD_Line8(f: Facts, p: Policy): Dollars {
    Clause_18151_SchD_Line4(f, p) - Clause_18151_SchD_Line7(f)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 & inst line-9::b01 (annual loss deduction cap)
  function LossCap(status: FilingStatus): Dollars {
    if status == MFS then LOSS_CAP_MFS else LOSS_CAP_STANDARD
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 & inst line-9::b01 (line 9, negative if loss)
  function Clause_18151_SchD_Line9(f: Facts, p: Policy): Dollars {
    var l8 := Clause_18151_SchD_Line8(f, p);
    var cap := LossCap(f.filingStatus);
    if l8 >= 0 then 0
    else
      match p.line9Mode
      case CompareLossMagnitudes => -Min(-l8, cap)
      case CompareSignedValues => Min(l8, -cap)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b01 (line 10: federal Form 1040 line 7a)
  function Clause_18151_SchD_Line10(f: Facts): Dollars {
    f.federalLine7a
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b02 (line 11: CA gain from line 8 or loss from line 9)
  function Clause_18151_SchD_Line11(f: Facts, p: Policy): Dollars {
    var l8 := Clause_18151_SchD_Line8(f, p);
    if l8 >= 0 then l8 else Clause_18151_SchD_Line9(f, p)
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b02 & inst line-12a::b01 (Sch CA Part I Sec A line 7a, col B)
  function Clause_18151_SchD_Line12a(f: Facts, p: Policy): Dollars {
    Pos(Clause_18151_SchD_Line10(f) - Clause_18151_SchD_Line11(f, p))
  }

  // ca-540-sched-d-face-2025::sec::face-page-4::b02 & inst line-12b::b01 (Sch CA Part I Sec A line 7a, col C)
  function Clause_18151_SchD_Line12b(f: Facts, p: Policy): Dollars {
    Pos(Clause_18151_SchD_Line11(f, p) - Clause_18151_SchD_Line10(f))
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Helpers: Ordinary vs Preferential Rate Classification
  // (ca-rtc-2025::sec::s18151::text — no ST/LT rate split in California)
  // ---------------------------------------------------------------------------
  function SumLongTermNetGain(txns: seq<CapTxn>): Dollars {
    if |txns| == 0 then 0
    else (if txns[0].isLongTerm then TxnGain(txns[0]) - TxnLoss(txns[0]) else 0) +
         SumLongTermNetGain(txns[1..])
  }

  function Clause_18151_PreferentialRateGain(f: Facts, p: Policy): Dollars {
    var l11 := Clause_18151_SchD_Line11(f, p);
    match p.rateSplitMode
    case AllOrdinaryIncome => 0
    case FederalPreferentialRates => Min(Pos(l11), Pos(SumLongTermNetGain(f.transactions)))
  }

  function Clause_18151_OrdinaryRateGain(f: Facts, p: Policy): Dollars {
    Pos(Clause_18151_SchD_Line11(f, p)) - Clause_18151_PreferentialRateGain(f, p)
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Helpers: California Capital Loss Carryover Worksheet to 2026
  // (ca-540-sched-d-inst-2025::sec::california-capital-loss-carryover-worksheet::b01)
  // ---------------------------------------------------------------------------
  function Clause_18151_WS1_Line11Pos(f: Facts, p: Policy): Dollars {
    var l8 := Clause_18151_SchD_Line8(f, p);
    if l8 < 0 then -Clause_18151_SchD_Line11(f, p) else 0
  }

  function Clause_18151_WS4_Diff(f: Facts, p: Policy): Dollars {
    if Clause_18151_SchD_Line8(f, p) < 0 then f.form540Line17 - f.form540Line18 else 0
  }

  function Clause_18151_WS5_Combined(f: Facts, p: Policy): Dollars {
    if Clause_18151_SchD_Line8(f, p) < 0 then
      Pos(Clause_18151_WS1_Line11Pos(f, p) + Clause_18151_WS4_Diff(f, p))
    else 0
  }

  function Clause_18151_WS6_Line8Pos(f: Facts, p: Policy): Dollars {
    var l8 := Clause_18151_SchD_Line8(f, p);
    if l8 < 0 then -l8 else 0
  }

  function Clause_18151_WS7_Smaller(f: Facts, p: Policy): Dollars {
    if Clause_18151_SchD_Line8(f, p) < 0 then
      Min(Clause_18151_WS1_Line11Pos(f, p), Clause_18151_WS5_Combined(f, p))
    else 0
  }

  function Clause_18151_WS8_Carryover2026(f: Facts, p: Policy): Dollars {
    var l8 := Clause_18151_SchD_Line8(f, p);
    if l8 >= 0 then 0
    else
      match p.carryoverMode
      case WorksheetTaxableIncomeRule =>
        Clause_18151_WS6_Line8Pos(f, p) - Clause_18151_WS7_Smaller(f, p)
      case NaiveCapSubtraction =>
        Pos(-l8 - LossCap(f.filingStatus))
  }

  // ---------------------------------------------------------------------------
  // Complete Computed Return
  // ---------------------------------------------------------------------------
  function ComputeExpected(f: Facts, p: Policy): ReturnSnapshot {
    var l8 := Clause_18151_SchD_Line8(f, p);
    ReturnSnapshot(
      line1dLoss := Clause_18151_SchD_Line1d(f),
      line1eGain := Clause_18151_SchD_Line1e(f, p),
      line2K1NetGainLoss := Clause_18151_SchD_Line2(f),
      line3CapGainDist := Clause_18151_SchD_Line3(f),
      line4TotalGains := Clause_18151_SchD_Line4(f, p),
      line5LossCurrentYear := Clause_18151_SchD_Line5(f),
      line6Carryover2024 := Clause_18151_SchD_Line6(f),
      line7TotalLoss := Clause_18151_SchD_Line7(f),
      line8NetGainOrLoss := l8,
      line9LossLimit := Clause_18151_SchD_Line9(f, p),
      line10FedLine7a := Clause_18151_SchD_Line10(f),
      line11CaGainOrLoss := Clause_18151_SchD_Line11(f, p),
      line12aSchCaColB := Clause_18151_SchD_Line12a(f, p),
      line12bSchCaColC := Clause_18151_SchD_Line12b(f, p),
      ordinaryRateCapGain := Clause_18151_OrdinaryRateGain(f, p),
      preferentialRateCapGain := Clause_18151_PreferentialRateGain(f, p),
      ws1Line11Pos := Clause_18151_WS1_Line11Pos(f, p),
      ws2Form540Line17 := if l8 < 0 then f.form540Line17 else 0,
      ws3Form540Line18 := if l8 < 0 then f.form540Line18 else 0,
      ws4Diff := Clause_18151_WS4_Diff(f, p),
      ws5Combined := Clause_18151_WS5_Combined(f, p),
      ws6Line8Pos := Clause_18151_WS6_Line8Pos(f, p),
      ws7Smaller := Clause_18151_WS7_Smaller(f, p),
      ws8Carryover2026 := Clause_18151_WS8_Carryover2026(f, p),
      d1Line33 := Clause_18151_D1_Line33(f.d1),
      d1Line34 := Clause_18151_D1_Line34(f.d1),
      d1Line35Total := Clause_18151_D1_Line35Total(f.d1),
      d1Line35NonCasualty := Clause_18151_D1_Line35NonCasualty(f.d1),
      d1Line6 := Clause_18151_D1_Line6(f.d1),
      d1Line7 := Clause_18151_D1_Line7(f.d1),
      d1Line8 := Clause_18151_D1_Line8(f.d1),
      d1Line9 := Clause_18151_D1_Line9(f.d1),
      d1CapitalGainToSchD := Clause_18151_D1_CapitalGainToSchD(f.d1),
      d1Line11 := Clause_18151_D1_Line11(f.d1),
      d1Line12 := Clause_18151_D1_Line12(f.d1),
      d1Line13 := Clause_18151_D1_Line13(f.d1),
      d1Line17 := Clause_18151_D1_Line17(f.d1),
      d1Line18a := Clause_18151_D1_Line18a(f.d1),
      d1Line18b := Clause_18151_D1_Line18b(f.d1),
      d1Line19 := Clause_18151_D1_Line19(f.d1),
      d1Line20 := Clause_18151_D1_Line20(f.d1),
      d1Line21aSchCaColB := Clause_18151_D1_Line21a(f.d1),
      d1Line21bSchCaColC := Clause_18151_D1_Line21b(f.d1)
    )
  }

  // ---------------------------------------------------------------------------
  // Declarative Compliance Predicate
  // ---------------------------------------------------------------------------
  predicate ReturnObeys_CA_RTC_18151(f: Facts, p: Policy, r: ReturnSnapshot) {
    r == ComputeExpected(f, p)
  }

  predicate ReturnObeys_CA_RTC_18151_Default(f: Facts, r: ReturnSnapshot) {
    ReturnObeys_CA_RTC_18151(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Runtime Clause Checker Helpers & Checker
  // ---------------------------------------------------------------------------
  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): (res: seq<ClauseViolation>)
    ensures |res| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation(STATUTE_TAG, clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): (res: seq<ClauseViolation>)
    ensures |res| == 0 <==> ok
  {
    if ok then []
    else [ClauseViolation(STATUTE_TAG, clause, reason, expected, actual)]
  }

  function Check_ScheduleD(f: Facts, p: Policy, r: ReturnSnapshot): (vs: seq<ClauseViolation>)
    ensures |vs| == 0 ==>
      var e := ComputeExpected(f, p);
      r.line1dLoss == e.line1dLoss &&
      r.line1eGain == e.line1eGain &&
      r.line2K1NetGainLoss == e.line2K1NetGainLoss &&
      r.line3CapGainDist == e.line3CapGainDist &&
      r.line4TotalGains == e.line4TotalGains &&
      r.line5LossCurrentYear == e.line5LossCurrentYear &&
      r.line6Carryover2024 == e.line6Carryover2024 &&
      r.line7TotalLoss == e.line7TotalLoss &&
      r.line8NetGainOrLoss == e.line8NetGainOrLoss &&
      r.line9LossLimit == e.line9LossLimit &&
      r.line10FedLine7a == e.line10FedLine7a &&
      r.line11CaGainOrLoss == e.line11CaGainOrLoss &&
      r.line12aSchCaColB == e.line12aSchCaColB &&
      r.line12bSchCaColC == e.line12bSchCaColC &&
      r.ordinaryRateCapGain == e.ordinaryRateCapGain &&
      r.preferentialRateCapGain == e.preferentialRateCapGain
  {
    var e := ComputeExpected(f, p);
    CheckEq("SchD.1d", "Line 1 col (d) CA loss mismatch", e.line1dLoss, r.line1dLoss) +
    CheckEq("SchD.1e", "Line 1 col (e) CA gain (incl. QSBS & D-1) mismatch", e.line1eGain, r.line1eGain) +
    CheckEq("SchD.2", "Line 2 CA K-1 net gain/loss mismatch", e.line2K1NetGainLoss, r.line2K1NetGainLoss) +
    CheckEq("SchD.3", "Line 3 capital gain distributions mismatch", e.line3CapGainDist, r.line3CapGainDist) +
    CheckEq("SchD.4", "Line 4 total 2025 CA gains mismatch", e.line4TotalGains, r.line4TotalGains) +
    CheckEq("SchD.5", "Line 5 2025 CA loss mismatch", e.line5LossCurrentYear, r.line5LossCurrentYear) +
    CheckEq("SchD.6", "Line 6 2024 CA capital loss carryover mismatch", e.line6Carryover2024, r.line6Carryover2024) +
    CheckEq("SchD.7", "Line 7 total 2025 CA loss mismatch", e.line7TotalLoss, r.line7TotalLoss) +
    CheckEq("SchD.8", "Line 8 net CA gain or loss mismatch", e.line8NetGainOrLoss, r.line8NetGainOrLoss) +
    CheckEq("SchD.9", "Line 9 annual CA capital loss limit mismatch", e.line9LossLimit, r.line9LossLimit) +
    CheckEq("SchD.10", "Line 10 federal Form 1040 line 7a mismatch", e.line10FedLine7a, r.line10FedLine7a) +
    CheckEq("SchD.11", "Line 11 CA gain/loss to return mismatch", e.line11CaGainOrLoss, r.line11CaGainOrLoss) +
    CheckEq("SchD.12a", "Line 12a Schedule CA line 7a col B subtraction mismatch", e.line12aSchCaColB, r.line12aSchCaColB) +
    CheckEq("SchD.12b", "Line 12b Schedule CA line 7a col C addition mismatch", e.line12bSchCaColC, r.line12bSchCaColC) +
    CheckEq("RateSplit.Ordinary", "CA ordinary-rate capital gain mismatch (no ST/LT split)", e.ordinaryRateCapGain, r.ordinaryRateCapGain) +
    CheckEq("RateSplit.Pref", "CA preferential-rate capital gain must be 0", e.preferentialRateCapGain, r.preferentialRateCapGain)
  }

  function Check_CarryoverWS(f: Facts, p: Policy, r: ReturnSnapshot): (vs: seq<ClauseViolation>)
    ensures |vs| == 0 ==>
      var e := ComputeExpected(f, p);
      r.ws1Line11Pos == e.ws1Line11Pos &&
      r.ws2Form540Line17 == e.ws2Form540Line17 &&
      r.ws3Form540Line18 == e.ws3Form540Line18 &&
      r.ws4Diff == e.ws4Diff &&
      r.ws5Combined == e.ws5Combined &&
      r.ws6Line8Pos == e.ws6Line8Pos &&
      r.ws7Smaller == e.ws7Smaller &&
      r.ws8Carryover2026 == e.ws8Carryover2026
  {
    var e := ComputeExpected(f, p);
    CheckEq("WS.1", "Carryover worksheet line 1 mismatch", e.ws1Line11Pos, r.ws1Line11Pos) +
    CheckEq("WS.2", "Carryover worksheet line 2 (Form 540 line 17) mismatch", e.ws2Form540Line17, r.ws2Form540Line17) +
    CheckEq("WS.3", "Carryover worksheet line 3 (Form 540 line 18) mismatch", e.ws3Form540Line18, r.ws3Form540Line18) +
    CheckEq("WS.4", "Carryover worksheet line 4 (line 2 - line 3) mismatch", e.ws4Diff, r.ws4Diff) +
    CheckEq("WS.5", "Carryover worksheet line 5 (max(0, line 1 + line 4)) mismatch", e.ws5Combined, r.ws5Combined) +
    CheckEq("WS.6", "Carryover worksheet line 6 (loss on line 8 pos) mismatch", e.ws6Line8Pos, r.ws6Line8Pos) +
    CheckEq("WS.7", "Carryover worksheet line 7 (min(line 1, line 5)) mismatch", e.ws7Smaller, r.ws7Smaller) +
    CheckEq("WS.8", "Carryover worksheet line 8 (CA carryover to 2026) mismatch", e.ws8Carryover2026, r.ws8Carryover2026)
  }

  function Check_ScheduleD1(f: Facts, p: Policy, r: ReturnSnapshot): (vs: seq<ClauseViolation>)
    ensures |vs| == 0 ==>
      var e := ComputeExpected(f, p);
      r.d1Line33 == e.d1Line33 &&
      r.d1Line34 == e.d1Line34 &&
      r.d1Line35Total == e.d1Line35Total &&
      r.d1Line35NonCasualty == e.d1Line35NonCasualty &&
      r.d1Line6 == e.d1Line6 &&
      r.d1Line7 == e.d1Line7 &&
      r.d1Line8 == e.d1Line8 &&
      r.d1Line9 == e.d1Line9 &&
      r.d1CapitalGainToSchD == e.d1CapitalGainToSchD &&
      r.d1Line11 == e.d1Line11 &&
      r.d1Line12 == e.d1Line12 &&
      r.d1Line13 == e.d1Line13 &&
      r.d1Line17 == e.d1Line17 &&
      r.d1Line18a == e.d1Line18a &&
      r.d1Line18b == e.d1Line18b &&
      r.d1Line19 == e.d1Line19 &&
      r.d1Line20 == e.d1Line20 &&
      r.d1Line21aSchCaColB == e.d1Line21aSchCaColB &&
      r.d1Line21bSchCaColC == e.d1Line21bSchCaColC
  {
    var e := ComputeExpected(f, p);
    CheckEq("D1.33", "Schedule D-1 line 33 total gains mismatch", e.d1Line33, r.d1Line33) +
    CheckEq("D1.34", "Schedule D-1 line 34 total recapture mismatch", e.d1Line34, r.d1Line34) +
    CheckEq("D1.35", "Schedule D-1 line 35 remaining gain mismatch", e.d1Line35Total, r.d1Line35Total) +
    CheckEq("D1.35nc", "Schedule D-1 line 35 non-casualty gain mismatch", e.d1Line35NonCasualty, r.d1Line35NonCasualty) +
    CheckEq("D1.6", "Schedule D-1 line 6 mismatch", e.d1Line6, r.d1Line6) +
    CheckEq("D1.7", "Schedule D-1 line 7 net § 1231 gain/loss mismatch", e.d1Line7, r.d1Line7) +
    CheckEq("D1.8", "Schedule D-1 line 8 nonrecaptured prior § 1231 loss mismatch", e.d1Line8, r.d1Line8) +
    CheckEq("D1.9", "Schedule D-1 line 9 mismatch", e.d1Line9, r.d1Line9) +
    CheckEq("D1.toSchD", "Schedule D-1 capital gain routed to Schedule D mismatch", e.d1CapitalGainToSchD, r.d1CapitalGainToSchD) +
    CheckEq("D1.11", "Schedule D-1 line 11 ordinary § 1231 loss mismatch", e.d1Line11, r.d1Line11) +
    CheckEq("D1.12", "Schedule D-1 line 12 § 1231 recapture ordinary gain mismatch", e.d1Line12, r.d1Line12) +
    CheckEq("D1.13", "Schedule D-1 line 13 recapture gain mismatch", e.d1Line13, r.d1Line13) +
    CheckEq("D1.17", "Schedule D-1 line 17 ordinary gain/loss total mismatch", e.d1Line17, r.d1Line17) +
    CheckEq("D1.18a", "Schedule D-1 line 18a Form 4684 loss exclusion mismatch", e.d1Line18a, r.d1Line18a) +
    CheckEq("D1.18b", "Schedule D-1 line 18b redetermined ordinary gain/loss mismatch", e.d1Line18b, r.d1Line18b) +
    CheckEq("D1.19", "Schedule D-1 line 19 federal ordinary gain/loss mismatch", e.d1Line19, r.d1Line19) +
    CheckEq("D1.20", "Schedule D-1 line 20 CA ordinary gain/loss mismatch", e.d1Line20, r.d1Line20) +
    CheckEq("D1.21a", "Schedule D-1 line 21a Sch CA line 4 col B mismatch", e.d1Line21aSchCaColB, r.d1Line21aSchCaColB) +
    CheckEq("D1.21b", "Schedule D-1 line 21b Sch CA line 4 col C mismatch", e.d1Line21bSchCaColC, r.d1Line21bSchCaColC)
  }

  function Check_CA_RTC_18151(f: Facts, p: Policy, r: ReturnSnapshot): (vs: seq<ClauseViolation>)
    ensures |vs| == 0 ==> ReturnObeys_CA_RTC_18151(f, p, r)
  {
    Check_ScheduleD(f, p, r) +
    Check_CarryoverWS(f, p, r) +
    Check_ScheduleD1(f, p, r)
  }

  function Check_CA_RTC_18151_Default(f: Facts, r: ReturnSnapshot): (vs: seq<ClauseViolation>)
    ensures |vs| == 0 ==> ReturnObeys_CA_RTC_18151_Default(f, r)
  {
    Check_CA_RTC_18151(f, DEFAULT_POLICY, r)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Lemmas
  // ---------------------------------------------------------------------------

  // Helper lemma: SumTxnGains & SumTxnLosses are always non-negative
  lemma Lemma_SumTxnNonNeg(txns: seq<CapTxn>)
    ensures SumTxnGains(txns) >= 0 && SumTxnLosses(txns) >= 0
  {
    if |txns| > 0 {
      Lemma_SumTxnNonNeg(txns[1..]);
    }
  }

  // 1. Soundness (explicit theorem form in addition to postcondition)
  lemma Lemma_CheckSoundness(f: Facts, p: Policy, r: ReturnSnapshot)
    requires |Check_CA_RTC_18151(f, p, r)| == 0
    ensures ReturnObeys_CA_RTC_18151(f, p, r)
  {}

  // 2. Completeness
  lemma Lemma_CheckCompleteness(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_18151(f, p, r)
    ensures |Check_CA_RTC_18151(f, p, r)| == 0
  {}

  // 3. Uniqueness (zero loophole — only one valid return per facts & policy)
  lemma Lemma_ReturnUniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_18151(f, p, r1)
    requires ReturnObeys_CA_RTC_18151(f, p, r2)
    ensures r1 == r2
  {}

  // 4. Capital loss deduction cap bounds ($3,000 / $1,500 MFS)
  lemma Lemma_LossCapBounds(f: Facts, r: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_18151_Default(f, r)
    ensures f.filingStatus == MFS ==> -1500 <= r.line9LossLimit <= 0 && -1500 <= r.line11CaGainOrLoss
    ensures f.filingStatus != MFS ==> -3000 <= r.line9LossLimit <= 0 && -3000 <= r.line11CaGainOrLoss
    ensures r.line8NetGainOrLoss >= 0 ==> r.line9LossLimit == 0 && r.line11CaGainOrLoss == r.line8NetGainOrLoss
    ensures r.line8NetGainOrLoss < 0 ==> r.line11CaGainOrLoss == r.line9LossLimit && r.line9LossLimit < 0
  {}

  // 5. Carryover conservation & non-negativity (FTB Carryover Worksheet to 2026)
  lemma Lemma_CarryoverConservationAndNonNeg(f: Facts, r: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_CA_RTC_18151_Default(f, r)
    ensures r.ws8Carryover2026 >= 0
    ensures r.line8NetGainOrLoss >= 0 ==> r.ws8Carryover2026 == 0
    ensures r.line8NetGainOrLoss < 0 ==>
      r.ws7Smaller + r.ws8Carryover2026 == -r.line8NetGainOrLoss &&
      0 <= r.ws7Smaller <= r.ws1Line11Pos <= LossCap(f.filingStatus) &&
      r.ws8Carryover2026 >= (-r.line8NetGainOrLoss) - LossCap(f.filingStatus)
  {}

  // 6. Schedule CA (540) reconciliation & mutual exclusivity (line 7a and D-1 line 4)
  lemma Lemma_ScheduleCaReconciliation(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ReturnObeys_CA_RTC_18151(f, p, r)
    ensures r.line12aSchCaColB >= 0 && r.line12bSchCaColC >= 0
    ensures r.line12aSchCaColB == 0 || r.line12bSchCaColC == 0
    ensures f.federalLine7a - r.line12aSchCaColB + r.line12bSchCaColC == r.line11CaGainOrLoss
    ensures r.d1Line21aSchCaColB >= 0 && r.d1Line21bSchCaColC >= 0
    ensures r.d1Line21aSchCaColB == 0 || r.d1Line21bSchCaColC == 0
    ensures r.d1Line19 - r.d1Line21aSchCaColB + r.d1Line21bSchCaColC == r.d1Line20
  {}

  // 7. Full CA QSBS inclusion theorem (no IRC § 1202 exclusion in CA)
  lemma Lemma_QsbsFullCaInclusion(f: Facts, q: Dollars)
    requires ValidFacts(f)
    requires q >= 0
    ensures
      var f2 := f.(qsbsExcludedGain1202 := f.qsbsExcludedGain1202 + q);
      var r1 := ComputeExpected(f, DEFAULT_POLICY);
      var r2 := ComputeExpected(f2, DEFAULT_POLICY);
      r2.line1eGain == r1.line1eGain + q &&
      r2.line4TotalGains == r1.line4TotalGains + q &&
      r2.line8NetGainOrLoss == r1.line8NetGainOrLoss + q &&
      r2.preferentialRateCapGain == 0 &&
      (r1.line8NetGainOrLoss >= 0 ==>
        r2.line11CaGainOrLoss == r1.line11CaGainOrLoss + q &&
        r2.ordinaryRateCapGain == r1.ordinaryRateCapGain + q &&
        (r2.line12bSchCaColC - r2.line12aSchCaColB) == (r1.line12bSchCaColC - r1.line12aSchCaColB) + q)
  {}

  // 8. Holding-period irrelevance (no short-term vs long-term rate split in CA)
  function FlipHoldingPeriods(txns: seq<CapTxn>): seq<CapTxn> {
    if |txns| == 0 then []
    else [txns[0].(isLongTerm := !txns[0].isLongTerm)] + FlipHoldingPeriods(txns[1..])
  }

  lemma Lemma_FlipPreservesSums(txns: seq<CapTxn>)
    ensures SumTxnGains(FlipHoldingPeriods(txns)) == SumTxnGains(txns)
    ensures SumTxnLosses(FlipHoldingPeriods(txns)) == SumTxnLosses(txns)
  {
    if |txns| > 0 {
      Lemma_FlipPreservesSums(txns[1..]);
    }
  }

  lemma Lemma_NoShortTermLongTermSplit(f: Facts)
    ensures ComputeExpected(f.(transactions := FlipHoldingPeriods(f.transactions)), DEFAULT_POLICY)
            == ComputeExpected(f, DEFAULT_POLICY)
  {
    Lemma_FlipPreservesSums(f.transactions);
  }

  // 10. Schedule D-1 IRC § 1231 & Part III conservation
  lemma Lemma_D1Sec1231Conservation(d: D1Facts)
    requires d.enabled && ValidD1Facts(d)
    ensures Clause_18151_D1_Line34(d) + Clause_18151_D1_Line35Total(d) == Clause_18151_D1_Line33(d)
    ensures d.entityType != PartnershipOrLLC ==>
      Clause_18151_D1_Line11(d) + Clause_18151_D1_Line12(d) + Clause_18151_D1_CapitalGainToSchD(d) == Clause_18151_D1_Line7(d)
  {}

  // 11. RuleChoice divergence & boundary: CA-18151-LINE9-MAGNITUDE
  lemma Lemma_Line9RuleDivergesAt10kLoss()
    ensures
      var f := Facts(
        Single, [CapTxn("Loss", false, 0, 10000)], 0, 0, 0,
        false, 0, 0, -3000, 100000, 5000, ZeroD1Facts()
      );
      var pMag := DEFAULT_POLICY.(line9Mode := CompareLossMagnitudes);
      var pSig := DEFAULT_POLICY.(line9Mode := CompareSignedValues);
      Clause_18151_SchD_Line9(f, pMag) == -3000 &&
      Clause_18151_SchD_Line9(f, pSig) == -10000 &&
      Clause_18151_SchD_Line9(f, pMag) != Clause_18151_SchD_Line9(f, pSig)
  {}

  lemma Lemma_Line9RuleAgreesAtGainOrExactCap(f: Facts, p: Policy)
    requires Clause_18151_SchD_Line8(f, p) >= 0 || Clause_18151_SchD_Line8(f, p) == -LossCap(f.filingStatus)
    ensures Clause_18151_SchD_Line9(f, p.(line9Mode := CompareLossMagnitudes))
            == Clause_18151_SchD_Line9(f, p.(line9Mode := CompareSignedValues))
  {}

  lemma Lemma_Line9RuleIffBoundary(f: Facts, p: Policy)
    ensures (Clause_18151_SchD_Line9(f, p.(line9Mode := CompareLossMagnitudes))
             == Clause_18151_SchD_Line9(f, p.(line9Mode := CompareSignedValues)))
            <==> (Clause_18151_SchD_Line8(f, p) >= 0 || Clause_18151_SchD_Line8(f, p) == -LossCap(f.filingStatus))
  {}

  // 12. RuleChoice divergence & boundary: CA-18151-CARRYOVER-TAXABLE-INCOME
  lemma Lemma_CarryoverRuleDivergesWhenNegTaxableIncome()
    ensures
      var f := Facts(
        Single, [CapTxn("Loss", true, 0, 10000)], 0, 0, 0,
        false, 0, 0, -3000, 5000, 6000, ZeroD1Facts()
      );
      var pWs := DEFAULT_POLICY.(carryoverMode := WorksheetTaxableIncomeRule);
      var pNaive := DEFAULT_POLICY.(carryoverMode := NaiveCapSubtraction);
      Clause_18151_WS8_Carryover2026(f, pWs) == 8000 &&
      Clause_18151_WS8_Carryover2026(f, pNaive) == 7000 &&
      Clause_18151_WS8_Carryover2026(f, pWs) != Clause_18151_WS8_Carryover2026(f, pNaive)
  {}

  lemma Lemma_CarryoverRuleAgreesWhenNonNegTaxableIncome(f: Facts, p: Policy)
    requires p.line9Mode == CompareLossMagnitudes
    requires f.form540Line17 >= f.form540Line18 || Clause_18151_SchD_Line8(f, p) >= 0
    ensures Clause_18151_WS8_Carryover2026(f, p.(carryoverMode := WorksheetTaxableIncomeRule))
            == Clause_18151_WS8_Carryover2026(f, p.(carryoverMode := NaiveCapSubtraction))
  {}

  // 13. RuleChoice divergence & boundary: CA-18151-QSBS-NONCONFORMITY
  lemma Lemma_QsbsRuleDivergesAt1M()
    ensures
      var f := Facts(
        Single, [], 1000000, 0, 0,
        false, 0, 0, 0, 200000, 5540, ZeroD1Facts()
      );
      var pNoExcl := DEFAULT_POLICY.(qsbsTreatment := FullCaInclusion);
      var pConform := DEFAULT_POLICY.(qsbsTreatment := ConformIrc1202);
      Clause_18151_SchD_Line11(f, pNoExcl) == 1000000 &&
      Clause_18151_SchD_Line11(f, pConform) == 0 &&
      Clause_18151_SchD_Line11(f, pNoExcl) != Clause_18151_SchD_Line11(f, pConform)
  {}

  lemma Lemma_QsbsRuleAgreesWhenZeroQsbs(f: Facts, p: Policy)
    requires f.qsbsExcludedGain1202 == 0
    ensures ComputeExpected(f, p.(qsbsTreatment := FullCaInclusion))
            == ComputeExpected(f, p.(qsbsTreatment := ConformIrc1202))
  {}

  // 14. RuleChoice divergence & boundary: CA-18151-NO-ST-LT-RATE-SPLIT
  lemma Lemma_RateSplitRuleDivergesOnLtGain()
    ensures
      var f := Facts(
        Single, [CapTxn("Long-term stock", true, 50000, 20000)], 0, 0, 0,
        false, 0, 0, 30000, 200000, 5540, ZeroD1Facts()
      );
      var pCa := DEFAULT_POLICY.(rateSplitMode := AllOrdinaryIncome);
      var pFed := DEFAULT_POLICY.(rateSplitMode := FederalPreferentialRates);
      Clause_18151_PreferentialRateGain(f, pCa) == 0 &&
      Clause_18151_PreferentialRateGain(f, pFed) == 30000 &&
      Clause_18151_PreferentialRateGain(f, pCa) != Clause_18151_PreferentialRateGain(f, pFed)
  {}

  lemma Lemma_RateSplitRuleAgreesOnNetLossOrShortTerm(f: Facts, p: Policy)
    requires Clause_18151_SchD_Line11(f, p) <= 0 || SumLongTermNetGain(f.transactions) <= 0
    ensures Clause_18151_OrdinaryRateGain(f, p.(rateSplitMode := AllOrdinaryIncome))
            == Clause_18151_OrdinaryRateGain(f, p.(rateSplitMode := FederalPreferentialRates))
  {}

  // 15. Official 2025 FTB instruction examples (line-12a::b01 and line-12b::b01)
  lemma Lemma_SchDExamplesFromInstructions()
    ensures
      // 12a example 1: Fed (-1,000), CA (-2,000) -> 12a = 1,000, 12b = 0
      var f1 := Facts(Single, [CapTxn("Loss", false, 0, 2000)], 0, 0, 0, false, 0, 0, -1000, 100000, 5000, ZeroD1Facts());
      var r1 := ComputeExpected(f1, DEFAULT_POLICY);
      // 12a example 2: Fed 3,000, CA (-3,000) -> 12a = 6,000, 12b = 0
      var f2 := Facts(Single, [CapTxn("Loss", false, 0, 3000)], 0, 0, 0, false, 0, 0, 3000, 100000, 5000, ZeroD1Facts());
      var r2 := ComputeExpected(f2, DEFAULT_POLICY);
      // 12b example 1: Fed (-2,000), CA (-1,000) -> 12a = 0, 12b = 1,000
      var f3 := Facts(Single, [CapTxn("Loss", false, 0, 1000)], 0, 0, 0, false, 0, 0, -2000, 100000, 5000, ZeroD1Facts());
      var r3 := ComputeExpected(f3, DEFAULT_POLICY);
      // 12b example 2: Fed (-2,000), CA 5,000 -> 12a = 0, 12b = 7,000
      var f4 := Facts(Single, [CapTxn("Gain", false, 5000, 0)], 0, 0, 0, false, 0, 0, -2000, 100000, 5000, ZeroD1Facts());
      var r4 := ComputeExpected(f4, DEFAULT_POLICY);
      r1.line12aSchCaColB == 1000 && r1.line12bSchCaColC == 0 &&
      r2.line12aSchCaColB == 6000 && r2.line12bSchCaColC == 0 &&
      r3.line12aSchCaColB == 0 && r3.line12bSchCaColC == 1000 &&
      r4.line12aSchCaColB == 0 && r4.line12bSchCaColC == 7000
  {}

  // 16. Monotonicity: additional capital gain distributions never reduce line 8 / line 11 or increase carryover
  lemma Lemma_GainDistMonotonicity(f: Facts, delta: Dollars)
    requires ValidFacts(f) && delta >= 0
    ensures
      var r1 := ComputeExpected(f, DEFAULT_POLICY);
      var r2 := ComputeExpected(f.(capGainDistributions1099Div2a := f.capGainDistributions1099Div2a + delta), DEFAULT_POLICY);
      r2.line8NetGainOrLoss >= r1.line8NetGainOrLoss &&
      r2.line11CaGainOrLoss >= r1.line11CaGainOrLoss &&
      r2.ws8Carryover2026 <= r1.ws8Carryover2026
  {}

  // 17. Uniqueness of exported ConflictRecords IDs
  lemma Lemma_ConflictIdsUnique()
    ensures
      var cs := ConflictRecords();
      |cs| == 4 &&
      forall i, j :: 0 <= i < |cs| && 0 <= j < |cs| && i != j ==> cs[i].id != cs[j].id
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_18152_5_QsbsCaAddback", [CaSourceIds.CA_RTC_s18151__text]),
      ClauseCitation("Clause_18151_SchD_Line1d", [CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01]),
      ClauseCitation("Clause_18151_SchD_Line1e", [CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01]),
      ClauseCitation("Clause_18151_SchD_Line6", [CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__line_6_california_capital_loss_carryover_from_2024__b01]),
      ClauseCitation("Clause_18151_SchD_Line8", [CaSourceIds.CA_RTC_s18151__text, CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01]),
      ClauseCitation("Clause_18151_SchD_Line9", [
        CaSourceIds.CA_RTC_s18151__text,
        CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b01,
        CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__line_9__b01
      ]),
      ClauseCitation("Clause_18151_SchD_Line11", [CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b02]),
      ClauseCitation("Clause_18151_SchD_Line12a", [CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b02]),
      ClauseCitation("Clause_18151_SchD_Line12b", [CaSourceIds.CORPUS_ca_540_sched_d_face_2025__face_page_4__b02]),
      ClauseCitation("Clause_18151_OrdinaryRateGain", [CaSourceIds.CA_RTC_s18151__text]),
      ClauseCitation("Clause_18151_PreferentialRateGain", [CaSourceIds.CA_RTC_s18151__text]),
      ClauseCitation("Clause_18151_WS8_Carryover2026", [CaSourceIds.CORPUS_ca_540_sched_d_inst_2025__california_capital_loss_carryover_worksheet__b01]),
      ClauseCitation("Clause_18151_D1_Line35Total", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_iii__b02]),
      ClauseCitation("Clause_18151_D1_Line7", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_18151_D1_Line9", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_18151_D1_Line17", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_18151_D1_Line18b", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_ii__b02]),
      ClauseCitation("Clause_18151_D1_Line21a", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_ii_2__b01]),
      ClauseCitation("Clause_18151_D1_Line21b", [CaSourceIds.CORPUS_ca_540_sched_d1_face_2025__face_part_ii_2__b01])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_18151_CapitalGains",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s18151],
      clauseCitations := ClauseCitations(),
      outOfScope := []
    )
  }
}
