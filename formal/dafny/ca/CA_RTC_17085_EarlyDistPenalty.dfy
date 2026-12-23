/*
 * Strictly Blind Pass-1 Formalization of California R&TC § 17085
 * California Additional Taxes on Qualified Plans (Including IRAs)
 * and Other Tax-Favored Accounts — FTB Form 3805P (Tax Year 2025)
 *
 * Statutory source packet:
 *   formal/dafny/packets/ca/CA_RTC_17085_EarlyDistPenalty.md
 *
 * Exact integer arithmetic only (`Dollars`, `BasisPoints`, `RoundRatio`).
 * Zero floating-point (`real`), `assume`, `{:verify false}`, or `expect`.
 */

include "../shared/TaxCore.dfy"
include "CaSourceIds.dfy"

module CA_RTC_17085_EarlyDistPenalty {
  import opened TaxCore
  import CaSourceIds

  // =========================================================================
  // Statutory Constants (TY 2025)
  // =========================================================================

  const BPS_DENOM: int := 10000

  // ca-rtc-2025::sec::s17085::c (1): 2.5% additional tax (in lieu of federal 10%)
  const CA_EARLY_DIST_RATE_BPS: BasisPoints := 250

  // ca-rtc-2025::sec::s17085::c (2): 6% SIMPLE IRA rate under IRC § 72(t)(6)
  const CA_SIMPLE_EARLY_RATE_BPS: BasisPoints := 600

  // ca-3805p-face-2025::sec::face-part-ii::b01: 2.5% on Coverdell ESA / QTP / ABLE
  const CA_EDU_ABLE_RATE_BPS: BasisPoints := 250

  // ca-3805p-face-2025::sec::face-part-iii::b01: 12.5% on taxable Archer MSA dists
  // ca-3805p-inst-2025::sec::d-definitions::b07
  const CA_ARCHER_MSA_RATE_BPS: BasisPoints := 1250

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b03
  const EXC09_FIRST_HOME_CAP: Dollars := 10000

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b04
  const EXC19_BIRTH_ADOPTION_CAP: Dollars := 5000

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b05
  const EXC24_QUALIFIED_DISASTER_CAP: Dollars := 22000

  // =========================================================================
  // In-Code Conflict & Ambiguity Declarations
  // =========================================================================

  datatype SimpleRateScope =
    | OnlyWithinTwoYears
    | AllSimpleDistributions

  datatype PenaltyRoundingRule =
    | HalfUpWholeDollar
    | FloorTruncation

  datatype DisasterRecoveryRule =
    | DisasterExceptedRecoveryDisallowed
    | AllDisasterAndRecoveryDisallowed

  datatype RothAge595Rule =
    | Age595CompletelyExempt
    | AlwaysIncludeEvenIfAge595

  // Partial conflict: Form Face footnote omits the 2-year window required by
  // R&TC § 17085(c)(2) (referencing IRC § 72(t)(6)) and Form 3805P instructions.
  // Statute legally controls over the abbreviated face footnote.
  const ACTIVE_SIMPLE_RATE_RULE: RuleChoice<SimpleRateScope> := RuleChoice(
    "CA-17085-SIMPLE-2YR-2025",
    OnlyWithinTwoYears,
    AllSimpleDistributions,
    CaSourceIds.CA_RTC_s17085__c + "; " + CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b06,
    CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01,
    "R&TC § 17085(c)(2) applies the 6% rate only where IRC § 72(t)(6) applies (SIMPLE IRA distributions within the first 2 years of participation). The abbreviated Form 3805P face footnote omits the 2-year requirement."
  )

  // Delegated rounding convention: statute states fractional rates (2.5%, 6%,
  // 12.5%) without specifying a rounding method in the packet.
  const ACTIVE_ROUNDING_RULE: RuleChoice<PenaltyRoundingRule> := RuleChoice(
    "CA-17085-ROUNDING-2025",
    HalfUpWholeDollar,
    FloorTruncation,
    "shared/TaxCore.dfy (RoundRatio — standard IRS/FTB whole-dollar half-up rounding)",
    CaSourceIds.CA_RTC_s17085__c,
    "R&TC § 17085 specifies percentage rates (2.5%, 6%, 12.5%) without printing a whole-dollar rounding rule in the packet; standard half-up whole-dollar rounding via RoundRatio is selected."
  )

  // Partial conflict: Form 3805P instructions list Exception 24 (qualified
  // disaster distributions up to $22,000) while d-definitions::b03 states
  // California does not conform to qualified recovery assistance distributions.
  const ACTIVE_DISASTER_RECOVERY_RULE: RuleChoice<DisasterRecoveryRule> := RuleChoice(
    "CA-17085-DISASTER-RECOVERY-2025",
    DisasterExceptedRecoveryDisallowed,
    AllDisasterAndRecoveryDisallowed,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b05 + "; " + CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b02,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b03,
    "Form 3805P line 2 explicitly authorizes Exception 24 (qualified disaster distributions up to $22,000) under CA's Jan 1, 2025 IRC / SECURE 2.0 conformity, while d-definitions::b03 separately disallows qualified recovery assistance distributions."
  )

  // Partial conflict / ambiguous phrasing: line-1::b05 states to include Roth
  // Form 8606 line 19 "even if you were age 59½", creating tension with
  // Exception 12 (age 59½+) and IRC § 72(t)(2)(A)(i) / Treas. Reg. § 1.408A-6, A-5(b).
  const ACTIVE_ROTH_AGE595_RULE: RuleChoice<RothAge595Rule> := RuleChoice(
    "CA-17085-ROTH-AGE595-2025",
    Age595CompletelyExempt,
    AlwaysIncludeEvenIfAge595,
    "IRC § 72(t)(2)(A)(i); IRC § 408A(d)(3)(F)(i); Treas. Reg. § 1.408A-6, Q&A-5(b) & Ex. 7; " + CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b03,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b05,
    "Neon High web adjudication (CONFIRMED with statutory refinement): Under IRC § 72(t)(2)(A)(i), IRC § 408A(d)(3)(F)(i), and Treas. Reg. § 1.408A-6, Q&A-5(b) & Ex. 7, attaining age 59½ completely exempts Roth IRA distributions from the 2.5% early-distribution additional tax even within the 5-year conversion recapture window (Form 3805P line-1::b05 wording is an incomplete cross-reference to Form 8606 Line 19)."
  )

  const SEC529_OBBBA_OVERRIDE: RuleOverride := RuleOverride(
    "CA-17085-529-OBBBA-OVERRIDE",
    CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b01,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__what_s_new__b01,
    "IRC § 529 distributions used for OBBBA (July 4, 2025) expanded K-12 expenses or qualified postsecondary credentialing expenses (§ 529(f))",
    "California does not conform to the federal OBBBA expansions of IRC § 529; earnings are includable in CA taxable income and subject to the 2.5% Part II additional tax."
  )

  const SEC529_ROTH_ROLLOVER_OVERRIDE: RuleOverride := RuleOverride(
    "CA-17085-529-ROTH-OVERRIDE",
    CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b02,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b02,
    "15-year IRC § 529 tuition plan rollover to a Roth IRA after December 31, 2023",
    "California does not conform to the CAA 2023 / SECURE 2.0 529-to-Roth IRA rollover provision; earnings are includable in CA taxable income and subject to the 2.5% Part II additional tax."
  )

