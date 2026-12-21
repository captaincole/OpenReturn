/*
 * Blind Formalization: IRC § 63(c), (f) — Standard Deduction (Tax Year 2025)
 *
 * Strictly derived from:
 *   packets/IRC_063_StandardDeduction.md
 *   shared/TaxCore.dfy
 *
 * Includes Tax Year 2025 OBBBA basic standard deduction amounts from
 * § 63(c)(7)(A) and 2025 inflation-adjusted dependent / age-or-blind amounts
 * from the 2025 Form 1040 Instructions excerpted in Part 2 of the packet.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_063_StandardDeduction {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Tax Year 2025 Statutory Constants
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s63::c-7 (A)(ii) & irs-1040-inst-2025::sec::health-coverage-reporting::b02
  const BASIC_SD_SINGLE_OR_MFS_2025: Dollars := 15750

  // usc-26-2025::sec::s63::c-7 (A)(i) & irs-1040-inst-2025::sec::health-coverage-reporting::b02
  const BASIC_SD_HOH_2025: Dollars := 23625

  // usc-26-2025::sec::s63::c-2 (A) — 200% of subparagraph (C) amount
  const BASIC_SD_MFJ_OR_QSS_2025: Dollars := 2 * BASIC_SD_SINGLE_OR_MFS_2025  // 31500

  // usc-26-2025::sec::s63::c-5 (inflation-adjusted per irs-1040-inst-2025::sec::line-16::b03)
  const DEPENDENT_FLOOR_2025: Dollars := 1350
  const DEPENDENT_EARNED_ADDON_2025: Dollars := 450

  // usc-26-2025::sec::s63::f-1, f-2, f-3 (inflation-adjusted per irs-1040-inst-2025::sec::line-16::b03)
  const ADDITIONAL_SD_MARRIED_OR_QSS_2025: Dollars := 1600
  const ADDITIONAL_SD_UNMARRIED_2025: Dollars := 2000

  // ---------------------------------------------------------------------------
  // Input Facts & Return Snapshot
  // ---------------------------------------------------------------------------

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    // § 63(c)(5) & Form 1040 line 12a
    claimableAsDependent: bool,
    spouseClaimableAsDependent: bool,
    earnedIncome: Dollars,
    // § 63(c)(6) & Form 1040 lines 12b, 12c
    spouseItemizesOnSeparateReturn: bool,
    isNonresidentOrDualStatusAlien: bool,
    hasNonresidentException: bool,
    isShortTaxYearChangeOfPeriod: bool,
    isEstateTrustOrPartnership: bool,
    // § 63(f) & Form 1040 line 12d
    taxpayerAge65OrOlder: bool,
    taxpayerBlind: bool,
    spouseAge65OrOlder: bool,
    spouseBlind: bool,
    spouseEligibleForExemption: bool
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    basicStandardDeduction: Dollars,
    additionalStandardDeduction: Dollars,
    isDisqualified: bool,
    standardDeduction: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Functions & Predicates
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s63::c-6 (A)
  predicate Clause_63_c6A_MfsSpouseItemizes(f: Facts) {
    f.filingStatus == MFS && f.spouseItemizesOnSeparateReturn
  }

  // usc-26-2025::sec::s63::c-6 (B) & irs-1040-inst-2025::sec::line-12c-2::b01
  predicate Clause_63_c6B_NonresidentAlien(f: Facts) {
    f.isNonresidentOrDualStatusAlien && !f.hasNonresidentException
  }

  // usc-26-2025::sec::s63::c-6 (C)
  predicate Clause_63_c6C_ShortTaxYear(f: Facts) {
    f.isShortTaxYearChangeOfPeriod
  }

  // usc-26-2025::sec::s63::c-6 (D)
  predicate Clause_63_c6D_IneligibleEntity(f: Facts) {
    f.isEstateTrustOrPartnership
  }

  // usc-26-2025::sec::s63::c-6
  predicate Clause_63_c6_IsDisqualified(f: Facts) {
    Clause_63_c6A_MfsSpouseItemizes(f) ||
    Clause_63_c6B_NonresidentAlien(f) ||
    Clause_63_c6C_ShortTaxYear(f) ||
    Clause_63_c6D_IneligibleEntity(f)
  }

  // usc-26-2025::sec::s63::c-2 & usc-26-2025::sec::s63::c-7 (A)
  function Clause_63_c2_FullBasicStandardDeduction(fs: FilingStatus): Dollars {
    match fs
    case Single => BASIC_SD_SINGLE_OR_MFS_2025
    case MFS    => BASIC_SD_SINGLE_OR_MFS_2025
    case HOH    => BASIC_SD_HOH_2025
    case MFJ    => BASIC_SD_MFJ_OR_QSS_2025
    case QSS    => BASIC_SD_MFJ_OR_QSS_2025
  }

  // usc-26-2025::sec::s63::c-5 & irs-1040-inst-2025::sec::line-16::b03
  predicate Clause_63_c5_IsDependentLimited(f: Facts) {
    f.claimableAsDependent || (f.filingStatus == MFJ && f.spouseClaimableAsDependent)
  }

  // usc-26-2025::sec::s63::c-5 (A) & (B) — Greater of $1,350 or (earned income + $450)
  function Clause_63_c5_DependentCap(earnedIncome: Dollars): Dollars {
    Max(DEPENDENT_FLOOR_2025, earnedIncome + DEPENDENT_EARNED_ADDON_2025)
  }

  // usc-26-2025::sec::s63::c-5 — Capped at full basic standard deduction
  function Clause_63_c5_DependentBasicStandardDeduction(f: Facts): Dollars {
    Min(
      Clause_63_c2_FullBasicStandardDeduction(f.filingStatus),
      Clause_63_c5_DependentCap(f.earnedIncome)
    )
  }

  // usc-26-2025::sec::s63::c-2, c-5, c-6, c-7
  function Clause_63_c_BasicStandardDeduction(f: Facts): Dollars {
    if Clause_63_c6_IsDisqualified(f) then
      0
    else if Clause_63_c5_IsDependentLimited(f) then
      Clause_63_c5_DependentBasicStandardDeduction(f)
    else
      Clause_63_c2_FullBasicStandardDeduction(f.filingStatus)
  }

  // usc-26-2025::sec::s63::f-3 — Higher amount for unmarried non-surviving spouse
  function Clause_63_f3_UnitAmount(fs: FilingStatus): Dollars {
    match fs
    case Single => ADDITIONAL_SD_UNMARRIED_2025
    case HOH    => ADDITIONAL_SD_UNMARRIED_2025
    case MFJ    => ADDITIONAL_SD_MARRIED_OR_QSS_2025
    case MFS    => ADDITIONAL_SD_MARRIED_OR_QSS_2025
    case QSS    => ADDITIONAL_SD_MARRIED_OR_QSS_2025
  }

  // usc-26-2025::sec::s63::f-1 (A)
  function Clause_63_f1A_TaxpayerAgedCount(f: Facts): int {
    if f.taxpayerAge65OrOlder then 1 else 0
  }

  // usc-26-2025::sec::s63::f-1 (B)
  function Clause_63_f1B_SpouseAgedCount(f: Facts): int {
    if f.spouseAge65OrOlder && (f.filingStatus == MFJ || (f.filingStatus == MFS && f.spouseEligibleForExemption))
    then 1 else 0
  }

  // usc-26-2025::sec::s63::f-2 (A)
  function Clause_63_f2A_TaxpayerBlindCount(f: Facts): int {
    if f.taxpayerBlind then 1 else 0
  }

  // usc-26-2025::sec::s63::f-2 (B)
  function Clause_63_f2B_SpouseBlindCount(f: Facts): int {
    if f.spouseBlind && (f.filingStatus == MFJ || (f.filingStatus == MFS && f.spouseEligibleForExemption))
    then 1 else 0
  }

  // usc-26-2025::sec::s63::f-1 & f-2 — Total qualifying age/blind boxes (0..4)
  function Clause_63_f_BoxCount(f: Facts): int {
    Clause_63_f1A_TaxpayerAgedCount(f) +
    Clause_63_f1B_SpouseAgedCount(f) +
    Clause_63_f2A_TaxpayerBlindCount(f) +
    Clause_63_f2B_SpouseBlindCount(f)
  }

  // usc-26-2025::sec::s63::c-3, c-6, f-1, f-2, f-3
  // Disqualified filers receive $0 even if aged or blind (irs-1040-inst-2025::sec::exception-1-dependent-line-12a-if::b01)
  function Clause_63_c3_AdditionalStandardDeduction(f: Facts): Dollars {
    if Clause_63_c6_IsDisqualified(f) then
      0
    else
      Clause_63_f_BoxCount(f) * Clause_63_f3_UnitAmount(f.filingStatus)
  }

  // usc-26-2025::sec::s63::c-1 — Sum of basic and additional standard deduction
  function Clause_63_c1_StandardDeduction(f: Facts): Dollars {
    if Clause_63_c6_IsDisqualified(f) then
      0
    else
      Clause_63_c_BasicStandardDeduction(f) + Clause_63_c3_AdditionalStandardDeduction(f)
  }

  // ---------------------------------------------------------------------------
  // Declarative Return Conformance & Runtime Checker
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_063(f: Facts, r: ReturnSnapshot) {
    r.isDisqualified == Clause_63_c6_IsDisqualified(f) &&
    r.basicStandardDeduction == Clause_63_c_BasicStandardDeduction(f) &&
    r.additionalStandardDeduction == Clause_63_c3_AdditionalStandardDeduction(f) &&
    r.standardDeduction == Clause_63_c1_StandardDeduction(f)
  }

  function Check_IRC_063(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_063(f, r)| == 0 ==> ReturnObeys_IRC_063(f, r)
  {
    var expDisq := Clause_63_c6_IsDisqualified(f);
    var expBasic := Clause_63_c_BasicStandardDeduction(f);
    var expAdd := Clause_63_c3_AdditionalStandardDeduction(f);
    var expTotal := Clause_63_c1_StandardDeduction(f);

    var v1 := if r.isDisqualified == expDisq then []
              else [ClauseViolation("IRC 63", "63(c)(6)", "disqualification flag mismatch",
                                    if expDisq then 1 else 0,
                                    if r.isDisqualified then 1 else 0)];
    var v2 := if r.basicStandardDeduction == expBasic then []
              else [ClauseViolation("IRC 63", "63(c)(2)/(5)/(7)", "basic standard deduction mismatch",
                                    expBasic, r.basicStandardDeduction)];
    var v3 := if r.additionalStandardDeduction == expAdd then []
              else [ClauseViolation("IRC 63", "63(c)(3)/(f)", "additional age/blind standard deduction mismatch",
                                    expAdd, r.additionalStandardDeduction)];
    var v4 := if r.standardDeduction == expTotal then []
              else [ClauseViolation("IRC 63", "63(c)(1)", "total standard deduction mismatch",
                                    expTotal, r.standardDeduction)];
    v1 + v2 + v3 + v4
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Statutory Theorems
  // ---------------------------------------------------------------------------

  // Lemma 1: MFS with an itemizing spouse always receives a $0 standard deduction,
  // regardless of age, blindness, earned income, or dependent status.
  lemma MfsSpouseItemizesAlwaysZero(f: Facts)
    requires f.filingStatus == MFS && f.spouseItemizesOnSeparateReturn
    ensures Clause_63_c6_IsDisqualified(f)
    ensures Clause_63_c_BasicStandardDeduction(f) == 0
    ensures Clause_63_c3_AdditionalStandardDeduction(f) == 0
    ensures Clause_63_c1_StandardDeduction(f) == 0
  {}

  // Lemma 2: A dependent's basic standard deduction never exceeds the
  // non-dependent basic standard deduction for the same filing status, and is
  // at least $1,350 (when not disqualified).
  lemma DependentBasicBounded(f: Facts)
    requires !Clause_63_c6_IsDisqualified(f)
    requires Clause_63_c5_IsDependentLimited(f)
    ensures DEPENDENT_FLOOR_2025 <= Clause_63_c_BasicStandardDeduction(f)
    ensures Clause_63_c_BasicStandardDeduction(f) <= Clause_63_c2_FullBasicStandardDeduction(f.filingStatus)
  {}

  // Lemma 3: The standard deduction and both components are always non-negative.
  lemma StandardDeductionNonNeg(f: Facts)
    ensures Clause_63_c_BasicStandardDeduction(f) >= 0
    ensures Clause_63_c3_AdditionalStandardDeduction(f) >= 0
    ensures Clause_63_c1_StandardDeduction(f) >= 0
    ensures 0 <= Clause_63_f_BoxCount(f) <= 4
  {}

  // Lemma 4: Uniqueness — any two return snapshots satisfying ReturnObeys_IRC_063
  // for the same facts must be completely identical (no loophole).
  lemma ReturnObeysUnique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_063(f, r1)
    requires ReturnObeys_IRC_063(f, r2)
    ensures r1 == r2
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_63_c6A_MfsSpouseItemizes", [IrsSourceIds.USC_s63__c_6]),
      ClauseCitation("Clause_63_c6B_NonresidentAlien", [IrsSourceIds.USC_s63__c_6, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_12c_2__b01]),
      ClauseCitation("Clause_63_c6C_ShortTaxYear", [IrsSourceIds.USC_s63__c_6]),
      ClauseCitation("Clause_63_c6D_IneligibleEntity", [IrsSourceIds.USC_s63__c_6]),
      ClauseCitation("Clause_63_c6_IsDisqualified", [IrsSourceIds.USC_s63__c_6]),
      ClauseCitation("Clause_63_c2_FullBasicStandardDeduction", [IrsSourceIds.USC_s63__c_2, IrsSourceIds.USC_s63__c_7, IrsSourceIds.CORPUS_irs_1040_inst_2025__health_coverage_reporting__b02]),
      ClauseCitation("Clause_63_c5_IsDependentLimited", [IrsSourceIds.USC_s63__c_5, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03]),
      ClauseCitation("Clause_63_c5_DependentCap", [IrsSourceIds.USC_s63__c_5, IrsSourceIds.USC_s63__c_4, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03]),
      ClauseCitation("Clause_63_c5_DependentBasicStandardDeduction", [IrsSourceIds.USC_s63__c_5]),
      ClauseCitation("Clause_63_c_BasicStandardDeduction", [IrsSourceIds.USC_s63__c, IrsSourceIds.USC_s63__c_2, IrsSourceIds.USC_s63__c_5, IrsSourceIds.USC_s63__c_6, IrsSourceIds.USC_s63__c_7]),
      ClauseCitation("Clause_63_f3_UnitAmount", [IrsSourceIds.USC_s63__f_3, IrsSourceIds.USC_s63__c_4, IrsSourceIds.CORPUS_irs_1040_inst_2025__line_16__b03]),
      ClauseCitation("Clause_63_f1A_TaxpayerAgedCount", [IrsSourceIds.USC_s63__f_1]),
      ClauseCitation("Clause_63_f1B_SpouseAgedCount", [IrsSourceIds.USC_s63__f_1]),
      ClauseCitation("Clause_63_f2A_TaxpayerBlindCount", [IrsSourceIds.USC_s63__f_2]),
      ClauseCitation("Clause_63_f2B_SpouseBlindCount", [IrsSourceIds.USC_s63__f_2]),
      ClauseCitation("Clause_63_f_BoxCount", [IrsSourceIds.USC_s63__f_1, IrsSourceIds.USC_s63__f_2]),
      ClauseCitation("Clause_63_c3_AdditionalStandardDeduction", [IrsSourceIds.USC_s63__c_3, IrsSourceIds.USC_s63__c_6, IrsSourceIds.USC_s63__f_1, IrsSourceIds.USC_s63__f_2, IrsSourceIds.USC_s63__f_3, IrsSourceIds.CORPUS_irs_1040_inst_2025__exception_1_dependent_line_12a_if__b01]),
      ClauseCitation("Clause_63_c1_StandardDeduction", [IrsSourceIds.USC_s63__c_1])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_063_StandardDeduction",
      [IrsSourceIds.SEC_USC_s63],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s63__a, "General taxable income definition for itemizing taxpayers is modeled at the Form 1040 aggregation layer."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__b, "Taxable income formula for non-itemizers (AGI minus standard deduction and QBI) is modeled at the Form 1040 layer."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__d, "Definition of itemized deductions belongs to Schedule A modules (IRC §§ 163, 164, 170, 213)."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__e_1, "Affirmative election to itemize deductions is modeled by the itemize-vs-standard comparison layer."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__e_2, "Time and manner of electing to itemize on a return is a procedural filing rule outside arithmetic verification."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__e_3, "Change of itemizing election after filing (amended return / spousal consent) is procedural and outside single-return checking."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__f_4, "Medical visual-acuity definition of blindness (20/200 / 20-degree field) is an upstream medical fact supplied via boolean flags."),
        OutOfScopeBlock(IrsSourceIds.USC_s63__g, "Cross-reference to IRC § 7703 for marital status determination is supplied upstream via FilingStatus.")
      ]
    )
  }
}
