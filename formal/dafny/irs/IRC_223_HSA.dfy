/*
 * Blind Pass-1 Dafny 4.11 Statute-Up Return Checker:
 *   IRC § 223 — Health Savings Accounts (Form 8889, Parts I & II, TY 2025)
 *
 * Official sources:
 *   - 26 U.S.C. § 223 (`IrsSourceIds.SEC_USC_s223`)
 *   - 2025 IRS Form 8889 & Instructions (`IrsSourceIds.CORPUS_irs_8889_*`)
 *
 * All dollar arithmetic uses exact unbounded integers (`Dollars = int`) and
 * IRS whole-dollar half-up rounding via `TaxCore.RoundRatio`. Zero floats.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_223_HSA {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Statutory & TY 2025 Inflation-Adjusted Constants
  // =========================================================================

  // TY 2025 indexed contribution limits & HDHP thresholds (Form 8889)
  const SELF_ONLY_LIMIT_2025: Dollars := 4300        // irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01
  const FAMILY_LIMIT_2025: Dollars := 8550           // irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01
  const HDHP_MIN_DED_SELF_2025: Dollars := 1650      // irs-8889-inst-2025::sec::high-deductible-health-plan::b01
  const HDHP_MIN_DED_FAMILY_2025: Dollars := 3300    // irs-8889-inst-2025::sec::high-deductible-health-plan::b01
  const HDHP_MAX_OOP_SELF_2025: Dollars := 8300      // irs-8889-inst-2025::sec::high-deductible-health-plan::b01
  const HDHP_MAX_OOP_FAMILY_2025: Dollars := 16600   // irs-8889-inst-2025::sec::high-deductible-health-plan::b01

  // Unindexed statutory base amounts (26 U.S.C. § 223(b)(2), (c)(2)(A); § 223(g) COLA omitted from packet)
  const SELF_ONLY_LIMIT_BASE: Dollars := 2250        // usc-26-2025::sec::s223::b-2
  const FAMILY_LIMIT_BASE: Dollars := 4500           // usc-26-2025::sec::s223::b-2
  const HDHP_MIN_DED_SELF_BASE: Dollars := 1000      // usc-26-2025::sec::s223::c-2-A
  const HDHP_MIN_DED_FAMILY_BASE: Dollars := 2000    // usc-26-2025::sec::s223::c-2-A
  const HDHP_MAX_OOP_SELF_BASE: Dollars := 5000      // usc-26-2025::sec::s223::c-2-A
  const HDHP_MAX_OOP_FAMILY_BASE: Dollars := 10000   // usc-26-2025::sec::s223::c-2-A

  // Non-indexed statutory constants
  const CATCH_UP_AGE_55: Dollars := 1000             // usc-26-2025::sec::s223::b-3 (2009 and thereafter)
  const CATCH_UP_AGE_THRESHOLD: int := 55            // usc-26-2025::sec::s223::b-3
  const PENALTY_EXCEPTION_AGE: int := 65             // usc-26-2025::sec::s223::f-4; irs-8889-inst-2025::sec::exceptions-to-the-additional-20-tax::b01
  const ADDITIONAL_TAX_RATE_PCT: int := 20           // usc-26-2025::sec::s223::f-4
  const LAST_MONTH_RECAPTURE_RATE_PCT: int := 10     // usc-26-2025::sec::s223::b-8-B
  const MONTHS_IN_YEAR: int := 12                    // usc-26-2025::sec::s223::b-2

  // =========================================================================
  // 2. Conflict & Policy Annotations (per CONFLICTS.md)
  // =========================================================================

  datatype ThresholdSchedule =
    | Form8889TY2025Indexed
    | StatutoryUnindexedBase

  const ACTIVE_223_COLA_RULE: RuleChoice<ThresholdSchedule> := RuleChoice(
    "223-COLA-2025",
    Form8889TY2025Indexed,
    StatutoryUnindexedBase,
    IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b01 + "; " + IrsSourceIds.CORPUS_irs_8889_inst_2025__figuring_your_hsa_deduction__b01 + "; " + IrsSourceIds.CORPUS_irs_8889_inst_2025__high_deductible_health_plan__b01,
    IrsSourceIds.USC_s223__b_2 + "; " + IrsSourceIds.USC_s223__c_2_A,
    "Delegated COLA indexing: IRC § 223(b)(2) and § 223(c)(2)(A) print unindexed statutory base dollars ($2,250/$4,500 limits; $1,000/$2,000 min deductible; $5,000/$10,000 max OOP), and § 223(g) COLA indexing is omitted from the blind packet. Official TY 2025 Form 8889 publishes the indexed amounts ($4,300/$8,550 limits; $1,650/$3,300 min deductible; $8,300/$16,600 max OOP)."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_223_COLA_RULE.id,
      "IRC_223_HSA",
      "delegated_table",
      "TY 2025 indexed limits ($4,300/$8,550; HDHP $1,650/$3,300 ded, $8,300/$16,600 OOP)",
      "Unindexed statutory base ($2,250/$4,500; HDHP $1,000/$2,000 ded, $5,000/$10,000 OOP)",
      ACTIVE_223_COLA_RULE.chosenSource,
      ACTIVE_223_COLA_RULE.rejectedSource,
      "All TY 2025 Form 8889 contribution and HDHP threshold calculations",
      ACTIVE_223_COLA_RULE.reason
    )
  }

  datatype Policy = Policy(
    thresholdSchedule: ThresholdSchedule
  )

  const DEFAULT_POLICY: Policy := Policy(
    thresholdSchedule := ACTIVE_223_COLA_RULE.chosen
  )

  // =========================================================================
  // 3. Domain Types: Coverage, Facts, ReturnSnapshot
  // =========================================================================

  datatype CoverageType =
    | SelfOnly
    | Family
    | NoneCoverage

  datatype Facts = Facts(
    // Coverage & eligibility (Part I, § 223(b)(1)–(2), (b)(7)–(8), (c)(1))
    primaryCoverage: CoverageType,           // Form 8889 Line 1 checkbox
    selfOnlyMonthsEligible: int,             // Eligible non-Medicare months w/ self-only HDHP (0..12)
    familyMonthsEligible: int,               // Eligible non-Medicare months w/ family HDHP (0..12)
    lastMonthRuleApplies: bool,              // § 223(b)(8)(A): eligible on Dec 1, not on Medicare
    lastMonthCoverage: CoverageType,         // HDHP coverage type on Dec 1
    medicareInLastMonth: bool,               // § 223(b)(7): Medicare entitlement in Dec bars last-month rule

    // Taxpayer status (§ 223(b)(3), (b)(5), (b)(6))
    ageAtEndOfYear: int,                     // Age at close of TY 2025 (>= 55 triggers $1,000 catch-up)
    isMarried: bool,                         // Married for § 223(b)(5)
    eitherSpouseHadFamilyCoverage: bool,     // Either spouse had family HDHP at any time in 2025
    spousesHaveSeparateHsas: bool,           // Separate HSAs require Line 6 spousal allocation
    agreedFamilyShareToSelf: Dollars,        // Agreed family limit share; -1 means default equal 50/50 split
    isDependentOfAnother: bool,              // § 223(b)(6): claimable as dependent under § 151

    // Contributions (Part I, Lines 2, 4, 9, 10)
    individualContributions: Dollars,        // Line 2: cash contrib by/on behalf of taxpayer (excl. employer/cafeteria/rollovers)
    selfArcherMsaContributions: Dollars,     // Line 4 (self): Form 8853 lines 1 & 2
    spouseArcherMsaContributions: Dollars,   // Line 4 (spouse): included when married w/ family coverage
    w2Box12CodeW: Dollars,                   // Employer Contribution Worksheet Line 1 (2025 W-2 Box 12, code W)
    priorYearEmployerContribInW2: Dollars,   // Employer Contribution Worksheet Line 2 (2024 contrib in 2025 W-2)
    nextYearEmployerContribFor2025: Dollars, // Employer Contribution Worksheet Line 4 (2025 contrib made in 2026)
    qualifiedHsaFundingDist: Dollars,        // Line 10: § 408(d)(9) direct IRA-to-HSA transfer

    // Distributions (Part II, Lines 14a, 14b, 15)
    totalDistributions: Dollars,             // Line 14a: Form 1099-SA box 1 (incl. deemed distributions)
    rolloversAndExcessWithdrawn: Dollars,    // Line 14b: § 223(f)(5) rollovers + § 223(f)(3) timely excess withdrawals
    qualifiedMedicalExpenses: Dollars,       // Line 15: § 223(d)(2) unreimbursed qualified medical expenses

    // Additional 20% tax exceptions (Part II, Lines 17a, 17b; § 223(f)(4))
    isAge65OrOlder: bool,                    // § 223(f)(4)(C): age 65+ for all distributions
    isDisabled: bool,                        // § 223(f)(4)(B): disabled per § 72(m)(7)
    isDeceased: bool,                        // § 223(f)(4)(B): death of account beneficiary
    partialExceptedTaxableDist: Dollars      // Portion of Line 16 meeting an exception started mid-year
  )

  predicate ValidFacts(f: Facts) {
    f.selfOnlyMonthsEligible >= 0 &&
    f.familyMonthsEligible >= 0 &&
    f.selfOnlyMonthsEligible + f.familyMonthsEligible <= MONTHS_IN_YEAR &&
    f.ageAtEndOfYear >= 0 &&
    f.agreedFamilyShareToSelf >= -1 &&
    f.individualContributions >= 0 &&
    f.selfArcherMsaContributions >= 0 &&
    f.spouseArcherMsaContributions >= 0 &&
    f.w2Box12CodeW >= 0 &&
    f.priorYearEmployerContribInW2 >= 0 &&
    f.nextYearEmployerContribFor2025 >= 0 &&
    f.qualifiedHsaFundingDist >= 0 &&
    f.totalDistributions >= 0 &&
    f.rolloversAndExcessWithdrawn >= 0 &&
    f.rolloversAndExcessWithdrawn <= f.totalDistributions &&
    f.qualifiedMedicalExpenses >= 0 &&
    f.partialExceptedTaxableDist >= 0 &&
    (f.lastMonthRuleApplies ==> (!f.medicareInLastMonth && f.lastMonthCoverage != NoneCoverage)) &&
    (f.isAge65OrOlder ==> f.ageAtEndOfYear >= PENALTY_EXCEPTION_AGE) &&
    (f.familyMonthsEligible > 0 && f.isMarried ==> f.eitherSpouseHadFamilyCoverage)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    // Part I — HSA Contributions and Deduction
    line1Coverage: CoverageType,
    line3ContributionLimit: Dollars,
    line4ArcherMsa: Dollars,
    line5LimitAfterArcherMsa: Dollars,
    line6SpousalAdjustedLimit: Dollars,
    line7Age55CatchUpMarriedFamily: Dollars,
    line8TotalLimit: Dollars,
    line9EmployerContributions: Dollars,
    line10QualifiedHsaFundingDist: Dollars,
    line11TotalOtherContributions: Dollars,
    line12NetContributionLimit: Dollars,
    line13HsaDeduction: Dollars,

    // Part II — HSA Distributions
    line14aTotalDistributions: Dollars,
    line14bRolloversAndExcessWithdrawn: Dollars,
    line14cNetDistributions: Dollars,
    line15QualifiedMedicalExpenses: Dollars,
    line16TaxableDistributions: Dollars,
    line17aExceptionBoxChecked: bool,
    line17bAdditionalTax20Pct: Dollars
  )

  // =========================================================================
  // 4. Clause-Atomic Statutory Functions
  // =========================================================================

  // --- Annual Statutory Limits & HDHP Qualification ---

  // Block: irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01; usc-26-2025::sec::s223::b-2
  function Clause_223_b2_SelfOnlyLimit(p: Policy): Dollars {
    match p.thresholdSchedule {
      case Form8889TY2025Indexed => SELF_ONLY_LIMIT_2025
      case StatutoryUnindexedBase => SELF_ONLY_LIMIT_BASE
    }
  }

  // Block: irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01; usc-26-2025::sec::s223::b-2
  function Clause_223_b2_FamilyLimit(p: Policy): Dollars {
    match p.thresholdSchedule {
      case Form8889TY2025Indexed => FAMILY_LIMIT_2025
      case StatutoryUnindexedBase => FAMILY_LIMIT_BASE
    }
  }

  // Block: irs-8889-inst-2025::sec::high-deductible-health-plan::b01; usc-26-2025::sec::s223::c-2-A
  function Clause_223_c2A_MinDeductible(cov: CoverageType, p: Policy): Dollars {
    match cov {
      case SelfOnly =>
        match p.thresholdSchedule {
          case Form8889TY2025Indexed => HDHP_MIN_DED_SELF_2025
          case StatutoryUnindexedBase => HDHP_MIN_DED_SELF_BASE
        }
      case Family =>
        match p.thresholdSchedule {
          case Form8889TY2025Indexed => HDHP_MIN_DED_FAMILY_2025
          case StatutoryUnindexedBase => HDHP_MIN_DED_FAMILY_BASE
        }
      case NoneCoverage => 0
    }
  }

  // Block: irs-8889-inst-2025::sec::high-deductible-health-plan::b01; usc-26-2025::sec::s223::c-2-A
  function Clause_223_c2A_MaxOutOfPocket(cov: CoverageType, p: Policy): Dollars {
    match cov {
      case SelfOnly =>
        match p.thresholdSchedule {
          case Form8889TY2025Indexed => HDHP_MAX_OOP_SELF_2025
          case StatutoryUnindexedBase => HDHP_MAX_OOP_SELF_BASE
        }
      case Family =>
        match p.thresholdSchedule {
          case Form8889TY2025Indexed => HDHP_MAX_OOP_FAMILY_2025
          case StatutoryUnindexedBase => HDHP_MAX_OOP_FAMILY_BASE
        }
      case NoneCoverage => 0
    }
  }

  // Block: usc-26-2025::sec::s223::c-2-A; irs-8889-inst-2025::sec::high-deductible-health-plan::b01
  predicate Clause_223_c2A_IsValidHdhp(cov: CoverageType, annualDeductible: Dollars, maxOop: Dollars, p: Policy) {
    cov != NoneCoverage &&
    annualDeductible >= Clause_223_c2A_MinDeductible(cov, p) &&
    maxOop <= Clause_223_c2A_MaxOutOfPocket(cov, p)
  }

  // --- Eligibility & Catch-Up Helpers ---

  // Block: usc-26-2025::sec::s223::b-1; usc-26-2025::sec::s223::b-7
  function Clause_223_b1_EligibleMonths(f: Facts): int {
    f.selfOnlyMonthsEligible + f.familyMonthsEligible
  }

  // Block: usc-26-2025::sec::s223::b-3
  predicate Clause_223_b3_IsAge55OrOlder(f: Facts) {
    f.ageAtEndOfYear >= CATCH_UP_AGE_THRESHOLD
  }

  // Block: irs-8889-inst-2025::sec::line-3::b03; irs-8889-inst-2025::sec::line-7::b01
  predicate Clause_223_b3_CatchUpBelongsOnLine7(f: Facts) {
    f.isMarried && f.eitherSpouseHadFamilyCoverage
  }

  // Block: usc-26-2025::sec::s223::b-6; irs-8889-inst-2025::sec::figuring-your-hsa-deduction::b01
  predicate Clause_223_b6_DependentDenial(f: Facts) {
    f.isDependentOfAnother
  }

  // Block: usc-26-2025::sec::s223::b-3; irs-8889-inst-2025::sec::line-3::b02
  function Clause_223_b3_CatchUpMonthlySumInLine3(f: Facts): Dollars {
    if Clause_223_b3_IsAge55OrOlder(f) && !Clause_223_b3_CatchUpBelongsOnLine7(f)
    then Clause_223_b1_EligibleMonths(f) * CATCH_UP_AGE_55
    else 0
  }

  // Block: usc-26-2025::sec::s223::b-3; irs-8889-inst-2025::sec::line-3::b02
  function Clause_223_b3_CatchUpFullInLine3(f: Facts): Dollars {
    if Clause_223_b3_IsAge55OrOlder(f) && !Clause_223_b3_CatchUpBelongsOnLine7(f)
    then CATCH_UP_AGE_55
    else 0
  }

  // --- Form 8889 Part I: HSA Contributions and Deduction ---

  // Block: usc-26-2025::sec::s223::b-2; irs-8889-inst-2025::sec::figure-line-3-limitation-chart::b01
  function Clause_223_b2_MonthlyBaseSum(f: Facts, p: Policy): Dollars {
    f.selfOnlyMonthsEligible * Clause_223_b2_SelfOnlyLimit(p) +
    f.familyMonthsEligible * Clause_223_b2_FamilyLimit(p)
  }

  // Block: usc-26-2025::sec::s223::b-1; irs-8889-inst-2025::sec::amount-from::b01
  function Clause_223_b2_MonthlyProratedLine3(f: Facts, p: Policy): Dollars {
    RoundRatio(Clause_223_b2_MonthlyBaseSum(f, p) + Clause_223_b3_CatchUpMonthlySumInLine3(f), MONTHS_IN_YEAR)
  }

  // Block: usc-26-2025::sec::s223::b-8-A; irs-8889-inst-2025::sec::line-3::b01
  function Clause_223_b8A_LastMonthFullLine3(f: Facts, p: Policy): Dollars {
    var base := match f.lastMonthCoverage {
      case SelfOnly => Clause_223_b2_SelfOnlyLimit(p)
      case Family => Clause_223_b2_FamilyLimit(p)
      case NoneCoverage => 0
    };
    if f.lastMonthCoverage == NoneCoverage then 0 else base + Clause_223_b3_CatchUpFullInLine3(f)
  }

  // Block: irs-8889-inst-2025::sec::line-3::b01; irs-8889-inst-2025::sec::line-3::b02
  function Clause_8889_Line3_Limit(f: Facts, p: Policy): Dollars {
    var monthly := Clause_223_b2_MonthlyProratedLine3(f, p);
    if f.lastMonthRuleApplies && !f.medicareInLastMonth
    then Max(monthly, Clause_223_b8A_LastMonthFullLine3(f, p))
    else monthly
  }

  // Block: usc-26-2025::sec::s223::b-4; usc-26-2025::sec::s223::b-5; irs-8889-face-2025::sec::face-part-i::b01
  function Clause_223_b4A_Line4_ArcherMsa(f: Facts): Dollars {
    if f.isMarried && f.eitherSpouseHadFamilyCoverage
    then f.selfArcherMsaContributions + f.spouseArcherMsaContributions
    else f.selfArcherMsaContributions
  }

  // Block: irs-8889-face-2025::sec::face-part-i::b02
  function Clause_8889_Line5_AfterArcherMsa(f: Facts, p: Policy): Dollars {
    Pos(Clause_8889_Line3_Limit(f, p) - Clause_223_b4A_Line4_ArcherMsa(f))
  }

  // Block: irs-8889-inst-2025::sec::line-6::b01
  function Clause_223_b5_FamilyLine3Portion(f: Facts, p: Policy): Dollars {
    var monthlyFam := RoundRatio(f.familyMonthsEligible * Clause_223_b2_FamilyLimit(p), MONTHS_IN_YEAR);
    if f.lastMonthRuleApplies && !f.medicareInLastMonth && f.lastMonthCoverage == Family
    then Clause_223_b2_FamilyLimit(p)
    else monthlyFam
  }

  // Block: usc-26-2025::sec::s223::b-5; irs-8889-inst-2025::sec::line-6::b01; irs-8889-inst-2025::sec::line-6::b02
  function Clause_223_b5_Line6_SpousalAdjustedLimit(f: Facts, p: Policy): Dollars {
    var line5 := Clause_8889_Line5_AfterArcherMsa(f, p);
    if f.isMarried && f.eitherSpouseHadFamilyCoverage && f.spousesHaveSeparateHsas then
      var line3 := Clause_8889_Line3_Limit(f, p);
      var famLine3 := Min(Clause_223_b5_FamilyLine3Portion(f, p), line3);
      var famLine5 := Pos(famLine3 - Clause_223_b4A_Line4_ArcherMsa(f));
      var myFamilyShare :=
        if f.agreedFamilyShareToSelf < 0
        then RoundRatio(famLine5, 2)
        else Min(f.agreedFamilyShareToSelf, famLine5);
      var otherLimit := Pos(line5 - famLine5);
      Min(line5, myFamilyShare + otherLimit)
    else
      line5
  }

  // Block: irs-8889-inst-2025::sec::line-7::b01; irs-8889-inst-2025::sec::additional-contribution-amount-worksheet::b01
  function Clause_223_b3_Line7_MarriedFamilyCatchUp(f: Facts): Dollars {
    if Clause_223_b3_IsAge55OrOlder(f) && Clause_223_b3_CatchUpBelongsOnLine7(f) then
      if f.lastMonthRuleApplies && !f.medicareInLastMonth
      then CATCH_UP_AGE_55
      else RoundRatio(CATCH_UP_AGE_55 * Clause_223_b1_EligibleMonths(f), MONTHS_IN_YEAR)
    else
      0
  }

  // Block: irs-8889-face-2025::sec::face-part-i::b02
  function Clause_8889_Line8_TotalLimit(f: Facts, p: Policy): Dollars {
    Clause_223_b5_Line6_SpousalAdjustedLimit(f, p) + Clause_223_b3_Line7_MarriedFamilyCatchUp(f)
  }

  // Block: usc-26-2025::sec::s223::b-4; irs-8889-inst-2025::sec::employer-contribution-worksheet::b01
  function Clause_223_b4B_Line9_EmployerContributions(f: Facts): Dollars {
    Pos(f.w2Box12CodeW - f.priorYearEmployerContribInW2) + f.nextYearEmployerContribFor2025
  }

  // Block: usc-26-2025::sec::s223::b-4; irs-8889-inst-2025::sec::line-10::b01
  function Clause_223_b4C_Line10_QualifiedFundingDist(f: Facts): Dollars {
    Pos(f.qualifiedHsaFundingDist)
  }

  // Block: irs-8889-face-2025::sec::face-part-i::b02
  function Clause_8889_Line11_TotalOtherContributions(f: Facts): Dollars {
    Clause_223_b4B_Line9_EmployerContributions(f) + Clause_223_b4C_Line10_QualifiedFundingDist(f)
  }

  // Block: usc-26-2025::sec::s223::b-4; irs-8889-face-2025::sec::face-part-i::b02
  function Clause_8889_Line12_NetLimit(f: Facts, p: Policy): Dollars {
    Pos(Clause_8889_Line8_TotalLimit(f, p) - Clause_8889_Line11_TotalOtherContributions(f))
  }

  // Block: usc-26-2025::sec::s223::a; usc-26-2025::sec::s223::b-6; irs-8889-inst-2025::sec::line-13::b01
  function Clause_223_a_Line13_Deduction(f: Facts, p: Policy): Dollars {
    if Clause_223_b6_DependentDenial(f)
    then 0
    else Min(Pos(f.individualContributions), Clause_8889_Line12_NetLimit(f, p))
  }

  // --- Auxiliary Part I Excess Contribution Clauses (Form 5329 / Other Income) ---

  // Block: irs-8889-inst-2025::sec::excess-contributions-you-make::b01
  function Clause_8889_ExcessIndividualContrib(f: Facts, p: Policy): Dollars {
    Pos(Pos(f.individualContributions) - Clause_223_a_Line13_Deduction(f, p))
  }

  // Block: irs-8889-inst-2025::sec::excess-employer-contributions::b01
  function Clause_8889_ExcessEmployerContrib(f: Facts, p: Policy): Dollars {
    var limitAfterFundingDist := Pos(Clause_8889_Line8_TotalLimit(f, p) - Clause_223_b4C_Line10_QualifiedFundingDist(f));
    Pos(Clause_223_b4B_Line9_EmployerContributions(f) - limitAfterFundingDist)
  }

  // --- Form 8889 Part II: HSA Distributions ---

  // Block: irs-8889-inst-2025::sec::part-ii-hsa-distributions::b01
  function Clause_223_f_Line14a_TotalDistributions(f: Facts): Dollars {
    Pos(f.totalDistributions)
  }

  // Block: usc-26-2025::sec::s223::f-3; usc-26-2025::sec::s223::f-5; irs-8889-inst-2025::sec::line-14b::b01
  function Clause_223_f3_f5_Line14b_RolloversAndExcessWithdrawn(f: Facts): Dollars {
    Min(Pos(f.rolloversAndExcessWithdrawn), Clause_223_f_Line14a_TotalDistributions(f))
  }

  // Block: irs-8889-face-2025::sec::face-part-ii::b01
  function Clause_8889_Line14c_NetDistributions(f: Facts): Dollars {
    Pos(Clause_223_f_Line14a_TotalDistributions(f) - Clause_223_f3_f5_Line14b_RolloversAndExcessWithdrawn(f))
  }

  // Block: usc-26-2025::sec::s223::d-2-A; usc-26-2025::sec::s223::f-1; irs-8889-inst-2025::sec::line-15::b01
  function Clause_223_f1_Line15_QualifiedMedicalExpenses(f: Facts): Dollars {
    Pos(f.qualifiedMedicalExpenses)
  }

  // Block: usc-26-2025::sec::s223::f-2; irs-8889-face-2025::sec::face-part-ii::b01
  function Clause_223_f2_Line16_TaxableDistributions(f: Facts): Dollars {
    Pos(Clause_8889_Line14c_NetDistributions(f) - Clause_223_f1_Line15_QualifiedMedicalExpenses(f))
  }

  // Block: usc-26-2025::sec::s223::f-4; irs-8889-inst-2025::sec::exceptions-to-the-additional-20-tax::b01
  predicate Clause_223_f4BC_HasFullPenaltyException(f: Facts) {
    f.isAge65OrOlder || f.isDisabled || f.isDeceased
  }

  // Block: irs-8889-inst-2025::sec::exceptions-to-the-additional-20-tax::b01
  predicate Clause_8889_Line17a_ExceptionBoxChecked(f: Facts) {
    Clause_223_f2_Line16_TaxableDistributions(f) > 0 &&
    (Clause_223_f4BC_HasFullPenaltyException(f) || Pos(f.partialExceptedTaxableDist) > 0)
  }

  // Block: usc-26-2025::sec::s223::f-4
  function Clause_223_f4_TaxableDistSubjectToPenalty(f: Facts): Dollars {
    var line16 := Clause_223_f2_Line16_TaxableDistributions(f);
    if Clause_223_f4BC_HasFullPenaltyException(f)
    then 0
    else Pos(line16 - Min(line16, Pos(f.partialExceptedTaxableDist)))
  }

  // Block: usc-26-2025::sec::s223::f-4; irs-8889-face-2025::sec::face-part-ii::b01
  function Clause_223_f4A_Line17b_AdditionalTax20Pct(f: Facts): Dollars {
    RoundRatio(Clause_223_f4_TaxableDistSubjectToPenalty(f) * ADDITIONAL_TAX_RATE_PCT, 100)
  }

  // --- Auxiliary Part III Last-Month Rule Recapture Tax (10%, § 223(b)(8)(B)) ---

  // Block: usc-26-2025::sec::s223::b-8-B; irs-8889-face-2025::sec::face-part-iii::b01
  function Clause_223_b8B_LastMonthRecaptureTax(excessRecaptureIncome: Dollars, disabledOrDeceased: bool): Dollars {
    if disabledOrDeceased then 0
    else RoundRatio(Pos(excessRecaptureIncome) * LAST_MONTH_RECAPTURE_RATE_PCT, 100)
  }

  // =========================================================================
  // 5. Expected Return Builder & Declarative Compliance Predicate
  // =========================================================================

  function ExpectedReturn(f: Facts, p: Policy := DEFAULT_POLICY): ReturnSnapshot
    requires ValidFacts(f)
  {
    ReturnSnapshot(
      line1Coverage := f.primaryCoverage,
      line3ContributionLimit := Clause_8889_Line3_Limit(f, p),
      line4ArcherMsa := Clause_223_b4A_Line4_ArcherMsa(f),
      line5LimitAfterArcherMsa := Clause_8889_Line5_AfterArcherMsa(f, p),
      line6SpousalAdjustedLimit := Clause_223_b5_Line6_SpousalAdjustedLimit(f, p),
      line7Age55CatchUpMarriedFamily := Clause_223_b3_Line7_MarriedFamilyCatchUp(f),
      line8TotalLimit := Clause_8889_Line8_TotalLimit(f, p),
      line9EmployerContributions := Clause_223_b4B_Line9_EmployerContributions(f),
      line10QualifiedHsaFundingDist := Clause_223_b4C_Line10_QualifiedFundingDist(f),
      line11TotalOtherContributions := Clause_8889_Line11_TotalOtherContributions(f),
      line12NetContributionLimit := Clause_8889_Line12_NetLimit(f, p),
      line13HsaDeduction := Clause_223_a_Line13_Deduction(f, p),
      line14aTotalDistributions := Clause_223_f_Line14a_TotalDistributions(f),
      line14bRolloversAndExcessWithdrawn := Clause_223_f3_f5_Line14b_RolloversAndExcessWithdrawn(f),
      line14cNetDistributions := Clause_8889_Line14c_NetDistributions(f),
      line15QualifiedMedicalExpenses := Clause_223_f1_Line15_QualifiedMedicalExpenses(f),
      line16TaxableDistributions := Clause_223_f2_Line16_TaxableDistributions(f),
      line17aExceptionBoxChecked := Clause_8889_Line17a_ExceptionBoxChecked(f),
      line17bAdditionalTax20Pct := Clause_223_f4A_Line17b_AdditionalTax20Pct(f)
    )
  }

  predicate ReturnObeys_IRC_223(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ValidFacts(f)
  {
    r.line1Coverage == f.primaryCoverage &&
    r.line3ContributionLimit == Clause_8889_Line3_Limit(f, p) &&
    r.line4ArcherMsa == Clause_223_b4A_Line4_ArcherMsa(f) &&
    r.line5LimitAfterArcherMsa == Clause_8889_Line5_AfterArcherMsa(f, p) &&
    r.line6SpousalAdjustedLimit == Clause_223_b5_Line6_SpousalAdjustedLimit(f, p) &&
    r.line7Age55CatchUpMarriedFamily == Clause_223_b3_Line7_MarriedFamilyCatchUp(f) &&
    r.line8TotalLimit == Clause_8889_Line8_TotalLimit(f, p) &&
    r.line9EmployerContributions == Clause_223_b4B_Line9_EmployerContributions(f) &&
    r.line10QualifiedHsaFundingDist == Clause_223_b4C_Line10_QualifiedFundingDist(f) &&
    r.line11TotalOtherContributions == Clause_8889_Line11_TotalOtherContributions(f) &&
    r.line12NetContributionLimit == Clause_8889_Line12_NetLimit(f, p) &&
    r.line13HsaDeduction == Clause_223_a_Line13_Deduction(f, p) &&
    r.line14aTotalDistributions == Clause_223_f_Line14a_TotalDistributions(f) &&
    r.line14bRolloversAndExcessWithdrawn == Clause_223_f3_f5_Line14b_RolloversAndExcessWithdrawn(f) &&
    r.line14cNetDistributions == Clause_8889_Line14c_NetDistributions(f) &&
    r.line15QualifiedMedicalExpenses == Clause_223_f1_Line15_QualifiedMedicalExpenses(f) &&
    r.line16TaxableDistributions == Clause_223_f2_Line16_TaxableDistributions(f) &&
    r.line17aExceptionBoxChecked == Clause_8889_Line17a_ExceptionBoxChecked(f) &&
    r.line17bAdditionalTax20Pct == Clause_223_f4A_Line17b_AdditionalTax20Pct(f)
  }

  // =========================================================================
  // 6. Sound & Complete Runtime Return Checker
  // =========================================================================

  function Check_IRC_223(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_223(f, r, p)| == 0 <==> ReturnObeys_IRC_223(f, r, p)
  {
    var e := ExpectedReturn(f, p);
    (if r.line1Coverage != e.line1Coverage then
       [ClauseViolation("IRC 223", "Form 8889 Line 1", "HDHP coverage type mismatch", 0, 0)] else []) +
    (if r.line3ContributionLimit != e.line3ContributionLimit then
       [ClauseViolation("IRC 223(b)(1)-(3),(8)", "Form 8889 Line 3", "Annual contribution limit mismatch", e.line3ContributionLimit, r.line3ContributionLimit)] else []) +
    (if r.line4ArcherMsa != e.line4ArcherMsa then
       [ClauseViolation("IRC 223(b)(4)(A),(5)", "Form 8889 Line 4", "Archer MSA contribution reduction mismatch", e.line4ArcherMsa, r.line4ArcherMsa)] else []) +
    (if r.line5LimitAfterArcherMsa != e.line5LimitAfterArcherMsa then
       [ClauseViolation("IRC 223(b)(4)(A)", "Form 8889 Line 5", "Limit after Archer MSA mismatch", e.line5LimitAfterArcherMsa, r.line5LimitAfterArcherMsa)] else []) +
    (if r.line6SpousalAdjustedLimit != e.line6SpousalAdjustedLimit then
       [ClauseViolation("IRC 223(b)(5)", "Form 8889 Line 6", "Spousal allocated family limit mismatch", e.line6SpousalAdjustedLimit, r.line6SpousalAdjustedLimit)] else []) +
    (if r.line7Age55CatchUpMarriedFamily != e.line7Age55CatchUpMarriedFamily then
       [ClauseViolation("IRC 223(b)(3)", "Form 8889 Line 7", "Age 55+ married family catch-up mismatch", e.line7Age55CatchUpMarriedFamily, r.line7Age55CatchUpMarriedFamily)] else []) +
    (if r.line8TotalLimit != e.line8TotalLimit then
       [ClauseViolation("IRC 223(b)(1),(3),(5)", "Form 8889 Line 8", "Total contribution limit (Line 6 + Line 7) mismatch", e.line8TotalLimit, r.line8TotalLimit)] else []) +
    (if r.line9EmployerContributions != e.line9EmployerContributions then
       [ClauseViolation("IRC 223(b)(4)(B)", "Form 8889 Line 9", "Employer HSA contributions (W-2 Box 12 W) mismatch", e.line9EmployerContributions, r.line9EmployerContributions)] else []) +
    (if r.line10QualifiedHsaFundingDist != e.line10QualifiedHsaFundingDist then
       [ClauseViolation("IRC 223(b)(4)(C)", "Form 8889 Line 10", "Qualified HSA funding distribution mismatch", e.line10QualifiedHsaFundingDist, r.line10QualifiedHsaFundingDist)] else []) +
    (if r.line11TotalOtherContributions != e.line11TotalOtherContributions then
       [ClauseViolation("IRC 223(b)(4)(B)-(C)", "Form 8889 Line 11", "Sum of employer and funding distributions mismatch", e.line11TotalOtherContributions, r.line11TotalOtherContributions)] else []) +
    (if r.line12NetContributionLimit != e.line12NetContributionLimit then
       [ClauseViolation("IRC 223(b)(4)", "Form 8889 Line 12", "Net contribution limit (Line 8 - Line 11) mismatch", e.line12NetContributionLimit, r.line12NetContributionLimit)] else []) +
    (if r.line13HsaDeduction != e.line13HsaDeduction then
       [ClauseViolation("IRC 223(a),(b)(6)", "Form 8889 Line 13", "HSA deduction mismatch", e.line13HsaDeduction, r.line13HsaDeduction)] else []) +
    (if r.line14aTotalDistributions != e.line14aTotalDistributions then
       [ClauseViolation("IRC 223(f)", "Form 8889 Line 14a", "Total HSA distributions mismatch", e.line14aTotalDistributions, r.line14aTotalDistributions)] else []) +
    (if r.line14bRolloversAndExcessWithdrawn != e.line14bRolloversAndExcessWithdrawn then
       [ClauseViolation("IRC 223(f)(3),(5)", "Form 8889 Line 14b", "Rollovers and timely excess withdrawals mismatch", e.line14bRolloversAndExcessWithdrawn, r.line14bRolloversAndExcessWithdrawn)] else []) +
    (if r.line14cNetDistributions != e.line14cNetDistributions then
       [ClauseViolation("IRC 223(f)", "Form 8889 Line 14c", "Net HSA distributions mismatch", e.line14cNetDistributions, r.line14cNetDistributions)] else []) +
    (if r.line15QualifiedMedicalExpenses != e.line15QualifiedMedicalExpenses then
       [ClauseViolation("IRC 223(d)(2),(f)(1)", "Form 8889 Line 15", "Qualified medical expenses mismatch", e.line15QualifiedMedicalExpenses, r.line15QualifiedMedicalExpenses)] else []) +
    (if r.line16TaxableDistributions != e.line16TaxableDistributions then
       [ClauseViolation("IRC 223(f)(2)", "Form 8889 Line 16", "Taxable HSA distributions mismatch", e.line16TaxableDistributions, r.line16TaxableDistributions)] else []) +
    (if r.line17aExceptionBoxChecked != e.line17aExceptionBoxChecked then
       [ClauseViolation("IRC 223(f)(4)(B)-(C)", "Form 8889 Line 17a", "Penalty exception checkbox mismatch", if e.line17aExceptionBoxChecked then 1 else 0, if r.line17aExceptionBoxChecked then 1 else 0)] else []) +
    (if r.line17bAdditionalTax20Pct != e.line17bAdditionalTax20Pct then
       [ClauseViolation("IRC 223(f)(4)(A)", "Form 8889 Line 17b", "Additional 20% tax mismatch", e.line17bAdditionalTax20Pct, r.line17bAdditionalTax20Pct)] else [])
  }

  // Secondary checker: § 223(c)(2)(A) HDHP minimum deductible & maximum OOP qualification.
  function Check_IRC_223_HdhpQualification(
    cov: CoverageType,
    annualDeductible: Dollars,
    maxOop: Dollars,
    reportedValidHdhp: bool,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation> {
    var expectedValid := Clause_223_c2A_IsValidHdhp(cov, annualDeductible, maxOop, p);
    if reportedValidHdhp == expectedValid then []
    else [ClauseViolation("IRC 223(c)(2)(A)", "HDHP Qualification",
      "HDHP minimum deductible or maximum out-of-pocket qualification mismatch",
      if expectedValid then 1 else 0, if reportedValidHdhp then 1 else 0)]
  }

  // Secondary checker: Form 8889 / Form 5329 excess individual and employer HSA contributions.
  function Check_IRC_223_ExcessContributions(
    f: Facts,
    reportedExcessIndividual: Dollars,
    reportedExcessEmployer: Dollars,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    requires ValidFacts(f)
  {
    var expInd := Clause_8889_ExcessIndividualContrib(f, p);
    var expEmp := Clause_8889_ExcessEmployerContrib(f, p);
    (if reportedExcessIndividual != expInd then
      [ClauseViolation("IRC 223 / 4973", "Excess Individual Contrib", "Excess individual HSA contribution mismatch", expInd, reportedExcessIndividual)] else []) +
    (if reportedExcessEmployer != expEmp then
      [ClauseViolation("IRC 223 / 4973", "Excess Employer Contrib", "Excess employer HSA contribution mismatch", expEmp, reportedExcessEmployer)] else [])
  }

  // Secondary checker: Form 8889 Part III (§ 223(b)(8)(B)) 10% last-month testing-period recapture tax.
  function Check_IRC_223_PartIII_Recapture(
    excessRecaptureIncome: Dollars,
    disabledOrDeceased: bool,
    reportedRecaptureTax: Dollars
  ): seq<ClauseViolation> {
    var expTax := Clause_223_b8B_LastMonthRecaptureTax(excessRecaptureIncome, disabledOrDeceased);
    if reportedRecaptureTax == expTax then []
    else [ClauseViolation("IRC 223(b)(8)(B)", "Form 8889 Part III",
      "10% additional tax on failure to maintain HDHP coverage mismatch", expTax, reportedRecaptureTax)]
  }

  // =========================================================================
  // 6b. Statutory Subdivision Coverage & Citation Manifest
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      TaxCore.ClauseCitation("Clause_223_b2_SelfOnlyLimit", [
        IrsSourceIds.USC_s223__b_2,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__figuring_your_hsa_deduction__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b2_FamilyLimit", [
        IrsSourceIds.USC_s223__b_2,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__figuring_your_hsa_deduction__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_c2A_MinDeductible", [
        IrsSourceIds.USC_s223__c_2_A,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__high_deductible_health_plan__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_c2A_MaxOutOfPocket", [
        IrsSourceIds.USC_s223__c_2_A,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__high_deductible_health_plan__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_c2A_IsValidHdhp", [
        IrsSourceIds.USC_s223__c_2_A,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__high_deductible_health_plan__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b1_EligibleMonths", [
        IrsSourceIds.USC_s223__b_1,
        IrsSourceIds.USC_s223__b_7
      ]),
      TaxCore.ClauseCitation("Clause_223_b3_IsAge55OrOlder", [
        IrsSourceIds.USC_s223__b_3
      ]),
      TaxCore.ClauseCitation("Clause_223_b3_CatchUpBelongsOnLine7", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b03,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_7__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b6_DependentDenial", [
        IrsSourceIds.USC_s223__b_6,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__figuring_your_hsa_deduction__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b3_CatchUpMonthlySumInLine3", [
        IrsSourceIds.USC_s223__b_3,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b3_CatchUpFullInLine3", [
        IrsSourceIds.USC_s223__b_3,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b2_MonthlyBaseSum", [
        IrsSourceIds.USC_s223__b_2,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__figure_line_3_limitation_chart__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b2_MonthlyProratedLine3", [
        IrsSourceIds.USC_s223__b_1,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__amount_from__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b8A_LastMonthFullLine3", [
        IrsSourceIds.USC_s223__b_8_A,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line3_Limit", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b01,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_3__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b4A_Line4_ArcherMsa", [
        IrsSourceIds.USC_s223__b_4,
        IrsSourceIds.USC_s223__b_5,
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line5_AfterArcherMsa", [
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b5_FamilyLine3Portion", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_6__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b5_Line6_SpousalAdjustedLimit", [
        IrsSourceIds.USC_s223__b_5,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_6__b01,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_6__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b3_Line7_MarriedFamilyCatchUp", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_7__b01,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__additional_contribution_amount_worksheet__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line8_TotalLimit", [
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_b4B_Line9_EmployerContributions", [
        IrsSourceIds.USC_s223__b_4,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__employer_contribution_worksheet__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b4C_Line10_QualifiedFundingDist", [
        IrsSourceIds.USC_s223__b_4,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_10__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line11_TotalOtherContributions", [
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line12_NetLimit", [
        IrsSourceIds.USC_s223__b_4,
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_i__b02
      ]),
      TaxCore.ClauseCitation("Clause_223_a_Line13_Deduction", [
        IrsSourceIds.USC_s223__a,
        IrsSourceIds.USC_s223__b_6,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_13__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_ExcessIndividualContrib", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__excess_contributions_you_make__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_ExcessEmployerContrib", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__excess_employer_contributions__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f_Line14a_TotalDistributions", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__part_ii_hsa_distributions__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f3_f5_Line14b_RolloversAndExcessWithdrawn", [
        IrsSourceIds.USC_s223__f_3,
        IrsSourceIds.USC_s223__f_5,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_14b__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line14c_NetDistributions", [
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f1_Line15_QualifiedMedicalExpenses", [
        IrsSourceIds.USC_s223__d_2_A,
        IrsSourceIds.USC_s223__f_1,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__line_15__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f2_Line16_TaxableDistributions", [
        IrsSourceIds.USC_s223__f_2,
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f4BC_HasFullPenaltyException", [
        IrsSourceIds.USC_s223__f_4,
        IrsSourceIds.CORPUS_irs_8889_inst_2025__exceptions_to_the_additional_20_tax__b01
      ]),
      TaxCore.ClauseCitation("Clause_8889_Line17a_ExceptionBoxChecked", [
        IrsSourceIds.CORPUS_irs_8889_inst_2025__exceptions_to_the_additional_20_tax__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_f4_TaxableDistSubjectToPenalty", [
        IrsSourceIds.USC_s223__f_4
      ]),
      TaxCore.ClauseCitation("Clause_223_f4A_Line17b_AdditionalTax20Pct", [
        IrsSourceIds.USC_s223__f_4,
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_ii__b01
      ]),
      TaxCore.ClauseCitation("Clause_223_b8B_LastMonthRecaptureTax", [
        IrsSourceIds.USC_s223__b_8_B,
        IrsSourceIds.CORPUS_irs_8889_face_2025__face_part_iii__b01
      ])
    ]
  }

  function OutOfScopeSubdivisions(): seq<TaxCore.OutOfScopeBlock> {
    [
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_A, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_B, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_C, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_D, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_E_cont, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_E_i, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_E_ii, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_1_E_iii, "Eligible individual coverage rules (non-HDHP disqualifying coverage, VA/IHS exceptions) under § 223(c)(1) are upstream monthly eligibility facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_B, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_C, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_D, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_E, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_F, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_G, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_2_H, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_3, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_4, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__c_5, "HDHP preventive care, telehealth, network, and permitted insurance definitions under § 223(c)(2)-(5) are upstream plan-qualification facts."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1_A, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1_B, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1_C, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1_D, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_1_E, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_2_B, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_2_C, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_2_D, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_3, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__d_4, "HSA trust governance, custodian qualification, and detailed qualified medical expense definitions under § 223(d) are upstream."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__e, "Tax-exempt status of HSA trusts and prohibited transaction disqualification rules under § 223(e) are outside Form 8889 scope."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__f_6, "HSA divorce transfers, beneficiary death transfers, and coordination rules under § 223(f)(6)-(8) are outside Form 8889 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__f_7, "HSA divorce transfers, beneficiary death transfers, and coordination rules under § 223(f)(6)-(8) are outside Form 8889 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__f_8_A, "HSA divorce transfers, beneficiary death transfers, and coordination rules under § 223(f)(6)-(8) are outside Form 8889 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__f_8_B_i, "HSA divorce transfers, beneficiary death transfers, and coordination rules under § 223(f)(6)-(8) are outside Form 8889 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__f_8_B_ii, "HSA divorce transfers, beneficiary death transfers, and coordination rules under § 223(f)(6)-(8) are outside Form 8889 Parts I-II."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__g_1, "Annual cost-of-living adjustment indexing formula under § 223(g) is captured via ACTIVE_223_COLA_RULE for TY 2025."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__g_2, "Annual cost-of-living adjustment indexing formula under § 223(g) is captured via ACTIVE_223_COLA_RULE for TY 2025."),
      TaxCore.OutOfScopeBlock(IrsSourceIds.USC_s223__h, "Trustee/employer information reporting requirements (Forms 5498-SA/1099-SA) under § 223(h) are outside Form 8889 math.")
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    TaxCore.ModuleCoverage(
      moduleName := "IRC_223_HSA",
      coveredSections := [IrsSourceIds.SEC_USC_s223],
      clauseCitations := ClauseCitations(),
      outOfScope := OutOfScopeSubdivisions()
    )
  }

  // =========================================================================
  // 7. Machine-Checked Z3 Verification Lemmas
  // =========================================================================

  // 1. Deduction bounded by Line 12, by (Line 8 - Line 9), and by Line 2
  lemma Lemma_DeductionBoundedByLimitMinusEmployerContrib(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures Clause_223_a_Line13_Deduction(f, p) <= Clause_8889_Line12_NetLimit(f, p)
    ensures Clause_223_a_Line13_Deduction(f, p) <= Pos(Clause_8889_Line8_TotalLimit(f, p) - Clause_223_b4B_Line9_EmployerContributions(f))
    ensures Clause_223_a_Line13_Deduction(f, p) <= f.individualContributions
  {}

  // 2. Age 65+ waives 20% additional tax (§ 223(f)(4)(C))
  lemma Lemma_Age65PlusZeroPenalty(f: Facts)
    requires ValidFacts(f)
    requires f.isAge65OrOlder
    ensures Clause_223_f4_TaxableDistSubjectToPenalty(f) == 0
    ensures Clause_223_f4A_Line17b_AdditionalTax20Pct(f) == 0
  {}

  // 3. Disability or death waives 20% additional tax (§ 223(f)(4)(B))
  lemma Lemma_DisabledOrDeceasedZeroPenalty(f: Facts)
    requires ValidFacts(f)
    requires f.isDisabled || f.isDeceased
    ensures Clause_223_f4_TaxableDistSubjectToPenalty(f) == 0
    ensures Clause_223_f4A_Line17b_AdditionalTax20Pct(f) == 0
  {}

  // 4. Dependents receive zero HSA deduction (§ 223(b)(6))
  lemma Lemma_DependentZeroDeduction(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.isDependentOfAnother
    ensures Clause_223_a_Line13_Deduction(f, p) == 0
  {}

  // 5. Non-negativity of all computed Form 8889 lines
  lemma Lemma_NonNegativity(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var e := ExpectedReturn(f, p);
      e.line3ContributionLimit >= 0 &&
      e.line4ArcherMsa >= 0 &&
      e.line5LimitAfterArcherMsa >= 0 &&
      e.line6SpousalAdjustedLimit >= 0 &&
      e.line7Age55CatchUpMarriedFamily >= 0 &&
      e.line8TotalLimit >= 0 &&
      e.line9EmployerContributions >= 0 &&
      e.line10QualifiedHsaFundingDist >= 0 &&
      e.line11TotalOtherContributions >= 0 &&
      e.line12NetContributionLimit >= 0 &&
      e.line13HsaDeduction >= 0 &&
      e.line14aTotalDistributions >= 0 &&
      e.line14bRolloversAndExcessWithdrawn >= 0 &&
      e.line14cNetDistributions >= 0 &&
      e.line15QualifiedMedicalExpenses >= 0 &&
      e.line16TaxableDistributions >= 0 &&
      e.line17bAdditionalTax20Pct >= 0
  {
    var catchUpSum := Clause_223_b3_CatchUpMonthlySumInLine3(f);
    var baseSum := Clause_223_b2_MonthlyBaseSum(f, p);
    assert baseSum >= 0;
    assert catchUpSum >= 0;
    RoundRatioNonNeg(baseSum + catchUpSum, MONTHS_IN_YEAR);
    if f.isMarried && f.eitherSpouseHadFamilyCoverage && f.spousesHaveSeparateHsas {
      var famBase := f.familyMonthsEligible * Clause_223_b2_FamilyLimit(p);
      assert famBase >= 0;
      RoundRatioNonNeg(famBase, MONTHS_IN_YEAR);
      var line3 := Clause_8889_Line3_Limit(f, p);
      var famLine3 := Min(Clause_223_b5_FamilyLine3Portion(f, p), line3);
      var famLine5 := Pos(famLine3 - Clause_223_b4A_Line4_ArcherMsa(f));
      RoundRatioNonNeg(famLine5, 2);
    }
    if Clause_223_b3_IsAge55OrOlder(f) && Clause_223_b3_CatchUpBelongsOnLine7(f) {
      RoundRatioNonNeg(CATCH_UP_AGE_55 * Clause_223_b1_EligibleMonths(f), MONTHS_IN_YEAR);
    }
    RoundRatioNonNeg(Clause_223_f4_TaxableDistSubjectToPenalty(f) * ADDITIONAL_TAX_RATE_PCT, 100);
  }

  // 6. Uniqueness (zero loophole): any two compliant returns are identical
  lemma Lemma_Uniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_223(f, r1, p) && ReturnObeys_IRC_223(f, r2, p)
    ensures r1 == r2
  {}

  // 7. Monotonicity: higher W-2 Box 12 code W employer contributions weakly reduce Line 12 & Line 13
  lemma Lemma_EmployerContribMonotone(f1: Facts, f2: Facts, p: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f2 == f1.(w2Box12CodeW := f2.w2Box12CodeW)
    requires f1.w2Box12CodeW <= f2.w2Box12CodeW
    ensures Clause_223_b4B_Line9_EmployerContributions(f1) <= Clause_223_b4B_Line9_EmployerContributions(f2)
    ensures Clause_8889_Line12_NetLimit(f2, p) <= Clause_8889_Line12_NetLimit(f1, p)
    ensures Clause_223_a_Line13_Deduction(f2, p) <= Clause_223_a_Line13_Deduction(f1, p)
  {}

  // 8. Monotonicity: higher qualified medical expenses weakly reduce taxable dist (Line 16) & 20% tax (Line 17b)
  lemma Lemma_QualifiedMedicalExpensesReduceTaxableDist(f1: Facts, f2: Facts)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f2 == f1.(qualifiedMedicalExpenses := f2.qualifiedMedicalExpenses)
    requires f1.qualifiedMedicalExpenses <= f2.qualifiedMedicalExpenses
    ensures Clause_223_f2_Line16_TaxableDistributions(f2) <= Clause_223_f2_Line16_TaxableDistributions(f1)
    ensures Clause_223_f4_TaxableDistSubjectToPenalty(f2) <= Clause_223_f4_TaxableDistSubjectToPenalty(f1)
    ensures Clause_223_f4A_Line17b_AdditionalTax20Pct(f2) <= Clause_223_f4A_Line17b_AdditionalTax20Pct(f1)
  {
    var s1 := Clause_223_f4_TaxableDistSubjectToPenalty(f1);
    var s2 := Clause_223_f4_TaxableDistSubjectToPenalty(f2);
    RoundRatioMonotone(s2 * ADDITIONAL_TAX_RATE_PCT, s1 * ADDITIONAL_TAX_RATE_PCT, 100);
  }

  // 9. Conflict-schedule divergence witness (Form 8889 TY 2025 COLA vs unindexed statutory base)
  lemma Lemma_ColaScheduleDivergence()
    ensures Clause_223_b2_SelfOnlyLimit(Policy(Form8889TY2025Indexed)) == 4300
    ensures Clause_223_b2_SelfOnlyLimit(Policy(StatutoryUnindexedBase)) == 2250
    ensures Clause_223_b2_SelfOnlyLimit(Policy(Form8889TY2025Indexed)) !=
            Clause_223_b2_SelfOnlyLimit(Policy(StatutoryUnindexedBase))
    ensures Clause_223_b2_FamilyLimit(Policy(Form8889TY2025Indexed)) == 8550
    ensures Clause_223_b2_FamilyLimit(Policy(StatutoryUnindexedBase)) == 4500
    ensures Clause_223_b2_FamilyLimit(Policy(Form8889TY2025Indexed)) !=
            Clause_223_b2_FamilyLimit(Policy(StatutoryUnindexedBase))
  {}

  // 10. Soundness of ExpectedReturn
  lemma Lemma_ExpectedReturnObeys(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures ReturnObeys_IRC_223(f, ExpectedReturn(f, p), p)
    ensures |Check_IRC_223(f, ExpectedReturn(f, p), p)| == 0
  {}
}