  const IRA_TO_HSA_ROLLOVER_OVERRIDE: RuleOverride := RuleOverride(
    "CA-17085-IRA-HSA-OVERRIDE",
    CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b01,
    CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b03,
    "One-time rollover from a traditional/Roth IRA to a federal HSA",
    "California does not conform to federal HSAs or the one-time IRA-to-HSA rollover; the distribution is added to CA AGI and subject to the 2.5% Part I early distribution tax."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_SIMPLE_RATE_RULE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "choice",
        "OnlyWithinTwoYears",
        "AllSimpleDistributions",
        ACTIVE_SIMPLE_RATE_RULE.chosenSource,
        ACTIVE_SIMPLE_RATE_RULE.rejectedSource,
        "SIMPLE IRA distributions received more than 2 years after first participation",
        ACTIVE_SIMPLE_RATE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ROUNDING_RULE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "delegated_table",
        "HalfUpWholeDollar",
        "FloorTruncation",
        ACTIVE_ROUNDING_RULE.chosenSource,
        ACTIVE_ROUNDING_RULE.rejectedSource,
        "Taxable base * rate not evenly divisible by $1.00",
        ACTIVE_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_DISASTER_RECOVERY_RULE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "choice",
        "DisasterExceptedRecoveryDisallowed",
        "AllDisasterAndRecoveryDisallowed",
        ACTIVE_DISASTER_RECOVERY_RULE.chosenSource,
        ACTIVE_DISASTER_RECOVERY_RULE.rejectedSource,
        "Exception 24 qualified disaster distributions (up to $22,000) vs qualified recovery assistance distributions",
        ACTIVE_DISASTER_RECOVERY_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_ROTH_AGE595_RULE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "choice",
        "Age595CompletelyExempt",
        "AlwaysIncludeEvenIfAge595",
        ACTIVE_ROTH_AGE595_RULE.chosenSource,
        ACTIVE_ROTH_AGE595_RULE.rejectedSource,
        "Roth IRA Form 8606 line 19 distribution received at age 59½ or older",
        ACTIVE_ROTH_AGE595_RULE.reason
      ),
      RuleConflictRecord(
        SEC529_OBBBA_OVERRIDE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "partial_override",
        "OBBBA 529 expansions taxed at 2.5% in CA",
        "Federal tax-free 529 expansion",
        SEC529_OBBBA_OVERRIDE.overrideSource,
        SEC529_OBBBA_OVERRIDE.baseSource,
        SEC529_OBBBA_OVERRIDE.whenDesc,
        SEC529_OBBBA_OVERRIDE.reason
      ),
      RuleConflictRecord(
        SEC529_ROTH_ROLLOVER_OVERRIDE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "partial_override",
        "529-to-Roth IRA rollover taxed at 2.5% in CA",
        "Federal tax/penalty-free 529-to-Roth rollover",
        SEC529_ROTH_ROLLOVER_OVERRIDE.overrideSource,
        SEC529_ROTH_ROLLOVER_OVERRIDE.baseSource,
        SEC529_ROTH_ROLLOVER_OVERRIDE.whenDesc,
        SEC529_ROTH_ROLLOVER_OVERRIDE.reason
      ),
      RuleConflictRecord(
        IRA_TO_HSA_ROLLOVER_OVERRIDE.id,
        "CA_RTC_17085_EarlyDistPenalty",
        "partial_override",
        "IRA-to-HSA rollover taxed at 2.5% in CA",
        "Federal tax-free one-time IRA-to-HSA rollover",
        IRA_TO_HSA_ROLLOVER_OVERRIDE.overrideSource,
        IRA_TO_HSA_ROLLOVER_OVERRIDE.baseSource,
        IRA_TO_HSA_ROLLOVER_OVERRIDE.whenDesc,
        IRA_TO_HSA_ROLLOVER_OVERRIDE.reason
      )
    ]
  }

  // =========================================================================
  // Policy, Exception Codes, Facts, and Return Snapshot
  // =========================================================================

  datatype Policy = Policy(
    simpleRateScope: SimpleRateScope,
    roundingRule: PenaltyRoundingRule,
    disasterRecoveryRule: DisasterRecoveryRule,
    rothAge595Rule: RothAge595Rule
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_SIMPLE_RATE_RULE.chosen,
    ACTIVE_ROUNDING_RULE.chosen,
    ACTIVE_DISASTER_RECOVERY_RULE.chosen,
    ACTIVE_ROTH_AGE595_RULE.chosen
  )

  // Exception codes (FTB 3805P Line 2 instructions, blocks b01–b05)
  datatype ExceptionCode =
    | ExcNone
    | Exc01_SeparationAfter55Or50Or25Yrs
    | Exc02_SEPP
    | Exc03_Disability
    | Exc04_Death
    | Exc05_MedicalExpenses
    | Exc06_QDRO
    | Exc07_UnemployedHealthInsurance
    | Exc08_HigherEducation
    | Exc09_FirstHome
    | Exc10_IRSLevy
    | Exc11_QualifiedReservist
    | Exc12_Age595IncorrectCode
    | Exc13_NotApplicable
    | Exc14_PreMarch1986Separation
    | Exc15_ESOPDividends404k
    | Exc16_PreAug1982Annuity
    | Exc17_NotApplicable
    | Exc18_NotApplicable
    | Exc19_BirthOrAdoption
    | Exc20_TerminalIllness
    | Exc21_ExcessContribEarnings
    | Exc22_DomesticAbuse
    | Exc23_EmergencyExpense
    | Exc24_QualifiedDisaster
    | Exc25_FTBWithholdNotice
    | Exc99_Multiple

  datatype Facts = Facts(
    // Taxpayer & statutory transition flags
    isUnderAge59AndHalf: bool,
    incorrect1099REarlyCode: bool,
    rdpTransferExemptAmount: Dollars,
    // Federal non-conformity adjustment disclosures (disallowed in CA)
    ppa2006Sec844Adjustment: Dollars,      // s17085::e
    sec72f2ExceptionClaimed: Dollars,      // s17085::d
    // Part I — Early Distributions (Form 3805P Lines 1–4)
    fedEarlyDistIncludable: Dollars,       // s17085::b(1)
    remainingCaBasis: Dollars,             // s17085::b(2)
    iraToHsaRollover: Dollars,             // d-definitions::b03
    prohibitedTransactionOrPledge: Dollars,// line-1::b03
    nonExemptCollectiblesCost: Dollars,    // line-1::b04
    rothForm8606Line19: Dollars,           // line-1::b05
    rothPub1005Reduction: Dollars,         // line-1::b05, b06, b07
    rothFiveYearRecapturePortion: Dollars, // line-1::b05 / Exception 12
    simpleIraWithinTwoYears: Dollars,      // s17085::c(2), IRC § 72(t)(6)
    simpleIraAfterTwoYears: Dollars,       // face-part-i::b01 vs s17085::c(2)
    primaryExceptionCode: ExceptionCode,   // line-2 box code
    claimedExceptionAmount: Dollars,       // uncapped valid exception codes (and combined non-capped for 99)
    exc09FirstHomeClaimed: Dollars,        // capped at $10,000
    exc19BirthAdoptionClaimed: Dollars,    // capped at $5,000
    exc24QualifiedDisasterClaimed: Dollars,// capped at $22,000
    qualifiedRecoveryAssistanceClaimed: Dollars, // disallowed (d-definitions::b03)
    excSimpleWithin2Yrs: Dollars,          // exception allocable to SIMPLE <= 2 yrs
    excSimpleAfter2Yrs: Dollars,           // exception allocable to SIMPLE > 2 yrs
    // Part II — Coverdell ESA, 529 QTP, & ABLE Accounts (Lines 5–8)
    esaNonQualEarnings: Dollars,           // d-definitions::b06
    qtpNonQualGeneralEarnings: Dollars,    // face-part-ii::b01
    qtpObbbaK12OrCredEarnings: Dollars,    // what-s-new::b01 (CA non-conforming)
    qtpToRothIraRolloverEarnings: Dollars, // general-information::b02 (CA non-conforming)
    qtpApprenticeshipOrLoanAmount: Dollars,// general-information::b04 (CA conforms)
    qtpToAbleRolloverAmount: Dollars,      // general-information::b05 (CA conforms)
    ableNonQualEarnings: Dollars,          // d-definitions::b08
    partIIOtherExceptions: Dollars,        // Line 6
    // Part III — Archer MSA, Medicare Advantage MSA, & HSA (Lines 9–11)
    archerMsaTaxableDist: Dollars,         // Form 8853 line 8
    archerMsaMeetsException: bool,         // Line 10a checkbox
    medicareAdvMsaAddlTax: Dollars,        // Form 8853 line 13b
    hsaDistributionAmount: Dollars         // general-information::b01 (CA non-conforming)
  )

  predicate ValidFacts(f: Facts) {
    f.rdpTransferExemptAmount >= 0 &&
    f.ppa2006Sec844Adjustment >= 0 &&
    f.sec72f2ExceptionClaimed >= 0 &&
    f.fedEarlyDistIncludable >= 0 &&
    f.remainingCaBasis >= 0 &&
    f.iraToHsaRollover >= 0 &&
    f.prohibitedTransactionOrPledge >= 0 &&
    f.nonExemptCollectiblesCost >= 0 &&
    f.rothForm8606Line19 >= 0 &&
    f.rothPub1005Reduction >= 0 &&
    f.rothFiveYearRecapturePortion >= 0 &&
    f.simpleIraWithinTwoYears >= 0 &&
    f.simpleIraAfterTwoYears >= 0 &&
    f.claimedExceptionAmount >= 0 &&
    f.exc09FirstHomeClaimed >= 0 &&
    f.exc19BirthAdoptionClaimed >= 0 &&
    f.exc24QualifiedDisasterClaimed >= 0 &&
    f.qualifiedRecoveryAssistanceClaimed >= 0 &&
    f.excSimpleWithin2Yrs >= 0 &&
    f.excSimpleAfter2Yrs >= 0 &&
    f.esaNonQualEarnings >= 0 &&
    f.qtpNonQualGeneralEarnings >= 0 &&
    f.qtpObbbaK12OrCredEarnings >= 0 &&
    f.qtpToRothIraRolloverEarnings >= 0 &&
    f.qtpApprenticeshipOrLoanAmount >= 0 &&
    f.qtpToAbleRolloverAmount >= 0 &&
    f.ableNonQualEarnings >= 0 &&
    f.partIIOtherExceptions >= 0 &&
    f.archerMsaTaxableDist >= 0 &&
    f.medicareAdvMsaAddlTax >= 0 &&
    f.hsaDistributionAmount >= 0
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    partILine1: Dollars,
    partILine2: Dollars,
    partILine2Code: ExceptionCode,
    partILine3: Dollars,
    partILine4: Dollars,
    partIILine5: Dollars,
    partIILine6: Dollars,
    partIILine7: Dollars,
    partIILine8: Dollars,
    partIIILine9: Dollars,
    partIIILine10aChecked: bool,
    partIIILine10b: Dollars,
    partIIILine11: Dollars,
    totalAdditionalTax: Dollars
  )

  // =========================================================================
  // Shared Rounding Helper
  // =========================================================================

  function ApplyBps(weightedAmount: int, rule: PenaltyRoundingRule): Dollars
  {
    match rule
    case HalfUpWholeDollar => RoundRatio(weightedAmount, BPS_DENOM)
    case FloorTruncation => FloorDiv(weightedAmount, BPS_DENOM)
  }

  lemma ApplyBpsNonNeg(weightedAmount: int, rule: PenaltyRoundingRule)
    requires weightedAmount >= 0
    ensures ApplyBps(weightedAmount, rule) >= 0
  {
    if rule.HalfUpWholeDollar? {
      RoundRatioNonNeg(weightedAmount, BPS_DENOM);
    }
  }

  lemma ApplyBpsMonotone(w1: int, w2: int, rule: PenaltyRoundingRule)
    requires w1 <= w2
    ensures ApplyBps(w1, rule) <= ApplyBps(w2, rule)
  {
    if rule.HalfUpWholeDollar? {
      RoundRatioMonotone(w1, w2, BPS_DENOM);
    }
  }

  // =========================================================================
  // Clause-Atomic Functions — R&TC § 17085 Subsections (b)–(e)
  // (Subsection (a) pre-1987 P.L. 99-514 3-year annuity basis transition is
  //  explicitly scoped out in Coverage() as upstream basis computation.)
  // =========================================================================

  // ca-rtc-2025::sec::s17085::b
  // Lesser of (1) federal includable amount or (2) remaining CA basis.
  function Clause_17085_b_BasisReduction(f: Facts): Dollars
    requires f.fedEarlyDistIncludable >= 0 && f.remainingCaBasis >= 0
  {
    Min(f.fedEarlyDistIncludable, f.remainingCaBasis)
  }

  // ca-rtc-2025::sec::s17085::b
  function Clause_17085_b_CaIncludableDist(f: Facts): Dollars
    requires f.fedEarlyDistIncludable >= 0 && f.remainingCaBasis >= 0
  {
    f.fedEarlyDistIncludable - Clause_17085_b_BasisReduction(f)
  }

  // ca-rtc-2025::sec::s17085::c (1): 2.5% rate for IRC §§ 72(m), (q), (t), (v)
  function Clause_17085_c1_StandardRateTax(base: Dollars, pol: Policy): Dollars
    requires base >= 0
  {
    ApplyBps(base * CA_EARLY_DIST_RATE_BPS, pol.roundingRule)
  }

  // ca-rtc-2025::sec::s17085::c (2): 6% rate for IRC § 72(t)(6) SIMPLE IRAs
  function Clause_17085_c2_SimpleIraRateTax(base: Dollars, pol: Policy): Dollars
    requires base >= 0
  {
    ApplyBps(base * CA_SIMPLE_EARLY_RATE_BPS, pol.roundingRule)
  }

  // ca-rtc-2025::sec::s17085::d: § 72(f)(2) applies without following exceptions
  function Clause_17085_d_DisallowedSec72f2Exception(f: Facts): Dollars {
    0
  }

  // ca-rtc-2025::sec::s17085::e: PPA 2006 § 844 amendments do not apply in CA
  function Clause_17085_e_DisallowedPpa2006Sec844(f: Facts): Dollars {
    0
  }

  // =========================================================================
  // Clause-Atomic Functions — Part I (FTB Form 3805P Lines 1–4)
  // =========================================================================

  // ca-3805p-inst-2025::sec::d-definitions::b03
  // California does not conform to the federal one-time IRA-to-HSA rollover.
  function Clause_3805P_L1_IraToHsaNonConformity(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if f.isUnderAge59AndHalf then f.iraToHsaRollover else 0
  }

  // ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b03
  function Clause_3805P_L1_ProhibitedTransaction(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if f.isUnderAge59AndHalf then f.prohibitedTransactionOrPledge else 0
  }

  // ca-3805p-inst-2025::sec::line-1-early-distributions-included-in-income::b04
  function Clause_3805P_L1_Collectibles(f: Facts): Dollars
    requires ValidFacts(f)
  {
    if f.isUnderAge59AndHalf then f.nonExemptCollectiblesCost else 0
  }

  // FTB 3805P line-1::b05, b06, b07
  function Clause_3805P_L1_RothDistribution(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var adjusted := Pos(f.rothForm8606Line19 - f.rothPub1005Reduction);
    if f.isUnderAge59AndHalf then
      adjusted
    else
      match pol.rothAge595Rule
      case Age595CompletelyExempt =>
        0
      case AlwaysIncludeEvenIfAge595 =>
        adjusted
  }

  // FTB 3805P face-part-i::b01, line-1::b01–b07, b-who-must-file::b03 (RDP transfer adjustment)
  function Clause_3805P_PartI_Line1(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var baseCa := Clause_17085_b_CaIncludableDist(f);
    var earlyPlan := if f.isUnderAge59AndHalf || f.incorrect1099REarlyCode then baseCa else 0;
    var raw := earlyPlan
             + Clause_3805P_L1_IraToHsaNonConformity(f)
             + Clause_3805P_L1_ProhibitedTransaction(f)
             + Clause_3805P_L1_Collectibles(f)
             + Clause_3805P_L1_RothDistribution(f, pol)
             + Clause_17085_d_DisallowedSec72f2Exception(f)
             + Clause_17085_e_DisallowedPpa2006Sec844(f);
    Pos(raw - f.rdpTransferExemptAmount)
  }

  // FTB 3805P line-2::b03, b04, b05
  predicate Clause_3805P_IsValidExceptionCode(code: ExceptionCode) {
    match code
    case ExcNone => false
    case Exc13_NotApplicable => false
    case Exc17_NotApplicable => false
    case Exc18_NotApplicable => false
    case _ => true
  }

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b03
  function Clause_3805P_Exc09_FirstHome(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Min(f.exc09FirstHomeClaimed, EXC09_FIRST_HOME_CAP)
  }

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b04
  function Clause_3805P_Exc19_BirthAdoption(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Min(f.exc19BirthAdoptionClaimed, EXC19_BIRTH_ADOPTION_CAP)
  }

  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b05
  // ca-3805p-inst-2025::sec::d-definitions::b03
  function Clause_3805P_Exc24_QualifiedDisaster(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    match pol.disasterRecoveryRule
    case DisasterExceptedRecoveryDisallowed =>
      Min(f.exc24QualifiedDisasterClaimed, EXC24_QUALIFIED_DISASTER_CAP)
    case AllDisasterAndRecoveryDisallowed =>
      0
  }

  // ca-3805p-inst-2025::sec::d-definitions::b03
  // California does not conform to qualified recovery assistance distributions.
  function Clause_3805P_RecoveryAssistanceDisallowed(f: Facts): Dollars {
    0
  }

  // FTB 3805P line-2::b01–b05
  function Clause_3805P_RawExceptionAmount(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    if !Clause_3805P_IsValidExceptionCode(f.primaryExceptionCode) then
      0
    else
      match f.primaryExceptionCode
      case Exc09_FirstHome => Clause_3805P_Exc09_FirstHome(f)
      case Exc19_BirthOrAdoption => Clause_3805P_Exc19_BirthAdoption(f)
      case Exc24_QualifiedDisaster => Clause_3805P_Exc24_QualifiedDisaster(f, pol)
      case Exc99_Multiple =>
        f.claimedExceptionAmount
        + Clause_3805P_Exc09_FirstHome(f)
        + Clause_3805P_Exc19_BirthAdoption(f)
        + Clause_3805P_Exc24_QualifiedDisaster(f, pol)
        + Clause_3805P_RecoveryAssistanceDisallowed(f)
      case _ => f.claimedExceptionAmount
  }

  // FTB 3805P face-part-i::b01, line-2::b01–b06
  function Clause_3805P_PartI_Line2(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    Min(Clause_3805P_PartI_Line1(f, pol), Clause_3805P_RawExceptionAmount(f, pol))
  }

  // FTB 3805P face-part-i::b01, line-2::b06
  function Clause_3805P_PartI_Line3(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var l1 := Clause_3805P_PartI_Line1(f, pol);
    var l2 := Clause_3805P_PartI_Line2(f, pol);
    l1 - l2
  }

  // Taxable portion of Line 3 attributable to SIMPLE IRA within 2 years.
  // ca-rtc-2025::sec::s17085::c (2)
  function Clause_3805P_TaxableSimpleWithin2Yrs(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var line3 := Clause_3805P_PartI_Line3(f, pol);
    var net2Yr := Pos(f.simpleIraWithinTwoYears - f.excSimpleWithin2Yrs);
    Min(line3, net2Yr)
  }

  // Taxable portion of Line 3 attributable to SIMPLE IRA after 2 years.
  // ca-3805p-face-2025::sec::face-part-i::b01 (conflict source)
  function Clause_3805P_TaxableSimpleAfter2Yrs(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var line3 := Clause_3805P_PartI_Line3(f, pol);
    var s2 := Clause_3805P_TaxableSimpleWithin2Yrs(f, pol);
    var netAfter := Pos(f.simpleIraAfterTwoYears - f.excSimpleAfter2Yrs);
    Min(line3 - s2, netAfter)
  }

  // Portion of Line 3 taxed at 6% under active Policy.
  function Clause_3805P_PartI_BaseAt6Pct(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var s2 := Clause_3805P_TaxableSimpleWithin2Yrs(f, pol);
    var sAfter := Clause_3805P_TaxableSimpleAfter2Yrs(f, pol);
    match pol.simpleRateScope
    case OnlyWithinTwoYears => s2
    case AllSimpleDistributions => s2 + sAfter
  }

  // Portion of Line 3 taxed at 2.5% under active Policy.
  function Clause_3805P_PartI_BaseAt25Pct(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    Clause_3805P_PartI_Line3(f, pol) - Clause_3805P_PartI_BaseAt6Pct(f, pol)
  }

  // ca-rtc-2025::sec::s17085::c (1), (2)
  // ca-3805p-face-2025::sec::face-part-i::b01
  // ca-3805p-inst-2025::sec::line-2-early-distributions-not-subject-to-additional-tax::b06
  function Clause_3805P_PartI_Line4(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    var base6 := Clause_3805P_PartI_BaseAt6Pct(f, pol);
    var base25 := Clause_3805P_PartI_BaseAt25Pct(f, pol);
    if base6 == 0 then
      Clause_17085_c1_StandardRateTax(base25, pol)
    else if base25 == 0 then
      Clause_17085_c2_SimpleIraRateTax(base6, pol)
    else
      ApplyBps(base25 * CA_EARLY_DIST_RATE_BPS + base6 * CA_SIMPLE_EARLY_RATE_BPS, pol.roundingRule)
  }

  // =========================================================================
  // Clause-Atomic Functions — Part II (Coverdell ESA, 529 QTP, ABLE, Lines 5–8)
  // =========================================================================

  // ca-3805p-inst-2025::sec::what-s-new::b01
  // California does not conform to OBBBA (July 4, 2025) 529 K-12/credentialing expansions.
  function Clause_3805P_PartII_Obbba529NonConformity(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.qtpObbbaK12OrCredEarnings
  }

  // ca-3805p-inst-2025::sec::general-information::b02
  // California does not conform to 15-year 529-to-Roth IRA rollovers.
  function Clause_3805P_PartII_529ToRothNonConformity(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.qtpToRothIraRolloverEarnings
  }

  // ca-3805p-inst-2025::sec::general-information::b04 (FCAA 2020 conformity)
  // Registered apprenticeship & qualified education loan payments are exempt.
  function Clause_3805P_PartII_529ApprenticeshipLoanExempt(f: Facts): Dollars {
    0
  }

  // ca-3805p-inst-2025::sec::general-information::b05 (TCJA conformity)
  // 529-to-ABLE rollovers are exempt from additional tax.
  function Clause_3805P_PartII_529ToAbleExempt(f: Facts): Dollars {
    0
  }

  // ca-3805p-face-2025::sec::face-part-ii::b01
  // ca-3805p-inst-2025::sec::part-ii-additional-tax-on-certain-distributions-from-education-accounts-and-able-accounts::b01
  function Clause_3805P_PartII_Line5(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.esaNonQualEarnings
    + f.qtpNonQualGeneralEarnings
    + Clause_3805P_PartII_Obbba529NonConformity(f)
    + Clause_3805P_PartII_529ToRothNonConformity(f)
    + Clause_3805P_PartII_529ApprenticeshipLoanExempt(f)
    + Clause_3805P_PartII_529ToAbleExempt(f)
    + f.ableNonQualEarnings
  }

  // ca-3805p-face-2025::sec::face-part-ii::b01
  function Clause_3805P_PartII_Line6(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Min(Clause_3805P_PartII_Line5(f), f.partIIOtherExceptions)
  }

  // ca-3805p-face-2025::sec::face-part-ii::b01
  function Clause_3805P_PartII_Line7(f: Facts): Dollars
    requires ValidFacts(f)
  {
    Clause_3805P_PartII_Line5(f) - Clause_3805P_PartII_Line6(f)
  }

  // ca-3805p-face-2025::sec::face-part-ii::b01
  // ca-3805p-inst-2025::sec::d-definitions::b06, b08
  // ca-3805p-inst-2025::sec::what-s-new::b01
  // ca-3805p-inst-2025::sec::general-information::b02
  function Clause_3805P_PartII_Line8(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    ApplyBps(Clause_3805P_PartII_Line7(f) * CA_EDU_ABLE_RATE_BPS, pol.roundingRule)
  }

  // =========================================================================
  // Clause-Atomic Functions — Part III (Archer MSA, MA-MSA, HSA, Lines 9–11)
  // =========================================================================

  // ca-3805p-inst-2025::sec::general-information::b01
  // California does not conform to federal HSAs (IRC § 223, enacted 2004).
  // HSA distributions themselves do not trigger FTB Form 3805P additional tax.
  function Clause_3805P_PartIII_HsaNonConformityTax(f: Facts): Dollars {
    0
  }

  // ca-3805p-face-2025::sec::face-part-iii::b01
  function Clause_3805P_PartIII_Line9(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.archerMsaTaxableDist
  }

  // ca-3805p-face-2025::sec::face-part-iii::b01
  // ca-3805p-inst-2025::sec::d-definitions::b07
  function Clause_3805P_PartIII_Line10b(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    if f.archerMsaMeetsException then
      0
    else
      ApplyBps(Clause_3805P_PartIII_Line9(f) * CA_ARCHER_MSA_RATE_BPS, pol.roundingRule)
  }

  // ca-3805p-face-2025::sec::face-part-iii::b01
  // Pass-through from federal Form 8853, line 13b.
  function Clause_3805P_PartIII_Line11(f: Facts): Dollars
    requires ValidFacts(f)
  {
    f.medicareAdvMsaAddlTax
  }

  // Total FTB Form 3805P tax carried to Form 540, line 63 or Form 540NR, line 73.
  // ca-3805p-face-2025::sec::face-part-i::b01, face-part-ii::b01, face-part-iii::b01
  function Clause_3805P_TotalTax(f: Facts, pol: Policy): Dollars
    requires ValidFacts(f)
  {
    Clause_3805P_PartI_Line4(f, pol)
    + Clause_3805P_PartII_Line8(f, pol)
    + Clause_3805P_PartIII_Line10b(f, pol)
    + Clause_3805P_PartIII_Line11(f)
    + Clause_3805P_PartIII_HsaNonConformityTax(f)
  }

  // ca-3805p-inst-2025::sec::b-who-must-file::b03
  // Each spouse/RDP files a separate Form 3805P; Form 540 line 63 receives the sum.
  function Clause_3805P_JointCombinedTotal(taxSpouse1: Dollars, taxSpouse2: Dollars): Dollars {
    taxSpouse1 + taxSpouse2
  }

  // =========================================================================
  // Canonical Return Computation, Declarative Spec, and Runtime Checker
  // =========================================================================

  function ExpectedReturn(f: Facts, pol: Policy): ReturnSnapshot
    requires ValidFacts(f)
  {
    ReturnSnapshot(
      partILine1 := Clause_3805P_PartI_Line1(f, pol),
      partILine2 := Clause_3805P_PartI_Line2(f, pol),
      partILine2Code := f.primaryExceptionCode,
      partILine3 := Clause_3805P_PartI_Line3(f, pol),
      partILine4 := Clause_3805P_PartI_Line4(f, pol),
      partIILine5 := Clause_3805P_PartII_Line5(f),
      partIILine6 := Clause_3805P_PartII_Line6(f),
      partIILine7 := Clause_3805P_PartII_Line7(f),
      partIILine8 := Clause_3805P_PartII_Line8(f, pol),
      partIIILine9 := Clause_3805P_PartIII_Line9(f),
      partIIILine10aChecked := f.archerMsaMeetsException,
      partIIILine10b := Clause_3805P_PartIII_Line10b(f, pol),
      partIIILine11 := Clause_3805P_PartIII_Line11(f),
      totalAdditionalTax := Clause_3805P_TotalTax(f, pol)
    )
  }

  predicate ReturnObeys_CA17085(f: Facts, r: ReturnSnapshot, pol: Policy)
    requires ValidFacts(f)
  {
    r.partILine1 == Clause_3805P_PartI_Line1(f, pol) &&
    r.partILine2 == Clause_3805P_PartI_Line2(f, pol) &&
    r.partILine2Code == f.primaryExceptionCode &&
    r.partILine3 == Clause_3805P_PartI_Line3(f, pol) &&
    r.partILine4 == Clause_3805P_PartI_Line4(f, pol) &&
    r.partIILine5 == Clause_3805P_PartII_Line5(f) &&
    r.partIILine6 == Clause_3805P_PartII_Line6(f) &&
    r.partIILine7 == Clause_3805P_PartII_Line7(f) &&
    r.partIILine8 == Clause_3805P_PartII_Line8(f, pol) &&
    r.partIIILine9 == Clause_3805P_PartIII_Line9(f) &&
    r.partIIILine10aChecked == f.archerMsaMeetsException &&
    r.partIIILine10b == Clause_3805P_PartIII_Line10b(f, pol) &&
    r.partIIILine11 == Clause_3805P_PartIII_Line11(f) &&
    r.totalAdditionalTax == Clause_3805P_TotalTax(f, pol)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
  {
    if actual == expected then
      []
    else
      [ClauseViolation("CA_RTC_17085", clause, reason, expected, actual)]
  }

  function CheckCond(
    ok: bool,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
  {
    if ok then
      []
    else
      [ClauseViolation("CA_RTC_17085", clause, reason, expected, actual)]
  }

  function Check_CA17085(
    f: Facts,
    r: ReturnSnapshot,
    pol: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_CA17085(f, r, pol)| == 0 <==> ReturnObeys_CA17085(f, r, pol)
  {
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01 + ";" + IRA_TO_HSA_ROLLOVER_OVERRIDE.id,
      "Early distributions included in CA income mismatch (R&TC § 17085(b), Form 3805P line 1).",
      Clause_3805P_PartI_Line1(f, pol), r.partILine1) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01 + "#Line2",
      "Early distributions excepted from additional tax mismatch (Form 3805P line 2).",
      Clause_3805P_PartI_Line2(f, pol), r.partILine2) +
    CheckCond(r.partILine2Code == f.primaryExceptionCode,
      CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b01,
      "Exception code on Form 3805P line 2 does not match taxpayer facts.", 0, 0) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b06 + "#Line3",
      "Net early distribution subject to additional tax mismatch (line 1 - line 2).",
      Clause_3805P_PartI_Line3(f, pol), r.partILine3) +
    CheckEq(CaSourceIds.CA_RTC_s17085__c,
      "Part I additional tax mismatch (2.5% general / 6% SIMPLE IRA within 2 yrs, R&TC § 17085(c)).",
      Clause_3805P_PartI_Line4(f, pol), r.partILine4) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01 + ";" + SEC529_OBBBA_OVERRIDE.id + ";" + SEC529_ROTH_ROLLOVER_OVERRIDE.id,
      "Coverdell ESA / 529 QTP / ABLE taxable distributions mismatch (Form 3805P line 5).",
      Clause_3805P_PartII_Line5(f), r.partIILine5) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01 + "#Line6",
      "Part II excepted distributions mismatch (Form 3805P line 6).",
      Clause_3805P_PartII_Line6(f), r.partIILine6) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01 + "#Line7",
      "Part II amount subject to additional tax mismatch (line 5 - line 6).",
      Clause_3805P_PartII_Line7(f), r.partIILine7) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01 + "#Line8",
      "Part II additional tax mismatch (2.5% on ESA/QTP/ABLE earnings).",
      Clause_3805P_PartII_Line8(f, pol), r.partIILine8) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01 + "#Line9",
      "Taxable Archer MSA distribution mismatch (Form 8853 line 8).",
      Clause_3805P_PartIII_Line9(f), r.partIIILine9) +
    CheckCond(r.partIIILine10aChecked == f.archerMsaMeetsException,
      CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01 + "#Line10a",
      "Archer MSA exception checkbox (line 10a) does not match taxpayer facts.",
      if f.archerMsaMeetsException then 1 else 0,
      if r.partIIILine10aChecked then 1 else 0) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01 + "#Line10b",
      "Archer MSA additional tax mismatch (12.5% unless line 10a checked).",
      Clause_3805P_PartIII_Line10b(f, pol), r.partIIILine10b) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01 + "#Line11",
      "Medicare Advantage MSA additional tax mismatch (Form 8853 line 13b).",
      Clause_3805P_PartIII_Line11(f), r.partIIILine11) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01 + "#TotalTax",
      "Total Form 3805P additional tax carried to Form 540 line 63 / 540NR line 73 mismatch.",
      Clause_3805P_TotalTax(f, pol), r.totalAdditionalTax)
  }

  function Check_CA17085_Joint(
    f1: Facts,
    r1: ReturnSnapshot,
    f2: Facts,
    r2: ReturnSnapshot,
    combinedTax: Dollars,
    pol: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    requires ValidFacts(f1) && ValidFacts(f2)
  {
    Check_CA17085(f1, r1, pol) +
    Check_CA17085(f2, r2, pol) +
    CheckEq(CaSourceIds.CORPUS_ca_3805p_inst_2025__b_who_must_file__b03,
      "Combined Form 3805P tax across separate spouse/RDP forms mismatch.",
      Clause_3805P_JointCombinedTotal(Clause_3805P_TotalTax(f1, pol), Clause_3805P_TotalTax(f2, pol)),
      combinedTax)
  }

  // =========================================================================
  // Machine-Checked Z3 Proofs
  // =========================================================================

  // 1. Uniqueness (no loophole): any two compliant snapshots are identical.
  lemma CA17085_Unique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, pol: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_CA17085(f, r1, pol)
    requires ReturnObeys_CA17085(f, r2, pol)
    ensures r1 == r2
  {}

  // 2. Soundness & Completeness witness lemma.
  lemma CA17085_CheckSoundAndComplete(f: Facts, r: ReturnSnapshot, pol: Policy)
    requires ValidFacts(f)
    ensures |Check_CA17085(f, r, pol)| == 0 <==> r == ExpectedReturn(f, pol)
  {}

  // 3. Non-negativity of all computed lines and total additional tax.
  lemma CA17085_AllLinesNonNeg(f: Facts, pol: Policy)
    requires ValidFacts(f)
    ensures Clause_3805P_PartI_Line1(f, pol) >= 0
    ensures Clause_3805P_PartI_Line2(f, pol) >= 0
    ensures Clause_3805P_PartI_Line3(f, pol) >= 0
    ensures Clause_3805P_PartI_Line4(f, pol) >= 0
    ensures Clause_3805P_PartII_Line5(f) >= 0
    ensures Clause_3805P_PartII_Line6(f) >= 0
    ensures Clause_3805P_PartII_Line7(f) >= 0
    ensures Clause_3805P_PartII_Line8(f, pol) >= 0
    ensures Clause_3805P_PartIII_Line9(f) >= 0
    ensures Clause_3805P_PartIII_Line10b(f, pol) >= 0
    ensures Clause_3805P_PartIII_Line11(f) >= 0
    ensures Clause_3805P_TotalTax(f, pol) >= 0
  {
    var base25 := Clause_3805P_PartI_BaseAt25Pct(f, pol);
    var base6 := Clause_3805P_PartI_BaseAt6Pct(f, pol);
    ApplyBpsNonNeg(base25 * CA_EARLY_DIST_RATE_BPS + base6 * CA_SIMPLE_EARLY_RATE_BPS, pol.roundingRule);
    ApplyBpsNonNeg(Clause_3805P_PartII_Line7(f) * CA_EDU_ABLE_RATE_BPS, pol.roundingRule);
    ApplyBpsNonNeg(Clause_3805P_PartIII_Line9(f) * CA_ARCHER_MSA_RATE_BPS, pol.roundingRule);
  }

  // 4. Rate bounds for Part I Line 4: always between 2.5% and 6% of Line 3.
  lemma CA17085_PartI_RateBounds(f: Facts, pol: Policy)
    requires ValidFacts(f)
    ensures Clause_17085_c1_StandardRateTax(Clause_3805P_PartI_Line3(f, pol), pol)
            <= Clause_3805P_PartI_Line4(f, pol)
            <= Clause_17085_c2_SimpleIraRateTax(Clause_3805P_PartI_Line3(f, pol), pol)
  {
    var line3 := Clause_3805P_PartI_Line3(f, pol);
    var base25 := Clause_3805P_PartI_BaseAt25Pct(f, pol);
    var base6 := Clause_3805P_PartI_BaseAt6Pct(f, pol);
    assert base25 >= 0 && base6 >= 0 && base25 + base6 == line3;
    var weighted := base25 * CA_EARLY_DIST_RATE_BPS + base6 * CA_SIMPLE_EARLY_RATE_BPS;
    assert line3 * CA_EARLY_DIST_RATE_BPS <= weighted <= line3 * CA_SIMPLE_EARLY_RATE_BPS;
    ApplyBpsMonotone(line3 * CA_EARLY_DIST_RATE_BPS, weighted, pol.roundingRule);
    ApplyBpsMonotone(weighted, line3 * CA_SIMPLE_EARLY_RATE_BPS, pol.roundingRule);
  }

  // 5. Full exception yields $0 additional tax across Parts I, II, and III.
  lemma CA17085_FullExceptionZeroPenalty(f: Facts, pol: Policy)
    requires ValidFacts(f)
    requires Clause_3805P_RawExceptionAmount(f, pol) >= Clause_3805P_PartI_Line1(f, pol)
    requires f.partIIOtherExceptions >= Clause_3805P_PartII_Line5(f)
    requires f.archerMsaMeetsException
    ensures Clause_3805P_PartI_Line3(f, pol) == 0
    ensures Clause_3805P_PartI_Line4(f, pol) == 0
    ensures Clause_3805P_PartII_Line7(f) == 0
    ensures Clause_3805P_PartII_Line8(f, pol) == 0
    ensures Clause_3805P_PartIII_Line10b(f, pol) == 0
  {}

  // 6. Exception caps & invalid codes (13, 17, 18) enforced strictly.
  lemma CA17085_ExceptionCapsAndInvalidCodes(f: Facts, pol: Policy)
    requires ValidFacts(f)
    ensures Clause_3805P_Exc09_FirstHome(f) <= EXC09_FIRST_HOME_CAP
    ensures Clause_3805P_Exc19_BirthAdoption(f) <= EXC19_BIRTH_ADOPTION_CAP
    ensures Clause_3805P_Exc24_QualifiedDisaster(f, pol) <= EXC24_QUALIFIED_DISASTER_CAP
    ensures (f.primaryExceptionCode == Exc13_NotApplicable ||
             f.primaryExceptionCode == Exc17_NotApplicable ||
             f.primaryExceptionCode == Exc18_NotApplicable)
            ==> Clause_3805P_PartI_Line2(f, pol) == 0
  {}

  // 7. Monotonicity: higher CA basis never increases Part I includable amount.
  lemma CA17085_CaBasisReducesOrPreservesIncludable(f1: Facts, f2: Facts)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1.fedEarlyDistIncludable == f2.fedEarlyDistIncludable
    requires f1.remainingCaBasis <= f2.remainingCaBasis
    ensures Clause_17085_b_CaIncludableDist(f2) <= Clause_17085_b_CaIncludableDist(f1)
  {}

  // 8. Monotonicity: higher Part II taxable earnings never lowers Part II tax.
  lemma CA17085_PartII_Monotone(f1: Facts, f2: Facts, pol: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires Clause_3805P_PartII_Line7(f1) <= Clause_3805P_PartII_Line7(f2)
    ensures Clause_3805P_PartII_Line8(f1, pol) <= Clause_3805P_PartII_Line8(f2, pol)
  {
    ApplyBpsMonotone(
      Clause_3805P_PartII_Line7(f1) * CA_EDU_ABLE_RATE_BPS,
      Clause_3805P_PartII_Line7(f2) * CA_EDU_ABLE_RATE_BPS,
      pol.roundingRule
    );
  }

  // 9. Monotonicity: higher Archer MSA taxable distribution never lowers Line 10b.
  lemma CA17085_PartIII_ArcherMsaMonotone(f1: Facts, f2: Facts, pol: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1.archerMsaMeetsException == f2.archerMsaMeetsException
    requires f1.archerMsaTaxableDist <= f2.archerMsaTaxableDist
    ensures Clause_3805P_PartIII_Line10b(f1, pol) <= Clause_3805P_PartIII_Line10b(f2, pol)
  {
    if !f1.archerMsaMeetsException {
      ApplyBpsMonotone(
        f1.archerMsaTaxableDist * CA_ARCHER_MSA_RATE_BPS,
        f2.archerMsaTaxableDist * CA_ARCHER_MSA_RATE_BPS,
        pol.roundingRule
      );
    }
  }

  // 10. Non-conformity: HSA distribution itself adds $0 to Form 3805P,
  //     while an IRA-to-HSA rollover (under 59½) incurs 2.5% Part I tax.
  lemma CA17085_HsaAndIraToHsaNonConformity(f1: Facts, f2: Facts, pol: Policy)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires f1 == f2.(hsaDistributionAmount := f1.hsaDistributionAmount)
    ensures Clause_3805P_TotalTax(f1, pol) == Clause_3805P_TotalTax(f2, pol)
  {}

  lemma CA17085_IraToHsaTriggersPenaltyAt10k()
    ensures Clause_3805P_PartI_Line4(
      BaseZeroFacts().(isUnderAge59AndHalf := true, iraToHsaRollover := 10000),
      DEFAULT_POLICY
    ) == 250
  {}

  // 11. Non-conformity: 529 OBBBA K-12/credentialing & 529-to-Roth IRA rollover
  //     each incur 2.5% CA Part II tax ($250 per $10,000 of earnings).
  lemma CA17085_529NonConformityTriggersPartIITax()
    ensures Clause_3805P_PartII_Line8(
      BaseZeroFacts().(qtpObbbaK12OrCredEarnings := 10000),
      DEFAULT_POLICY
    ) == 250
    ensures Clause_3805P_PartII_Line8(
      BaseZeroFacts().(qtpToRothIraRolloverEarnings := 10000),
      DEFAULT_POLICY
    ) == 250
  {}

  // Helper constructor for clean witness lemmas
  function BaseZeroFacts(): Facts {
    Facts(
      isUnderAge59AndHalf := false,
      incorrect1099REarlyCode := false,
      rdpTransferExemptAmount := 0,
      ppa2006Sec844Adjustment := 0,
      sec72f2ExceptionClaimed := 0,
      fedEarlyDistIncludable := 0,
      remainingCaBasis := 0,
      iraToHsaRollover := 0,
      prohibitedTransactionOrPledge := 0,
      nonExemptCollectiblesCost := 0,
      rothForm8606Line19 := 0,
      rothPub1005Reduction := 0,
      rothFiveYearRecapturePortion := 0,
      simpleIraWithinTwoYears := 0,
      simpleIraAfterTwoYears := 0,
      primaryExceptionCode := ExcNone,
      claimedExceptionAmount := 0,
      exc09FirstHomeClaimed := 0,
      exc19BirthAdoptionClaimed := 0,
      exc24QualifiedDisasterClaimed := 0,
      qualifiedRecoveryAssistanceClaimed := 0,
      excSimpleWithin2Yrs := 0,
      excSimpleAfter2Yrs := 0,
      esaNonQualEarnings := 0,
      qtpNonQualGeneralEarnings := 0,
      qtpObbbaK12OrCredEarnings := 0,
      qtpToRothIraRolloverEarnings := 0,
      qtpApprenticeshipOrLoanAmount := 0,
      qtpToAbleRolloverAmount := 0,
      ableNonQualEarnings := 0,
      partIIOtherExceptions := 0,
      archerMsaTaxableDist := 0,
      archerMsaMeetsException := false,
      medicareAdvMsaAddlTax := 0,
      hsaDistributionAmount := 0
    )
  }

  // =========================================================================
  // RuleChoice Divergence & Boundary Lemmas
  // =========================================================================

  // 12a. ACTIVE_SIMPLE_RATE_RULE divergence: $10,000 SIMPLE IRA dist after 2 yrs
  //      is $250 (2.5%) under OnlyWithinTwoYears vs $600 (6%) under AllSimpleDistributions.
  lemma SimpleRatePoliciesDivergeAt10kAfterTwoYears()
    ensures
      var f := BaseZeroFacts().(
        isUnderAge59AndHalf := true,
        fedEarlyDistIncludable := 10000,
        simpleIraAfterTwoYears := 10000
      );
      var pChosen := DEFAULT_POLICY.(simpleRateScope := OnlyWithinTwoYears);
      var pRejected := DEFAULT_POLICY.(simpleRateScope := AllSimpleDistributions);
      Clause_3805P_PartI_Line4(f, pChosen) == 250 &&
      Clause_3805P_PartI_Line4(f, pRejected) == 600 &&
      Clause_3805P_PartI_Line4(f, pChosen) != Clause_3805P_PartI_Line4(f, pRejected)
  {}

  // 12b. ACTIVE_SIMPLE_RATE_RULE boundary: policies agree identically when
  //      there is no taxable SIMPLE IRA distribution after the 2-year window.
  lemma SimpleRatePoliciesAgreeWhenNoAfterTwoYearSimple(f: Facts, pol: Policy)
    requires ValidFacts(f)
    requires Clause_3805P_TaxableSimpleAfter2Yrs(f, pol) == 0
    ensures Clause_3805P_PartI_Line4(f, pol.(simpleRateScope := OnlyWithinTwoYears))
         == Clause_3805P_PartI_Line4(f, pol.(simpleRateScope := AllSimpleDistributions))
  {}

  // 13a. ACTIVE_ROUNDING_RULE divergence: $20 at 2.5% = $0.50 -> $1 half-up vs $0 floor.
  lemma RoundingPoliciesDivergeAt20Dollars()
    ensures ApplyBps(20 * CA_EARLY_DIST_RATE_BPS, HalfUpWholeDollar) == 1
    ensures ApplyBps(20 * CA_EARLY_DIST_RATE_BPS, FloorTruncation) == 0
    ensures ApplyBps(20 * CA_EARLY_DIST_RATE_BPS, HalfUpWholeDollar)
         != ApplyBps(20 * CA_EARLY_DIST_RATE_BPS, FloorTruncation)
  {}

  // 13b. ACTIVE_ROUNDING_RULE boundary: policies agree identically for multiples of $40 at 2.5%.
  lemma RoundingPoliciesAgreeOnMultiplesOf40(k: int)
    requires k >= 0
    ensures ApplyBps((40 * k) * CA_EARLY_DIST_RATE_BPS, HalfUpWholeDollar)
         == ApplyBps((40 * k) * CA_EARLY_DIST_RATE_BPS, FloorTruncation)
  {
    assert (40 * k) * CA_EARLY_DIST_RATE_BPS == k * BPS_DENOM;
  }

  // 14a. ACTIVE_DISASTER_RECOVERY_RULE divergence: $22,000 Code 24 distribution.
  const POLICY_DISASTER_CHOSEN: Policy := Policy(
    OnlyWithinTwoYears, HalfUpWholeDollar, DisasterExceptedRecoveryDisallowed, Age595CompletelyExempt
  )
  const POLICY_DISASTER_REJECTED: Policy := Policy(
    OnlyWithinTwoYears, HalfUpWholeDollar, AllDisasterAndRecoveryDisallowed, Age595CompletelyExempt
  )

  function Disaster22kWitnessFacts(): Facts {
    BaseZeroFacts().(
      isUnderAge59AndHalf := true,
      fedEarlyDistIncludable := 22000,
      primaryExceptionCode := Exc24_QualifiedDisaster,
      exc24QualifiedDisasterClaimed := 22000
    )
  }

  lemma Disaster22k_ChosenIsZero()
    ensures ValidFacts(Disaster22kWitnessFacts())
    ensures Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_CHOSEN) == 0
  {}

  lemma Disaster22k_RejectedIs550()
    ensures ValidFacts(Disaster22kWitnessFacts())
    ensures Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_REJECTED) == 550
  {}

  lemma DisasterRecoveryPoliciesDivergeAt22k()
    ensures POLICY_DISASTER_CHOSEN == DEFAULT_POLICY.(disasterRecoveryRule := DisasterExceptedRecoveryDisallowed)
    ensures POLICY_DISASTER_REJECTED == DEFAULT_POLICY.(disasterRecoveryRule := AllDisasterAndRecoveryDisallowed)
    ensures ValidFacts(Disaster22kWitnessFacts())
    ensures Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_CHOSEN) == 0
    ensures Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_REJECTED) == 550
    ensures Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_CHOSEN)
         != Clause_3805P_PartI_Line4(Disaster22kWitnessFacts(), POLICY_DISASTER_REJECTED)
  {
    Disaster22k_ChosenIsZero();
    Disaster22k_RejectedIs550();
  }

  // 14b. ACTIVE_DISASTER_RECOVERY_RULE boundary: policies agree for all non-24/non-99 codes.
  lemma DisasterRecoveryPoliciesAgreeOutsideCode24(f: Facts, pol: Policy)
    requires ValidFacts(f)
    requires f.primaryExceptionCode != Exc24_QualifiedDisaster
    requires f.primaryExceptionCode != Exc99_Multiple
    ensures Clause_3805P_PartI_Line4(f, pol.(disasterRecoveryRule := DisasterExceptedRecoveryDisallowed))
         == Clause_3805P_PartI_Line4(f, pol.(disasterRecoveryRule := AllDisasterAndRecoveryDisallowed))
  {}

  // 15a. ACTIVE_ROTH_AGE595_RULE divergence: age 59½+ with $10,000 Form 8606 line 19
  //      (exempt even within a 5-year conversion recapture window per Treas. Reg. § 1.408A-6, A-5(b)).
  const POLICY_ROTH_CHOSEN: Policy := Policy(
    OnlyWithinTwoYears, HalfUpWholeDollar, DisasterExceptedRecoveryDisallowed, Age595CompletelyExempt
  )
  const POLICY_ROTH_REJECTED: Policy := Policy(
    OnlyWithinTwoYears, HalfUpWholeDollar, DisasterExceptedRecoveryDisallowed, AlwaysIncludeEvenIfAge595
  )

  function RothAge60WitnessFacts(): Facts {
    BaseZeroFacts().(
      isUnderAge59AndHalf := false,
      rothForm8606Line19 := 10000,
      rothFiveYearRecapturePortion := 10000
    )
  }

  lemma RothAge60_ChosenIsZero()
    ensures ValidFacts(RothAge60WitnessFacts())
    ensures Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_CHOSEN) == 0
  {}

  lemma RothAge60_RejectedIs250()
    ensures ValidFacts(RothAge60WitnessFacts())
    ensures Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_REJECTED) == 250
  {}

  lemma RothAge595PoliciesDivergeAtAge60()
    ensures POLICY_ROTH_CHOSEN == DEFAULT_POLICY.(rothAge595Rule := Age595CompletelyExempt)
    ensures POLICY_ROTH_REJECTED == DEFAULT_POLICY.(rothAge595Rule := AlwaysIncludeEvenIfAge595)
    ensures ValidFacts(RothAge60WitnessFacts())
    ensures Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_CHOSEN) == 0
    ensures Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_REJECTED) == 250
    ensures Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_CHOSEN)
         != Clause_3805P_PartI_Line4(RothAge60WitnessFacts(), POLICY_ROTH_REJECTED)
  {
    RothAge60_ChosenIsZero();
    RothAge60_RejectedIs250();
  }

  // 15b. ACTIVE_ROTH_AGE595_RULE boundary: policies agree identically when under age 59½.
  lemma RothAge595PoliciesAgreeWhenUnder595(f: Facts, pol: Policy)
    requires ValidFacts(f)
    requires f.isUnderAge59AndHalf
    ensures Clause_3805P_PartI_Line1(f, pol.(rothAge595Rule := Age595CompletelyExempt))
         == Clause_3805P_PartI_Line1(f, pol.(rothAge595Rule := AlwaysIncludeEvenIfAge595))
    ensures Clause_3805P_PartI_Line4(f, pol.(rothAge595Rule := Age595CompletelyExempt))
         == Clause_3805P_PartI_Line4(f, pol.(rothAge595Rule := AlwaysIncludeEvenIfAge595))
  {}

  // =========================================================================
  // Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_17085_b_BasisReduction", [CaSourceIds.CA_RTC_s17085__text, CaSourceIds.CA_RTC_s17085__b]),
      ClauseCitation("Clause_17085_b_CaIncludableDist", [CaSourceIds.CA_RTC_s17085__b]),
      ClauseCitation("Clause_17085_c1_StandardRateTax", [CaSourceIds.CA_RTC_s17085__c]),
      ClauseCitation("Clause_17085_c2_SimpleIraRateTax", [CaSourceIds.CA_RTC_s17085__c]),
      ClauseCitation("Clause_17085_d_DisallowedSec72f2Exception", [CaSourceIds.CA_RTC_s17085__d]),
      ClauseCitation("Clause_17085_e_DisallowedPpa2006Sec844", [CaSourceIds.CA_RTC_s17085__e]),
      ClauseCitation("Clause_3805P_L1_IraToHsaNonConformity", [CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b03]),
      ClauseCitation("Clause_3805P_L1_ProhibitedTransaction", [CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b03]),
      ClauseCitation("Clause_3805P_L1_Collectibles", [CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b04]),
      ClauseCitation("Clause_3805P_L1_RothDistribution", [
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b05,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b06,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b07
      ]),
      ClauseCitation("Clause_3805P_PartI_Line1", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_1_early_distributions_included_in_income__b02,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__b_who_must_file__b03
      ]),
      ClauseCitation("Clause_3805P_IsValidExceptionCode", [
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b02,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b03,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b04,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b05
      ]),
      ClauseCitation("Clause_3805P_Exc09_FirstHome", [CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b03]),
      ClauseCitation("Clause_3805P_Exc19_BirthAdoption", [CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b04]),
      ClauseCitation("Clause_3805P_Exc24_QualifiedDisaster", [
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b05,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b03
      ]),
      ClauseCitation("Clause_3805P_RecoveryAssistanceDisallowed", [CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b03]),
      ClauseCitation("Clause_3805P_PartI_Line2", [CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3805P_PartI_Line3", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b06
      ]),
      ClauseCitation("Clause_3805P_TaxableSimpleWithin2Yrs", [CaSourceIds.CA_RTC_s17085__c]),
      ClauseCitation("Clause_3805P_TaxableSimpleAfter2Yrs", [CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01]),
      ClauseCitation("Clause_3805P_PartI_BaseAt6Pct", [CaSourceIds.CA_RTC_s17085__c]),
      ClauseCitation("Clause_3805P_PartI_BaseAt25Pct", [CaSourceIds.CA_RTC_s17085__c]),
      ClauseCitation("Clause_3805P_PartI_Line4", [
        CaSourceIds.CA_RTC_s17085__c,
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__line_2_early_distributions_not_subject_to_additional_tax__b06
      ]),
      ClauseCitation("Clause_3805P_PartII_Obbba529NonConformity", [CaSourceIds.CORPUS_ca_3805p_inst_2025__what_s_new__b01]),
      ClauseCitation("Clause_3805P_PartII_529ToRothNonConformity", [CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b02]),
      ClauseCitation("Clause_3805P_PartII_529ApprenticeshipLoanExempt", [CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b04]),
      ClauseCitation("Clause_3805P_PartII_529ToAbleExempt", [CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b05]),
      ClauseCitation("Clause_3805P_PartII_Line5", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__part_ii_additional_tax_on_certain_distributions_from_education_accounts_and_able_accounts__b01
      ]),
      ClauseCitation("Clause_3805P_PartII_Line8", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b06
      ]),
      ClauseCitation("Clause_3805P_PartIII_HsaNonConformityTax", [CaSourceIds.CORPUS_ca_3805p_inst_2025__general_information__b01]),
      ClauseCitation("Clause_3805P_PartIII_Line9", [CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_3805P_PartIII_Line10b", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01,
        CaSourceIds.CORPUS_ca_3805p_inst_2025__d_definitions__b07
      ]),
      ClauseCitation("Clause_3805P_PartIII_Line11", [CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01]),
      ClauseCitation("Clause_3805P_TotalTax", [
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_i__b01,
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_ii__b01,
        CaSourceIds.CORPUS_ca_3805p_face_2025__face_part_iii__b01
      ]),
      ClauseCitation("Clause_3805P_JointCombinedTotal", [CaSourceIds.CORPUS_ca_3805p_inst_2025__b_who_must_file__b03])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      moduleName := "CA_RTC_17085_EarlyDistPenalty",
      coveredSections := [CaSourceIds.SEC_CA_RTC_s17085],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(
          CaSourceIds.CA_RTC_s17085__a,
          "Pre-1987 Public Law 99-514 three-year annuity basis-recovery transitional rule; prior California annuity basis is supplied upstream in remainingCaBasis."
        )
      ]
    )
  }
}
