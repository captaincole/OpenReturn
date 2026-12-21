/*
 * Blind Pass-1 Dafny 4.11 Formalization:
 * California Revenue & Taxation Code § 17062 — California Alternative Minimum Tax
 * (Schedule P (540), Tax Year 2025; flat 7% TMT rate)
 *
 * Strictly translated from:
 *   formal/dafny/packets/ca/CA_RTC_17062_AMT.md
 *
 * Exact integer arithmetic only (Dollars, BasisPoints, RoundRatio).
 * Zero `assume`, `{:verify false}`, `expect`, or `real`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17062_AMT {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // 1. Conflict / Ambiguity Rule Types & Active Choices (CONFLICTS.md)
  // =========================================================================

  datatype ExemptionScheduleRule =
    | Indexed2025
    | Unindexed1998StatuteBase

  datatype Line17LossRule =
    | ExcludePositiveOnly
    | ExcludeSignedIncomeAndLoss

  datatype MfsAddbackThresholdRule =
    | Use479188FullPhaseoutThreshold
    | Use61830MaxExemptionLiteralLabel

  const ACTIVE_EXEMPTION_SCHEDULE_RULE: RuleChoice<ExemptionScheduleRule> := RuleChoice(
    "CA-17062-INDEX-2025",
    Indexed2025,
    Unindexed1998StatuteBase,
    CaSourceIds.CA_RTC_s17062__b_7 + "; " + CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01 + "; " + CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01,
    CaSourceIds.CA_RTC_s17062__b_5 + "; " + CaSourceIds.CA_RTC_s17062__b_6,
    "R&TC § 17062(b)(7) explicitly delegates annual CA CPI indexing of the § 17062(b)(5)-(6) 1998 base amounts to the FTB. For TY 2025, FTB Schedule P (540) publishes the indexed exemptions ($92,749/$123,667/$61,830) and phaseouts ($347,808/$463,745/$231,868)."
  )

  const ACTIVE_LINE17_LOSS_RULE: RuleChoice<Line17LossRule> := RuleChoice(
    "CA-17062-L17-LOSS",
    ExcludePositiveOnly,
    ExcludeSignedIncomeAndLoss,
    CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_17_amti_exclusion__b01,
    CaSourceIds.CA_RTC_s17062__b_4,
    "Both agree whenever qualified-taxpayer net trade/business income is >= 0. For losses (< 0), FTB Schedule P Line 17 instructions direct entering -0- (flooring exclusion at 0), whereas a signed reading of 'shall not include the income' in § 17062(b)(4) would exclude the loss and increase AMTI. Flagged for CPA review if a qualified taxpayer has a net business loss."
  )

  const ACTIVE_MFS_THRESHOLD_RULE: RuleChoice<MfsAddbackThresholdRule> := RuleChoice(
    "CA-17062-L21-MFS-LABEL",
    Use479188FullPhaseoutThreshold,
    Use61830MaxExemptionLiteralLabel,
    CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_21_alternative_minimum_taxable_income_amti__b01 + "; " + CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01,
    CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_21_alternative_minimum_taxable_income_amti__b01,
    "Step 2 of the MFS 25% AMTI addback worksheet says 'Maximum exemption amount $479,188'. That label is a scrivener's error: $479,188 is the MFS full-phaseout AMTI threshold ($231,868 + 4 * $61,830), not the maximum exemption ($61,830, correctly used in step 5)."
  )

  const REGULAR_TAX_17560_OVERRIDE: RuleOverride := RuleOverride(
    "CA-17062-B2-L25-17560",
    CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01,
    CaSourceIds.CA_RTC_s17062__b_2,
    "Whenever taxpayer has tax imposed under R&TC § 17560(d)(1) or § 17560(e)(1) included in Form 540, line 31.",
    "Form 540 Schedule P Line 25 says 'Regular tax before credits from Form 540, line 31' without repeating the § 17062(b)(2) subtraction for § 17560(d)(1)/(e)(1) taxes. Statute overrides the face summary when non-zero ($0 diff when zero)."
  )

  datatype Policy = Policy(
    exemptionSchedule: ExemptionScheduleRule,
    line17Loss: Line17LossRule,
    mfsThreshold: MfsAddbackThresholdRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_EXEMPTION_SCHEDULE_RULE.chosen,
    ACTIVE_LINE17_LOSS_RULE.chosen,
    ACTIVE_MFS_THRESHOLD_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_EXEMPTION_SCHEDULE_RULE.id,
        "CA_RTC_17062_AMT",
        "delegated_table",
        "Indexed2025",
        "Unindexed1998StatuteBase",
        ACTIVE_EXEMPTION_SCHEDULE_RULE.chosenSource,
        ACTIVE_EXEMPTION_SCHEDULE_RULE.rejectedSource,
        "All TY 2025 filers",
        ACTIVE_EXEMPTION_SCHEDULE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_LINE17_LOSS_RULE.id,
        "CA_RTC_17062_AMT",
        "partial_conflict",
        "ExcludePositiveOnly",
        "ExcludeSignedIncomeAndLoss",
        ACTIVE_LINE17_LOSS_RULE.chosenSource,
        ACTIVE_LINE17_LOSS_RULE.rejectedSource,
        "Qualified taxpayer (< $1M gross receipts) with net trade/business loss < $0",
        ACTIVE_LINE17_LOSS_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MFS_THRESHOLD_RULE.id,
        "CA_RTC_17062_AMT",
        "scrivener",
        "Use479188FullPhaseoutThreshold",
        "Use61830MaxExemptionLiteralLabel",
        ACTIVE_MFS_THRESHOLD_RULE.chosenSource,
        ACTIVE_MFS_THRESHOLD_RULE.rejectedSource,
        "MFS filers with AMTI between $61,830 and $726,508",
        ACTIVE_MFS_THRESHOLD_RULE.reason
      ),
      RuleConflictRecord(
        REGULAR_TAX_17560_OVERRIDE.id,
        "CA_RTC_17062_AMT",
        "partial_override",
        "SubtractRtc17560FromLine31",
        "Form540Line31Only",
        REGULAR_TAX_17560_OVERRIDE.overrideSource,
        REGULAR_TAX_17560_OVERRIDE.baseSource,
        REGULAR_TAX_17560_OVERRIDE.whenDesc,
        REGULAR_TAX_17560_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // 2. Statutory & TY 2025 Indexed Constants
  // =========================================================================

  // TY 2025 indexed exemption amounts (ca-540-sched-p-face-2025::sec::face-part-ii::b01)
  const TY2025_EXEMPT_SINGLE_HOH: Dollars := 92749
  const TY2025_EXEMPT_MFJ_QSS: Dollars := 123667
  const TY2025_EXEMPT_MFS: Dollars := 61830

  // TY 2025 indexed phaseout start thresholds (ca-540-sched-p-face-2025::sec::face-part-ii::b01)
  const TY2025_PHASEOUT_SINGLE_HOH: Dollars := 347808
  const TY2025_PHASEOUT_MFJ_QSS: Dollars := 463745
  const TY2025_PHASEOUT_MFS: Dollars := 231868

  // TY 2025 full-phaseout AMTI thresholds (ca-540-sched-p-inst-2025::sec::exemption-worksheet::b01)
  // Exact identities: phaseoutStart + 4 * exemption == fullPhaseout
  const TY2025_FULL_PHASEOUT_SINGLE_HOH: Dollars := 718804
  const TY2025_FULL_PHASEOUT_MFJ_QSS: Dollars := 958413
  const TY2025_FULL_PHASEOUT_MFS: Dollars := 479188

  // TY 1998 unindexed base statutory amounts (ca-rtc-2025::sec::s17062::b-5, b-6)
  const TY1998_EXEMPT_SINGLE_HOH: Dollars := 42945
  const TY1998_EXEMPT_MFJ_QSS: Dollars := 57260
  const TY1998_EXEMPT_MFS: Dollars := 28630

  const TY1998_PHASEOUT_SINGLE_HOH: Dollars := 161044
  const TY1998_PHASEOUT_MFJ_QSS: Dollars := 214725
  const TY1998_PHASEOUT_MFS: Dollars := 107362

  // TY 2025 itemized deduction limitation thresholds (ca-540-sched-p-face-2025::sec::face-part-i::b03)
  const TY2025_ITEMIZED_LIMIT_SINGLE_MFS: Dollars := 252203
  const TY2025_ITEMIZED_LIMIT_MFJ_QSS: Dollars := 504411
  const TY2025_ITEMIZED_LIMIT_HOH: Dollars := 378310

  // TY 2025 certain child under age 24 minimum exemption (exemption-worksheet::b01)
  const TY2025_CHILD_MIN_EXEMPTION: Dollars := 9750

  // Qualified taxpayer gross receipts ceiling (ca-rtc-2025::sec::s17062::b-4-A)
  const QUALIFIED_TAXPAYER_GROSS_RECEIPTS_LIMIT: Dollars := 1000000

  // CQSO grantor earned income limit (line-9-adjusted-gain-or-loss::b03)
  const CQSO_EARNED_INCOME_LIMIT: Dollars := 40000

  // Business credit limitation TY 2024-2026 (part-iii-credits-that-reduce-tax::b01)
  const BUSINESS_CREDIT_CAP_2025: Dollars := 5000000

  // AMT rates in basis points (ca-rtc-2025::sec::s17062::b-3-A)
  const CA_AMT_RATE_2025_BPS: BasisPoints := 700  // flat 7.0%

  // =========================================================================
  // 3. Input Facts & Return Snapshot
  // =========================================================================

  // Schedule P (540) Part I, Line 13a-l (ca-540-sched-p-face-2025::sec::face-part-i::b02)
  datatype OtherAdjustments13 = OtherAdjustments13(
    aCirculation: Dollars,
    bDepletion: Dollars,
    cInstallmentSales: Dollars,
    dIntangibleDrillingGeothermal: Dollars,
    eLongTermContracts: Dollars,
    fLossLimitations: Dollars,
    gMiningCosts: Dollars,
    hPatronAdjustment: Dollars,
    iPollutionControl: Dollars,
    jResearchAndExperimental: Dollars,
    kTaxShelterFarm: Dollars,
    lRelatedAdjustments: Dollars
  )

  datatype Facts = Facts(
    taxYear: int,
    filingStatus: FilingStatus,
    isItemizing: bool,
    isNonresidentOrPartYear: bool,

    // Regular tax base (Form 540 lines 17, 18, 19) & federal AGI (Form 1040 line 11b)
    caTaxableIncomeLine19: Dollars,
    caAgiLine17: Dollars,
    caDeductionLine18: Dollars,
    caStandardDeduction: Dollars,
    fedAgi: Dollars,

    // Part I Lines 2-5 (only when itemizing)
    fedSchedAMedicalLine4: Dollars,
    propertyTaxesLine3: Dollars,
    nonAcqHomeMortgageInterestLine4: Dollars,
    miscItemizedDeductionsLine5: Dollars,

    // Part I Line 6 refund (non-negative magnitude subtracted in Line 14)
    propertyTaxRefundLine6: Dollars,

    // Part I Lines 7-13 (non-business / general adjustments)
    invInterestAdjLine7: Dollars,
    post1986DeprAdjLine8: Dollars,
    adjustedGainLossLine9: Dollars,
    isoSpreadLine10: Dollars,
    isoDisposedSameYear: bool,
    cqsoExcludedCompLine10: Dollars,
    cqsoEarnedIncomeFromGrantor: Dollars,
    cqsoDisposedSameYear: bool,
    passiveActAdjLine11: Dollars,
    k1541BeneficiaryAdjLine12: Dollars,
    otherAdj13: OtherAdjustments13,

    // Tax-exempt private activity bond interest: expressly NOT an AMT preference in CA (§ 17062(d))
    pabInterest: Dollars,

    // Qualified taxpayer AMTI exclusion (§ 17062(b)(4))
    ownsTradeOrBusiness: bool,
    aggregateGrossReceipts: Dollars,
    tradeOrBusinessIncome: Dollars,
    tradeOrBusinessAmtAdjustments: Dollars,

    // Part I Lines 16, 18, 20
    regularNolAddbackLine16: Dollars,
    itemizedLimitationWorksheetLine9: Dollars,
    amtNolDeductionLine20: Dollars,

    // Nonresident/part-year CA-source AMTI (§ 17062(b)(3)(B)-(C))
    caSourceAmti: Dollars,

    // Certain children under age 24 exemption limit (exemption-worksheet::b01-b02)
    childAgeAtYearEnd: int,
    childIsFullTimeStudent: bool,
    childEarnedIncome: Dollars,
    childEarnedIncomeMoreThanHalfSupport: bool,
    childFiledJointReturn: bool,
    childBothParentsDeceased: bool,

    // Part II regular tax (§ 17062(b)(2), Form 540 line 31)
    regularTaxBeforeCreditsLine31: Dollars,
    rtc17560TaxReduction: Dollars,

    // Part III credits that reduce tax (Sections A, B, C)
    form540Line35: Dollars,
    secABusinessCreditsAvail: Dollars,
    secANonBusinessCreditsAvail: Dollars,
    secBBusinessCreditsAvail: Dollars,
    secBNonBusinessPreOsteAvail: Dollars,
    otherStateTaxCredit187Avail: Dollars,
    pteElectiveTaxCredit242Avail: Dollars,
    solar180CarryoverFromB2: Dollars,
    commSolar181CarryoverFromB2: Dollars
  )

  // Printed Schedule P (540) Parts I & II lines only (unprinted Line 21 MFS
  // worksheet sub-steps are computed inside Clause_SchedP_L21_FinalAmti so
  // callers never copy internal worksheet values into ReturnSnapshot).
  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I (printed lines)
    line1StandardDeduction: Dollars,
    line2MedicalDental: Dollars,
    line3PropertyTaxes: Dollars,
    line4NonAcqMortgageInterest: Dollars,
    line5MiscItemized: Dollars,
    line6PropertyTaxRefund: Dollars,
    line13OtherAdjustmentsTotal: Dollars,
    line14TotalAdjustments: Dollars,
    line15TaxableIncome: Dollars,
    line16NolAddback: Dollars,
    line17AmtiExclusion: Dollars,
    line18ItemizedLimitReduction: Dollars,
    line19Combined: Dollars,
    line20AmtNolDeduction: Dollars,
    line21FinalAmti: Dollars,
    // Part II (printed lines)
    line22ExemptionAmount: Dollars,
    line23TaxableExcess: Dollars,
    line24TentativeMinimumTax: Dollars,
    line25RegularTax: Dollars,
    line26CaAmtBeforeCredits: Dollars
  )

  // Optional Schedule P (540) Part III credit-limitation snapshot checked
  // independently via Check_CA_AMT_PartIII.
  datatype PartIIISnapshot = PartIIISnapshot(
    partIII_Line3ExcessTax: Dollars,
    partIII_SecABusinessUsed: Dollars,
    partIII_SecANonBusinessUsed: Dollars,
    partIII_Line11SecBStart: Dollars,
    partIII_SecBBusinessUsed: Dollars,
    partIII_SecBNonBusinessUsed: Dollars,
    partIII_Ostc187Used: Dollars,
    partIII_Pte242Used: Dollars,
    partIII_Solar180Used: Dollars,
    partIII_CommSolar181Used: Dollars,
    partIII_Line25AdjustedAmt: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Functions & Predicates (exact packet block_id citations)
  // =========================================================================

  // --- Rate Schedule (ca-rtc-2025::sec::s17062::b-3-A) ---
  function Clause_17062_b3A_RateBps(taxYear: int): BasisPoints {
    if taxYear < 1996 then 850          // (i) 8.5% (1991-1995)
    else if taxYear < 2009 then 700     // (ii) 7.0% (1996-2008)
    else if taxYear < 2011 then 725     // (iii) 7.25% (2009-2010)
    else 700                            // (iv) 7.0% (2011+, incl. TY 2025)
  }

  // --- Qualified Taxpayer (§ 17062(b)(4)(A)) ---
  // ca-rtc-2025::sec::s17062::b-4-A; g-alternative-minimum-taxable-income-amti-exclusion::b01
  predicate Clause_17062_b4A_IsQualifiedTaxpayer(f: Facts) {
    f.ownsTradeOrBusiness && f.aggregateGrossReceipts < QUALIFIED_TAXPAYER_GROSS_RECEIPTS_LIMIT
  }

  // --- Part I, Line 1: Standard deduction addback (s17062::c; face-part-i::b01) ---
  function Clause_17062_c1_Line1StandardDeduction(f: Facts): Dollars {
    if !f.isItemizing then Pos(f.caStandardDeduction) else 0
  }

  // --- Part I, Line 2: Medical and dental expenses (face-part-i::b01) ---
  // Smaller of federal Schedule A line 4 or 2.5% (.025) of federal Form 1040 line 11b.
  function Clause_SchedP_L2_MedicalDental(f: Facts): Dollars {
    if f.isItemizing then Min(Pos(f.fedSchedAMedicalLine4), RoundRatio(Pos(f.fedAgi) * 25, 1000))
    else 0
  }

  // --- Part I, Line 3: Personal & real property taxes (face-part-i::b01; line-3-...::b01) ---
  function Clause_SchedP_L3_PropertyTaxes(f: Facts): Dollars {
    if f.isItemizing then Pos(f.propertyTaxesLine3) else 0
  }

  // --- Part I, Line 4: Non-acquisition home mortgage interest (face-part-i::b01; line-4-...::b01) ---
  function Clause_SchedP_L4_NonAcqMortgageInterest(f: Facts): Dollars {
    if f.isItemizing then Pos(f.nonAcqHomeMortgageInterestLine4) else 0
  }

  // --- Part I, Line 5: Misc itemized deductions (face-part-i::b01; line-5-...::b01) ---
  function Clause_SchedP_L5_MiscItemized(f: Facts): Dollars {
    if f.isItemizing then Pos(f.miscItemizedDeductionsLine5) else 0
  }

  // --- Part I, Line 6: Refund of personal/real property taxes (face-part-i::b01) ---
  // Non-negative magnitude; subtracted in Line 14. Excludes state income tax refund.
  function Clause_SchedP_L6_PropertyTaxRefund(f: Facts): Dollars {
    Pos(f.propertyTaxRefundLine6)
  }

  // --- Part I, Line 10: ISOs & CQSOs (s17062::c(2); face-part-i::b01; line-9-adjusted-gain-or-loss::b03) ---
  // Same-year exercise and disposition produces no AMT adjustment for either ISO or CQSO.
  function Clause_17062_c2_IsoSpread(f: Facts): Dollars {
    if f.isoDisposedSameYear then 0 else f.isoSpreadLine10
  }

  function Clause_17062_c2_CqsoAdjustment(f: Facts): Dollars {
    if !f.cqsoDisposedSameYear && f.cqsoEarnedIncomeFromGrantor <= CQSO_EARNED_INCOME_LIMIT
    then Pos(f.cqsoExcludedCompLine10)
    else 0
  }

  function Clause_SchedP_L10_IsoAndCqso(f: Facts): Dollars {
    Clause_17062_c2_IsoSpread(f) + Clause_17062_c2_CqsoAdjustment(f)
  }

  // --- Tax-exempt PAB interest: expressly zero under R&TC § 17062(d) ---
  // ca-rtc-2025::sec::s17062::d — IRC § 57(a)(5) does not apply in California.
  function Clause_17062_d_PabInterestPreference(f: Facts): Dollars {
    if f.pabInterest == 0 then 0 else 0
  }

  // --- Part I, Line 13: Sum of 13a-l (face-part-i::b02) ---
  function Clause_SchedP_L13_OtherAdjustments(o: OtherAdjustments13): Dollars {
    o.aCirculation
    + o.bDepletion
    + o.cInstallmentSales
    + o.dIntangibleDrillingGeothermal
    + o.eLongTermContracts
    + o.fLossLimitations
    + o.gMiningCosts
    + o.hPatronAdjustment
    + o.iPollutionControl
    + o.jResearchAndExperimental
    + o.kTaxShelterFarm
    + o.lRelatedAdjustments
  }

  // --- Part I, Line 14: Total Adjustments and Preferences (face-part-i::b02; s17062::b-4, d) ---
  // Excludes trade/business adjustments when taxpayer is qualified under § 17062(b)(4).
  function Clause_SchedP_L14_TotalAdjustments(f: Facts): Dollars {
    var bizAdj := if Clause_17062_b4A_IsQualifiedTaxpayer(f) then 0 else f.tradeOrBusinessAmtAdjustments;
    Clause_17062_c1_Line1StandardDeduction(f)
    + Clause_SchedP_L2_MedicalDental(f)
    + Clause_SchedP_L3_PropertyTaxes(f)
    + Clause_SchedP_L4_NonAcqMortgageInterest(f)
    + Clause_SchedP_L5_MiscItemized(f)
    - Clause_SchedP_L6_PropertyTaxRefund(f)
    + f.invInterestAdjLine7
    + f.post1986DeprAdjLine8
    + f.adjustedGainLossLine9
    + Clause_SchedP_L10_IsoAndCqso(f)
    + f.passiveActAdjLine11
    + f.k1541BeneficiaryAdjLine12
    + Clause_SchedP_L13_OtherAdjustments(f.otherAdj13)
    + Clause_17062_d_PabInterestPreference(f)
    + bizAdj
  }

  // --- Part I, Line 15: Taxable income (face-part-i::b02; line-15-taxable-income::b01) ---
  // If Form 540 line 19 is zero, subtract line 18 from line 17 (may be negative).
  function Clause_SchedP_L15_TaxableIncome(f: Facts): Dollars {
    if f.caTaxableIncomeLine19 > 0 then f.caTaxableIncomeLine19
    else f.caAgiLine17 - f.caDeductionLine18
  }

  // --- Part I, Line 16: NOL deduction addback (face-part-i::b02) ---
  function Clause_SchedP_L16_NolAddback(f: Facts): Dollars {
    Pos(f.regularNolAddbackLine16)
  }

  // --- Part I, Line 17: Qualified taxpayer AMTI exclusion (s17062::b-4; line-17-amti-exclusion::b01) ---
  // Returns magnitude to subtract in Line 19.
  function Clause_17062_b4_AmtiExclusion(f: Facts, rule: Line17LossRule): Dollars {
    if !Clause_17062_b4A_IsQualifiedTaxpayer(f) then 0
    else match rule {
      case ExcludePositiveOnly => Pos(f.tradeOrBusinessIncome)
      case ExcludeSignedIncomeAndLoss => f.tradeOrBusinessIncome
    }
  }

  // --- Part I, Line 18: Itemized deduction limitation threshold & reduction ---
  // ca-540-sched-p-face-2025::sec::face-part-i::b03; line-18-itemized-deductions-limitation::b01
  function Clause_SchedP_L18_Threshold(status: FilingStatus): Dollars {
    match status {
      case Single => TY2025_ITEMIZED_LIMIT_SINGLE_MFS
      case MFS => TY2025_ITEMIZED_LIMIT_SINGLE_MFS
      case MFJ => TY2025_ITEMIZED_LIMIT_MFJ_QSS
      case QSS => TY2025_ITEMIZED_LIMIT_MFJ_QSS
      case HOH => TY2025_ITEMIZED_LIMIT_HOH
    }
  }

  // Non-negative reduction magnitude subtracted in Line 19 (limitation does not apply for AMT).
  function Clause_SchedP_L18_ItemizedLimitReduction(f: Facts): Dollars {
    if f.isItemizing && f.fedAgi > Clause_SchedP_L18_Threshold(f.filingStatus)
    then Pos(f.itemizedLimitationWorksheetLine9)
    else 0
  }

  // --- Part I, Line 19: Combine Lines 14 through 18 (face-part-i::b03) ---
  function Clause_SchedP_L19_Combined(f: Facts, p: Policy): Dollars {
    Clause_SchedP_L14_TotalAdjustments(f)
    + Clause_SchedP_L15_TaxableIncome(f)
    + Clause_SchedP_L16_NolAddback(f)
    - Clause_17062_b4_AmtiExclusion(f, p.line17Loss)
    - Clause_SchedP_L18_ItemizedLimitReduction(f)
  }

  // --- Part I, Line 20: AMT NOL deduction (face-part-i::b03; line-20-...::b01) ---
  function Clause_SchedP_L20_AmtNolDeduction(f: Facts): Dollars {
    Pos(f.amtNolDeductionLine20)
  }

  // --- Part I, Line 21: Pre-addback AMTI, MFS 25% addback, final AMTI ---
  // ca-540-sched-p-face-2025::sec::face-part-i::b03; line-21-...::b01
  function Clause_SchedP_L21_PreAddbackAmti(f: Facts, p: Policy): Dollars {
    Clause_SchedP_L19_Combined(f, p) - Clause_SchedP_L20_AmtNolDeduction(f)
  }

  function Clause_SchedP_L21_MfsAddbackThreshold(rule: MfsAddbackThresholdRule): Dollars {
    match rule {
      case Use479188FullPhaseoutThreshold => Clause_SchedP_L22_FullPhaseout(MFS)
      case Use61830MaxExemptionLiteralLabel => TY2025_EXEMPT_MFS
    }
  }

  function Clause_SchedP_L21_MfsAddback(
    status: FilingStatus,
    preAddbackAmti: Dollars,
    rule: MfsAddbackThresholdRule
  ): Dollars {
    var thresh := Clause_SchedP_L21_MfsAddbackThreshold(rule);
    if status == MFS && preAddbackAmti > thresh
    then Min(RoundRatio((preAddbackAmti - thresh) * 25, 100), TY2025_EXEMPT_MFS)
    else 0
  }

  function Clause_SchedP_L21_FinalAmti(f: Facts, p: Policy): Dollars {
    var pre := Clause_SchedP_L21_PreAddbackAmti(f, p);
    pre + Clause_SchedP_L21_MfsAddback(f.filingStatus, pre, p.mfsThreshold)
  }

  // --- Part II, Line 22: Exemption Amount & Phaseout ---
  // s17062::b-5, b-6, b-7; face-part-ii::b01; exemption-worksheet::b01-b02
  function Clause_17062_b5_BaseExemption(status: FilingStatus, sched: ExemptionScheduleRule): Dollars {
    match sched {
      case Indexed2025 =>
        match status {
          case Single => TY2025_EXEMPT_SINGLE_HOH
          case HOH => TY2025_EXEMPT_SINGLE_HOH
          case MFJ => TY2025_EXEMPT_MFJ_QSS
          case QSS => TY2025_EXEMPT_MFJ_QSS
          case MFS => TY2025_EXEMPT_MFS
        }
      case Unindexed1998StatuteBase =>
        match status {
          case Single => TY1998_EXEMPT_SINGLE_HOH
          case HOH => TY1998_EXEMPT_SINGLE_HOH
          case MFJ => TY1998_EXEMPT_MFJ_QSS
          case QSS => TY1998_EXEMPT_MFJ_QSS
          case MFS => TY1998_EXEMPT_MFS
        }
    }
  }

  function Clause_17062_b6_PhaseoutStart(status: FilingStatus, sched: ExemptionScheduleRule): Dollars {
    match sched {
      case Indexed2025 =>
        match status {
          case Single => TY2025_PHASEOUT_SINGLE_HOH
          case HOH => TY2025_PHASEOUT_SINGLE_HOH
          case MFJ => TY2025_PHASEOUT_MFJ_QSS
          case QSS => TY2025_PHASEOUT_MFJ_QSS
          case MFS => TY2025_PHASEOUT_MFS
        }
      case Unindexed1998StatuteBase =>
        match status {
          case Single => TY1998_PHASEOUT_SINGLE_HOH
          case HOH => TY1998_PHASEOUT_SINGLE_HOH
          case MFJ => TY1998_PHASEOUT_MFJ_QSS
          case QSS => TY1998_PHASEOUT_MFJ_QSS
          case MFS => TY1998_PHASEOUT_MFS
        }
    }
  }

  function Clause_SchedP_L22_FullPhaseout(status: FilingStatus): Dollars {
    match status {
      case Single => TY2025_FULL_PHASEOUT_SINGLE_HOH
      case HOH => TY2025_FULL_PHASEOUT_SINGLE_HOH
      case MFJ => TY2025_FULL_PHASEOUT_MFJ_QSS
      case QSS => TY2025_FULL_PHASEOUT_MFJ_QSS
      case MFS => TY2025_FULL_PHASEOUT_MFS
    }
  }

  function Clause_SchedP_L22_NormalExemption(
    status: FilingStatus,
    amti: Dollars,
    sched: ExemptionScheduleRule
  ): Dollars {
    var base := Clause_17062_b5_BaseExemption(status, sched);
    var start := Clause_17062_b6_PhaseoutStart(status, sched);
    var reduction := RoundRatio(Pos(amti - start) * 25, 100);
    Pos(base - reduction)
  }

  // Certain children under age 24 (certain-children-under-age-24::b01-b02)
  predicate Clause_SchedP_L22_ChildLimitApplies(f: Facts) {
    !f.childFiledJointReturn
    && !f.childBothParentsDeceased
    && 0 <= f.childAgeAtYearEnd
    && (
      f.childAgeAtYearEnd < 18
      || (f.childAgeAtYearEnd == 18 && !f.childEarnedIncomeMoreThanHalfSupport)
      || (19 <= f.childAgeAtYearEnd && f.childAgeAtYearEnd < 24 && f.childIsFullTimeStudent && !f.childEarnedIncomeMoreThanHalfSupport)
    )
  }

  function Clause_SchedP_L22_ChildExemptionCap(f: Facts): Dollars {
    TY2025_CHILD_MIN_EXEMPTION + Pos(f.childEarnedIncome)
  }

  function Clause_SchedP_L22_Exemption(f: Facts, amti: Dollars, p: Policy): Dollars {
    var normal := Clause_SchedP_L22_NormalExemption(f.filingStatus, amti, p.exemptionSchedule);
    if Clause_SchedP_L22_ChildLimitApplies(f)
    then Min(normal, Clause_SchedP_L22_ChildExemptionCap(f))
    else normal
  }

  // --- Part II, Line 23: Taxable excess (face-part-ii::b01; line-23::b01) ---
  function Clause_SchedP_L23_TaxableExcess(amti: Dollars, exemption: Dollars): Dollars {
    Pos(amti - exemption)
  }

  // --- Part II, Line 24: Tentative Minimum Tax (s17062::b-3-A, b-3-B; face-part-ii::b01) ---
  // Flat 7.0% rate for TY 2025 (no 26%/28% split, no preferential capital gains rate).
  function Clause_17062_b3A_ResidentTmt(taxableExcess: Dollars, taxYear: int): Dollars {
    RoundRatio(Pos(taxableExcess) * Clause_17062_b3A_RateBps(taxYear), 10000)
  }

  // Nonresident / part-year resident proration (ca-rtc-2025::sec::s17062::b-3-B)
  function Clause_17062_b3B_NonresidentTmt(
    caSourceAmti: Dollars,
    worldwideAmti: Dollars,
    residentTmt: Dollars
  ): Dollars {
    if worldwideAmti > 0 && caSourceAmti > 0
    then RoundRatio(caSourceAmti * residentTmt, worldwideAmti)
    else 0
  }

  function Clause_SchedP_L24_Tmt(f: Facts, amti: Dollars, taxableExcess: Dollars): Dollars {
    var resTmt := Clause_17062_b3A_ResidentTmt(taxableExcess, f.taxYear);
    if f.isNonresidentOrPartYear
    then Clause_17062_b3B_NonresidentTmt(f.caSourceAmti, amti, resTmt)
    else resTmt
  }

  // --- Part II, Line 25: Regular tax before credits (s17062::b-2; face-part-ii::b01) ---
  function Clause_17062_b2_RegularTax(f: Facts): Dollars {
    if |REGULAR_TAX_17560_OVERRIDE.id| > 0 then
      Pos(f.regularTaxBeforeCreditsLine31 - Pos(f.rtc17560TaxReduction))
    else
      Pos(f.regularTaxBeforeCreditsLine31)
  }

  // --- Part II, Line 26: CA AMT before Part III Section C credits (s17062::a; face-part-ii::b01) ---
  function Clause_17062_a_CaAmtBeforeCredits(tmt: Dollars, regularTax: Dollars): Dollars {
    Pos(tmt - regularTax)
  }

  // --- Part III: Credits that Reduce Tax (face-part-iii::b01-b05; ordering rules) ---
  // Business credits applied before other credits; total business credits capped at $5,000,000.
  function Clause_PartIII_L3_ExcessTax(form540Line35: Dollars, tmt: Dollars): Dollars {
    Pos(Pos(form540Line35) - tmt)
  }

  function Clause_PartIII_SecABizUsed(f: Facts, excessTax: Dollars): Dollars {
    Min(Min(Pos(f.secABusinessCreditsAvail), excessTax), BUSINESS_CREDIT_CAP_2025)
  }

  function Clause_PartIII_SecANonBizUsed(f: Facts, excessTax: Dollars, secABizUsed: Dollars): Dollars {
    Min(Pos(f.secANonBusinessCreditsAvail), excessTax - secABizUsed)
  }

  function Clause_PartIII_L11_SecBStart(form540Line35: Dollars, tmt: Dollars, excessTax: Dollars, secARemaining: Dollars): Dollars {
    if excessTax == 0 then Pos(form540Line35) else tmt + secARemaining
  }

  function Clause_PartIII_SecBBizUsed(f: Facts, line11: Dollars, secABizUsed: Dollars): Dollars {
    var remCap := Pos(BUSINESS_CREDIT_CAP_2025 - secABizUsed);
    Min(Min(Pos(f.secBBusinessCreditsAvail), line11), remCap)
  }

  function Clause_PartIII_SecBNonBizUsed(f: Facts, line11: Dollars, secBBizUsed: Dollars): Dollars {
    Min(Pos(f.secBNonBusinessPreOsteAvail), line11 - secBBizUsed)
  }

  // B3: Other state tax credit (code 187) applied before PTE elective tax credit (code 242).
  function Clause_PartIII_B3_Ostc187Used(f: Facts, balBeforeOstc: Dollars): Dollars {
    Min(Pos(f.otherStateTaxCredit187Avail), balBeforeOstc)
  }

  // B4: PTE elective tax credit (code 242) applied after OSTC (code 187).
  function Clause_PartIII_B4_Pte242Used(f: Facts, balAfterOstc: Dollars): Dollars {
    Min(Pos(f.pteElectiveTaxCredit242Avail), balAfterOstc)
  }

  // Section C: Solar energy (180) and commercial solar energy (181) carryovers reduce AMT.
  function Clause_PartIII_C_Solar180Used(f: Facts, caAmt: Dollars): Dollars {
    Min(Pos(f.solar180CarryoverFromB2), caAmt)
  }

  function Clause_PartIII_C_CommSolar181Used(f: Facts, balAfter180: Dollars): Dollars {
    Min(Pos(f.commSolar181CarryoverFromB2), balAfter180)
  }

  // =========================================================================
  // 5. Canonical Expected Return & Declarative Predicate
  // =========================================================================

  function ExpectedReturn_CA_AMT(f: Facts, p: Policy := DEFAULT_POLICY): ReturnSnapshot {
    var l1 := Clause_17062_c1_Line1StandardDeduction(f);
    var l2 := Clause_SchedP_L2_MedicalDental(f);
    var l3 := Clause_SchedP_L3_PropertyTaxes(f);
    var l4 := Clause_SchedP_L4_NonAcqMortgageInterest(f);
    var l5 := Clause_SchedP_L5_MiscItemized(f);
    var l6 := Clause_SchedP_L6_PropertyTaxRefund(f);
    var l13 := Clause_SchedP_L13_OtherAdjustments(f.otherAdj13);
    var l14 := Clause_SchedP_L14_TotalAdjustments(f);
    var l15 := Clause_SchedP_L15_TaxableIncome(f);
    var l16 := Clause_SchedP_L16_NolAddback(f);
    var l17 := Clause_17062_b4_AmtiExclusion(f, p.line17Loss);
    var l18 := Clause_SchedP_L18_ItemizedLimitReduction(f);
    var l19 := Clause_SchedP_L19_Combined(f, p);
    var l20 := Clause_SchedP_L20_AmtNolDeduction(f);
    var l21Final := Clause_SchedP_L21_FinalAmti(f, p);

    var l22 := Clause_SchedP_L22_Exemption(f, l21Final, p);
    var l23 := Clause_SchedP_L23_TaxableExcess(l21Final, l22);
    var l24 := Clause_SchedP_L24_Tmt(f, l21Final, l23);
    var l25 := Clause_17062_b2_RegularTax(f);
    var l26 := Clause_17062_a_CaAmtBeforeCredits(l24, l25);

    ReturnSnapshot(
      l1, l2, l3, l4, l5, l6, l13, l14, l15, l16, l17, l18, l19, l20, l21Final,
      l22, l23, l24, l25, l26
    )
  }

  function ExpectedPartIII_CA_AMT(f: Facts, p: Policy := DEFAULT_POLICY): PartIIISnapshot {
    var base := ExpectedReturn_CA_AMT(f, p);
    var l24 := base.line24TentativeMinimumTax;
    var l26 := base.line26CaAmtBeforeCredits;
    var p3L3 := Clause_PartIII_L3_ExcessTax(f.form540Line35, l24);
    var p3ABiz := Clause_PartIII_SecABizUsed(f, p3L3);
    var p3ANonBiz := Clause_PartIII_SecANonBizUsed(f, p3L3, p3ABiz);
    var p3ARem := p3L3 - p3ABiz - p3ANonBiz;
    var p3L11 := Clause_PartIII_L11_SecBStart(f.form540Line35, l24, p3L3, p3ARem);
    var p3BBiz := Clause_PartIII_SecBBizUsed(f, p3L11, p3ABiz);
    var p3BNonBiz := Clause_PartIII_SecBNonBizUsed(f, p3L11, p3BBiz);
    var p3AfterNonBiz := p3L11 - p3BBiz - p3BNonBiz;
    var p3Ostc := Clause_PartIII_B3_Ostc187Used(f, p3AfterNonBiz);
    var p3AfterOstc := p3AfterNonBiz - p3Ostc;
    var p3Pte := Clause_PartIII_B4_Pte242Used(f, p3AfterOstc);
    var p3Solar := Clause_PartIII_C_Solar180Used(f, l26);
    var p3CommSolar := Clause_PartIII_C_CommSolar181Used(f, l26 - p3Solar);
    var p3FinalAmt := l26 - p3Solar - p3CommSolar;
    PartIIISnapshot(
      p3L3, p3ABiz, p3ANonBiz, p3L11, p3BBiz, p3BNonBiz, p3Ostc, p3Pte, p3Solar, p3CommSolar, p3FinalAmt
    )
  }

  predicate ReturnObeys_CA_AMT(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY) {
    r == ExpectedReturn_CA_AMT(f, p)
  }

  predicate ReturnObeys_CA_AMT_PartIII(f: Facts, r3: PartIIISnapshot, p: Policy := DEFAULT_POLICY) {
    r3 == ExpectedPartIII_CA_AMT(f, p)
  }

  // =========================================================================
  // 6. Runtime Checker with Typed Violation Helpers
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then [] else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckCond(
    statute: string,
    clause: string,
    reason: string,
    ok: bool,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if ok then [] else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function Check_CA_AMT(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    ensures |Check_CA_AMT(f, r, p)| == 0 <==> ReturnObeys_CA_AMT(f, r, p)
  {
    var e := ExpectedReturn_CA_AMT(f, p);
    CheckEq("CA RTC § 17062", "s17062::c-1/L1", "Line 1 standard deduction addback mismatch", e.line1StandardDeduction, r.line1StandardDeduction)
    + CheckEq("CA RTC § 17062", "sched-p::L2", "Line 2 medical/dental 2.5% AGI adjustment mismatch", e.line2MedicalDental, r.line2MedicalDental)
    + CheckEq("CA RTC § 17062", "sched-p::L3", "Line 3 personal/real property tax addback mismatch", e.line3PropertyTaxes, r.line3PropertyTaxes)
    + CheckEq("CA RTC § 17062", "sched-p::L4", "Line 4 non-acquisition mortgage interest mismatch", e.line4NonAcqMortgageInterest, r.line4NonAcqMortgageInterest)
    + CheckEq("CA RTC § 17062", "sched-p::L5", "Line 5 miscellaneous itemized deductions mismatch", e.line5MiscItemized, r.line5MiscItemized)
    + CheckEq("CA RTC § 17062", "sched-p::L6", "Line 6 property tax refund subtraction mismatch", e.line6PropertyTaxRefund, r.line6PropertyTaxRefund)
    + CheckEq("CA RTC § 17062", "sched-p::L13", "Line 13 other adjustments/preferences total mismatch", e.line13OtherAdjustmentsTotal, r.line13OtherAdjustmentsTotal)
    + CheckEq("CA RTC § 17062", "sched-p::L14", "Line 14 total adjustments and preferences mismatch", e.line14TotalAdjustments, r.line14TotalAdjustments)
    + CheckEq("CA RTC § 17062", "sched-p::L15", "Line 15 taxable income mismatch", e.line15TaxableIncome, r.line15TaxableIncome)
    + CheckEq("CA RTC § 17062", "sched-p::L16", "Line 16 NOL deduction addback mismatch", e.line16NolAddback, r.line16NolAddback)
    + CheckEq("CA RTC § 17062", "s17062::b-4/L17", "Line 17 qualified taxpayer AMTI exclusion mismatch", e.line17AmtiExclusion, r.line17AmtiExclusion)
    + CheckEq("CA RTC § 17062", "sched-p::L18", "Line 18 itemized deductions limitation reduction mismatch", e.line18ItemizedLimitReduction, r.line18ItemizedLimitReduction)
    + CheckEq("CA RTC § 17062", "sched-p::L19", "Line 19 combined lines 14-18 mismatch", e.line19Combined, r.line19Combined)
    + CheckEq("CA RTC § 17062", "sched-p::L20", "Line 20 AMT NOL deduction mismatch", e.line20AmtNolDeduction, r.line20AmtNolDeduction)
    + CheckEq("CA RTC § 17062", "sched-p::L21", "Line 21 final AMTI mismatch", e.line21FinalAmti, r.line21FinalAmti)
    + CheckEq("CA RTC § 17062", "s17062::b-5/b-6/L22", "Line 22 CA AMT exemption amount mismatch", e.line22ExemptionAmount, r.line22ExemptionAmount)
    + CheckEq("CA RTC § 17062", "sched-p::L23", "Line 23 taxable excess mismatch", e.line23TaxableExcess, r.line23TaxableExcess)
    + CheckEq("CA RTC § 17062", "s17062::b-3-A/L24", "Line 24 tentative minimum tax (flat 7%) mismatch", e.line24TentativeMinimumTax, r.line24TentativeMinimumTax)
    + CheckEq("CA RTC § 17062", "s17062::b-2/L25", "Line 25 regular tax before credits mismatch", e.line25RegularTax, r.line25RegularTax)
    + CheckEq("CA RTC § 17062", "s17062::a/L26", "Line 26 CA AMT before Section C credits mismatch", e.line26CaAmtBeforeCredits, r.line26CaAmtBeforeCredits)
  }

  function Check_CA_AMT_PartIII(
    f: Facts,
    r3: PartIIISnapshot,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    ensures |Check_CA_AMT_PartIII(f, r3, p)| == 0 <==> ReturnObeys_CA_AMT_PartIII(f, r3, p)
  {
    var e := ExpectedPartIII_CA_AMT(f, p);
    CheckEq("CA RTC § 17062", "sched-p::P3-L3", "Part III line 3 excess tax mismatch", e.partIII_Line3ExcessTax, r3.partIII_Line3ExcessTax)
    + CheckEq("CA RTC § 17062", "sched-p::P3-A-biz", "Part III Section A business credits used mismatch", e.partIII_SecABusinessUsed, r3.partIII_SecABusinessUsed)
    + CheckEq("CA RTC § 17062", "sched-p::P3-A-nonbiz", "Part III Section A non-business credits used mismatch", e.partIII_SecANonBusinessUsed, r3.partIII_SecANonBusinessUsed)
    + CheckEq("CA RTC § 17062", "sched-p::P3-L11", "Part III line 11 Section B starting tax balance mismatch", e.partIII_Line11SecBStart, r3.partIII_Line11SecBStart)
    + CheckEq("CA RTC § 17062", "sched-p::P3-B-biz", "Part III Section B business credits used mismatch", e.partIII_SecBBusinessUsed, r3.partIII_SecBBusinessUsed)
    + CheckEq("CA RTC § 17062", "sched-p::P3-B-nonbiz", "Part III Section B non-business credits used mismatch", e.partIII_SecBNonBusinessUsed, r3.partIII_SecBNonBusinessUsed)
    + CheckEq("CA RTC § 17062", "sched-p::P3-B3-187", "Part III B3 other state tax credit (code 187) used mismatch", e.partIII_Ostc187Used, r3.partIII_Ostc187Used)
    + CheckEq("CA RTC § 17062", "sched-p::P3-B4-242", "Part III B4 PTE elective tax credit (code 242) used mismatch", e.partIII_Pte242Used, r3.partIII_Pte242Used)
    + CheckEq("CA RTC § 17062", "sched-p::P3-C-180", "Part III Section C solar carryover (code 180) used mismatch", e.partIII_Solar180Used, r3.partIII_Solar180Used)
    + CheckEq("CA RTC § 17062", "sched-p::P3-C-181", "Part III Section C commercial solar carryover (code 181) used mismatch", e.partIII_CommSolar181Used, r3.partIII_CommSolar181Used)
    + CheckEq("CA RTC § 17062", "sched-p::P3-L25", "Part III line 25 adjusted AMT mismatch", e.partIII_Line25AdjustedAmt, r3.partIII_Line25AdjustedAmt)
  }

  // =========================================================================
  // 6b. Statutory Subdivision Coverage & Compiled Citations
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17062_b3A_RateBps", [CaSourceIds.CA_RTC_s17062__b_3_A]),
      ClauseCitation("Clause_17062_b4A_IsQualifiedTaxpayer", [CaSourceIds.CA_RTC_s17062__b_4_A]),
      ClauseCitation("Clause_17062_c1_Line1StandardDeduction", [CaSourceIds.CA_RTC_s17062__c]),
      ClauseCitation("Clause_SchedP_L2_MedicalDental", [CaSourceIds.CA_RTC_s17062__b_1]),
      ClauseCitation("Clause_SchedP_L3_PropertyTaxes", [CaSourceIds.CA_RTC_s17062__b_1]),
      ClauseCitation("Clause_SchedP_L4_NonAcqMortgageInterest", [CaSourceIds.CA_RTC_s17062__b_1]),
      ClauseCitation("Clause_SchedP_L5_MiscItemized", [CaSourceIds.CA_RTC_s17062__b_1]),
      ClauseCitation("Clause_SchedP_L6_PropertyTaxRefund", [CaSourceIds.CA_RTC_s17062__b_1]),
      ClauseCitation("Clause_17062_c2_IsoSpread", [CaSourceIds.CA_RTC_s17062__c]),
      ClauseCitation("Clause_17062_c2_CqsoAdjustment", [CaSourceIds.CA_RTC_s17062__c]),
      ClauseCitation("Clause_SchedP_L10_IsoAndCqso", [CaSourceIds.CA_RTC_s17062__c]),
      ClauseCitation("Clause_17062_d_PabInterestPreference", [CaSourceIds.CA_RTC_s17062__d]),
      ClauseCitation("Clause_SchedP_L13_OtherAdjustments", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_SchedP_L14_TotalAdjustments", [
        CaSourceIds.CA_RTC_s17062__b_4,
        CaSourceIds.CA_RTC_s17062__d,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b02
      ]),
      ClauseCitation("Clause_SchedP_L15_TaxableIncome", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_SchedP_L16_NolAddback", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b02]),
      ClauseCitation("Clause_17062_b4_AmtiExclusion", [
        CaSourceIds.CA_RTC_s17062__b_4,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_17_amti_exclusion__b01
      ]),
      ClauseCitation("Clause_SchedP_L18_Threshold", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_SchedP_L18_ItemizedLimitReduction", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_SchedP_L19_Combined", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_SchedP_L20_AmtNolDeduction", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_SchedP_L21_PreAddbackAmti", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03]),
      ClauseCitation("Clause_SchedP_L21_MfsAddbackThreshold", [
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_21_alternative_minimum_taxable_income_amti__b01
      ]),
      ClauseCitation("Clause_SchedP_L21_MfsAddback", [
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_21_alternative_minimum_taxable_income_amti__b01
      ]),
      ClauseCitation("Clause_SchedP_L21_FinalAmti", [
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_i__b03,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__line_21_alternative_minimum_taxable_income_amti__b01
      ]),
      ClauseCitation("Clause_17062_b5_BaseExemption", [
        CaSourceIds.CA_RTC_s17062__b_5,
        CaSourceIds.CA_RTC_s17062__b_7,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_17062_b6_PhaseoutStart", [
        CaSourceIds.CA_RTC_s17062__b_6,
        CaSourceIds.CA_RTC_s17062__b_7,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_SchedP_L22_FullPhaseout", [
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_SchedP_L22_NormalExemption", [
        CaSourceIds.CA_RTC_s17062__b_5,
        CaSourceIds.CA_RTC_s17062__b_6,
        CaSourceIds.CA_RTC_s17062__b_7,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_SchedP_L22_ChildLimitApplies", [CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01]),
      ClauseCitation("Clause_SchedP_L22_ChildExemptionCap", [CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01]),
      ClauseCitation("Clause_SchedP_L22_Exemption", [
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_540_sched_p_inst_2025__exemption_worksheet__b01
      ]),
      ClauseCitation("Clause_SchedP_L23_TaxableExcess", [CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01]),
      ClauseCitation("Clause_17062_b3A_ResidentTmt", [
        CaSourceIds.CA_RTC_s17062__b_3_A,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_17062_b3B_NonresidentTmt", [CaSourceIds.CA_RTC_s17062__b_3_B]),
      ClauseCitation("Clause_SchedP_L24_Tmt", [
        CaSourceIds.CA_RTC_s17062__b_3_A,
        CaSourceIds.CA_RTC_s17062__b_3_B,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_17062_b2_RegularTax", [
        CaSourceIds.CA_RTC_s17062__b_2,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_17062_a_CaAmtBeforeCredits", [
        CaSourceIds.CA_RTC_s17062__a,
        CaSourceIds.CORPUS_ca_540_sched_p_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_PartIII_L3_ExcessTax", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_SecABizUsed", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_SecANonBizUsed", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_L11_SecBStart", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_SecBBizUsed", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_SecBNonBizUsed", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_B3_Ostc187Used", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_B4_Pte242Used", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_C_Solar180Used", [CaSourceIds.CA_RTC_s17062__a]),
      ClauseCitation("Clause_PartIII_C_CommSolar181Used", [CaSourceIds.CA_RTC_s17062__a])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17062_AMT",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17062],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b, "Lead-in header ('For purposes of this chapter, each of the following applies:'); operative rules are in (b)(1)-(7)."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b_3_C, "Definition of California-source AMTI for nonresidents/part-year residents is computed upstream on Schedule P (540NR) and passed via caSourceAmti."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b_4_B, "Aggregation of gross receipts across owned businesses and pass-through interests is computed upstream into aggregateGrossReceipts."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b_4_C, "Definition of gross receipts less returns and allowances referencing § 25120(a) is an upstream business-accounting aggregation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b_4_D, "Definition of proportionate profit/loss interest in a pass-through entity is an upstream entity-level ownership computation."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__b_4_E, "Definition of pass-through entity (partnership, S corporation, LLC) is an upstream entity classification."),
        OutOfScopeBlock(CaSourceIds.CA_RTC_s17062__e, "IRC § 59(a) AMT foreign tax credit does not apply in California; Schedule P (540) has no AMT foreign tax credit line.")
      ]
    )
  }

  // =========================================================================
  // 7. Machine-Checked Z3 Lemmas
  // =========================================================================

  // 7.1 Soundness (also directly ensured by Check_CA_AMT)
  lemma Lemma_Soundness(f: Facts, r: ReturnSnapshot, p: Policy)
    requires |Check_CA_AMT(f, r, p)| == 0
    ensures ReturnObeys_CA_AMT(f, r, p)
  {}

  // 7.2 Uniqueness (zero loophole: at most one valid return snapshot per facts & policy)
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_CA_AMT(f, r1, p) && ReturnObeys_CA_AMT(f, r2, p)
    ensures r1 == r2
  {}

  // 7.3 Non-negativity & statutory bounds on Part II & Part III outputs
  lemma Lemma_NonNegativityAndBounds(f: Facts, r: ReturnSnapshot, r3: PartIIISnapshot, p: Policy)
    requires ReturnObeys_CA_AMT(f, r, p)
    requires ReturnObeys_CA_AMT_PartIII(f, r3, p)
    ensures r.line22ExemptionAmount >= 0
    ensures r.line23TaxableExcess >= 0
    ensures r.line24TentativeMinimumTax >= 0
    ensures r.line25RegularTax >= 0
    ensures r.line26CaAmtBeforeCredits >= 0
    ensures r3.partIII_Line25AdjustedAmt >= 0
    ensures r3.partIII_Line25AdjustedAmt <= r.line26CaAmtBeforeCredits
  {
    var resTmt := Clause_17062_b3A_ResidentTmt(r.line23TaxableExcess, f.taxYear);
    RoundRatioNonNeg(Pos(r.line23TaxableExcess) * Clause_17062_b3A_RateBps(f.taxYear), 10000);
    assert resTmt >= 0;
    if f.isNonresidentOrPartYear && r.line21FinalAmti > 0 && f.caSourceAmti > 0 {
      RoundRatioNonNeg(f.caSourceAmti * resTmt, r.line21FinalAmti);
    }
  }

  // 7.4 Exemption bounds & exact TY 2025 full-phaseout property
  lemma Lemma_ExemptionBoundsAndFullPhaseout(f: Facts, amti: Dollars, p: Policy)
    ensures 0 <= Clause_SchedP_L22_Exemption(f, amti, p)
    ensures Clause_SchedP_L22_Exemption(f, amti, p) <= Clause_17062_b5_BaseExemption(f.filingStatus, p.exemptionSchedule)
    ensures amti <= Clause_17062_b6_PhaseoutStart(f.filingStatus, p.exemptionSchedule) ==>
      Clause_SchedP_L22_NormalExemption(f.filingStatus, amti, p.exemptionSchedule) == Clause_17062_b5_BaseExemption(f.filingStatus, p.exemptionSchedule)
    ensures p.exemptionSchedule == Indexed2025 && amti >= Clause_SchedP_L22_FullPhaseout(f.filingStatus) ==>
      Clause_SchedP_L22_Exemption(f, amti, p) == 0
    ensures Clause_SchedP_L22_ChildLimitApplies(f) ==>
      Clause_SchedP_L22_Exemption(f, amti, p) <= TY2025_CHILD_MIN_EXEMPTION + Pos(f.childEarnedIncome)
  {
    var base := Clause_17062_b5_BaseExemption(f.filingStatus, p.exemptionSchedule);
    var start := Clause_17062_b6_PhaseoutStart(f.filingStatus, p.exemptionSchedule);
    RoundRatioNonNeg(Pos(amti - start) * 25, 100);
    if p.exemptionSchedule == Indexed2025 && amti >= Clause_SchedP_L22_FullPhaseout(f.filingStatus) {
      var full := Clause_SchedP_L22_FullPhaseout(f.filingStatus);
      assert full - start == 4 * base;
      RoundRatioMonotone((full - start) * 25, (amti - start) * 25, 100);
      assert RoundRatio((full - start) * 25, 100) == base;
      assert Clause_SchedP_L22_NormalExemption(f.filingStatus, amti, p.exemptionSchedule) == 0;
    }
  }

  // 7.5 MFS 25% AMTI addback bounds & zero-exemption guarantee
  lemma Lemma_MfsAddbackBoundsAndZeroExemption(preAddbackAmti: Dollars)
    ensures 0 <= Clause_SchedP_L21_MfsAddback(MFS, preAddbackAmti, Use479188FullPhaseoutThreshold) <= TY2025_EXEMPT_MFS
    ensures Clause_SchedP_L21_MfsAddback(MFS, preAddbackAmti, Use479188FullPhaseoutThreshold) > 0 ==>
      Clause_SchedP_L22_NormalExemption(
        MFS,
        preAddbackAmti + Clause_SchedP_L21_MfsAddback(MFS, preAddbackAmti, Use479188FullPhaseoutThreshold),
        Indexed2025
      ) == 0
  {
    if preAddbackAmti > TY2025_FULL_PHASEOUT_MFS {
      RoundRatioNonNeg((preAddbackAmti - TY2025_FULL_PHASEOUT_MFS) * 25, 100);
      var finalAmti := preAddbackAmti + Clause_SchedP_L21_MfsAddback(MFS, preAddbackAmti, Use479188FullPhaseoutThreshold);
      assert finalAmti >= TY2025_FULL_PHASEOUT_MFS;
      var full := TY2025_FULL_PHASEOUT_MFS;
      var start := TY2025_PHASEOUT_MFS;
      assert full - start == 4 * TY2025_EXEMPT_MFS;
      RoundRatioMonotone((full - start) * 25, (finalAmti - start) * 25, 100);
    }
  }

  // 7.6 Flat 7% TY 2025 TMT non-negativity, rate check, and monotonicity
  lemma Lemma_TmtFlat7PctNonNegAndMonotone(e1: Dollars, e2: Dollars)
    requires e1 <= e2
    ensures Clause_17062_b3A_RateBps(2025) == 700
    ensures 0 <= Clause_17062_b3A_ResidentTmt(e1, 2025)
    ensures Clause_17062_b3A_ResidentTmt(e1, 2025) <= Clause_17062_b3A_ResidentTmt(e2, 2025)
    ensures Clause_17062_b3A_ResidentTmt(e1, 2025) == RoundRatio(Pos(e1) * 7, 100)
  {
    RoundRatioNonNeg(Pos(e1) * 700, 10000);
    RoundRatioMonotone(Pos(e1) * 700, Pos(e2) * 700, 10000);
    assert (2 * (Pos(e1) * 700) + 10000) == 100 * (2 * (Pos(e1) * 7) + 100);
    assert 20000 == 100 * 200;
  }

  // 7.7 R&TC § 17062(d): Private activity bond interest has zero effect on CA AMT
  lemma Lemma_NoPabPreferenceUnder17062d(f: Facts, otherPab: Dollars, p: Policy)
    ensures ExpectedReturn_CA_AMT(f.(pabInterest := otherPab), p) == ExpectedReturn_CA_AMT(f, p)
  {}

  // 7.8 Part III business credit $5M cap, Line 11 identity, and no-solar AMT preservation
  lemma Lemma_PartIII_CapAndIdentity(f: Facts, r: ReturnSnapshot, r3: PartIIISnapshot, p: Policy)
    requires ReturnObeys_CA_AMT(f, r, p)
    requires ReturnObeys_CA_AMT_PartIII(f, r3, p)
    ensures r3.partIII_SecABusinessUsed + r3.partIII_SecBBusinessUsed <= BUSINESS_CREDIT_CAP_2025
    ensures r3.partIII_Line11SecBStart == Pos(f.form540Line35) - (r3.partIII_SecABusinessUsed + r3.partIII_SecANonBusinessUsed)
    ensures f.solar180CarryoverFromB2 <= 0 && f.commSolar181CarryoverFromB2 <= 0 ==>
      r3.partIII_Line25AdjustedAmt == r.line26CaAmtBeforeCredits
  {}

  // 7.9 Conflict divergence & boundary lemmas (CONFLICTS.md)
  lemma Lemma_ExemptionRule_Diverges_2025_vs_1998()
    ensures Clause_SchedP_L22_NormalExemption(Single, 200000, Indexed2025) == 92749
    ensures Clause_SchedP_L22_NormalExemption(Single, 200000, Unindexed1998StatuteBase) == 33206
    ensures Clause_SchedP_L22_NormalExemption(Single, 200000, Indexed2025) !=
            Clause_SchedP_L22_NormalExemption(Single, 200000, Unindexed1998StatuteBase)
  {}

  lemma Lemma_Line17LossRule_Diverges_AtLoss(f: Facts)
    requires f.ownsTradeOrBusiness
    requires f.aggregateGrossReceipts < QUALIFIED_TAXPAYER_GROSS_RECEIPTS_LIMIT
    requires f.tradeOrBusinessIncome == -20000
    ensures Clause_17062_b4_AmtiExclusion(f, ExcludePositiveOnly) == 0
    ensures Clause_17062_b4_AmtiExclusion(f, ExcludeSignedIncomeAndLoss) == -20000
    ensures Clause_17062_b4_AmtiExclusion(f, ExcludePositiveOnly) !=
            Clause_17062_b4_AmtiExclusion(f, ExcludeSignedIncomeAndLoss)
  {}

  lemma Lemma_Line17LossRule_Agrees_OutsideLossZone(f: Facts)
    requires !Clause_17062_b4A_IsQualifiedTaxpayer(f) || f.tradeOrBusinessIncome >= 0
    ensures Clause_17062_b4_AmtiExclusion(f, ExcludePositiveOnly) ==
            Clause_17062_b4_AmtiExclusion(f, ExcludeSignedIncomeAndLoss)
  {}

  lemma Lemma_MfsThresholdRule_Diverges_At500k()
    ensures Clause_SchedP_L21_MfsAddback(MFS, 500000, Use479188FullPhaseoutThreshold) == 5203
    ensures Clause_SchedP_L21_MfsAddback(MFS, 500000, Use61830MaxExemptionLiteralLabel) == 61830
    ensures Clause_SchedP_L21_MfsAddback(MFS, 500000, Use479188FullPhaseoutThreshold) !=
            Clause_SchedP_L21_MfsAddback(MFS, 500000, Use61830MaxExemptionLiteralLabel)
  {}

  lemma Lemma_MfsThresholdRule_Agrees_AtExtremes(status: FilingStatus, preAddbackAmti: Dollars)
    requires status != MFS || preAddbackAmti <= TY2025_EXEMPT_MFS || preAddbackAmti >= 726508
    ensures Clause_SchedP_L21_MfsAddback(status, preAddbackAmti, Use479188FullPhaseoutThreshold) ==
            Clause_SchedP_L21_MfsAddback(status, preAddbackAmti, Use61830MaxExemptionLiteralLabel)
  {
    if status == MFS && preAddbackAmti >= 726508 {
      RoundRatioMonotone((726508 - TY2025_FULL_PHASEOUT_MFS) * 25, (preAddbackAmti - TY2025_FULL_PHASEOUT_MFS) * 25, 100);
      RoundRatioMonotone((726508 - TY2025_FULL_PHASEOUT_MFS) * 25, (preAddbackAmti - TY2025_EXEMPT_MFS) * 25, 100);
    }
  }
}
