/*
 * Blind Pass-1 Dafny 4.11 Statute-Up Return Checker
 * Federal: IRC §§ 1291, 1293, 1296, 1297, 1298(f) — PFIC / Form 8621 (TY 2025)
 *
 * Strictly translated from:
 *   - formal/dafny/packets/IRC_1291_1296_PFIC.md
 *   - formal/dafny/shared/TaxCore.dfy
 *   - formal/dafny/CONFLICTS.md
 *
 * Arithmetic: exact unbounded mathematical integers (`Dollars`, `BasisPoints`),
 * zero floating-point (`real`), zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1291_1296_PFIC {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // 1. Enumerations, Conflicts & Policy
  // =========================================================================

  datatype PficRegime =
    | NotPfic
    | Qef1293
    | Mtm1296
    | Section1291

  // Conflict 1: § 1291(c)(3) interest base — gross § 1291(c)(2) tax increase vs Form 8621 Line 16e net tax increase
  datatype InterestBaseMode =
    | GrossIncrease1291c2
    | NetIncreaseLine16e

  // Conflict 2: § 1291(b)(2)(A)(ii) divisor when prior holding period < 3 years vs Form 8621 Line 15c literal "3.0"
  datatype PriorAvgDivisorMode =
    | ActualPriorYears
    | LiteralThree

  // Conflict 3: § 1291(b)(2)(A)(ii) 125% threshold rounding — single exact ratio vs step-by-step Form Lines 15c/15d
  datatype ThresholdRoundingMode =
    | SingleStepExact
    | StepByStepForm

  const ACTIVE_INTEREST_BASE_RULE: RuleChoice<InterestBaseMode> := RuleChoice(
    "8621-1291C3-INTEREST-BASE",
    NetIncreaseLine16e,
    GrossIncrease1291c2,
    IrsSourceIds.USC_s1291__g_1 + "; " + IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b03,
    IrsSourceIds.USC_s1291__c_3,
    "Neon High web adjudication (FLIP_DEFAULT): 26 U.S.C. § 1291(g)(1)(C)(ii) explicitly directs that creditable foreign taxes 'shall reduce ... the increase in tax determined under subsection (c)(2)' before computing § 1291(c)(3) interest. Form 8621 Line 16f (interest on Line 16e net tax increase after Line 16d FTC) is statutory law, not an instruction deviation."
  )

  const ACTIVE_PRIOR_AVG_DIVISOR_RULE: RuleChoice<PriorAvgDivisorMode> := RuleChoice(
    "8621-1291B2-AVG-DIVISOR",
    ActualPriorYears,
    LiteralThree,
    IrsSourceIds.USC_s1291__b_2,
    IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b01,
    "Statute § 1291(b)(2)(A)(ii) averages distributions over the 3 preceding taxable years '(or, if shorter, the portion of the taxpayer's holding period before the taxable year)', while Form 8621 Line 15c prints 'Divide line 15b by 3.0' with a pointer to instructions when preceding years < 3. Statute controls."
  )

  const ACTIVE_THRESHOLD_ROUNDING_RULE: RuleChoice<ThresholdRoundingMode> := RuleChoice(
    "8621-1291B2-125PCT-ROUNDING",
    SingleStepExact,
    StepByStepForm,
    IrsSourceIds.USC_s1291__b_2,
    IrsSourceIds.CORPUS_irs_8621_face_2025__face_part_v__b01,
    "Combining 125% * (priorTotal / divisor) into a single exact RoundRatio(priorTotal * 5, divisor * 4) eliminates double-rounding drift relative to rounding Line 15c first and multiplying by 1.25 on Line 15d."
  )

  const MTM_FIRST_YEAR_COORDINATION_OVERRIDE: RuleOverride := RuleOverride(
    "8621-1296J-FIRST-YEAR-MTM",
    IrsSourceIds.USC_s1296__a,
    IrsSourceIds.USC_s1296__j_1 + "; " + IrsSourceIds.CORPUS_irs_8621_inst_2025__how_to_make_the_election_3__b01,
    "First year of § 1296 mark-to-market election when taxpayer held the PFIC stock in a prior tax year with no QEF election in effect.",
    "IRC § 1296(j)(1) and Reg. § 1.1296-1(i) require § 1291 / Part V coordination treatment in the first MTM transition year; § 1296(d) confirms prior § 1291 coordination amounts enter unreversed inclusions."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        ACTIVE_INTEREST_BASE_RULE.id,
        "IRC_1291_1296_PFIC",
        "choice",
        "NetIncreaseLine16e",
        "GrossIncrease1291c2",
        ACTIVE_INTEREST_BASE_RULE.chosenSource,
        ACTIVE_INTEREST_BASE_RULE.rejectedSource,
        "When prior-year § 1291 foreign tax credit (Line 16d) > 0 and § 6621 interest factor > 0",
        ACTIVE_INTEREST_BASE_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_PRIOR_AVG_DIVISOR_RULE.id,
        "IRC_1291_1296_PFIC",
        "choice",
        "ActualPriorYears",
        "LiteralThree",
        ACTIVE_PRIOR_AVG_DIVISOR_RULE.chosenSource,
        ACTIVE_PRIOR_AVG_DIVISOR_RULE.rejectedSource,
        "When taxpayer held PFIC stock for 1 or 2 preceding tax years before the current tax year",
        ACTIVE_PRIOR_AVG_DIVISOR_RULE.reason
      ),
      RuleConflictRecord(
        ACTIVE_THRESHOLD_ROUNDING_RULE.id,
        "IRC_1291_1296_PFIC",
        "delegated_table",
        "SingleStepExact",
        "StepByStepForm",
        ACTIVE_THRESHOLD_ROUNDING_RULE.chosenSource,
        ACTIVE_THRESHOLD_ROUNDING_RULE.rejectedSource,
        "When priorTotal is not evenly divisible by 4 * priorDivisor",
        ACTIVE_THRESHOLD_ROUNDING_RULE.reason
      ),
      RuleConflictRecord(
        MTM_FIRST_YEAR_COORDINATION_OVERRIDE.id,
        "IRC_1291_1296_PFIC",
        "partial_override",
        "PartV_Section1291_InFirstMtmTransitionYear",
        "PartIV_Section1296_GeneralRule",
        MTM_FIRST_YEAR_COORDINATION_OVERRIDE.overrideSource,
        MTM_FIRST_YEAR_COORDINATION_OVERRIDE.baseSource,
        MTM_FIRST_YEAR_COORDINATION_OVERRIDE.whenDesc,
        MTM_FIRST_YEAR_COORDINATION_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    interestBase: InterestBaseMode,
    priorAvgDivisor: PriorAvgDivisorMode,
    thresholdRounding: ThresholdRoundingMode
  )

  const DEFAULT_POLICY: Policy := Policy(
    ACTIVE_INTEREST_BASE_RULE.chosen,
    ACTIVE_PRIOR_AVG_DIVISOR_RULE.chosen,
    ACTIVE_THRESHOLD_ROUNDING_RULE.chosen
  )

  // =========================================================================
  // 2. Statutory Constants (TY 2025)
  // =========================================================================

  const PFIC_INCOME_TEST_NUM: int := 75       // § 1297(a)(1): 75% passive income test
  const PFIC_ASSET_TEST_NUM: int := 50        // § 1297(a)(2): 50% passive asset test
  const PFIC_TEST_DEN: int := 100

  const DEMINIMIS_1298F_SINGLE: Dollars := 25000     // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b02
  const DEMINIMIS_1298F_MFJ: Dollars := 50000        // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b03
  const DEMINIMIS_1298F_INDIRECT: Dollars := 5000    // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b03

  const EXCESS_DIST_THRESHOLD_PCT: int := 125        // usc-26-2025::sec::s1291::b-2: 125%
  const EXCESS_DIST_PCT_DEN: int := 100
  const EXCESS_DIST_LOOKBACK_YEARS: int := 3         // usc-26-2025::sec::s1291::b-2: 3 preceding years
  const PFIC_EFFECTIVE_FIRST_YEAR: int := 1987       // usc-26-2025::sec::s1291::a-1: after Dec 31, 1986
  const BPS_DEN: int := 10000

  // =========================================================================
  // 3. Input Facts, Per-Year Schedule & Return Snapshot
  // =========================================================================

  datatype PficYearSpec = PficYearSpec(
    year: int,
    days: int,
    isCurrentYear: bool,
    isPrePficYear: bool,
    topRateBps: BasisPoints,         // highest § 1 or § 11 rate in effect for `year`
    interestFactorBps: BasisPoints,  // cumulative § 6621 underpayment interest factor (bps)
    foreignTaxCredit: Dollars        // Line 16d credit attributable to `year`
  )

  datatype Facts = Facts(
    // Taxpayer & ownership metadata
    filingStatus: FilingStatus,
    isUsPerson: bool,
    isTaxExemptOrg: bool,
    isDividendTaxableUnderSubchapterF: bool,
    isDirectOwner: bool,
    isFirstUsPersonInChain: bool,
    isForeignNongrantorTrustBeneficiary: bool,
    hasExisting1294Election: bool,

    // § 1297(a) PFIC qualification inputs & § 1298(b)(1) "once a PFIC, always a PFIC" taint
    passiveIncome: Dollars,
    grossIncome: Dollars,
    passiveAssets: Dollars,
    averageTotalAssets: Dollars,
    wasPficInPriorHoldingYearWithoutQefPurge: bool, // usc-26-2025::sec::s1298::b-1 ("once a PFIC, always a PFIC" unless purged)

    // § 1298(f) filing threshold inputs
    aggregatePficValueEnd: Dollars,
    thisFundValueEnd: Dollars,

    // Election & coordination flags
    hasQefElection: bool,
    hasMtmElection: bool,
    isMarketableStock: bool,
    isFirstYearMtmTransition: bool,  // § 1296(j) / Reg. § 1.1296-1(i) first-year § 1291 coordination
    hasSection1294Election: bool,

    // § 1293 QEF inputs (Form 8621 Part III)
    qefOrdinaryEarnings: Dollars,        // Line 6a
    qefOrdSec951Or1293gExcl: Dollars,    // Line 6b
    qefNetCapitalGain: Dollars,          // Line 7a
    qefCapSec951Or1293gExcl: Dollars,    // Line 7b
    qefDistributionsReceived: Dollars,   // Line 8b
    qefDisposedOrPledgedPortion: Dollars,// Line 8c
    qefTaxWithInclusion: Dollars,        // Line 9a
    qefTaxWithoutInclusion: Dollars,     // Line 9b
    qefPriorTaxedDist1293c: Dollars,     // § 1293(c) previously taxed distribution (basis reduction)
    qefStartingBasis: Dollars,

    // § 1296 Mark-to-Market inputs (Form 8621 Part IV)
    mtmFmvEnd: Dollars,                  // Line 10a
    mtmBasisEnd: Dollars,                // Line 10b
    mtmPriorGains: Dollars,              // § 1296(d)(1) prior MTM inclusions
    mtmPriorGainsPre1296: Dollars,       // § 1296(d) prior gains blocked by § 1291 or RIC MTM
    mtmPriorLosses: Dollars,             // § 1296(d)(2) prior MTM deductions
    mtmDisposedStock: bool,
    mtmDispFmv: Dollars,                 // Line 13a
    mtmDispBasis: Dollars,               // Line 13b

    // § 1291 Excess Distribution inputs (Form 8621 Part V)
    isFirstHoldingYear: bool,            // usc-26-2025::sec::s1291::b-2 (no excess for 1st year)
    currentYearDistributions: Dollars,   // Line 15a
    priorIncludedDist3YrTotal: Dollars,  // Line 15b (reduced by non-included prior excess)
    priorHoldingYears: int,              // 0..3+ preceding taxable years held before current year
    disposedStock1291: bool,
    dispositionProceeds: Dollars,
    dispositionBasis: Dollars,
    yearSpecs: seq<PficYearSpec>         // holding period tax years for § 1291(a)(1)(A) allocation
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    // Status & filing requirement
    isPfic: bool,
    regime: PficRegime,
    isDeMinimisExempt1298f: bool,
    requiresPartIFiling: bool,

    // Part III: QEF (§ 1293 & § 1294)
    qefOrdInclusion6c: Dollars,
    qefCapInclusion7c: Dollars,
    qefTotalInclusion8a: Dollars,
    qefUndistributed8e: Dollars,
    qefDeferredTax9c: Dollars,
    qefEndingBasis: Dollars,

    // Part IV: Mark-to-Market (§ 1296)
    mtmGain10c: Dollars,
    mtmLoss12: Dollars,
    mtmDispGain13c: Dollars,
    mtmDispLoss14: Dollars,
    mtmUnreversedBefore: Dollars,
    mtmUnreversedAfter: Dollars,
    mtmEndingBasis: Dollars,

    // Part V: Section 1291 Excess Distribution
    s1291PriorAvg15c: Dollars,
    s1291Threshold15d: Dollars,
    s1291TotalExcess15e: Dollars,
    s1291NonExcessDist: Dollars,
    s1291DispGain15f: Dollars,
    s1291TotalAllocable: Dollars,
    s1291OrdinaryIncome16b: Dollars,
    s1291GrossDeferredTax16c: Dollars,
    s1291TotalFtc16d: Dollars,
    s1291NetDeferredTax16e: Dollars,
    s1291InterestCharge16f: Dollars,
    s1291TotalAdditionalTax: Dollars
  )

  // =========================================================================
  // 4. Fact Validity Predicates
  // =========================================================================

  predicate ValidYearSpec(s: PficYearSpec) {
    s.days >= 0 &&
    0 <= s.topRateBps <= BPS_DEN &&
    s.interestFactorBps >= 0 &&
    s.foreignTaxCredit >= 0
  }

  predicate AllValidYearSpecs(specs: seq<PficYearSpec>) {
    forall i :: 0 <= i < |specs| ==> ValidYearSpec(specs[i])
  }

  predicate ValidFacts(f: Facts) {
    f.passiveIncome >= 0 &&
    f.grossIncome >= 0 &&
    f.passiveAssets >= 0 &&
    f.averageTotalAssets >= 0 &&
    f.aggregatePficValueEnd >= 0 &&
    f.thisFundValueEnd >= 0 &&
    f.qefOrdinaryEarnings >= 0 &&
    f.qefOrdSec951Or1293gExcl >= 0 &&
    f.qefNetCapitalGain >= 0 &&
    f.qefCapSec951Or1293gExcl >= 0 &&
    f.qefDistributionsReceived >= 0 &&
    f.qefDisposedOrPledgedPortion >= 0 &&
    f.qefTaxWithInclusion >= 0 &&
    f.qefTaxWithoutInclusion >= 0 &&
    f.qefPriorTaxedDist1293c >= 0 &&
    f.qefStartingBasis >= 0 &&
    f.mtmFmvEnd >= 0 &&
    f.mtmBasisEnd >= 0 &&
    f.mtmPriorGains >= 0 &&
    f.mtmPriorGainsPre1296 >= 0 &&
    f.mtmPriorLosses >= 0 &&
    f.mtmDispFmv >= 0 &&
    f.mtmDispBasis >= 0 &&
    f.currentYearDistributions >= 0 &&
    f.priorIncludedDist3YrTotal >= 0 &&
    f.priorHoldingYears >= 0 &&
    f.dispositionProceeds >= 0 &&
    f.dispositionBasis >= 0 &&
    AllValidYearSpecs(f.yearSpecs)
  }

  // =========================================================================
  // 5. Clause-Atomic Statutory Rules
  // =========================================================================

  // --- § 1297(a) PFIC Qualification Tests & § 1298(b)(1) Taint ---
  // Sources: usc-26-2025::sec::s1297::a, usc-26-2025::sec::s1298::b-1

  predicate Clause_1297_a_1_IncomeTest(passiveIncome: Dollars, grossIncome: Dollars) {
    grossIncome > 0 && passiveIncome * PFIC_TEST_DEN >= grossIncome * PFIC_INCOME_TEST_NUM
  }

  predicate Clause_1297_a_2_AssetTest(passiveAssets: Dollars, averageTotalAssets: Dollars) {
    averageTotalAssets > 0 && passiveAssets * PFIC_TEST_DEN >= averageTotalAssets * PFIC_ASSET_TEST_NUM
  }

  // usc-26-2025::sec::s1298::b-1 ("once a PFIC, always a PFIC" unless taxpayer made a QEF
  // election throughout or a purging election under § 1298(b)(1) / § 1291(d)(2))
  predicate Clause_1298_b_1_OnceAPficTaint(f: Facts) {
    f.wasPficInPriorHoldingYearWithoutQefPurge
  }

  predicate Clause_1297_a_IsPfic(f: Facts) {
    Clause_1297_a_1_IncomeTest(f.passiveIncome, f.grossIncome) ||
    Clause_1297_a_2_AssetTest(f.passiveAssets, f.averageTotalAssets) ||
    Clause_1298_b_1_OnceAPficTaint(f)
  }

  // --- Regime Selection ---
  // Sources: usc-26-2025::sec::s1291::a-1, s1293::a, s1296::a,
  //          irs-8621-inst-2025::sec::part-iii::b01,
  //          irs-8621-inst-2025::sec::how-to-make-the-election-3::b01,
  //          irs-8621-inst-2025::sec::tax-consequences-for-shareholders-of-a-section::b02

  predicate Clause_1291_ExemptOrgSubject(f: Facts) {
    !f.isTaxExemptOrg || f.isDividendTaxableUnderSubchapterF
  }

  predicate Clause_1296_MtmActive(f: Facts) {
    f.hasMtmElection && f.isMarketableStock && !f.isFirstYearMtmTransition
  }

  function Clause_PFIC_ActiveRegime(f: Facts): PficRegime {
    if !f.isUsPerson || !Clause_1297_a_IsPfic(f) then NotPfic
    else if f.hasQefElection then Qef1293
    else if Clause_1296_MtmActive(f) then Mtm1296
    else Section1291
  }

  // --- § 1291(b) Excess Distribution & Disposition Gain (defined early for § 1298(f)) ---

  // usc-26-2025::sec::s1291::b-2 (prior holding years divisor)
  function Clause_1291_b_2_PriorDivisor(f: Facts, p: Policy): int
    ensures Clause_1291_b_2_PriorDivisor(f, p) >= 1
  {
    match p.priorAvgDivisor {
      case LiteralThree => EXCESS_DIST_LOOKBACK_YEARS
      case ActualPriorYears =>
        if f.priorHoldingYears <= 0 then 1
        else Min(EXCESS_DIST_LOOKBACK_YEARS, f.priorHoldingYears)
    }
  }

  // irs-8621-face-2025::sec::face-part-v::b01 Line 15c
  function Clause_1291_b_2_PriorAverage(f: Facts, p: Policy): Dollars {
    if f.isFirstHoldingYear then 0
    else RoundRatio(f.priorIncludedDist3YrTotal, Clause_1291_b_2_PriorDivisor(f, p))
  }

  // usc-26-2025::sec::s1291::b-2 / irs-8621-face-2025::sec::face-part-v::b01 Line 15d
  function Clause_1291_b_2_Threshold125(f: Facts, p: Policy): Dollars {
    if f.isFirstHoldingYear then 0
    else
      var d := Clause_1291_b_2_PriorDivisor(f, p);
      match p.thresholdRounding {
        case SingleStepExact =>
          RoundRatio(f.priorIncludedDist3YrTotal * EXCESS_DIST_THRESHOLD_PCT, d * EXCESS_DIST_PCT_DEN)
        case StepByStepForm =>
          RoundRatio(RoundRatio(f.priorIncludedDist3YrTotal, d) * EXCESS_DIST_THRESHOLD_PCT, EXCESS_DIST_PCT_DEN)
      }
  }

  // usc-26-2025::sec::s1291::b-2(A) & (B) / irs-8621-face-2025::sec::face-part-v::b02 Line 15e
  function Clause_1291_b_2_TotalExcessDistribution(f: Facts, p: Policy): Dollars {
    if f.isFirstHoldingYear then 0
    else Pos(f.currentYearDistributions - Clause_1291_b_2_Threshold125(f, p))
  }

  // Portion of current-year distribution not treated as excess (taxed under § 301)
  // irs-8621-inst-2025::sec::line-15a::b01
  function Clause_1291_b_1_NonExcessDistribution(f: Facts, p: Policy): Dollars {
    f.currentYearDistributions - Clause_1291_b_2_TotalExcessDistribution(f, p)
  }

  // usc-26-2025::sec::s1291::a-2 / irs-8621-face-2025::sec::face-part-v::b02 Line 15f
  function Clause_1291_a_2_DispositionGain(f: Facts): Dollars {
    if !f.disposedStock1291 then 0
    else Pos(f.dispositionProceeds - f.dispositionBasis)
  }

  predicate Clause_1291_HasExcessOrGain(f: Facts, p: Policy) {
    Clause_1291_b_2_TotalExcessDistribution(f, p) > 0 ||
    Clause_1291_a_2_DispositionGain(f) > 0
  }

  // --- § 1298(f) Annual Part I Filing Requirement & De Minimis Exemptions ---
  // Sources: usc-26-2025::sec::s1298::f, irs-8621-inst-2025::sec::part-i::b02, b03 &
  // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b02, b03.

  function Clause_1298f_AggregateThreshold(status: FilingStatus): Dollars {
    if status == MFJ then DEMINIMIS_1298F_MFJ else DEMINIMIS_1298F_SINGLE
  }

  // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b02 & b03
  predicate Clause_1298f_AggregateDeMinimisExempt(f: Facts, p: Policy) {
    Clause_PFIC_ActiveRegime(f) == Section1291 &&
    f.aggregatePficValueEnd <= Clause_1298f_AggregateThreshold(f.filingStatus) &&
    !Clause_1291_HasExcessOrGain(f, p)
  }

  // irs-8621-inst-2025::sec::exceptions-to-filing-part-i::b03
  predicate Clause_1298f_IndirectDeMinimisExempt(f: Facts, p: Policy) {
    Clause_PFIC_ActiveRegime(f) == Section1291 &&
    !f.isDirectOwner &&
    f.thisFundValueEnd <= DEMINIMIS_1298F_INDIRECT &&
    !Clause_1291_HasExcessOrGain(f, p)
  }

  predicate Clause_1298f_IsDeMinimisExempt(f: Facts, p: Policy) {
    Clause_1298f_AggregateDeMinimisExempt(f, p) ||
    Clause_1298f_IndirectDeMinimisExempt(f, p)
  }

  // irs-8621-inst-2025::sec::part-i::b02, b03 & exceptions-to-filing-part-i::b02, b03
  predicate Clause_1298f_RequiresPartIFiling(f: Facts, p: Policy) {
    var regime := Clause_PFIC_ActiveRegime(f);
    if regime == NotPfic then false
    else if !Clause_1291_ExemptOrgSubject(f) then false
    else if f.isForeignNongrantorTrustBeneficiary &&
            regime == Section1291 &&
            !Clause_1291_HasExcessOrGain(f, p) then false
    else if !f.isDirectOwner && !f.isFirstUsPersonInChain &&
            regime == Section1291 &&
            !Clause_1291_HasExcessOrGain(f, p) &&
            !f.hasExisting1294Election then false
    else if Clause_1298f_IsDeMinimisExempt(f, p) then false
    else true
  }

  // --- § 1293 QEF Election (Form 8621 Part III) ---
  // Sources: usc-26-2025::sec::s1293::a, irs-8621-face-2025::sec::face-part-iii::b01, b02,
  //          irs-8621-inst-2025::sec::part-iii::b01

  // Line 6c: usc-26-2025::sec::s1293::a(1)(A)
  function Clause_1293_a_1_A_OrdinaryInclusion(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Qef1293 then 0
    else Pos(f.qefOrdinaryEarnings - f.qefOrdSec951Or1293gExcl)
  }

  // Line 7c: usc-26-2025::sec::s1293::a(1)(B)
  function Clause_1293_a_1_B_NetCapGainInclusion(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Qef1293 then 0
    else Pos(f.qefNetCapitalGain - f.qefCapSec951Or1293gExcl)
  }

  // Line 8a: irs-8621-face-2025::sec::face-part-iii::b01
  function Clause_1293_Line8a_TotalInclusion(f: Facts): Dollars {
    Clause_1293_a_1_A_OrdinaryInclusion(f) + Clause_1293_a_1_B_NetCapGainInclusion(f)
  }

  // Line 8e: irs-8621-face-2025::sec::face-part-iii::b02 (eligible only when no § 951 inclusion)
  predicate Clause_1294_Eligible(f: Facts) {
    Clause_PFIC_ActiveRegime(f) == Qef1293 &&
    f.hasSection1294Election &&
    f.qefOrdSec951Or1293gExcl == 0 &&
    f.qefCapSec951Or1293gExcl == 0
  }

  function Clause_1294_Line8e_UndistributedEarnings(f: Facts): Dollars {
    if !Clause_1294_Eligible(f) then 0
    else Pos(Clause_1293_Line8a_TotalInclusion(f) - (f.qefDistributionsReceived + f.qefDisposedOrPledgedPortion))
  }

  // Line 9c: irs-8621-face-2025::sec::face-part-iii::b02
  function Clause_1294_Line9c_DeferredTax(f: Facts): Dollars {
    if !Clause_1294_Eligible(f) || Clause_1294_Line8e_UndistributedEarnings(f) <= 0 then 0
    else Pos(f.qefTaxWithInclusion - f.qefTaxWithoutInclusion)
  }

  // § 1293(d) basis adjustment (usc-26-2025::sec::s1293::d & s1293::c)
  function Clause_1293_d_EndingBasis(f: Facts): Dollars {
    Pos(f.qefStartingBasis + Clause_1293_Line8a_TotalInclusion(f) - f.qefPriorTaxedDist1293c)
  }

  // --- § 1296 Mark-to-Market Election (Form 8621 Part IV) ---
  // Sources: usc-26-2025::sec::s1296::a, s1296::d,
  //          irs-8621-face-2025::sec::face-part-iv::b01,
  //          irs-8621-inst-2025::sec::tax-consequences::b01, lines-10a-through-12::b01

  // usc-26-2025::sec::s1296::d
  function Clause_1296_d_UnreversedInclusions(f: Facts): Dollars {
    Pos(f.mtmPriorGains + f.mtmPriorGainsPre1296 - f.mtmPriorLosses)
  }

  // usc-26-2025::sec::s1296::a(1) / Form 8621 Line 10c (gain)
  function Clause_1296_a_1_Gain(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Mtm1296 then 0
    else Pos(f.mtmFmvEnd - f.mtmBasisEnd)
  }

  // usc-26-2025::sec::s1296::a(2) / Form 8621 Line 12 (loss capped by unreversed inclusions)
  function Clause_1296_a_2_Loss(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Mtm1296 then 0
    else Min(Pos(f.mtmBasisEnd - f.mtmFmvEnd), Clause_1296_d_UnreversedInclusions(f))
  }

  // Form 8621 Line 13c (gain on disposition of § 1296 stock)
  function Clause_1296_DispGain13c(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Mtm1296 || !f.mtmDisposedStock then 0
    else Pos(f.mtmDispFmv - f.mtmDispBasis)
  }

  // Remaining unreversed inclusions available after year-end loss deduction (for Line 14)
  function Clause_1296_UnreversedAfterHold(f: Facts): Dollars {
    Clause_1296_d_UnreversedInclusions(f) + Clause_1296_a_1_Gain(f) - Clause_1296_a_2_Loss(f)
  }

  // Form 8621 Line 14 (ordinary loss on disposition capped by available unreversed inclusions)
  function Clause_1296_DispLoss14(f: Facts): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Mtm1296 || !f.mtmDisposedStock then 0
    else Min(Pos(f.mtmDispBasis - f.mtmDispFmv), Clause_1296_UnreversedAfterHold(f))
  }

  // § 1296(d) ending unreversed inclusions after held & disposed stock
  function Clause_1296_d_UnreversedAfter(f: Facts): Dollars {
    Clause_1296_UnreversedAfterHold(f) + Clause_1296_DispGain13c(f) - Clause_1296_DispLoss14(f)
  }

  // Direct ownership basis adjustment: irs-8621-inst-2025::sec::tax-consequences::b01
  function Clause_1296_EndingBasis(f: Facts): Dollars {
    f.mtmBasisEnd + Clause_1296_a_1_Gain(f) - Clause_1296_a_2_Loss(f)
  }

  // --- § 1291 Day-Based Allocation, Deferred Tax & § 6621 Interest (Form 8621 Part V) ---
  // Sources: usc-26-2025::sec::s1291::a-1, a-2, a-3, c-1, c-2, c-3,
  //          irs-8621-face-2025::sec::face-part-v::b03

  function SumDays(specs: seq<PficYearSpec>): int {
    if |specs| == 0 then 0 else specs[0].days + SumDays(specs[1..])
  }

  function CumDaysPrefix(specs: seq<PficYearSpec>, k: int): int
    requires 0 <= k <= |specs|
  {
    if k == 0 then 0 else specs[k - 1].days + CumDaysPrefix(specs, k - 1)
  }

  // Exact telescoping day-based allocation:
  // Guarantees sum of bucket allocations == excess EXACTLY (zero $1 drift),
  // non-negativity, uniqueness, and FloorDiv <= bucket <= CeilDiv bounds.
  function Clause_1291_a_1_A_BucketAlloc(
    excess: Dollars,
    totalDays: int,
    specs: seq<PficYearSpec>,
    i: int
  ): Dollars
    requires totalDays > 0 && 0 <= i < |specs|
  {
    RoundRatio(excess * CumDaysPrefix(specs, i + 1), totalDays) -
    RoundRatio(excess * CumDaysPrefix(specs, i), totalDays)
  }

  // usc-26-2025::sec::s1291::a-1(B)(i) & (ii)
  predicate Clause_1291_a_1_B_IsOrdinaryYear(s: PficYearSpec) {
    s.isCurrentYear || s.isPrePficYear || s.year < PFIC_EFFECTIVE_FIRST_YEAR
  }

  // usc-26-2025::sec::s1291::c-2 (Line 16c: gross tax increase at highest § 1 / § 11 rate)
  function Clause_1291_c_2_BucketGrossTax(s: PficYearSpec, allocAmt: Dollars): Dollars {
    if Clause_1291_a_1_B_IsOrdinaryYear(s) then 0
    else RoundRatio(allocAmt * s.topRateBps, BPS_DEN)
  }

  // Line 16d: foreign tax credit limited to bucket gross tax
  function Clause_1291_Line16d_BucketFtc(s: PficYearSpec, grossTax: Dollars): Dollars {
    if Clause_1291_a_1_B_IsOrdinaryYear(s) then 0
    else Min(s.foreignTaxCredit, grossTax)
  }

  // Line 16e: net tax increase after foreign tax credit
  function Clause_1291_Line16e_BucketNetTax(grossTax: Dollars, ftc: Dollars): Dollars {
    Pos(grossTax - ftc)
  }

  // usc-26-2025::sec::s1291::c-3 vs irs-8621-face-2025::sec::face-part-v::b03 Line 16f
  function Clause_1291_c_3_BucketInterest(
    s: PficYearSpec,
    grossTax: Dollars,
    netTax: Dollars,
    p: Policy
  ): Dollars {
    if Clause_1291_a_1_B_IsOrdinaryYear(s) then 0
    else
      var interestBase := match p.interestBase {
        case GrossIncrease1291c2 => grossTax
        case NetIncreaseLine16e => netTax
      };
      RoundRatio(interestBase * s.interestFactorBps, BPS_DEN)
  }

  // Recursive aggregations over yearSpecs[k..]
  function SumAllocatedFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k) +
         SumAllocatedFrom(excess, totalDays, specs, k + 1)
  }

  function SumOrdinaryAllocFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var here := if Clause_1291_a_1_B_IsOrdinaryYear(specs[k]) then a else 0;
      here + SumOrdinaryAllocFrom(excess, totalDays, specs, k + 1)
  }

  function SumDeferredAllocFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var here := if Clause_1291_a_1_B_IsOrdinaryYear(specs[k]) then 0 else a;
      here + SumDeferredAllocFrom(excess, totalDays, specs, k + 1)
  }

  function SumGrossTaxFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      Clause_1291_c_2_BucketGrossTax(specs[k], a) +
      SumGrossTaxFrom(excess, totalDays, specs, k + 1)
  }

  function SumFtcFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var g := Clause_1291_c_2_BucketGrossTax(specs[k], a);
      Clause_1291_Line16d_BucketFtc(specs[k], g) +
      SumFtcFrom(excess, totalDays, specs, k + 1)
  }

  function SumNetTaxFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var g := Clause_1291_c_2_BucketGrossTax(specs[k], a);
      var ftc := Clause_1291_Line16d_BucketFtc(specs[k], g);
      Clause_1291_Line16e_BucketNetTax(g, ftc) +
      SumNetTaxFrom(excess, totalDays, specs, k + 1)
  }

  function SumInterestFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int, p: Policy): Dollars
    requires totalDays > 0 && 0 <= k <= |specs|
    decreases |specs| - k
  {
    if k == |specs| then 0
    else
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var g := Clause_1291_c_2_BucketGrossTax(specs[k], a);
      var ftc := Clause_1291_Line16d_BucketFtc(specs[k], g);
      var n := Clause_1291_Line16e_BucketNetTax(g, ftc);
      Clause_1291_c_3_BucketInterest(specs[k], g, n, p) +
      SumInterestFrom(excess, totalDays, specs, k + 1, p)
  }

  // Canonical total § 1291 allocable amount (excess distribution + disposition gain)
  function Clause_1291_TotalAllocable(f: Facts, p: Policy): Dollars {
    if Clause_PFIC_ActiveRegime(f) != Section1291 || !Clause_1291_ExemptOrgSubject(f) then 0
    else Clause_1291_b_2_TotalExcessDistribution(f, p) + Clause_1291_a_2_DispositionGain(f)
  }

  function Clause_1291_OrdinaryIncome16b(f: Facts, p: Policy): Dollars {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total <= 0 || totalDays <= 0 then 0
    else SumOrdinaryAllocFrom(total, totalDays, f.yearSpecs, 0)
  }

  function Clause_1291_GrossDeferredTax16c(f: Facts, p: Policy): Dollars {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total <= 0 || totalDays <= 0 then 0
    else SumGrossTaxFrom(total, totalDays, f.yearSpecs, 0)
  }

  function Clause_1291_TotalFtc16d(f: Facts, p: Policy): Dollars {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total <= 0 || totalDays <= 0 then 0
    else SumFtcFrom(total, totalDays, f.yearSpecs, 0)
  }

  function Clause_1291_NetDeferredTax16e(f: Facts, p: Policy): Dollars {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total <= 0 || totalDays <= 0 then 0
    else SumNetTaxFrom(total, totalDays, f.yearSpecs, 0)
  }

  function Clause_1291_InterestCharge16f(f: Facts, p: Policy): Dollars {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total <= 0 || totalDays <= 0 then 0
    else SumInterestFrom(total, totalDays, f.yearSpecs, 0, p)
  }

  // usc-26-2025::sec::s1291::c-1 (total deferred tax amount = net tax increase + interest)
  function Clause_1291_c_1_TotalAdditionalTax(f: Facts, p: Policy): Dollars {
    Clause_1291_NetDeferredTax16e(f, p) + Clause_1291_InterestCharge16f(f, p)
  }

  // =========================================================================
  // 6. Canonical Return Computation & Declarative Specification
  // =========================================================================

  function ComputeCanonicalReturn(f: Facts, p: Policy): ReturnSnapshot {
    var isPfic := Clause_1297_a_IsPfic(f);
    var regime := Clause_PFIC_ActiveRegime(f);
    var exempt := Clause_1298f_IsDeMinimisExempt(f, p);
    var reqPartI := Clause_1298f_RequiresPartIFiling(f, p);

    var s1291Active := regime == Section1291 && Clause_1291_ExemptOrgSubject(f);
    var priorAvg := if s1291Active then Clause_1291_b_2_PriorAverage(f, p) else 0;
    var thresh := if s1291Active then Clause_1291_b_2_Threshold125(f, p) else 0;
    var totExcess := if s1291Active then Clause_1291_b_2_TotalExcessDistribution(f, p) else 0;
    var nonExcess := if s1291Active then Clause_1291_b_1_NonExcessDistribution(f, p) else 0;
    var dispGain := if s1291Active then Clause_1291_a_2_DispositionGain(f) else 0;
    var totAlloc := Clause_1291_TotalAllocable(f, p);
    var ord16b := Clause_1291_OrdinaryIncome16b(f, p);
    var gross16c := Clause_1291_GrossDeferredTax16c(f, p);
    var ftc16d := Clause_1291_TotalFtc16d(f, p);
    var net16e := Clause_1291_NetDeferredTax16e(f, p);
    var int16f := Clause_1291_InterestCharge16f(f, p);
    var addlTax := Clause_1291_c_1_TotalAdditionalTax(f, p);

    ReturnSnapshot(
      isPfic,
      regime,
      exempt,
      reqPartI,
      Clause_1293_a_1_A_OrdinaryInclusion(f),
      Clause_1293_a_1_B_NetCapGainInclusion(f),
      Clause_1293_Line8a_TotalInclusion(f),
      Clause_1294_Line8e_UndistributedEarnings(f),
      Clause_1294_Line9c_DeferredTax(f),
      Clause_1293_d_EndingBasis(f),
      Clause_1296_a_1_Gain(f),
      Clause_1296_a_2_Loss(f),
      Clause_1296_DispGain13c(f),
      Clause_1296_DispLoss14(f),
      Clause_1296_d_UnreversedInclusions(f),
      Clause_1296_d_UnreversedAfter(f),
      Clause_1296_EndingBasis(f),
      priorAvg,
      thresh,
      totExcess,
      nonExcess,
      dispGain,
      totAlloc,
      ord16b,
      gross16c,
      ftc16d,
      net16e,
      int16f,
      addlTax
    )
  }

  predicate ReturnObeys_PFIC(f: Facts, p: Policy, r: ReturnSnapshot) {
    r == ComputeCanonicalReturn(f, p)
  }

  // =========================================================================
  // 7. Runtime Checker with Machine-Checked Soundness
  // =========================================================================

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC_1291_1296_PFIC", clause, reason, expected, actual)]
  }

  function CheckBoolEq(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC_1291_1296_PFIC", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function RegimeCode(reg: PficRegime): int {
    match reg {
      case NotPfic => 0
      case Qef1293 => 1
      case Mtm1296 => 2
      case Section1291 => 3
    }
  }

  function CheckRegimeEq(expected: PficRegime, actual: PficRegime): seq<ClauseViolation> {
    if actual == expected then []
    else [ClauseViolation("IRC_1291_1296_PFIC", "Clause_PFIC_ActiveRegime:" + MTM_FIRST_YEAR_COORDINATION_OVERRIDE.id, "PFIC taxing regime mismatch (including § 1296(j) first-year MTM transition)", RegimeCode(expected), RegimeCode(actual))]
  }

  function Check_PFIC(f: Facts, p: Policy, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_PFIC(f, p, r)| == 0 ==> ReturnObeys_PFIC(f, p, r)
  {
    var e := ComputeCanonicalReturn(f, p);
    CheckBoolEq("Clause_1297_a_IsPfic", "PFIC qualification test mismatch (75% income / 50% asset)", e.isPfic, r.isPfic) +
    CheckRegimeEq(e.regime, r.regime) +
    CheckBoolEq("Clause_1298f_IsDeMinimisExempt", "§ 1298(f) de minimis exemption mismatch", e.isDeMinimisExempt1298f, r.isDeMinimisExempt1298f) +
    CheckBoolEq("Clause_1298f_RequiresPartIFiling", "§ 1298(f) Part I filing requirement mismatch", e.requiresPartIFiling, r.requiresPartIFiling) +
    CheckEq("Clause_1293_a_1_A_OrdinaryInclusion", "Form 8621 Line 6c QEF ordinary earnings inclusion mismatch", e.qefOrdInclusion6c, r.qefOrdInclusion6c) +
    CheckEq("Clause_1293_a_1_B_NetCapGainInclusion", "Form 8621 Line 7c QEF net capital gain inclusion mismatch", e.qefCapInclusion7c, r.qefCapInclusion7c) +
    CheckEq("Clause_1293_Line8a_TotalInclusion", "Form 8621 Line 8a total QEF inclusion mismatch", e.qefTotalInclusion8a, r.qefTotalInclusion8a) +
    CheckEq("Clause_1294_Line8e_UndistributedEarnings", "Form 8621 Line 8e undistributed QEF earnings mismatch", e.qefUndistributed8e, r.qefUndistributed8e) +
    CheckEq("Clause_1294_Line9c_DeferredTax", "Form 8621 Line 9c § 1294 deferred tax mismatch", e.qefDeferredTax9c, r.qefDeferredTax9c) +
    CheckEq("Clause_1293_d_EndingBasis", "§ 1293 QEF ending adjusted basis mismatch", e.qefEndingBasis, r.qefEndingBasis) +
    CheckEq("Clause_1296_a_1_Gain", "Form 8621 Line 10c § 1296 MTM gain mismatch", e.mtmGain10c, r.mtmGain10c) +
    CheckEq("Clause_1296_a_2_Loss", "Form 8621 Line 12 § 1296 MTM loss mismatch", e.mtmLoss12, r.mtmLoss12) +
    CheckEq("Clause_1296_DispGain13c", "Form 8621 Line 13c § 1296 disposition gain mismatch", e.mtmDispGain13c, r.mtmDispGain13c) +
    CheckEq("Clause_1296_DispLoss14", "Form 8621 Line 14 § 1296 disposition loss mismatch", e.mtmDispLoss14, r.mtmDispLoss14) +
    CheckEq("Clause_1296_d_UnreversedInclusions", "Form 8621 Line 11 unreversed inclusions mismatch", e.mtmUnreversedBefore, r.mtmUnreversedBefore) +
    CheckEq("Clause_1296_d_UnreversedAfter", "§ 1296(d) ending unreversed inclusions mismatch", e.mtmUnreversedAfter, r.mtmUnreversedAfter) +
    CheckEq("Clause_1296_EndingBasis", "§ 1296 ending adjusted basis mismatch", e.mtmEndingBasis, r.mtmEndingBasis) +
    CheckEq("Clause_1291_b_2_PriorAverage", "Form 8621 Line 15c prior average distribution mismatch", e.s1291PriorAvg15c, r.s1291PriorAvg15c) +
    CheckEq("Clause_1291_b_2_Threshold125", "Form 8621 Line 15d 125% threshold mismatch", e.s1291Threshold15d, r.s1291Threshold15d) +
    CheckEq("Clause_1291_b_2_TotalExcessDistribution", "Form 8621 Line 15e total excess distribution mismatch", e.s1291TotalExcess15e, r.s1291TotalExcess15e) +
    CheckEq("Clause_1291_b_1_NonExcessDistribution", "§ 1291 non-excess distribution mismatch", e.s1291NonExcessDist, r.s1291NonExcessDist) +
    CheckEq("Clause_1291_a_2_DispositionGain", "Form 8621 Line 15f § 1291 disposition gain mismatch", e.s1291DispGain15f, r.s1291DispGain15f) +
    CheckEq("Clause_1291_TotalAllocable", "Total § 1291 allocable amount mismatch", e.s1291TotalAllocable, r.s1291TotalAllocable) +
    CheckEq("Clause_1291_OrdinaryIncome16b", "Form 8621 Line 16b ordinary income allocation mismatch", e.s1291OrdinaryIncome16b, r.s1291OrdinaryIncome16b) +
    CheckEq("Clause_1291_GrossDeferredTax16c", "Form 8621 Line 16c gross deferred tax mismatch", e.s1291GrossDeferredTax16c, r.s1291GrossDeferredTax16c) +
    CheckEq("Clause_1291_TotalFtc16d", "Form 8621 Line 16d foreign tax credit mismatch", e.s1291TotalFtc16d, r.s1291TotalFtc16d) +
    CheckEq("Clause_1291_NetDeferredTax16e", "Form 8621 Line 16e net deferred tax mismatch", e.s1291NetDeferredTax16e, r.s1291NetDeferredTax16e) +
    CheckEq("Clause_1291_InterestCharge16f", "Form 8621 Line 16f § 6621 interest charge mismatch", e.s1291InterestCharge16f, r.s1291InterestCharge16f) +
    CheckEq("Clause_1291_c_1_TotalAdditionalTax", "§ 1291(c)(1) total deferred tax amount mismatch", e.s1291TotalAdditionalTax, r.s1291TotalAdditionalTax)
  }

  function Check_PFIC_Default(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_PFIC_Default(f, r)| == 0 ==> ReturnObeys_PFIC(f, DEFAULT_POLICY, r)
  {
    Check_PFIC(f, DEFAULT_POLICY, r)
  }

  // =========================================================================
  // 8. Machine-Checked Z3 Theorems & Lemmas
  // =========================================================================

  // --- 8.1 Uniqueness (No Loophole) & Completeness ---

  lemma PFIC_ReturnUnique(f: Facts, p: Policy, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_PFIC(f, p, r1) && ReturnObeys_PFIC(f, p, r2)
    ensures r1 == r2
  {}

  lemma CanonicalReturnObeys_PFIC(f: Facts, p: Policy)
    ensures ReturnObeys_PFIC(f, p, ComputeCanonicalReturn(f, p))
    ensures |Check_PFIC(f, p, ComputeCanonicalReturn(f, p))| == 0
  {}

  // --- 8.2 § 1297 Qualification & § 1298(f) Statutory Exceptions ---

  lemma PficQualificationMonotoneInPassiveIncome(f1: Facts, f2: Facts)
    requires f1.grossIncome == f2.grossIncome
    requires f1.passiveIncome <= f2.passiveIncome
    requires f1.passiveAssets == f2.passiveAssets
    requires f1.averageTotalAssets == f2.averageTotalAssets
    requires f1.wasPficInPriorHoldingYearWithoutQefPurge == f2.wasPficInPriorHoldingYearWithoutQefPurge
    requires Clause_1297_a_IsPfic(f1)
    ensures Clause_1297_a_IsPfic(f2)
  {}

  lemma QefSuspendedWhenNotPfic(f: Facts, p: Policy)
    requires !Clause_1297_a_IsPfic(f)
    ensures ComputeCanonicalReturn(f, p).regime == NotPfic
    ensures ComputeCanonicalReturn(f, p).qefOrdInclusion6c == 0
    ensures ComputeCanonicalReturn(f, p).qefCapInclusion7c == 0
    ensures ComputeCanonicalReturn(f, p).requiresPartIFiling == false
  {}

  lemma DeMinimisExceptionDefeatedByExcessOrGain(f: Facts, p: Policy)
    requires Clause_1291_HasExcessOrGain(f, p)
    ensures !Clause_1298f_IsDeMinimisExempt(f, p)
  {}

  lemma DeMinimisAggregateThresholdCheck(f: Facts, p: Policy)
    requires f.filingStatus == MFJ
    requires f.aggregatePficValueEnd <= DEMINIMIS_1298F_MFJ
    requires Clause_PFIC_ActiveRegime(f) == Section1291
    requires !Clause_1291_HasExcessOrGain(f, p)
    ensures Clause_1298f_IsDeMinimisExempt(f, p)
    ensures !Clause_1298f_RequiresPartIFiling(f, p)
  {}

  // --- 8.3 § 1293 QEF Non-Negativity & Bounds ---

  lemma QefBoundsAndConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var r := ComputeCanonicalReturn(f, p);
      r.qefOrdInclusion6c >= 0 &&
      r.qefOrdInclusion6c <= f.qefOrdinaryEarnings &&
      r.qefCapInclusion7c >= 0 &&
      r.qefCapInclusion7c <= f.qefNetCapitalGain &&
      r.qefTotalInclusion8a == r.qefOrdInclusion6c + r.qefCapInclusion7c &&
      r.qefDeferredTax9c >= 0 &&
      r.qefEndingBasis >= 0
  {}

  // --- 8.4 § 1296 Mark-to-Market Loss-Cap, Non-Negativity & Basis Conservation ---

  lemma MtmLossCapAndConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var r := ComputeCanonicalReturn(f, p);
      r.mtmGain10c >= 0 &&
      r.mtmLoss12 >= 0 &&
      (r.mtmGain10c == 0 || r.mtmLoss12 == 0) &&
      r.mtmLoss12 <= r.mtmUnreversedBefore &&
      r.mtmLoss12 <= Pos(f.mtmBasisEnd - f.mtmFmvEnd) &&
      r.mtmDispGain13c >= 0 &&
      r.mtmDispLoss14 >= 0 &&
      (r.mtmDispGain13c == 0 || r.mtmDispLoss14 == 0) &&
      r.mtmUnreversedBefore >= 0 &&
      r.mtmUnreversedAfter >= 0 &&
      r.mtmEndingBasis - f.mtmBasisEnd == r.mtmGain10c - r.mtmLoss12
  {}

  lemma MtmBasisFloorLemma(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires Clause_PFIC_ActiveRegime(f) == Mtm1296
    ensures var r := ComputeCanonicalReturn(f, p);
      r.mtmEndingBasis >= f.mtmFmvEnd
  {}

  lemma MtmUnreversedLossMonotone(f1: Facts, f2: Facts)
    requires ValidFacts(f1) && ValidFacts(f2)
    requires Clause_PFIC_ActiveRegime(f1) == Clause_PFIC_ActiveRegime(f2)
    requires f1.mtmBasisEnd == f2.mtmBasisEnd && f1.mtmFmvEnd == f2.mtmFmvEnd
    requires Clause_1296_d_UnreversedInclusions(f1) <= Clause_1296_d_UnreversedInclusions(f2)
    ensures Clause_1296_a_2_Loss(f1) <= Clause_1296_a_2_Loss(f2)
  {}

  // --- 8.5 § 1291 Excess Distribution Conservation, First-Year & Monotonicity ---

  lemma S1291FirstYearZeroExcess(f: Facts, p: Policy)
    requires ValidFacts(f)
    requires f.isFirstHoldingYear
    ensures Clause_1291_b_2_TotalExcessDistribution(f, p) == 0
    ensures Clause_1291_b_1_NonExcessDistribution(f, p) == f.currentYearDistributions
  {}

  lemma S1291ExcessDistributionConservation(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var excess := Clause_1291_b_2_TotalExcessDistribution(f, p);
      var nonExcess := Clause_1291_b_1_NonExcessDistribution(f, p);
      excess >= 0 &&
      nonExcess >= 0 &&
      excess + nonExcess == f.currentYearDistributions
  {}

  lemma S1291ExcessMonotoneInCurrentDist(f1: Facts, f2: Facts, p: Policy)
    requires f1.isFirstHoldingYear == f2.isFirstHoldingYear
    requires f1.priorIncludedDist3YrTotal == f2.priorIncludedDist3YrTotal
    requires f1.priorHoldingYears == f2.priorHoldingYears
    requires f1.currentYearDistributions <= f2.currentYearDistributions
    ensures Clause_1291_b_2_TotalExcessDistribution(f1, p) <=
            Clause_1291_b_2_TotalExcessDistribution(f2, p)
  {}

  // --- 8.6 § 1291 Day-Based Allocation Exact Conservation & Bounds ---

  lemma DivUnique(n: int, d: int, q: int, r: int)
    requires d > 0 && n == q * d + r && 0 <= r < d
    ensures n / d == q && n % d == r
  {
    var q0 := n / d;
    var r0 := n % d;
    assert n == q0 * d + r0 && 0 <= r0 < d;
    if q0 > q {
      assert (q0 - q) >= 1;
      assert (q0 - q) * d >= 1 * d;
    } else if q0 < q {
      assert (q - q0) >= 1;
      assert (q - q0) * d >= 1 * d;
    }
  }

  lemma RoundRatioExactMultiple(e: int, d: int)
    requires d > 0
    ensures RoundRatio(e * d, d) == e
  {
    DivUnique(2 * (e * d) + d, 2 * d, e, d);
  }

  lemma CumDaysNonNeg(specs: seq<PficYearSpec>, k: int)
    requires AllValidYearSpecs(specs)
    requires 0 <= k <= |specs|
    ensures CumDaysPrefix(specs, k) >= 0
  {
    if k > 0 {
      CumDaysNonNeg(specs, k - 1);
    }
  }

  lemma CumDaysMonotoneStep(specs: seq<PficYearSpec>, i: int)
    requires AllValidYearSpecs(specs)
    requires 0 <= i < |specs|
    ensures CumDaysPrefix(specs, i) <= CumDaysPrefix(specs, i + 1)
  {}

  lemma BucketAllocNonNeg(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, i: int)
    requires excess >= 0 && totalDays > 0 && AllValidYearSpecs(specs) && 0 <= i < |specs|
    ensures Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, i) >= 0
  {
    CumDaysMonotoneStep(specs, i);
    RoundRatioMonotone(
      excess * CumDaysPrefix(specs, i),
      excess * CumDaysPrefix(specs, i + 1),
      totalDays
    );
  }

  lemma SumAllocatedTelescopes(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int)
    requires totalDays > 0 && 0 <= k <= |specs|
    ensures SumAllocatedFrom(excess, totalDays, specs, k) ==
            RoundRatio(excess * CumDaysPrefix(specs, |specs|), totalDays) -
            RoundRatio(excess * CumDaysPrefix(specs, k), totalDays)
    decreases |specs| - k
  {
    if k < |specs| {
      SumAllocatedTelescopes(excess, totalDays, specs, k + 1);
    }
  }

  lemma S1291AllocationConservation(excess: Dollars, specs: seq<PficYearSpec>)
    requires AllValidYearSpecs(specs)
    requires CumDaysPrefix(specs, |specs|) > 0
    ensures SumAllocatedFrom(excess, CumDaysPrefix(specs, |specs|), specs, 0) == excess
  {
    var totalDays := CumDaysPrefix(specs, |specs|);
    SumAllocatedTelescopes(excess, totalDays, specs, 0);
    assert CumDaysPrefix(specs, 0) == 0;
    assert RoundRatio(0, totalDays) == 0;
    RoundRatioExactMultiple(excess, totalDays);
  }

  lemma OrdinaryPlusDeferredEqualsTotal(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int)
    requires totalDays > 0 && 0 <= k <= |specs|
    ensures SumOrdinaryAllocFrom(excess, totalDays, specs, k) +
            SumDeferredAllocFrom(excess, totalDays, specs, k) ==
            SumAllocatedFrom(excess, totalDays, specs, k)
    decreases |specs| - k
  {
    if k < |specs| {
      OrdinaryPlusDeferredEqualsTotal(excess, totalDays, specs, k + 1);
    }
  }

  lemma RoundRatioBounds(x: int, d: int)
    requires d > 0
    ensures 2 * x - d + 1 <= 2 * d * RoundRatio(x, d) <= 2 * x + d
  {
    var num := 2 * x + d;
    var den := 2 * d;
    var q := num / den;
    var rem := num % den;
    assert num == den * q + rem;
    assert 0 <= rem < den;
  }

  lemma MulPosMonotone(k: int, a: int, b: int)
    requires k > 0 && a <= b
    ensures k * a <= k * b
  {
    assert k * (b - a) >= 0;
  }

  lemma S1291BucketExactnessBounds(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, i: int)
    requires excess >= 0 && totalDays > 0 && AllValidYearSpecs(specs) && 0 <= i < |specs|
    ensures var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, i);
      var num := excess * specs[i].days;
      FloorDiv(num, totalDays) <= a <= CeilDiv(num, totalDays)
  {
    var c1 := CumDaysPrefix(specs, i);
    var c2 := CumDaysPrefix(specs, i + 1);
    var x1 := excess * c1;
    var x2 := excess * c2;
    var num := excess * specs[i].days;
    assert c2 == c1 + specs[i].days;
    assert x2 - x1 == num;
    RoundRatioBounds(x1, totalDays);
    RoundRatioBounds(x2, totalDays);
    var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, i);
    var td2 := 2 * totalDays;
    assert td2 * a == td2 * RoundRatio(x2, totalDays) - td2 * RoundRatio(x1, totalDays);
    assert td2 * a >= 2 * num - td2 + 1;
    assert td2 * a <= 2 * num + td2 - 1;
    var q := num / totalDays;
    var r := num % totalDays;
    assert num == q * totalDays + r;
    assert 0 <= r < totalDays;
    assert FloorDiv(num, totalDays) == q;
    // Lower bound: a >= q
    if a < q {
      assert a <= q - 1;
      MulPosMonotone(td2, a, q - 1);
      assert td2 * (q - 1) == 2 * (q * totalDays) - td2;
      assert 2 * num - td2 + 1 == 2 * (q * totalDays) + 2 * r - td2 + 1;
      assert false;
    }
    // Upper bound: a <= CeilDiv(num, totalDays)
    if r == 0 {
      DivUnique(num + totalDays - 1, totalDays, q, totalDays - 1);
      assert CeilDiv(num, totalDays) == q;
      if a > q {
        assert a >= q + 1;
        MulPosMonotone(td2, q + 1, a);
        assert td2 * (q + 1) == 2 * (q * totalDays) + td2;
        assert 2 * num + td2 - 1 == 2 * (q * totalDays) + td2 - 1;
        assert false;
      }
    } else {
      DivUnique(num + totalDays - 1, totalDays, q + 1, r - 1);
      assert CeilDiv(num, totalDays) == q + 1;
      if a > q + 1 {
        assert a >= q + 2;
        MulPosMonotone(td2, q + 2, a);
        assert td2 * (q + 2) == 2 * (q * totalDays) + 2 * td2;
        assert 2 * num + td2 - 1 == 2 * (q * totalDays) + 2 * r + td2 - 1;
        assert 2 * r < td2;
        assert false;
      }
    }
  }

  lemma SumDeferredTaxBoundsFrom(excess: Dollars, totalDays: int, specs: seq<PficYearSpec>, k: int, p: Policy)
    requires excess >= 0 && totalDays > 0 && AllValidYearSpecs(specs) && 0 <= k <= |specs|
    ensures SumGrossTaxFrom(excess, totalDays, specs, k) >= SumNetTaxFrom(excess, totalDays, specs, k) >= 0
    ensures SumFtcFrom(excess, totalDays, specs, k) >= 0
    ensures SumGrossTaxFrom(excess, totalDays, specs, k) - SumFtcFrom(excess, totalDays, specs, k) ==
            SumNetTaxFrom(excess, totalDays, specs, k)
    ensures SumInterestFrom(excess, totalDays, specs, k, p) >= 0
    decreases |specs| - k
  {
    if k < |specs| {
      BucketAllocNonNeg(excess, totalDays, specs, k);
      var a := Clause_1291_a_1_A_BucketAlloc(excess, totalDays, specs, k);
      var g := Clause_1291_c_2_BucketGrossTax(specs[k], a);
      var ftc := Clause_1291_Line16d_BucketFtc(specs[k], g);
      var n := Clause_1291_Line16e_BucketNetTax(g, ftc);
      RoundRatioNonNeg(a * specs[k].topRateBps, BPS_DEN);
      assert g >= 0 && ftc >= 0 && ftc <= g && n == g - ftc;
      RoundRatioNonNeg(g * specs[k].interestFactorBps, BPS_DEN);
      RoundRatioNonNeg(n * specs[k].interestFactorBps, BPS_DEN);
      SumDeferredTaxBoundsFrom(excess, totalDays, specs, k + 1, p);
    }
  }

  lemma S1291TaxAndInterestBounds(f: Facts, p: Policy)
    requires ValidFacts(f)
    ensures var r := ComputeCanonicalReturn(f, p);
      r.s1291TotalExcess15e >= 0 &&
      r.s1291DispGain15f >= 0 &&
      r.s1291TotalAllocable >= 0 &&
      r.s1291GrossDeferredTax16c >= r.s1291NetDeferredTax16e >= 0 &&
      r.s1291TotalFtc16d >= 0 &&
      r.s1291GrossDeferredTax16c - r.s1291TotalFtc16d == r.s1291NetDeferredTax16e &&
      r.s1291InterestCharge16f >= 0 &&
      r.s1291TotalAdditionalTax == r.s1291NetDeferredTax16e + r.s1291InterestCharge16f
  {
    var total := Clause_1291_TotalAllocable(f, p);
    var totalDays := CumDaysPrefix(f.yearSpecs, |f.yearSpecs|);
    if total > 0 && totalDays > 0 {
      SumDeferredTaxBoundsFrom(total, totalDays, f.yearSpecs, 0, p);
    }
  }

  // --- 8.7 RuleChoice Divergence & Conflict-Zone Boundary Lemmas ---

  // Conflict 1: § 1291(c)(3) interest base (GrossIncrease1291c2 vs NetIncreaseLine16e)
  lemma InterestBaseRulesDivergeWithFtc()
    ensures var s := PficYearSpec(2023, 365, false, false, 3700, 1500, 200);
      var g := Clause_1291_c_2_BucketGrossTax(s, 1000);
      var ftc := Clause_1291_Line16d_BucketFtc(s, g);
      var n := Clause_1291_Line16e_BucketNetTax(g, ftc);
      Clause_1291_c_3_BucketInterest(s, g, n, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) !=
      Clause_1291_c_3_BucketInterest(s, g, n, Policy(NetIncreaseLine16e, ActualPriorYears, SingleStepExact))
  {
    var s := PficYearSpec(2023, 365, false, false, 3700, 1500, 200);
    var g := Clause_1291_c_2_BucketGrossTax(s, 1000);
    assert g == 370;
    var ftc := Clause_1291_Line16d_BucketFtc(s, g);
    assert ftc == 200;
    var n := Clause_1291_Line16e_BucketNetTax(g, ftc);
    assert n == 170;
    assert Clause_1291_c_3_BucketInterest(s, g, n, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) == 56;
    assert Clause_1291_c_3_BucketInterest(s, g, n, Policy(NetIncreaseLine16e, ActualPriorYears, SingleStepExact)) == 26;
  }

  lemma InterestBaseRulesAgreeWithoutFtc(s: PficYearSpec, allocAmt: Dollars)
    requires ValidYearSpec(s) && allocAmt >= 0
    requires s.foreignTaxCredit == 0
    ensures var g := Clause_1291_c_2_BucketGrossTax(s, allocAmt);
      var ftc := Clause_1291_Line16d_BucketFtc(s, g);
      var n := Clause_1291_Line16e_BucketNetTax(g, ftc);
      Clause_1291_c_3_BucketInterest(s, g, n, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) ==
      Clause_1291_c_3_BucketInterest(s, g, n, Policy(NetIncreaseLine16e, ActualPriorYears, SingleStepExact))
  {}

  // Conflict 2: § 1291(b)(2)(A)(ii) prior holding years divisor (ActualPriorYears vs LiteralThree)
  lemma PriorAvgDivisorRulesDivergeUnder3Years(f: Facts)
    requires !f.isFirstHoldingYear
    requires f.priorHoldingYears == 2
    requires f.priorIncludedDist3YrTotal == 600
    ensures Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) !=
            Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, LiteralThree, SingleStepExact))
  {
    assert Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) == 375;
    assert Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, LiteralThree, SingleStepExact)) == 250;
  }

  lemma PriorAvgDivisorRulesAgreeAt3Years(f: Facts, pBase: Policy)
    requires f.priorHoldingYears >= EXCESS_DIST_LOOKBACK_YEARS
    ensures Clause_1291_b_2_Threshold125(f, Policy(pBase.interestBase, ActualPriorYears, pBase.thresholdRounding)) ==
            Clause_1291_b_2_Threshold125(f, Policy(pBase.interestBase, LiteralThree, pBase.thresholdRounding))
  {}

  // Conflict 3: § 1291(b)(2)(A)(ii) 125% threshold rounding (SingleStepExact vs StepByStepForm)
  lemma ThresholdRoundingRulesDivergeAt5Over3(f: Facts)
    requires !f.isFirstHoldingYear
    requires f.priorHoldingYears == 3
    requires f.priorIncludedDist3YrTotal == 5
    ensures Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) !=
            Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, StepByStepForm))
  {
    assert Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, SingleStepExact)) == 2;
    assert Clause_1291_b_2_Threshold125(f, Policy(GrossIncrease1291c2, ActualPriorYears, StepByStepForm)) == 3;
  }

  lemma ThresholdRoundingRulesAgreeWhenDivisible(f: Facts, pBase: Policy)
    requires !f.isFirstHoldingYear
    requires var d := Clause_1291_b_2_PriorDivisor(f, pBase);
      f.priorIncludedDist3YrTotal % (4 * d) == 0
    ensures Clause_1291_b_2_Threshold125(f, Policy(pBase.interestBase, pBase.priorAvgDivisor, SingleStepExact)) ==
            Clause_1291_b_2_Threshold125(f, Policy(pBase.interestBase, pBase.priorAvgDivisor, StepByStepForm))
  {
    var d := Clause_1291_b_2_PriorDivisor(f, pBase);
    var k := f.priorIncludedDist3YrTotal / (4 * d);
    assert f.priorIncludedDist3YrTotal == 4 * d * k;
    RoundRatioExactMultiple(4 * k, d);
    RoundRatioExactMultiple(5 * k, 1);
    assert RoundRatio(f.priorIncludedDist3YrTotal * 125, d * 100) == 5 * k;
    assert RoundRatio(RoundRatio(f.priorIncludedDist3YrTotal, d) * 125, 100) == 5 * k;
  }

  // =========================================================================
  // 9. Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1297_a_1_IncomeTest", [IrsSourceIds.USC_s1297__a]),
      ClauseCitation("Clause_1297_a_2_AssetTest", [IrsSourceIds.USC_s1297__a]),
      ClauseCitation("Clause_1298_b_1_OnceAPficTaint", [IrsSourceIds.USC_s1298__b_1]),
      ClauseCitation("Clause_1297_a_IsPfic", [IrsSourceIds.USC_s1297__a, IrsSourceIds.USC_s1298__b_1]),
      ClauseCitation("Clause_1296_MtmActive", [IrsSourceIds.USC_s1296__a, IrsSourceIds.USC_s1296__j_1, IrsSourceIds.USC_s1296__k]),
      ClauseCitation("Clause_PFIC_ActiveRegime", [IrsSourceIds.USC_s1291__a_1, IrsSourceIds.USC_s1291__d_1, IrsSourceIds.USC_s1293__a, IrsSourceIds.USC_s1296__a]),
      ClauseCitation("Clause_1291_b_2_PriorDivisor", [IrsSourceIds.USC_s1291__b_2]),
      ClauseCitation("Clause_1291_b_2_Threshold125", [IrsSourceIds.USC_s1291__b_2]),
      ClauseCitation("Clause_1291_b_2_TotalExcessDistribution", [IrsSourceIds.USC_s1291__b_2]),
      ClauseCitation("Clause_1291_b_1_NonExcessDistribution", [IrsSourceIds.USC_s1291__b_1]),
      ClauseCitation("Clause_1291_a_2_DispositionGain", [IrsSourceIds.USC_s1291__a_2]),
      ClauseCitation("Clause_1298f_RequiresPartIFiling", [IrsSourceIds.USC_s1298__f]),
      ClauseCitation("Clause_1293_a_1_A_OrdinaryInclusion", [IrsSourceIds.USC_s1293__a, IrsSourceIds.USC_s1293__g_1]),
      ClauseCitation("Clause_1293_a_1_B_NetCapGainInclusion", [IrsSourceIds.USC_s1293__a, IrsSourceIds.USC_s1293__g_1]),
      ClauseCitation("Clause_1293_d_EndingBasis", [IrsSourceIds.USC_s1293__c, IrsSourceIds.USC_s1293__d]),
      ClauseCitation("Clause_1296_d_UnreversedInclusions", [IrsSourceIds.USC_s1296__d]),
      ClauseCitation("Clause_1296_a_1_Gain", [IrsSourceIds.USC_s1296__a, IrsSourceIds.USC_s1296__c]),
      ClauseCitation("Clause_1296_a_2_Loss", [IrsSourceIds.USC_s1296__a, IrsSourceIds.USC_s1296__c]),
      ClauseCitation("Clause_1296_EndingBasis", [IrsSourceIds.USC_s1296__b]),
      ClauseCitation("Clause_1291_a_1_A_BucketAlloc", [IrsSourceIds.USC_s1291__a_1, IrsSourceIds.USC_s1291__a_3]),
      ClauseCitation("Clause_1291_a_1_B_IsOrdinaryYear", [IrsSourceIds.USC_s1291__a_1]),
      ClauseCitation("Clause_1291_c_2_BucketGrossTax", [IrsSourceIds.USC_s1291__c_2]),
      ClauseCitation("Clause_1291_Line16d_BucketFtc", [IrsSourceIds.USC_s1291__g_1, IrsSourceIds.USC_s1291__g_2]),
      ClauseCitation("Clause_1291_c_3_BucketInterest", [IrsSourceIds.USC_s1291__c_3, IrsSourceIds.USC_s1291__g_1]),
      ClauseCitation("Clause_1291_c_1_TotalAdditionalTax", [IrsSourceIds.USC_s1291__c, IrsSourceIds.USC_s1291__c_1])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1291_1296_PFIC",
      coveredSections := [
        IrsSourceIds.SEC_USC_s1291,
        IrsSourceIds.SEC_USC_s1293,
        IrsSourceIds.SEC_USC_s1296,
        IrsSourceIds.SEC_USC_s1297,
        IrsSourceIds.SEC_USC_s1298
      ],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        // § 1291 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3, "Regulatory adjustments heading for excess distribution computations; applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_A, "Share-by-share excess distribution aggregation across same-holding-period shares; upstream lot grouping."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_B, "Adjustments for stock splits and stock dividends; reflected upstream in distribution history."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_C, "Annualization of distributions for short taxable years; reflected upstream in priorIncludedDist3YrTotal."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_D, "Predecessor-owner distributions in tacked holding periods; included upstream in prior distribution history."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_E, "Foreign currency translation rules for PFIC distributions; USD translation performed upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_F, "Exclusion of § 959(a) / § 1293(c) previously taxed amounts from distributions; netted upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__b_3_G, "Trust § 642(c) charitable deduction adjustments; trust-specific rule out of scope for Form 1040."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_A, "Deemed-sale purging election upon becoming a QEF (Form 8621 Part II election D); out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_cont, "Deemed-dividend purging election continuation for CFC shareholders; corporate/CFC election out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_i, "Deemed-dividend purging election for CFC shareholders (Form 8621 Part II election E); out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_ii, "Definition of post-1986 E&P for § 1291(d)(2)(B) deemed-dividend purging election; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_B_iii, "Coordination of § 1291(d)(2)(B) deemed dividend with § 959(e); out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__d_2_C, "Basis and holding-period reset adjustments following a § 1291(d)(2) purging election; out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__e, "Basis rules for stock acquired from a decedent under § 1291(e); reflected upstream in dispositionBasis."),
        OutOfScopeBlock(IrsSourceIds.USC_s1291__f, "Regulatory gain recognition override on nonrecognition transfers of PFIC stock; upstream disposition trigger."),
        // § 1293 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1293__b, "Daily pro rata share allocation of QEF earnings and capital gains; supplied upstream on PFIC Annual Information Statement."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__e, "Entity-level definitions of QEF ordinary earnings and net capital gain; supplied upstream on PFIC statement."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__f, "Section 960 deemed-paid foreign tax credit for 10%-owned domestic corporations; corporate rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1293__g_2, "Regulatory authority to prevent double inclusion under § 1293; rulemaking delegation."),
        // § 1296 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e, "Marketable stock definition heading under § 1296(e); reflected upstream in Facts.isMarketableStock."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e_1, "Qualified exchange regularly-traded marketable stock test; determined upstream in Facts.isMarketableStock."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__e_2, "Regulated investment company (RIC) marketable stock rule; corporate RIC rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__f, "Controlled foreign corporations holding PFIC stock under § 1296; corporate/CFC rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__g, "Indirect ownership of PFIC stock through foreign partnerships/trusts/estates; reflected upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__h, "Coordination of § 1296 inclusions with RIC § 851(b)(2) income test; corporate RIC rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__i, "Basis of § 1296 stock acquired from a decedent (lesser of FMV or decedent basis); reflected upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__j_2_A, "First-year § 1296 coordination special rule for regulated investment companies (RICs); corporate rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__j_2_B, "Disallowance of RIC deduction for § 1296(j)(2) tax increase; corporate RIC rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1296__l, "Transition basis rule for individuals becoming U.S. residents; reflected upstream in mtmBasisEnd."),
        // § 1297 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b, "Passive income definition heading under § 1297(b); passive vs. active income classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b_1, "Cross-reference to § 954(c) foreign personal holding company passive income; classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__b_2, "Active banking, insurance, related-party, and export trade passive-income exceptions; classified upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__c, "25%-owned subsidiary look-through rule for income and asset tests; entity-level aggregation upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_1, "CFC/PFIC overlap exception for 10% U.S. shareholders of CFCs; entity-level overlap determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_2, "Definition of qualified portion of holding period for CFC overlap; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_3, "New holding period upon termination of CFC qualified portion; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__d_4, "Exclusion of option holders from CFC/PFIC overlap exception; determined upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_1, "FMV asset measurement method for § 1297(a)(2); entity-level valuation reflected in Facts.averageTotalAssets."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_2, "Adjusted-basis asset measurement method for CFCs or electing corporations; reflected upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__e_3, "Definition of publicly traded foreign corporation for asset valuation method; entity-level upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f, "Qualifying insurance corporation (QIC) definition heading; specialized insurance entity rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_1, "Qualifying insurance corporation 25% applicable insurance liabilities test; specialized entity rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_2, "Alternative facts-and-circumstances 10% QIC test; specialized entity rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_3, "Definition of applicable insurance liabilities for QIC test; specialized entity rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1297__f_4, "Applicable financial statement definitions for QIC test; specialized entity rule out of scope."),
        // § 1298 out-of-scope subdivisions
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a, "Attribution of PFIC stock ownership heading; ownership attribution resolved upstream into Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_1, "Attribution to U.S. persons scope rule; ownership chain resolved upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_2, "50%-value corporate attribution rule for indirect PFIC ownership; resolved upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_3, "Proportionate attribution through partnerships, estates, and trusts; resolved upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_4, "Option attribution rule for PFIC stock; resolved upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__a_5, "Successive attribution chain rule; resolved upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b, "Other special PFIC rules heading under § 1298(b)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_2, "Start-up year exception to PFIC status; entity-level exception screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_3, "Change-of-business exception to PFIC status; entity-level exception screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_4, "Separate interests treated as separate corporations under regulations; entity-level structure upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_5, "Indirect dispositions and distributions through intermediary entities; supplied upstream as Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_6, "Pledge of PFIC stock treated as deemed disposition; supplied upstream via disposedStock1291."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_7, "Special rule for foreign corporations owning 25%-owned domestic corporations; entity-level asset test."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__b_8, "Treatment of § 951(a)(1)(B) subpart F inclusions as PFIC distributions; CFC rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__c, "Stock held by a § 642(c)(5) pooled income fund; specialized trust rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d, "Treatment of leased tangible personal property heading under § 1298(d); entity-level asset test."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_1, "12-month leased property treated as owned asset for § 1297(a)(2); entity-level asset calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_2, "Unamortized lease payment valuation of leased property for § 1297(a)(2); entity-level calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__d_3, "Related-person lessor exception to § 1298(d); entity-level calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e, "Special rules for R&D and licensed intangibles heading under § 1298(e); entity-level asset test."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_1, "CFC research expenditure basis increase for § 1297(a)(2); entity-level calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_2, "CFC licensed § 367(d)(4) intangible asset valuation for § 1297(a)(2); entity-level calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__e_3, "Cross-reference to § 957(a) CFC definition for § 1298(e); entity-level calculation."),
        OutOfScopeBlock(IrsSourceIds.USC_s1298__g, "Regulatory authority under § 1298(g); rulemaking delegation.")
      ]
    )
  }
}
