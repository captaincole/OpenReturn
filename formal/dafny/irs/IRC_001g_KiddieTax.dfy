/*
 * IRC § 1(g) — Certain Unearned Income of Children Taxed as if Parent's Income
 * (Kiddie Tax — Form 8615 & Parents' Election — Form 8814, Tax Year 2025)
 *
 * Strictly blind, clause-atomic Dafny 4.11 statute-up return checker.
 * Source packet: formal/dafny/packets/IRC_001g_KiddieTax.md
 *
 * Arithmetic: unbounded mathematical integers (`Dollars = int`), exact integer
 * division/rounding via TaxCore.RoundRatio. Zero floating-point (`real`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_001g_KiddieTax {
  import opened TaxCore
  import IrsSourceIds

  // ===========================================================================
  // TY 2025 Statutory & Form Constants
  // ===========================================================================

  // § 63(c)(5)(A) basic dependent standard deduction for TY 2025
  // Source: irs-8615-inst-2025::sec::line-2::b01 ($1,350 base; $2,700 = 2 * $1,350)
  //         irs-8615-face-2025::sec::face-part-i::b01 ($2,700)
  // Note: usc-26-2025::sec::s1::g-4-A cross-references § 63(c)(5)(A), which is
  //       not reproduced verbatim in the blind packet; TY 2025 value comes from
  //       the official 2025 Form 8615 face and instructions.
  const BASE_DEPENDENT_STD_DED_2025: Dollars := 1350

  // Twice the § 63(c)(5)(A) amount (§ 1(g)(4)(A)(ii), § 1(g)(7)(B)(i))
  // Source: irs-8615-face-2025::sec::face-part-i::b01
  const KIDDIE_TAX_THRESHOLD_2025: Dollars := 2 * BASE_DEPENDENT_STD_DED_2025 // $2,700

  // Ten times the § 63(c)(5)(A) amount (§ 1(g)(7)(A)(ii))
  // Source: usc-26-2025::sec::s1::g-7-A (10 * $1,350 = $13,500)
  const FORM_8814_UPPER_LIMIT_2025: Dollars := 10 * BASE_DEPENDENT_STD_DED_2025 // $13,500

  // Maximum 10% tax on the [$1,350, $2,700] slice (§ 1(g)(7)(B)(ii)(II))
  const FORM_8814_MAX_SLICE_TAX_2025: Dollars := 135

  // Form 8814 rate on the [$1,350, $2,700] slice (10%)
  // Source: usc-26-2025::sec::s1::g-7-B
  const FORM_8814_SLICE_RATE_PCT: int := 10

  // ===========================================================================
  // In-Code Rule Conflicts & Ambiguities (per CONFLICTS.md)
  // ===========================================================================

  // Conflict 1: Form 8615 Line 12b pro-rata share ratio precision
  // - ExactRatio: exact rational `line11 * line5 / line12a` (§ 1(g)(3)(B))
  // - RoundedThreeDecimals: decimal factor rounded to 3 places (`irs-8615-face-2025::sec::face-part-ii::b02`)
  // Note: the form face says "rounded to at least three places", so exact ratio
  //       satisfies both the statute and the instruction text.
  datatype RatioRule =
    | ExactRatio
    | RoundedThreeDecimals

  const ACTIVE_RATIO_RULE: RuleChoice<RatioRule> := RuleChoice(
    id := "1g-LINE12B-RATIO",
    chosen := ExactRatio,
    rejected := RoundedThreeDecimals,
    chosenSource := IrsSourceIds.USC_s1__g_3,
    rejectedSource := IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b02,
    reason := "§ 1(g)(3)(B) mandates the exact pro-rata ratio of the child's net unearned income to aggregate net unearned income of all affected children; Form 8615 line 12b requires 'at least three places', so exact integer ratio satisfies both."
  )

  // Conflict 2: Negative parent taxable income on Form 8615 Line 6
  // - FloorAtZero: enter 0 if parent taxable income <= 0 (`irs-8615-inst-2025::sec::line-6::b01`)
  // - AllowNegative: literally add child NUI to parent's negative TI (`usc-26-2025::sec::s1::g-3`)
  datatype ParentTiFloorRule =
    | FloorParentTiAtZero
    | AllowNegativeParentTi

  const ACTIVE_PARENT_TI_FLOOR_RULE: RuleChoice<ParentTiFloorRule> := RuleChoice(
    id := "1g-LINE6-PARENT-TI-FLOOR",
    chosen := FloorParentTiAtZero,
    rejected := AllowNegativeParentTi,
    chosenSource := IrsSourceIds.CORPUS_irs_8615_inst_2025__line_6__b01,
    rejectedSource := IrsSourceIds.USC_s1__g_3,
    reason := "Form 8615 face line 6 and instructions explicitly direct 'If zero or less, enter -0-', preventing negative parent taxable income from sheltering a child's net unearned income. Both readings agree identically whenever parent taxable income >= 0."
  )

  // Conflict 3: Capital gain distributions (CGDs) eligibility for Form 8814
  // - Literal § 1(g)(7)(A)(i) covers only "interest and dividends (including Alaska Permanent Fund dividends)".
  // - Form 8814 practice permits capital gain distributions under § 1(g)(7)(C) regulatory authority.
  datatype Form8814CgdRule =
    | AllowCgd
    | InterestAndDividendsOnly

  const ACTIVE_FORM_8814_CGD_RULE: RuleChoice<Form8814CgdRule> := RuleChoice(
    id := "1g-8814-CGD-ELIGIBILITY",
    chosen := AllowCgd,
    rejected := InterestAndDividendsOnly,
    chosenSource := IrsSourceIds.USC_s1__g_7_C,
    rejectedSource := IrsSourceIds.USC_s1__g_7_A,
    reason := "Under § 1(g)(7)(C) regulatory authority, IRS Form 8814 allows capital gain distributions reported on Form 1099-DIV alongside interest and dividends, though literal § 1(g)(7)(A)(i) mentions only interest and dividends (including Alaska Permanent Fund dividends). Flagged for CPA review when a child has CGDs."
  )

  function ConflictRecord_Line12bRatio(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_RATIO_RULE.id,
      moduleName := "IRC_001g_KiddieTax",
      kind := "choice",
      chosenLabel := "ExactRatio (RoundRatio(line11 * line5, line12a))",
      rejectedLabel := "RoundedThreeDecimals (line 12b rounded to 3 places)",
      chosenSource := ACTIVE_RATIO_RULE.chosenSource,
      rejectedSource := ACTIVE_RATIO_RULE.rejectedSource,
      whenScope := "Multi-child Form 8615 returns where line 5 / line 12a does not terminate at 3 decimal places",
      reason := ACTIVE_RATIO_RULE.reason
    )
  }

  function ConflictRecord_Line6ParentTiFloor(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_PARENT_TI_FLOOR_RULE.id,
      moduleName := "IRC_001g_KiddieTax",
      kind := "partial_override",
      chosenLabel := "FloorParentTiAtZero (Pos(parentTaxableIncome))",
      rejectedLabel := "AllowNegativeParentTi (raw parentTaxableIncome)",
      chosenSource := ACTIVE_PARENT_TI_FLOOR_RULE.chosenSource,
      rejectedSource := ACTIVE_PARENT_TI_FLOOR_RULE.rejectedSource,
      whenScope := "Form 8615 returns where parent taxable income (Form 1040 line 15) is strictly negative",
      reason := ACTIVE_PARENT_TI_FLOOR_RULE.reason
    )
  }

  function ConflictRecord_Form8814Cgd(): RuleConflictRecord {
    RuleConflictRecord(
      id := ACTIVE_FORM_8814_CGD_RULE.id,
      moduleName := "IRC_001g_KiddieTax",
      kind := "choice",
      chosenLabel := "AllowCgd (interest, dividends, Alaska PFD, and capital gain distributions)",
      rejectedLabel := "InterestAndDividendsOnly (literal § 1(g)(7)(A)(i))",
      chosenSource := ACTIVE_FORM_8814_CGD_RULE.chosenSource,
      rejectedSource := ACTIVE_FORM_8814_CGD_RULE.rejectedSource,
      whenScope := "Form 8814 elections where child has capital gain distributions (Form 1099-DIV box 2a)",
      reason := ACTIVE_FORM_8814_CGD_RULE.reason
    )
  }

  function AllConflictRecords(): seq<RuleConflictRecord> {
    [
      ConflictRecord_Line12bRatio(),
      ConflictRecord_Line6ParentTiFloor(),
      ConflictRecord_Form8814Cgd()
    ]
  }

  // ===========================================================================
  // Data Types: Policy, Facts, ReturnSnapshot
  // ===========================================================================

  datatype Policy = Policy(
    baseDependentStdDed: Dollars,
    ratioRule: RatioRule,
    parentTiFloorRule: ParentTiFloorRule,
    form8814CgdRule: Form8814CgdRule
  )

  const DEFAULT_POLICY: Policy := Policy(
    baseDependentStdDed := BASE_DEPENDENT_STD_DED_2025,
    ratioRule := ACTIVE_RATIO_RULE.chosen,
    parentTiFloorRule := ACTIVE_PARENT_TI_FLOOR_RULE.chosen,
    form8814CgdRule := ACTIVE_FORM_8814_CGD_RULE.chosen
  )

  // Parent selection status under § 1(g)(5)
  datatype ParentMaritalContext =
    | ParentsMarriedJoint
    | ParentsMarriedSeparate
    | ParentsNotMarried

  datatype Facts = Facts(
    // --- Child demographics & § 1(g)(2) applicability ---
    childAgeEndOfYear: int,               // Age attained before close of tax year (or at end of 2025)
    isFullTimeStudent: bool,              // § 152(c)(3) student status (ages 19-23)
    childEarnedIncome: Dollars,           // § 911(d)(2) earned income (excl. QDT; added below)
    qdtDistributions: Dollars,            // § 1(g)(4)(C) qualified disability trust distributions
    childTotalSupport: Dollars,           // § 152(c)(1)(D) support amount (after § 152(f)(5))
    eitherParentAliveAtClose: bool,       // § 1(g)(2)(B)
    childFilesJointReturn: bool,          // § 1(g)(2)(C)
    childRequiredToFileReturn: bool,      // Form 8615 Who Must File item 2 / § 6012

    // --- Parent determination § 1(g)(5) & TIN § 1(g)(6) ---
    parentMaritalContext: ParentMaritalContext,
    selectedParentIsCustodial: bool,      // Required if ParentsNotMarried (§ 1(g)(5)(A))
    selectedParentHasGreaterTi: bool,     // Required if ParentsMarriedSeparate (§ 1(g)(5)(B))
    parentTinProvided: bool,              // § 1(g)(6)

    // --- Child income & deduction facts (§ 1(g)(4), Form 8615 lines 1-4) ---
    childTotalIncomeLine9: Dollars,       // Form 1040 line 9 (total income)
    childEarlyWithdrawalPenalty: Dollars, // Schedule 1 line 18 (reduces unearned income)
    childAlternateLossAddback: Dollars,   // Alternate worksheet line B (Form 2555 / SE loss / NOL addback)
    childUsesAlternateWorksheet: bool,    // Form 2555, SE net loss, or NOL deduction
    childItemizesDeductions: bool,        // Schedule A filed
    childItemizedDirectlyConnected: Dollars, // Schedule A deductions directly connected to unearned income
    childTaxableIncome: Dollars,          // Form 1040 line 15 (or FEITW line 3 if Form 2555)

    // --- Parent & sibling NUI facts (§ 1(g)(3), Form 8615 lines 6-10) ---
    parentTaxableIncome: Dollars,         // Parent Form 1040 line 15 (or FEITW line 3)
    otherChildrenNui: seq<Dollars>,       // Line 5 amounts of all other children using this parent

    // --- Upstream § 1 tax witnesses (outside § 1(g); verified by § 1 module) ---
    parentTaxWithChildren: Dollars,       // Form 8615 line 9 (tax on line 8 at parent's status)
    parentRegularTax: Dollars,            // Form 8615 line 10 (parent § 1 tax excl. AMT/4972/8814/ed recapture)
    childTaxOnLine14: Dollars,            // Form 8615 line 15 (tax on (line 4 - line 5) at child's status)
    childRegularTaxOnTotal: Dollars,      // Form 8615 line 17 (standalone tax on line 4 at child's status)

    // --- Form 8814 (§ 1(g)(7)) parents' election facts ---
    parentElectsForm8814: bool,           // § 1(g)(7)(A)(iv)
    childGrossIncome: Dollars,            // Child's total gross income for § 1(g)(7)(A)(ii)
    hasOnlyInterestAndDividends: bool,    // Incl. Alaska Permanent Fund dividends (§ 1(g)(7)(A)(i))
    hasCapitalGainDistributions: bool,    // Form 1099-DIV box 2a CGDs (see ACTIVE_FORM_8814_CGD_RULE)
    hasOtherIncomeTypes: bool,            // Any income other than interest, dividends, Alaska PFD, or CGDs
    hasEstimatedTaxPayments: bool,        // Estimated tax payments in child's name & TIN (§ 1(g)(7)(A)(iii))
    hasBackupWithholding3406: bool,       // Backup withholding under § 3406 (§ 1(g)(7)(A)(iii))
    childPrivateActivityBondInterest: Dollars // § 57(a)(5) tax preference interest (§ 1(g)(7)(B)(iii))
  )

  predicate ValidPolicy(p: Policy) {
    p.baseDependentStdDed > 0
  }

  predicate ValidFacts(f: Facts) {
    f.childAgeEndOfYear >= 0 &&
    f.childEarnedIncome >= 0 &&
    f.qdtDistributions >= 0 &&
    f.childTotalSupport >= 0 &&
    f.childEarlyWithdrawalPenalty >= 0 &&
    f.childAlternateLossAddback >= 0 &&
    f.childItemizedDirectlyConnected >= 0 &&
    AllNonNeg(f.otherChildrenNui) &&
    f.parentTaxWithChildren >= 0 &&
    f.parentRegularTax >= 0 &&
    f.childTaxOnLine14 >= 0 &&
    f.childRegularTaxOnTotal >= 0 &&
    f.childGrossIncome >= 0 &&
    f.childPrivateActivityBondInterest >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Applicability & elections
    kiddieTaxApplies: bool,
    form8615Required: bool,
    form8814Eligible: bool,
    form8814Applied: bool,
    childReturnNotRequired8814: bool,

    // Form 8615 Part I — Child's Net Unearned Income (lines 1-5)
    f8615Line1UnearnedIncome: Dollars,
    f8615Line2Deduction: Dollars,
    f8615Line3ExcessOverDeduction: Dollars,
    f8615Line4TaxableIncome: Dollars,
    f8615Line5NetUnearnedIncome: Dollars, // NOTE: § 1(g)(4) NUI (official Form 8615 line 5)

    // Form 8615 Part II — Tentative Tax at Parent's Rate (lines 6-13)
    f8615Line6ParentTaxableIncome: Dollars,
    f8615Line7OtherChildrenNui: Dollars,
    f8615Line8CombinedTaxableIncome: Dollars,
    f8615Line9TaxOnCombined: Dollars,
    f8615Line10ParentRegularTax: Dollars,
    f8615Line11AllocableParentalTax: Dollars,
    f8615Line12aTotalChildrenNui: Dollars,
    f8615Line13ChildShareOfParentalTax: Dollars, // Pro-rata share (§ 1(g)(3)(B))

    // Form 8615 Part III — Child's Tax (lines 14-18)
    f8615Line14TaxableAtChildRate: Dollars,
    f8615Line15TaxAtChildRate: Dollars,
    f8615Line16TentativeKiddieTax: Dollars,
    f8615Line17ChildRegularTax: Dollars,
    f8615Line18FinalTax: Dollars,

    // Form 8814 (§ 1(g)(7)) outputs
    f8814ParentGrossIncomeInclusion: Dollars,
    f8814Additional10PctTax: Dollars,
    f8814PrefInterestShiftedToParent: Dollars
  )

  // ===========================================================================
  // Clause-Atomic Statutory Rules — Applicability (§ 1(g)(2), (4)(C), (5), (6))
  // ===========================================================================

  // usc-26-2025::sec::s1::g-4-C
  // Qualified disability trust distributions under §§ 652 and 662 are treated
  // as earned income for all purposes of § 1(g).
  function Clause_1g4C_EffectiveEarnedIncome(f: Facts): Dollars {
    f.childEarnedIncome + f.qdtDistributions
  }

  // usc-26-2025::sec::s1::g-2 — clause (A)(i)
  predicate Clause_1g2Ai_UnderAge18(f: Facts) {
    f.childAgeEndOfYear < 18
  }

  // usc-26-2025::sec::s1::g-2 — clause (A)(ii)(I)
  // irs-8615-inst-2025::sec::who-must-file::b01 (items 3b, 3c)
  // Cross-reference to § 152(c)(3) (age 18, or full-time student age 19-23).
  predicate Clause_1g2AiiI_Age18OrStudentUnder24(f: Facts) {
    f.childAgeEndOfYear == 18 ||
    (f.isFullTimeStudent && f.childAgeEndOfYear >= 19 && f.childAgeEndOfYear < 24)
  }

  // usc-26-2025::sec::s1::g-2 — clause (A)(ii)(II)
  // Earned income (incl. QDT per § 1(g)(4)(C)) does not exceed 1/2 of support.
  // Exact integer inequality: 2 * earned <= support (zero floating-point).
  predicate Clause_1g2AiiII_EarnedNotOverHalfSupport(f: Facts) {
    2 * Clause_1g4C_EffectiveEarnedIncome(f) <= f.childTotalSupport
  }

  // usc-26-2025::sec::s1::g-2 — subparagraph (A)
  predicate Clause_1g2A_AgeAndSupportTest(f: Facts) {
    Clause_1g2Ai_UnderAge18(f) ||
    (Clause_1g2AiiI_Age18OrStudentUnder24(f) && Clause_1g2AiiII_EarnedNotOverHalfSupport(f))
  }

  // usc-26-2025::sec::s1::g-2 — subparagraph (B)
  predicate Clause_1g2B_ParentAlive(f: Facts) {
    f.eitherParentAliveAtClose
  }

  // usc-26-2025::sec::s1::g-2 — subparagraph (C)
  predicate Clause_1g2C_NotJointReturn(f: Facts) {
    !f.childFilesJointReturn
  }

  // usc-26-2025::sec::s1::g-2 — overall § 1(g) applicability
  predicate Clause_1g2_Applies(f: Facts) {
    Clause_1g2A_AgeAndSupportTest(f) &&
    Clause_1g2B_ParentAlive(f) &&
    Clause_1g2C_NotJointReturn(f)
  }

  // usc-26-2025::sec::s1::g-5 — special rule for determining which parent applies
  predicate Clause_1g5_ValidParentSelected(f: Facts) {
    match f.parentMaritalContext {
      case ParentsMarriedJoint => true
      case ParentsNotMarried => f.selectedParentIsCustodial
      case ParentsMarriedSeparate => f.selectedParentHasGreaterTi
    }
  }

  // usc-26-2025::sec::s1::g-6 — parent's TIN must be provided on child's return
  predicate Clause_1g6_ParentTinProvided(f: Facts) {
    f.parentTinProvided
  }

  // ===========================================================================
  // Clause-Atomic Rules — Form 8615 Part I: Net Unearned Income (§ 1(g)(4))
  // ===========================================================================

  // usc-26-2025::sec::s1::g-4-A
  // irs-8615-inst-2025::sec::child-s-unearned-income-worksheet-line-1::b01
  // irs-8615-inst-2025::sec::alternate-worksheet-for-form-8615-line-1::b01
  // Form 8615, Line 1: Child's unearned income (floored at 0).
  function Clause_8615_Line1_UnearnedIncome(f: Facts): Dollars {
    var addback := if f.childUsesAlternateWorksheet then f.childAlternateLossAddback else 0;
    var earnedPlusPenalty := Clause_1g4C_EffectiveEarnedIncome(f) + f.childEarlyWithdrawalPenalty;
    Pos(f.childTotalIncomeLine9 + addback - earnedPlusPenalty)
  }

  // usc-26-2025::sec::s1::g-4-A — clause (ii)
  // irs-8615-face-2025::sec::face-part-i::b01
  // irs-8615-inst-2025::sec::line-2::b01
  // Form 8615, Line 2: Max(2 * base, base + directlyConnectedItemized) if itemizing, else 2 * base.
  function Clause_8615_Line2_Deduction(f: Facts, p: Policy): Dollars {
    var threshold := 2 * p.baseDependentStdDed;
    if f.childItemizesDeductions then
      Max(threshold, p.baseDependentStdDed + f.childItemizedDirectlyConnected)
    else
      threshold
  }

  // irs-8615-face-2025::sec::face-part-i::b01
  // irs-8615-inst-2025::sec::line-3::b01
  // Form 8615, Line 3: Pos(line 1 - line 2).
  function Clause_8615_Line3_ExcessOverDeduction(f: Facts, p: Policy): Dollars {
    Pos(Clause_8615_Line1_UnearnedIncome(f) - Clause_8615_Line2_Deduction(f, p))
  }

  // irs-8615-face-2025::sec::face-part-i::b01
  // irs-8615-inst-2025::sec::line-4::b01
  // Form 8615, Line 4: Child's taxable income (floored at 0 for NUI cap).
  function Clause_8615_Line4_ChildTaxableIncome(f: Facts): Dollars {
    Pos(f.childTaxableIncome)
  }

  // usc-26-2025::sec::s1::g-4-A, usc-26-2025::sec::s1::g-4-B
  // irs-8615-face-2025::sec::face-part-i::b01
  // irs-8615-inst-2025::sec::line-5::b01
  // Form 8615, Line 5: Net unearned income = Min(line 3, line 4).
  function Clause_8615_Line5_NetUnearnedIncome(f: Facts, p: Policy): Dollars {
    Min(Clause_8615_Line3_ExcessOverDeduction(f, p), Clause_8615_Line4_ChildTaxableIncome(f))
  }

  // irs-8615-inst-2025::sec::who-must-file::b01
  // Form 8615 must be filed when § 1(g)(2) applies, unearned income > $2,700,
  // child is required to file a return, and Form 8814 is not elected/applied.
  predicate Clause_8615_FormRequired(f: Facts, p: Policy) {
    Clause_1g2_Applies(f) &&
    Clause_8615_Line1_UnearnedIncome(f) > 2 * p.baseDependentStdDed &&
    f.childRequiredToFileReturn &&
    !Clause_8814_Applied(f, p)
  }

  // ===========================================================================
  // Clause-Atomic Rules — Form 8615 Part II: Allocable Parental Tax (§ 1(g)(3))
  // ===========================================================================

  // irs-8615-face-2025::sec::face-part-ii::b01
  // irs-8615-inst-2025::sec::line-6::b01
  // Form 8615, Line 6: Parent's taxable income (policy-controlled floor at 0).
  function Clause_8615_Line6_ParentTaxableIncome(f: Facts, p: Policy): Dollars {
    match p.parentTiFloorRule {
      case FloorParentTiAtZero => Pos(f.parentTaxableIncome)
      case AllowNegativeParentTi => f.parentTaxableIncome
    }
  }

  // irs-8615-face-2025::sec::face-part-ii::b01
  // irs-8615-inst-2025::sec::line-7::b01
  // Form 8615, Line 7: Sum of line 5 of all other children using this parent.
  function Clause_8615_Line7_OtherChildrenNui(f: Facts): Dollars {
    SumSeq(f.otherChildrenNui)
  }

  // irs-8615-face-2025::sec::face-part-ii::b01
  // irs-8615-inst-2025::sec::line-8::b01
  // Form 8615, Line 8: Combined taxable income (line 5 + line 6 + line 7).
  function Clause_8615_Line8_CombinedTaxableIncome(f: Facts, p: Policy): Dollars {
    Clause_8615_Line5_NetUnearnedIncome(f, p) +
    Clause_8615_Line6_ParentTaxableIncome(f, p) +
    Clause_8615_Line7_OtherChildrenNui(f)
  }

  // usc-26-2025::sec::s1::g-3 — subparagraph (A)
  // irs-8615-face-2025::sec::face-part-ii::b01
  // Form 8615, Line 11: Total allocable parental tax = Pos(line 9 - line 10).
  function Clause_8615_Line11_AllocableParentalTax(f: Facts): Dollars {
    Pos(f.parentTaxWithChildren - f.parentRegularTax)
  }

  // irs-8615-face-2025::sec::face-part-ii::b02
  // Form 8615, Line 12a: Aggregate net unearned income of all affected children.
  function Clause_8615_Line12a_TotalChildrenNui(f: Facts, p: Policy): Dollars {
    Clause_8615_Line5_NetUnearnedIncome(f, p) + Clause_8615_Line7_OtherChildrenNui(f)
  }

  // Helper: Pro-rata share formula under selected RatioRule.
  function ProRataShare(
    allocableTax: Dollars,
    childNui: Dollars,
    totalChildrenNui: Dollars,
    rule: RatioRule
  ): Dollars
    requires childNui >= 0 && totalChildrenNui >= 0
  {
    if childNui == 0 || totalChildrenNui == 0 then
      0
    else
      match rule {
        case ExactRatio =>
          // usc-26-2025::sec::s1::g-3 — subparagraph (B)
          RoundRatio(allocableTax * childNui, totalChildrenNui)
        case RoundedThreeDecimals =>
          // irs-8615-face-2025::sec::face-part-ii::b02 (3-decimal factor)
          var factorMillis := RoundRatio(childNui * 1000, totalChildrenNui);
          RoundRatio(allocableTax * factorMillis, 1000)
      }
  }

  // usc-26-2025::sec::s1::g-3 — subparagraph (B)
  // irs-8615-face-2025::sec::face-part-ii::b02
  // Form 8615, Line 13: Child's share of allocable parental tax.
  function Clause_8615_Line13_ChildShareOfParentalTax(f: Facts, p: Policy): Dollars
    requires AllNonNeg(f.otherChildrenNui)
  {
    SumSeqNonNeg(f.otherChildrenNui);
    var line5 := Clause_8615_Line5_NetUnearnedIncome(f, p);
    var line12a := Clause_8615_Line12a_TotalChildrenNui(f, p);
    ProRataShare(Clause_8615_Line11_AllocableParentalTax(f), line5, line12a, p.ratioRule)
  }

  // ===========================================================================
  // Clause-Atomic Rules — Form 8615 Part III: Child's Final Tax (§ 1(g)(1))
  // ===========================================================================

  // usc-26-2025::sec::s1::g-1 — clause (B)(i)
  // irs-8615-face-2025::sec::face-part-iii::b01
  // Form 8615, Line 14: Child's taxable income reduced by net unearned income.
  function Clause_8615_Line14_TaxableAtChildRate(f: Facts, p: Policy): Dollars {
    Pos(Clause_8615_Line4_ChildTaxableIncome(f) - Clause_8615_Line5_NetUnearnedIncome(f, p))
  }

  // usc-26-2025::sec::s1::g-1 — clause (B)
  // irs-8615-face-2025::sec::face-part-iii::b01
  // Form 8615, Line 16: Tentative kiddie tax (line 13 + line 15).
  function Clause_8615_Line16_TentativeKiddieTax(f: Facts, p: Policy): Dollars
    requires AllNonNeg(f.otherChildrenNui)
  {
    Clause_8615_Line13_ChildShareOfParentalTax(f, p) + f.childTaxOnLine14
  }

  // usc-26-2025::sec::s1::g-1 — subparagraphs (A) & (B)
  // irs-8615-face-2025::sec::face-part-iii::b01
  // Form 8615, Line 18: Final tax = Max(line 16, line 17).
  function Clause_8615_Line18_FinalTax(f: Facts, p: Policy): Dollars
    requires AllNonNeg(f.otherChildrenNui)
  {
    Max(Clause_8615_Line16_TentativeKiddieTax(f, p), f.childRegularTaxOnTotal)
  }

  // ===========================================================================
  // Clause-Atomic Rules — Form 8814: Parents' Election (§ 1(g)(7))
  // ===========================================================================

  // usc-26-2025::sec::s1::g-7-A — clause (i) (and ACTIVE_FORM_8814_CGD_RULE)
  predicate Clause_8814_OnlyEligibleIncome(f: Facts, p: Policy) {
    !f.hasOtherIncomeTypes &&
    (f.hasOnlyInterestAndDividends ||
      (p.form8814CgdRule == AllowCgd && f.hasCapitalGainDistributions)) &&
    (p.form8814CgdRule == AllowCgd || !f.hasCapitalGainDistributions)
  }

  // usc-26-2025::sec::s1::g-7-A — clause (ii)
  // Gross income is strictly more than $1,350 and strictly less than $13,500 (10 * $1,350).
  predicate Clause_8814_IncomeInRange(f: Facts, p: Policy) {
    f.childGrossIncome > p.baseDependentStdDed &&
    f.childGrossIncome < 10 * p.baseDependentStdDed
  }

  // usc-26-2025::sec::s1::g-7-A — clause (iii)
  predicate Clause_8814_NoEstimatedTaxOrWithholding(f: Facts) {
    !f.hasEstimatedTaxPayments && !f.hasBackupWithholding3406
  }

  // usc-26-2025::sec::s1::g-7-A — full eligibility predicate
  predicate Clause_8814_Eligible(f: Facts, p: Policy) {
    Clause_1g2_Applies(f) &&
    Clause_8814_OnlyEligibleIncome(f, p) &&
    Clause_8814_IncomeInRange(f, p) &&
    Clause_8814_NoEstimatedTaxOrWithholding(f)
  }

  // usc-26-2025::sec::s1::g-7-A — clause (iv)
  predicate Clause_8814_Applied(f: Facts, p: Policy) {
    f.parentElectsForm8814 && Clause_8814_Eligible(f, p)
  }

  // usc-26-2025::sec::s1::g-7-B — clause (i)
  // Amount included in parent's gross income: excess over 2 * base ($2,700 for TY 2025).
  function Form8814ParentInclusionFor(grossIncome: Dollars, baseStdDed: Dollars): Dollars {
    Pos(grossIncome - 2 * baseStdDed)
  }

  function Clause_8814_ParentGrossIncomeInclusion(f: Facts, p: Policy): Dollars {
    if Clause_8814_Applied(f, p) then
      Form8814ParentInclusionFor(f.childGrossIncome, p.baseDependentStdDed)
    else
      0
  }

  // usc-26-2025::sec::s1::g-7-B — clause (ii)(II)
  // 10% of the lesser of base ($1,350) or excess of gross income over base ($1,350).
  function Form8814AdditionalTaxFor(grossIncome: Dollars, baseStdDed: Dollars): Dollars {
    RoundRatio(Min(Pos(grossIncome - baseStdDed), baseStdDed) * FORM_8814_SLICE_RATE_PCT, 100)
  }

  // TY 2025 specialization of the Form 8814 10% slice tax
  function Form8814AdditionalTax(grossIncome: Dollars): Dollars {
    Form8814AdditionalTaxFor(grossIncome, BASE_DEPENDENT_STD_DED_2025)
  }

  function Clause_8814_Additional10PctTax(f: Facts, p: Policy): Dollars {
    if Clause_8814_Applied(f, p) then
      Form8814AdditionalTaxFor(f.childGrossIncome, p.baseDependentStdDed)
    else
      0
  }

  // usc-26-2025::sec::s1::g-7-B — clause (iii)
  // Private activity bond interest (§ 57(a)(5)) shifts to parent when Form 8814 applies.
  function Clause_8814_PrefInterestShifted(f: Facts, p: Policy): Dollars {
    if Clause_8814_Applied(f, p) then
      f.childPrivateActivityBondInterest
    else
      0
  }

  // ===========================================================================
  // Expected Return Snapshot (Single Source of Truth)
  // ===========================================================================

  function ComputeExpected_IRC_001g(f: Facts, p: Policy): ReturnSnapshot
    requires ValidPolicy(p) && ValidFacts(f)
  {
    var applies := Clause_1g2_Applies(f);
    var elig8814 := Clause_8814_Eligible(f, p);
    var app8814 := Clause_8814_Applied(f, p);
    var req8615 := Clause_8615_FormRequired(f, p);

    // When Form 8814 is validly applied, child is treated as having no gross income
    // (§ 1(g)(7)(A)) and does not compute Form 8615.
    var active8615 := applies && !app8814;

    var l1 := if active8615 then Clause_8615_Line1_UnearnedIncome(f) else 0;
    var l2 := if active8615 then Clause_8615_Line2_Deduction(f, p) else 0;
    var l3 := if active8615 then Clause_8615_Line3_ExcessOverDeduction(f, p) else 0;
    var l4 := if active8615 then Clause_8615_Line4_ChildTaxableIncome(f) else 0;
    var l5 := if active8615 then Clause_8615_Line5_NetUnearnedIncome(f, p) else 0;

    var l6 := if active8615 then Clause_8615_Line6_ParentTaxableIncome(f, p) else 0;
    var l7 := if active8615 then Clause_8615_Line7_OtherChildrenNui(f) else 0;
    var l8 := if active8615 then Clause_8615_Line8_CombinedTaxableIncome(f, p) else 0;
    var l9 := if active8615 then f.parentTaxWithChildren else 0;
    var l10 := if active8615 then f.parentRegularTax else 0;
    var l11 := if active8615 then Clause_8615_Line11_AllocableParentalTax(f) else 0;
    var l12a := if active8615 then Clause_8615_Line12a_TotalChildrenNui(f, p) else 0;
    var l13 := if active8615 then Clause_8615_Line13_ChildShareOfParentalTax(f, p) else 0;

    var l14 := if active8615 then Clause_8615_Line14_TaxableAtChildRate(f, p) else 0;
    var l15 := if active8615 then f.childTaxOnLine14 else 0;
    var l16 := if active8615 then Clause_8615_Line16_TentativeKiddieTax(f, p) else 0;
    var l17 := if active8615 then f.childRegularTaxOnTotal else 0;
    var l18 := if active8615 then Clause_8615_Line18_FinalTax(f, p) else 0;

    ReturnSnapshot(
      kiddieTaxApplies := applies,
      form8615Required := req8615,
      form8814Eligible := elig8814,
      form8814Applied := app8814,
      childReturnNotRequired8814 := app8814,
      f8615Line1UnearnedIncome := l1,
      f8615Line2Deduction := l2,
      f8615Line3ExcessOverDeduction := l3,
      f8615Line4TaxableIncome := l4,
      f8615Line5NetUnearnedIncome := l5,
      f8615Line6ParentTaxableIncome := l6,
      f8615Line7OtherChildrenNui := l7,
      f8615Line8CombinedTaxableIncome := l8,
      f8615Line9TaxOnCombined := l9,
      f8615Line10ParentRegularTax := l10,
      f8615Line11AllocableParentalTax := l11,
      f8615Line12aTotalChildrenNui := l12a,
      f8615Line13ChildShareOfParentalTax := l13,
      f8615Line14TaxableAtChildRate := l14,
      f8615Line15TaxAtChildRate := l15,
      f8615Line16TentativeKiddieTax := l16,
      f8615Line17ChildRegularTax := l17,
      f8615Line18FinalTax := l18,
      f8814ParentGrossIncomeInclusion := Clause_8814_ParentGrossIncomeInclusion(f, p),
      f8814Additional10PctTax := Clause_8814_Additional10PctTax(f, p),
      f8814PrefInterestShiftedToParent := Clause_8814_PrefInterestShifted(f, p)
    )
  }

  // ===========================================================================
  // Declarative Compliance Predicate
  // ===========================================================================

  predicate ReturnObeys_IRC_001g(f: Facts, p: Policy, r: ReturnSnapshot)
    requires ValidPolicy(p) && ValidFacts(f)
  {
    var exp := ComputeExpected_IRC_001g(f, p);
    // Procedural prerequisites when § 1(g) applies (Form 8615 or Form 8814)
    (exp.kiddieTaxApplies ==> Clause_1g5_ValidParentSelected(f) && Clause_1g6_ParentTinProvided(f)) &&
    // Cannot elect Form 8814 if ineligible (§ 1(g)(7)(A))
    (f.parentElectsForm8814 ==> exp.form8814Eligible) &&
    // Consistency witness when net unearned income is zero (line 14 == line 4)
    (exp.kiddieTaxApplies && !exp.form8814Applied && exp.f8615Line5NetUnearnedIncome == 0 ==>
      f.childTaxOnLine14 == f.childRegularTaxOnTotal) &&
    // Exact field-by-field conformance
    r == exp
  }

  // ===========================================================================
  // Executable Runtime Checker with Proven Soundness & Completeness
  // ===========================================================================

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC 1(g)", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckDollars(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC 1(g)", clause, reason, expected, actual)]
  }

  function Check_IRC_001g(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidPolicy(p) && ValidFacts(f)
    ensures |Check_IRC_001g(f, p, r)| == 0 ==> ReturnObeys_IRC_001g(f, p, r)
    ensures ReturnObeys_IRC_001g(f, p, r) ==> |Check_IRC_001g(f, p, r)| == 0
  {
    var exp := ComputeExpected_IRC_001g(f, p);
    var vPrereq :=
      (if exp.kiddieTaxApplies && !Clause_1g5_ValidParentSelected(f) then
        [ClauseViolation("IRC 1(g)", "1(g)(5)", "Invalid parent selected (unmarried requires custodial parent; MFS requires higher taxable income)", 1, 0)]
       else []) +
      (if exp.kiddieTaxApplies && !Clause_1g6_ParentTinProvided(f) then
        [ClauseViolation("IRC 1(g)", "1(g)(6)", "Parent's TIN must be provided on child's return", 1, 0)]
       else []) +
      (if f.parentElectsForm8814 && !exp.form8814Eligible then
        [ClauseViolation("IRC 1(g)", "1(g)(7)(A)", "Form 8814 elected but child fails eligibility requirements", 1, 0)]
       else []) +
      (if exp.kiddieTaxApplies && !exp.form8814Applied && exp.f8615Line5NetUnearnedIncome == 0 &&
          f.childTaxOnLine14 != f.childRegularTaxOnTotal then
        [ClauseViolation("IRC 1(g)", "1(g)(1)/8615-L15", "When net unearned income is 0, Form 8615 line 15 tax must equal standalone regular tax (line 17)", f.childRegularTaxOnTotal, f.childTaxOnLine14)]
       else []);

    var vFlags :=
      CheckBool("1(g)(2)", "kiddieTaxApplies mismatch", exp.kiddieTaxApplies, r.kiddieTaxApplies) +
      CheckBool("8615-WHO", "form8615Required mismatch", exp.form8615Required, r.form8615Required) +
      CheckBool("1(g)(7)(A)-ELIG", "form8814Eligible mismatch", exp.form8814Eligible, r.form8814Eligible) +
      CheckBool("1(g)(7)(A)-APPLIED", "form8814Applied mismatch", exp.form8814Applied, r.form8814Applied) +
      CheckBool("1(g)(7)(A)-NORET", "childReturnNotRequired8814 mismatch", exp.childReturnNotRequired8814, r.childReturnNotRequired8814);

    var vPartI :=
      CheckDollars("8615-L1", "Form 8615 line 1 unearned income mismatch", exp.f8615Line1UnearnedIncome, r.f8615Line1UnearnedIncome) +
      CheckDollars("8615-L2", "Form 8615 line 2 deduction mismatch", exp.f8615Line2Deduction, r.f8615Line2Deduction) +
      CheckDollars("8615-L3", "Form 8615 line 3 excess over deduction mismatch", exp.f8615Line3ExcessOverDeduction, r.f8615Line3ExcessOverDeduction) +
      CheckDollars("8615-L4", "Form 8615 line 4 child taxable income mismatch", exp.f8615Line4TaxableIncome, r.f8615Line4TaxableIncome) +
      CheckDollars("8615-L5", "Form 8615 line 5 net unearned income mismatch", exp.f8615Line5NetUnearnedIncome, r.f8615Line5NetUnearnedIncome);

    var vPartII :=
      CheckDollars("8615-L6", "Form 8615 line 6 parent taxable income mismatch", exp.f8615Line6ParentTaxableIncome, r.f8615Line6ParentTaxableIncome) +
      CheckDollars("8615-L7", "Form 8615 line 7 other children NUI mismatch", exp.f8615Line7OtherChildrenNui, r.f8615Line7OtherChildrenNui) +
      CheckDollars("8615-L8", "Form 8615 line 8 combined taxable income mismatch", exp.f8615Line8CombinedTaxableIncome, r.f8615Line8CombinedTaxableIncome) +
      CheckDollars("8615-L9", "Form 8615 line 9 tax on combined income mismatch", exp.f8615Line9TaxOnCombined, r.f8615Line9TaxOnCombined) +
      CheckDollars("8615-L10", "Form 8615 line 10 parent regular tax mismatch", exp.f8615Line10ParentRegularTax, r.f8615Line10ParentRegularTax) +
      CheckDollars("8615-L11", "Form 8615 line 11 allocable parental tax mismatch", exp.f8615Line11AllocableParentalTax, r.f8615Line11AllocableParentalTax) +
      CheckDollars("8615-L12a", "Form 8615 line 12a total children NUI mismatch", exp.f8615Line12aTotalChildrenNui, r.f8615Line12aTotalChildrenNui) +
      CheckDollars("8615-L13", "Form 8615 line 13 child share of allocable parental tax mismatch", exp.f8615Line13ChildShareOfParentalTax, r.f8615Line13ChildShareOfParentalTax);

    var vPartIII :=
      CheckDollars("8615-L14", "Form 8615 line 14 taxable income at child rate mismatch", exp.f8615Line14TaxableAtChildRate, r.f8615Line14TaxableAtChildRate) +
      CheckDollars("8615-L15", "Form 8615 line 15 tax at child rate mismatch", exp.f8615Line15TaxAtChildRate, r.f8615Line15TaxAtChildRate) +
      CheckDollars("8615-L16", "Form 8615 line 16 tentative kiddie tax mismatch", exp.f8615Line16TentativeKiddieTax, r.f8615Line16TentativeKiddieTax) +
      CheckDollars("8615-L17", "Form 8615 line 17 child standalone regular tax mismatch", exp.f8615Line17ChildRegularTax, r.f8615Line17ChildRegularTax) +
      CheckDollars("8615-L18", "Form 8615 line 18 final tax mismatch", exp.f8615Line18FinalTax, r.f8615Line18FinalTax);

    var v8814 :=
      CheckDollars("1(g)(7)(B)(i)", "Form 8814 parent gross income inclusion mismatch", exp.f8814ParentGrossIncomeInclusion, r.f8814ParentGrossIncomeInclusion) +
      CheckDollars("1(g)(7)(B)(ii)(II)", "Form 8814 10% tax on lower slice mismatch", exp.f8814Additional10PctTax, r.f8814Additional10PctTax) +
      CheckDollars("1(g)(7)(B)(iii)", "Form 8814 tax preference interest shift mismatch", exp.f8814PrefInterestShiftedToParent, r.f8814PrefInterestShiftedToParent);

    vPrereq + vFlags + vPartI + vPartII + vPartIII + v8814
  }

  // Default-policy entry point wiring DEFAULT_POLICY (and all active RuleChoice constants)
  // directly into Check_*.
  function Check_IRC_001g_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_001g_Default(f, r)| == 0 ==> ReturnObeys_IRC_001g(f, DEFAULT_POLICY, r)
    ensures ReturnObeys_IRC_001g(f, DEFAULT_POLICY, r) ==> |Check_IRC_001g_Default(f, r)| == 0
  {
    Check_IRC_001g(f, DEFAULT_POLICY, r)
  }

  // ===========================================================================
  // Statutory Subdivision Coverage & Compiled Citations
  // ===========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1g4C_EffectiveEarnedIncome", [IrsSourceIds.USC_s1__g_4_C]),
      ClauseCitation("Clause_1g2Ai_UnderAge18", [IrsSourceIds.USC_s1__g_2]),
      ClauseCitation("Clause_1g2AiiI_Age18OrStudentUnder24", [
        IrsSourceIds.USC_s1__g_2,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__who_must_file__b01
      ]),
      ClauseCitation("Clause_1g2AiiII_EarnedNotOverHalfSupport", [IrsSourceIds.USC_s1__g_2]),
      ClauseCitation("Clause_1g2_Applies", [IrsSourceIds.USC_s1__g_2]),
      ClauseCitation("Clause_1g5_ValidParentSelected", [IrsSourceIds.USC_s1__g_5]),
      ClauseCitation("Clause_1g6_ParentTinProvided", [IrsSourceIds.USC_s1__g_6]),
      ClauseCitation("Clause_8615_Line1_UnearnedIncome", [
        IrsSourceIds.USC_s1__g_4,
        IrsSourceIds.USC_s1__g_4_A,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__child_s_unearned_income_worksheet_line_1__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__alternate_worksheet_for_form_8615_line_1__b01
      ]),
      ClauseCitation("Clause_8615_Line2_Deduction", [
        IrsSourceIds.USC_s1__g_4_A,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_2__b01
      ]),
      ClauseCitation("Clause_8615_Line3_ExcessOverDeduction", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_3__b01
      ]),
      ClauseCitation("Clause_8615_Line4_ChildTaxableIncome", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_4__b01
      ]),
      ClauseCitation("Clause_8615_Line5_NetUnearnedIncome", [
        IrsSourceIds.USC_s1__g_4_A,
        IrsSourceIds.USC_s1__g_4_B,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_i__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_5__b01
      ]),
      ClauseCitation("Clause_8615_FormRequired", [
        IrsSourceIds.CORPUS_irs_8615_inst_2025__who_must_file__b01
      ]),
      ClauseCitation("Clause_8615_Line6_ParentTaxableIncome", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_6__b01
      ]),
      ClauseCitation("Clause_8615_Line7_OtherChildrenNui", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_7__b01
      ]),
      ClauseCitation("Clause_8615_Line8_CombinedTaxableIncome", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b01,
        IrsSourceIds.CORPUS_irs_8615_inst_2025__line_8__b01
      ]),
      ClauseCitation("Clause_8615_Line11_AllocableParentalTax", [
        IrsSourceIds.USC_s1__g_3,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b01
      ]),
      ClauseCitation("Clause_8615_Line12a_TotalChildrenNui", [
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_8615_Line13_ChildShareOfParentalTax", [
        IrsSourceIds.USC_s1__g_3,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_ii__b02
      ]),
      ClauseCitation("Clause_8615_Line14_TaxableAtChildRate", [
        IrsSourceIds.USC_s1__g_1,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_8615_Line16_TentativeKiddieTax", [
        IrsSourceIds.USC_s1__g_1,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_8615_Line18_FinalTax", [
        IrsSourceIds.USC_s1__g_1,
        IrsSourceIds.CORPUS_irs_8615_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_8814_OnlyEligibleIncome", [
        IrsSourceIds.USC_s1__g_7_A,
        IrsSourceIds.USC_s1__g_7_C
      ]),
      ClauseCitation("Clause_8814_IncomeInRange", [IrsSourceIds.USC_s1__g_7_A]),
      ClauseCitation("Clause_8814_NoEstimatedTaxOrWithholding", [IrsSourceIds.USC_s1__g_7_A]),
      ClauseCitation("Clause_8814_Eligible", [IrsSourceIds.USC_s1__g_7_A]),
      ClauseCitation("Clause_8814_Applied", [IrsSourceIds.USC_s1__g_7_A]),
      ClauseCitation("Clause_8814_ParentGrossIncomeInclusion", [IrsSourceIds.USC_s1__g_7_B]),
      ClauseCitation("Clause_8814_Additional10PctTax", [IrsSourceIds.USC_s1__g_7_B]),
      ClauseCitation("Clause_8814_PrefInterestShifted", [IrsSourceIds.USC_s1__g_7_B])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_001g_KiddieTax",
      coveredSections := [IrsSourceIds.SEC_USC_s1],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1__a, "MFJ/QSS ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__b, "HOH ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__c, "Single ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__d, "MFS ordinary rate schedule is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__e, "Estates and trusts rate schedule is outside individual Form 8615/8814 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_1, "Annual CPI-U inflation-indexing mechanics; TY 2025 $1,350/$2,700 thresholds are fixed constants."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_2, "Secretarial method for prescribing inflation-adjusted tables is outside kiddie tax module."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_3, "Cost-of-living adjustment computation is reflected in TY 2025 IRS Form 8615 constants."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_4, "Calendar-year CPI averaging definition is outside kiddie tax return verification."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_5, "Consumer Price Index statutory definition is outside kiddie tax return verification."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_6, "Chained CPI-U statutory definition is outside kiddie tax return verification."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_7, "Inflation rounding rules are already baked into TY 2025 $1,350 base standard deduction."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__f_8, "Pre-TCJA 15% bracket marriage penalty phaseout is superseded by § 1(j) for TY 2025."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1, "Capital gains maximum rate is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_A, "Ordinary income tax base under § 1(h) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_B, "0% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_C, "15% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_D, "20% capital gains bracket is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_E, "25% unrecaptured § 1250 gain rate is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_1_F, "28% collectibles/§ 1202 gain rate is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_2, "Investment income election under § 1(h)(2) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_3, "Adjusted net capital gain definition is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_4, "28-percent rate gain definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_5, "Collectibles gain and loss definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_6, "Unrecaptured § 1250 gain definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_7, "Section 1202 gain definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_8, "Coordination with § 1231 loss recapture is covered by IRC_1231_1245_1250_BusinessSales."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_9, "Regulatory authority for § 1(h) capital gains is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_10, "Pass-thru entity definition for § 1(h) is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_A, "Qualified dividends taxed as net capital gain is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B, "Qualified dividend income definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_i, "Domestic/qualified foreign dividend inclusion is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_ii, "Excluded dividend categories are outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_B_iii, "Section 246(c) holding-period coordination is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_i, "Qualified foreign corporation treaty definition is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_ii, "Readily tradable foreign stock dividend rule is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iii, "PFIC exclusion from qualified foreign corporations is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_C_iv, "Foreign tax credit coordination for qualified dividends is outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__h_11_D, "Special qualified dividend rules are outside § 1(g) kiddie tax scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_A, "Pre-TCJA 10% bracket suspended for tax years after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_B, "Pre-TCJA 10% initial bracket amounts suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_1_C, "Pre-TCJA 10% inflation adjustment suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_2, "Pre-TCJA 25%/28%/33% rate reductions suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_A, "Pre-TCJA 35%/39.6% high-income brackets suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_B, "Pre-TCJA high-income applicable thresholds suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_3_C, "Pre-TCJA high-income inflation adjustments suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__i_4, "Pre-TCJA table adjustment directive suspended after 2017 by IRC § 1(j)(1)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_1, "TCJA ordinary rate table activation is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_A, "MFJ/QSS TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_B, "HOH TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_C, "Single TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_D, "MFS TCJA ordinary rate table is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_E, "Estates and trusts TCJA rate table is outside individual Form 8615/8814 scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_2_F, "Statutory cross-reference directive for § 1(c) is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_3, "TCJA ordinary bracket inflation adjustment is covered by sibling module IRC_001j_RateSchedule."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_4, "Paragraph (4) (2018-2019 trust-rate kiddie tax) was repealed by Pub. L. 116-94 (SECURE Act)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_A, "Capital gains bracket mapping under § 1(j)(5) is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_B, "Capital gains 0%/15% statutory base amounts are covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_5_C, "Capital gains bracket inflation indexing is covered by sibling module IRC_001h_CapitalGains."),
        OutOfScopeBlock(IrsSourceIds.USC_s1__j_6, "Section 15 mid-year rate-change proration is inapplicable to calendar-year 2025 returns.")
      ]
    )
  }

  // ===========================================================================
  // Machine-Checked Z3 Lemmas
  // ===========================================================================

  // Lemma 1: Statutory floor — Form 8615 final tax is never less than the
  // child's standalone regular tax, and is always non-negative.
  lemma Lemma_KiddieTaxAtLeastRegularTax(f: Facts, p: Policy)
    requires ValidPolicy(p) && ValidFacts(f)
    ensures Clause_8615_Line18_FinalTax(f, p) >= f.childRegularTaxOnTotal
    ensures Clause_8615_Line18_FinalTax(f, p) >= 0
  {}

  // Lemma 2: Zero NUI below $2,700 threshold — whenever unearned income is at
  // or below $2,700 (TY 2025), net unearned income is 0, the child's share of
  // allocable parental tax is 0, and (given consistent regular tax witness)
  // final tax equals standalone regular tax.
  lemma Lemma_UnearnedAtOrBelowThresholdGivesZeroNUI(f: Facts, p: Policy)
    requires ValidPolicy(p) && ValidFacts(f)
    requires p.baseDependentStdDed == BASE_DEPENDENT_STD_DED_2025
    requires Clause_8615_Line1_UnearnedIncome(f) <= KIDDIE_TAX_THRESHOLD_2025
    ensures Clause_8615_Line2_Deduction(f, p) >= KIDDIE_TAX_THRESHOLD_2025
    ensures Clause_8615_Line3_ExcessOverDeduction(f, p) == 0
    ensures Clause_8615_Line5_NetUnearnedIncome(f, p) == 0
    ensures Clause_8615_Line13_ChildShareOfParentalTax(f, p) == 0
    ensures f.childTaxOnLine14 == f.childRegularTaxOnTotal ==>
      Clause_8615_Line18_FinalTax(f, p) == f.childRegularTaxOnTotal
  {}

  // Lemma 3: Form 8814 10% slice tax is always bounded in [0, $135] and hits
  // the exact $135 cap whenever gross income >= $2,700.
  lemma Lemma_Form8814TaxSliceCappedAt135(grossIncome: Dollars)
    ensures 0 <= Form8814AdditionalTax(grossIncome) <= FORM_8814_MAX_SLICE_TAX_2025
    ensures grossIncome <= BASE_DEPENDENT_STD_DED_2025 ==> Form8814AdditionalTax(grossIncome) == 0
    ensures grossIncome >= KIDDIE_TAX_THRESHOLD_2025 ==>
      Form8814AdditionalTax(grossIncome) == FORM_8814_MAX_SLICE_TAX_2025
  {
    var slice := Min(Pos(grossIncome - BASE_DEPENDENT_STD_DED_2025), BASE_DEPENDENT_STD_DED_2025);
    assert 0 <= slice <= BASE_DEPENDENT_STD_DED_2025;
    assert 0 <= slice * 10 <= BASE_DEPENDENT_STD_DED_2025 * 10;
    RoundRatioMonotone(0, slice * 10, 100);
    RoundRatioMonotone(slice * 10, BASE_DEPENDENT_STD_DED_2025 * 10, 100);
    assert RoundRatio(0, 100) == 0;
    assert RoundRatio(BASE_DEPENDENT_STD_DED_2025 * 10, 100) == 135;
  }

  // Lemma 4: Monotonicity of Form 8814 inclusion and 10% additional tax.
  lemma Lemma_Form8814MonotoneInGrossIncome(g1: Dollars, g2: Dollars, baseStdDed: Dollars)
    requires g1 <= g2 && baseStdDed > 0
    ensures Form8814ParentInclusionFor(g1, baseStdDed) <= Form8814ParentInclusionFor(g2, baseStdDed)
    ensures Form8814AdditionalTaxFor(g1, baseStdDed) <= Form8814AdditionalTaxFor(g2, baseStdDed)
  {
    var s1 := Min(Pos(g1 - baseStdDed), baseStdDed);
    var s2 := Min(Pos(g2 - baseStdDed), baseStdDed);
    assert s1 <= s2;
    RoundRatioMonotone(s1 * FORM_8814_SLICE_RATE_PCT, s2 * FORM_8814_SLICE_RATE_PCT, 100);
  }

  // Lemma 5: Uniqueness (no loophole) — any two compliant snapshots are equal.
  lemma Lemma_Uniqueness(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ValidPolicy(p) && ValidFacts(f)
    requires ReturnObeys_IRC_001g(f, p, r1)
    requires ReturnObeys_IRC_001g(f, p, r2)
    ensures r1 == r2
  {}

  // Helper: Exact multiple cancellation for RoundRatio (linear-time proof for Z3).
  lemma Lemma_RoundRatioExactMultiple(k: int, d: int)
    requires d > 0
    ensures RoundRatio(k * d, d) == k
  {
    var denom := 2 * d;
    var num := 2 * (k * d) + d;
    assert num == k * denom + d;
    var q := num / denom;
    var r := num % denom;
    assert q * denom + r == num;
    assert 0 <= r < denom;
    assert (q - k) * denom == d - r;
    if q > k {
      assert (q - k) >= 1;
      assert (q - k) * denom >= denom;
    } else if q < k {
      assert (k - q) >= 1;
      assert (k - q) * denom >= denom;
      assert (q - k) * denom <= -denom;
    }
  }

  // Lemma 6: Single-child specialization — when there are no other children
  // (line 7 == 0) and line 5 > 0, the child bears 100% of allocable parental tax.
  lemma Lemma_SingleChildShareEqualsFullAllocableTax(allocableTax: Dollars, childNui: Dollars, rule: RatioRule)
    requires allocableTax >= 0 && childNui > 0
    ensures ProRataShare(allocableTax, childNui, childNui, rule) == allocableTax
  {
    match rule {
      case ExactRatio =>
        Lemma_RoundRatioExactMultiple(allocableTax, childNui);
      case RoundedThreeDecimals =>
        Lemma_RoundRatioExactMultiple(1000, childNui);
        assert childNui * 1000 == 1000 * childNui;
        assert RoundRatio(childNui * 1000, childNui) == 1000;
        Lemma_RoundRatioExactMultiple(allocableTax, 1000);
        assert RoundRatio(allocableTax * 1000, 1000) == allocableTax;
    }
  }

  // Lemma 7: Multi-child pro-rata bounds — exact share is in [0, allocableTax].
  lemma Lemma_MultiChildShareBounded(allocableTax: Dollars, childNui: Dollars, totalNui: Dollars)
    requires allocableTax >= 0 && 0 <= childNui <= totalNui && totalNui > 0
    ensures 0 <= ProRataShare(allocableTax, childNui, totalNui, ExactRatio) <= allocableTax
  {
    if childNui > 0 {
      assert allocableTax * (totalNui - childNui) >= 0;
      assert allocableTax * childNui >= 0;
      assert allocableTax * childNui <= allocableTax * totalNui;
      RoundRatioMonotone(0, allocableTax * childNui, totalNui);
      RoundRatioMonotone(allocableTax * childNui, allocableTax * totalNui, totalNui);
      Lemma_RoundRatioExactMultiple(0, totalNui);
      Lemma_RoundRatioExactMultiple(allocableTax, totalNui);
    }
  }

  // Lemma 8: Conflict divergence witness & boundary proof for ACTIVE_PARENT_TI_FLOOR_RULE.
  lemma Lemma_ParentTiFloorRulesAgreeWhenNonNeg(f: Facts, p1: Policy, p2: Policy)
    requires f.parentTaxableIncome >= 0
    requires p1.parentTiFloorRule == FloorParentTiAtZero
    requires p2.parentTiFloorRule == AllowNegativeParentTi
    ensures Clause_8615_Line6_ParentTaxableIncome(f, p1) == Clause_8615_Line6_ParentTaxableIncome(f, p2)
  {}

  lemma Lemma_ParentTiFloorRulesDivergeWhenNegative(f: Facts, p1: Policy, p2: Policy)
    requires f.parentTaxableIncome == -5000
    requires p1.parentTiFloorRule == FloorParentTiAtZero
    requires p2.parentTiFloorRule == AllowNegativeParentTi
    ensures Clause_8615_Line6_ParentTaxableIncome(f, p1) == 0
    ensures Clause_8615_Line6_ParentTaxableIncome(f, p2) == -5000
    ensures Clause_8615_Line6_ParentTaxableIncome(f, p1) != Clause_8615_Line6_ParentTaxableIncome(f, p2)
  {}

  // Lemma 9: Conflict divergence witness for ACTIVE_RATIO_RULE.
  // For allocableTax = $10,000, childNui = $1,000, totalNui = $3,000 (1/3 share):
  // ExactRatio = $3,333 vs RoundedThreeDecimals (0.333) = $3,330.
  lemma Lemma_RatioRulesDivergeExample()
    ensures ProRataShare(10000, 1000, 3000, ExactRatio) == 3333
    ensures ProRataShare(10000, 1000, 3000, RoundedThreeDecimals) == 3330
    ensures ProRataShare(10000, 1000, 3000, ExactRatio) != ProRataShare(10000, 1000, 3000, RoundedThreeDecimals)
  {}

  // Lemma 10: Conflict boundary & divergence witness for ACTIVE_FORM_8814_CGD_RULE.
  lemma Lemma_Form8814CgdRulesAgreeWithoutCgd(f: Facts, p1: Policy, p2: Policy)
    requires !f.hasCapitalGainDistributions
    requires p1.form8814CgdRule == AllowCgd
    requires p2.form8814CgdRule == InterestAndDividendsOnly
    ensures Clause_8814_OnlyEligibleIncome(f, p1) == Clause_8814_OnlyEligibleIncome(f, p2)
  {}

  lemma Lemma_Form8814CgdRulesDivergeWithCgd(f: Facts, p1: Policy, p2: Policy)
    requires f.hasCapitalGainDistributions && !f.hasOtherIncomeTypes
    requires p1.form8814CgdRule == AllowCgd
    requires p2.form8814CgdRule == InterestAndDividendsOnly
    ensures Clause_8814_OnlyEligibleIncome(f, p1)
    ensures !Clause_8814_OnlyEligibleIncome(f, p2)
  {}
}
