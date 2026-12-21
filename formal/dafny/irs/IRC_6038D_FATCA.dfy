/*
 * Strictly blind Pass-1 Dafny 4.11 formalization of:
 *   IRC § 6038D — Statement of Specified Foreign Financial Assets (Form 8938, TY 2025)
 *
 * Packet: formal/dafny/packets/IRC_6038D_FATCA.md
 * All dollar amounts are exact unbounded integers (`Dollars` = `int`).
 * Zero floating-point arithmetic (`real`), zero `assume`, zero `{:verify false}`, zero `expect`.
 *
 * Packet completeness notes:
 *   - 26 CFR § 1.6038D-2 (reporting thresholds), § 1.6038D-6 (specified domestic entities),
 *     and § 1.6038D-7 (duplicative-reporting Part IV exceptions for Forms 3520, 5471, 8621, 8865)
 *     are omitted from the packet; only the cross-reference to Part IV appears in
 *     `irs-8938-inst-2025::sec::related-domestic-corporations::b01`.
 *   - IRC § 6038D(e) (presumption), (f) (specified domestic entities), (g) (reasonable cause
 *     penalty exception), and (h) (regulations) are omitted from the packet.
 *   - Verbatim IRC § 911(d)(1) text is omitted; the presence-abroad rules come verbatim from
 *     `irs-8938-inst-2025::sec::types-of-reporting-thresholds::b02` and `b03`.
 *   - `irs-8938-inst-2025::sec::related-domestic-corporations::b01` reflects Form 8938 Instructions
 *     (Rev. 11-2021), which remain the latest IRS revision in force for TY 2025.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_6038D_FATCA {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Statutory & Form 8938 Threshold / Penalty Constants (TY 2025)
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s6038d::a
  const STATUTORY_BASE_THRESHOLD: Dollars := 50_000

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b01, b02
  const US_UNMARRIED_YEAR_END: Dollars := 50_000
  const US_UNMARRIED_MAX: Dollars := 75_000
  const US_MFJ_YEAR_END: Dollars := 100_000
  const US_MFJ_MAX: Dollars := 150_000

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b02, b03
  const ABROAD_UNMARRIED_YEAR_END: Dollars := 200_000
  const ABROAD_UNMARRIED_MAX: Dollars := 300_000
  const ABROAD_MFJ_YEAR_END: Dollars := 400_000
  const ABROAD_MFJ_MAX: Dollars := 600_000

  // irs-8938-inst-2025::sec::reporting-thresholds-applying-to::b01
  // irs-8938-inst-2025::sec::what-s-new::b02
  const DOMESTIC_ENTITY_YEAR_END: Dollars := 50_000
  const DOMESTIC_ENTITY_MAX: Dollars := 75_000

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b03
  const PRESENCE_ABROAD_MIN_DAYS: int := 330

  // usc-26-2025::sec::s6038d::d
  // irs-8938-inst-2025::sec::continuing-failure-to-file::b01
  const BASE_PENALTY: Dollars := 10_000
  const NOTICE_GRACE_DAYS: int := 90
  const CONTINUATION_PERIOD_DAYS: int := 30
  const CONTINUATION_PENALTY_PER_PERIOD: Dollars := 10_000
  const CONTINUATION_PENALTY_MAX: Dollars := 50_000
  const TOTAL_PENALTY_MAX: Dollars := BASE_PENALTY + CONTINUATION_PENALTY_MAX // $60,000

  // irs-8938-face-2025::sec::face-part-vi::b01
  // irs-8938-inst-2025::sec::line-32::b01
  const LINE_32A_MAX: Dollars := 50_000
  const LINE_32B_MAX: Dollars := 100_000
  const LINE_32C_MAX: Dollars := 150_000
  const LINE_32D_MAX: Dollars := 200_000

  // ---------------------------------------------------------------------------
  // Typed Domain Model
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s6038d::b
  datatype AssetCategory =
    | ForeignFinancialAccount       // § 6038D(b)(1)
    | ForeignStockOrSecurity        // § 6038D(b)(2)(A)
    | ForeignInstrumentOrContract   // § 6038D(b)(2)(B)
    | ForeignEntityInterest         // § 6038D(b)(2)(C)

  // Cross-referenced in irs-8938-inst-2025::sec::related-domestic-corporations::b01
  // (Form 8938 Part IV duplicative-reporting exceptions; full Part IV text absent from packet).
  datatype DuplicativeForm =
    | NotDuplicative
    | Form3520
    | Form5471
    | Form8621
    | Form8865

  // Form 8938 Instructions (related domestic corporations / joint ownership examples)
  datatype OwnershipType =
    | SoleOwnership
    | JointWithSpouse
    | JointWithUnrelated

  // irs-8938-face-2025::sec::face-part-vi::b01, irs-8938-inst-2025::sec::line-32::b01
  datatype Line32Bucket =
    | BucketA_0_50k
    | BucketB_50k_100k
    | BucketC_100k_150k
    | BucketD_150k_200k
    | BucketE_Over200k

  // Conflict-choice enum for odd-dollar MFS joint ownership halving.
  datatype JointHalfRounding =
    | HalfUp
    | Truncate

  datatype SpecifiedAsset = SpecifiedAsset(
    category: AssetCategory,
    heldInFinancialInstitution: bool,
    yearEndValue: Dollars,
    maxValueDuringYear: Dollars,
    ownership: OwnershipType,
    duplicativeForm: DuplicativeForm
  )

  datatype PenaltyFacts = PenaltyFacts(
    failedToFurnish: bool,
    daysAfterNotice: int
  )

  datatype Facts = Facts(
    filingStatus: FilingStatus,
    isUsCitizen: bool,
    isUsResident: bool,
    taxHomeInForeignCountry: bool,
    bonaFideResidentEntireYear: bool,
    foreignPresenceDays12Mo: int,
    isSpecifiedDomesticEntity: bool,
    spouseIsSpecifiedIndividual: bool,
    assets: seq<SpecifiedAsset>,
    spouseSeparateYearEnd: Dollars,
    spouseSeparateMax: Dollars,
    penalty: PenaltyFacts
  )

  datatype Policy = Policy(
    useDelegatedThresholds: bool,
    mfsJointHalfRounding: JointHalfRounding
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    totalYearEndValue: Dollars,
    totalMaxValue: Dollars,
    reportablePartVCount: int,
    reportablePartVICount: int,
    duplicativeExcludedCount: int,
    applicableYearEndThreshold: Dollars,
    applicableMaxThreshold: Dollars,
    mustFileForm8938: bool,
    basePenalty: Dollars,
    continuationPenalty: Dollars,
    totalPenalty: Dollars
  )

  // ---------------------------------------------------------------------------
  // Conflict & Ambiguity Annotations (Single Source of Truth)
  // ---------------------------------------------------------------------------

  const DELEGATED_THRESHOLD_OVERRIDE: RuleOverride := RuleOverride(
    "8938-C1-DELEGATED-THRESHOLDS",
    IrsSourceIds.USC_s6038d__a,
    IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b01,
    "All Form 8938 specified individuals and specified domestic entities",
    "IRC 6038D(a) states '$50,000 (or such higher dollar amount as the Secretary may prescribe)'. Form 8938 instructions implement higher tiered thresholds ($50k/$75k, $100k/$150k, $200k/$300k, $400k/$600k) under that express statutory delegation (Test 2: delegated_table)."
  )

  const PART_IV_DOMESTIC_ENTITY_OVERRIDE: RuleOverride := RuleOverride(
    "8938-C2-PART-IV-COUNT-SCOPE",
    IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b01,
    IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b01,
    "Specified domestic entity related-party aggregation only",
    "For specified individuals, assets reported on duplicative forms (3520, 5471, 8621, 8865) are excluded from Part V/VI detailed reporting yet still counted toward filing thresholds. For specified domestic entity related-party aggregation, instructions exclude assets excluded under Part IV. Note: verbatim Part IV / 26 CFR 1.6038D-7 text is omitted from the packet."
  )

  const ACTIVE_MFS_HALF_RULE: RuleChoice<JointHalfRounding> := RuleChoice(
    "8938-C3-MFS-JOINT-HALF-ROUNDING",
    HalfUp,
    Truncate,
    IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04,
    IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04,
    "Examples 8 and 9 require MFS spouses (both specified individuals) to use 'one-half of the value' of a jointly owned asset, showing only even examples ($60k -> $30k, $90k -> $45k). For odd dollar values, IRS whole-dollar half-up rounding (RoundRatio(v, 2)) is selected over truncation (FloorDiv(v, 2))."
  )

  const DEFAULT_POLICY: Policy := Policy(
    true,
    ACTIVE_MFS_HALF_RULE.chosen
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        DELEGATED_THRESHOLD_OVERRIDE.id,
        "IRC_6038D_FATCA",
        "delegated_table",
        "IRS tiered thresholds ($50k/$75k, $100k/$150k, $200k/$300k, $400k/$600k)",
        "Literal statutory $50,000 floor only",
        DELEGATED_THRESHOLD_OVERRIDE.overrideSource,
        DELEGATED_THRESHOLD_OVERRIDE.baseSource,
        DELEGATED_THRESHOLD_OVERRIDE.whenDesc,
        DELEGATED_THRESHOLD_OVERRIDE.reason
      ),
      RuleConflictRecord(
        PART_IV_DOMESTIC_ENTITY_OVERRIDE.id,
        "IRC_6038D_FATCA",
        "partial_override",
        "Domestic entity related-party aggregation excludes Part IV duplicative assets",
        "Individuals still count Part IV duplicative assets toward filing threshold",
        PART_IV_DOMESTIC_ENTITY_OVERRIDE.overrideSource,
        PART_IV_DOMESTIC_ENTITY_OVERRIDE.baseSource,
        PART_IV_DOMESTIC_ENTITY_OVERRIDE.whenDesc,
        PART_IV_DOMESTIC_ENTITY_OVERRIDE.reason
      ),
      RuleConflictRecord(
        ACTIVE_MFS_HALF_RULE.id,
        "IRC_6038D_FATCA",
        "choice",
        "HalfUp (RoundRatio(v, 2))",
        "Truncate (FloorDiv(v, 2))",
        ACTIVE_MFS_HALF_RULE.chosenSource,
        ACTIVE_MFS_HALF_RULE.rejectedSource,
        "MFS jointly owned asset with odd dollar value when spouse is a specified individual",
        ACTIVE_MFS_HALF_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Input Validity Predicates
  // ---------------------------------------------------------------------------

  predicate ValidAsset(a: SpecifiedAsset) {
    a.yearEndValue >= 0 &&
    a.maxValueDuringYear >= 0 &&
    a.maxValueDuringYear >= a.yearEndValue
  }

  predicate ValidFacts(f: Facts) {
    f.foreignPresenceDays12Mo >= 0 &&
    f.spouseSeparateYearEnd >= 0 &&
    f.spouseSeparateMax >= 0 &&
    f.spouseSeparateMax >= f.spouseSeparateYearEnd &&
    f.penalty.daysAfterNotice >= 0 &&
    (forall i :: 0 <= i < |f.assets| ==> ValidAsset(f.assets[i]))
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions & Predicates
  // ---------------------------------------------------------------------------

  // usc-26-2025::sec::s6038d::b
  // (b)(1) foreign financial account; (b)(2) other specified assets ONLY if
  // NOT held in an account maintained by a financial institution.
  predicate Clause_6038D_b_IsSpecifiedAsset(a: SpecifiedAsset) {
    match a.category {
      case ForeignFinancialAccount => true
      case ForeignStockOrSecurity => !a.heldInFinancialInstitution
      case ForeignInstrumentOrContract => !a.heldInFinancialInstitution
      case ForeignEntityInterest => !a.heldInFinancialInstitution
    }
  }

  // irs-8938-inst-2025::sec::related-domestic-corporations::b01 (Part IV cross-reference)
  predicate Clause_6038D_PartIV_IsDuplicative(a: SpecifiedAsset) {
    a.duplicativeForm != NotDuplicative
  }

  // usc-26-2025::sec::s6038d::b, c — Foreign financial accounts go to Part V unless duplicative.
  predicate Clause_6038D_IsReportablePartV(a: SpecifiedAsset) {
    Clause_6038D_b_IsSpecifiedAsset(a) &&
    a.category == ForeignFinancialAccount &&
    !Clause_6038D_PartIV_IsDuplicative(a)
  }

  // irs-8938-face-2025::sec::face-part-vi::b01, usc-26-2025::sec::s6038d::b
  // Other specified foreign financial assets go to Part VI unless duplicative.
  predicate Clause_6038D_IsReportablePartVI(a: SpecifiedAsset) {
    Clause_6038D_b_IsSpecifiedAsset(a) &&
    a.category != ForeignFinancialAccount &&
    !Clause_6038D_PartIV_IsDuplicative(a)
  }

  // irs-8938-inst-2025::sec::related-domestic-corporations::b01
  // For specified individuals, duplicatively reported assets are excluded from Part V/VI
  // detail reporting YET STILL counted toward the filing threshold.
  // For specified domestic entity related-party aggregation, Part IV assets are excluded.
  predicate Clause_6038D_AssetCountsTowardThreshold(a: SpecifiedAsset, isDomesticEntity: bool) {
    Clause_6038D_b_IsSpecifiedAsset(a) &&
    (!isDomesticEntity || !Clause_6038D_PartIV_IsDuplicative(a))
  }

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b03
  // Bona fide resident test applies to U.S. citizens for an uninterrupted period
  // including an entire tax year.
  predicate Clause_6038D_Presence_BonaFide(f: Facts) {
    f.isUsCitizen && f.bonaFideResidentEntireYear
  }

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b03
  // Physical presence test applies to U.S. citizens or residents present in a
  // foreign country at least 330 full days in any 12 consecutive months ending in tax year.
  predicate Clause_6038D_Presence_330Days(f: Facts) {
    (f.isUsCitizen || f.isUsResident) &&
    f.foreignPresenceDays12Mo >= PRESENCE_ABROAD_MIN_DAYS
  }

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b03
  predicate Clause_6038D_PresenceAbroad(f: Facts) {
    Clause_6038D_Presence_BonaFide(f) || Clause_6038D_Presence_330Days(f)
  }

  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b02
  // Living outside the U.S. requires BOTH foreign tax home AND presence abroad test.
  predicate Clause_6038D_LivesOutsideUS(f: Facts) {
    f.taxHomeInForeignCountry && Clause_6038D_PresenceAbroad(f)
  }

  // usc-26-2025::sec::s6038d::a
  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b01, b02, b03
  // irs-8938-inst-2025::sec::reporting-thresholds-applying-to::b01
  function Clause_6038D_Threshold_YearEnd(f: Facts, p: Policy): Dollars {
    if !p.useDelegatedThresholds then
      STATUTORY_BASE_THRESHOLD
    else if f.isSpecifiedDomesticEntity then
      DOMESTIC_ENTITY_YEAR_END
    else if Clause_6038D_LivesOutsideUS(f) then
      match f.filingStatus {
        case MFJ => ABROAD_MFJ_YEAR_END
        case Single => ABROAD_UNMARRIED_YEAR_END
        case MFS => ABROAD_UNMARRIED_YEAR_END
        case HOH => ABROAD_UNMARRIED_YEAR_END
        case QSS => ABROAD_UNMARRIED_YEAR_END
      }
    else
      match f.filingStatus {
        case MFJ => US_MFJ_YEAR_END
        case Single => US_UNMARRIED_YEAR_END
        case MFS => US_UNMARRIED_YEAR_END
        case HOH => US_UNMARRIED_YEAR_END
        case QSS => US_UNMARRIED_YEAR_END
      }
  }

  // usc-26-2025::sec::s6038d::a
  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b01, b02, b03
  // irs-8938-inst-2025::sec::reporting-thresholds-applying-to::b01
  function Clause_6038D_Threshold_Max(f: Facts, p: Policy): Dollars {
    if !p.useDelegatedThresholds then
      STATUTORY_BASE_THRESHOLD
    else if f.isSpecifiedDomesticEntity then
      DOMESTIC_ENTITY_MAX
    else if Clause_6038D_LivesOutsideUS(f) then
      match f.filingStatus {
        case MFJ => ABROAD_MFJ_MAX
        case Single => ABROAD_UNMARRIED_MAX
        case MFS => ABROAD_UNMARRIED_MAX
        case HOH => ABROAD_UNMARRIED_MAX
        case QSS => ABROAD_UNMARRIED_MAX
      }
    else
      match f.filingStatus {
        case MFJ => US_MFJ_MAX
        case Single => US_UNMARRIED_MAX
        case MFS => US_UNMARRIED_MAX
        case HOH => US_UNMARRIED_MAX
        case QSS => US_UNMARRIED_MAX
      }
  }

  // Helper implementing ACTIVE_MFS_HALF_RULE.
  function Clause_6038D_HalfValue(v: Dollars, rounding: JointHalfRounding): Dollars {
    match rounding {
      case HalfUp => RoundRatio(v, 2)
      case Truncate => FloorDiv(v, 2)
    }
  }

  // Form 8938 Instructions joint ownership examples (b02, b03, b04, b05, b06, b08)
  // Ex 4 (unrelated joint): 100% each.
  // Ex 6-7 (MFJ): 100% of joint assets.
  // Ex 8-9 (MFS, spouse IS specified individual): 50% of joint assets.
  // Ex 11 (MFS, spouse NOT specified individual): 100% of joint assets.
  function Clause_6038D_AssetShare(
    a: SpecifiedAsset,
    rawVal: Dollars,
    status: FilingStatus,
    spouseIsSpecified: bool,
    isDomesticEntity: bool,
    rounding: JointHalfRounding
  ): Dollars {
    if !Clause_6038D_AssetCountsTowardThreshold(a, isDomesticEntity) then
      0
    else if !isDomesticEntity && status == MFS && spouseIsSpecified && a.ownership == JointWithSpouse then
      Clause_6038D_HalfValue(rawVal, rounding)
    else
      rawVal
  }

  function Clause_6038D_SumAssetsYearEnd(
    assets: seq<SpecifiedAsset>,
    status: FilingStatus,
    spouseIsSpecified: bool,
    isDomesticEntity: bool,
    rounding: JointHalfRounding
  ): Dollars {
    if |assets| == 0 then 0
    else
      Clause_6038D_AssetShare(
        assets[0],
        assets[0].yearEndValue,
        status,
        spouseIsSpecified,
        isDomesticEntity,
        rounding
      ) + Clause_6038D_SumAssetsYearEnd(
        assets[1..],
        status,
        spouseIsSpecified,
        isDomesticEntity,
        rounding
      )
  }

  function Clause_6038D_SumAssetsMax(
    assets: seq<SpecifiedAsset>,
    status: FilingStatus,
    spouseIsSpecified: bool,
    isDomesticEntity: bool,
    rounding: JointHalfRounding
  ): Dollars {
    if |assets| == 0 then 0
    else
      Clause_6038D_AssetShare(
        assets[0],
        assets[0].maxValueDuringYear,
        status,
        spouseIsSpecified,
        isDomesticEntity,
        rounding
      ) + Clause_6038D_SumAssetsMax(
        assets[1..],
        status,
        spouseIsSpecified,
        isDomesticEntity,
        rounding
      )
  }

  // irs-8938-inst-2025::sec::related-domestic-corporations::b03, b04 (Example 7)
  // MFJ includes spouse's separate specified foreign financial assets.
  function Clause_6038D_AggregateYearEnd(f: Facts, p: Policy): Dollars {
    var own := Clause_6038D_SumAssetsYearEnd(
      f.assets, f.filingStatus, f.spouseIsSpecifiedIndividual, f.isSpecifiedDomesticEntity, p.mfsJointHalfRounding
    );
    var spouseAdd := if !f.isSpecifiedDomesticEntity && f.filingStatus == MFJ then f.spouseSeparateYearEnd else 0;
    own + spouseAdd
  }

  function Clause_6038D_AggregateMax(f: Facts, p: Policy): Dollars {
    var own := Clause_6038D_SumAssetsMax(
      f.assets, f.filingStatus, f.spouseIsSpecifiedIndividual, f.isSpecifiedDomesticEntity, p.mfsJointHalfRounding
    );
    var spouseAdd := if !f.isSpecifiedDomesticEntity && f.filingStatus == MFJ then f.spouseSeparateMax else 0;
    own + spouseAdd
  }

  function Clause_6038D_CountPartV(assets: seq<SpecifiedAsset>): int {
    if |assets| == 0 then 0
    else (if Clause_6038D_IsReportablePartV(assets[0]) then 1 else 0) + Clause_6038D_CountPartV(assets[1..])
  }

  function Clause_6038D_CountPartVI(assets: seq<SpecifiedAsset>): int {
    if |assets| == 0 then 0
    else (if Clause_6038D_IsReportablePartVI(assets[0]) then 1 else 0) + Clause_6038D_CountPartVI(assets[1..])
  }

  function Clause_6038D_CountDuplicative(assets: seq<SpecifiedAsset>): int {
    if |assets| == 0 then 0
    else
      (if Clause_6038D_b_IsSpecifiedAsset(assets[0]) && Clause_6038D_PartIV_IsDuplicative(assets[0]) then 1 else 0)
      + Clause_6038D_CountDuplicative(assets[1..])
  }

  // usc-26-2025::sec::s6038d::a
  // irs-8938-inst-2025::sec::types-of-reporting-thresholds::b01, b02, b03
  // Strict inequality: "more than" / "exceeds". Exactly equal does NOT trigger filing.
  predicate Clause_6038D_MustFile(f: Facts, p: Policy) {
    Clause_6038D_AggregateYearEnd(f, p) > Clause_6038D_Threshold_YearEnd(f, p) ||
    Clause_6038D_AggregateMax(f, p) > Clause_6038D_Threshold_Max(f, p)
  }

  // irs-8938-face-2025::sec::face-part-vi::b01
  // irs-8938-inst-2025::sec::line-32::b01
  function Clause_6038D_Line32_Bucket(maxValue: Dollars): Line32Bucket
    requires maxValue >= 0
  {
    if maxValue <= LINE_32A_MAX then BucketA_0_50k
    else if maxValue <= LINE_32B_MAX then BucketB_50k_100k
    else if maxValue <= LINE_32C_MAX then BucketC_100k_150k
    else if maxValue <= LINE_32D_MAX then BucketD_150k_200k
    else BucketE_Over200k
  }

  // usc-26-2025::sec::s6038d::d (1)
  function Clause_6038D_d1_BasePenalty(mustFile: bool, pf: PenaltyFacts): Dollars {
    if mustFile && pf.failedToFurnish then BASE_PENALTY else 0
  }

  // usc-26-2025::sec::s6038d::d (2)
  // irs-8938-inst-2025::sec::continuing-failure-to-file::b01
  // Additional penalty applies only after MORE than 90 days past IRS notice mail date,
  // at $10,000 per 30-day period (or fraction thereof).
  function Clause_6038D_d2_ContinuationPeriods(pf: PenaltyFacts): int
    requires pf.daysAfterNotice >= 0
  {
    if pf.daysAfterNotice <= NOTICE_GRACE_DAYS then 0
    else CeilDiv(pf.daysAfterNotice - NOTICE_GRACE_DAYS, CONTINUATION_PERIOD_DAYS)
  }

  // usc-26-2025::sec::s6038d::d (2)
  function Clause_6038D_d2_ContinuationPenalty(mustFile: bool, pf: PenaltyFacts): Dollars
    requires pf.daysAfterNotice >= 0
  {
    if mustFile && pf.failedToFurnish then
      Min(
        CONTINUATION_PENALTY_MAX,
        Clause_6038D_d2_ContinuationPeriods(pf) * CONTINUATION_PENALTY_PER_PERIOD
      )
    else
      0
  }

  // usc-26-2025::sec::s6038d::d (1) & (2)
  function Clause_6038D_d_TotalPenalty(mustFile: bool, pf: PenaltyFacts): Dollars
    requires pf.daysAfterNotice >= 0
  {
    Clause_6038D_d1_BasePenalty(mustFile, pf) + Clause_6038D_d2_ContinuationPenalty(mustFile, pf)
  }

  // ---------------------------------------------------------------------------
  // Expected Return, Declarative Specification & Runtime Checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn(f: Facts, p: Policy := DEFAULT_POLICY): ReturnSnapshot
    requires ValidFacts(f)
  {
    var yrEnd := Clause_6038D_AggregateYearEnd(f, p);
    var mx := Clause_6038D_AggregateMax(f, p);
    var partV := Clause_6038D_CountPartV(f.assets);
    var partVI := Clause_6038D_CountPartVI(f.assets);
    var dup := Clause_6038D_CountDuplicative(f.assets);
    var thrYr := Clause_6038D_Threshold_YearEnd(f, p);
    var thrMx := Clause_6038D_Threshold_Max(f, p);
    var mustFile := Clause_6038D_MustFile(f, p);
    var basePen := Clause_6038D_d1_BasePenalty(mustFile, f.penalty);
    var contPen := Clause_6038D_d2_ContinuationPenalty(mustFile, f.penalty);
    var totPen := Clause_6038D_d_TotalPenalty(mustFile, f.penalty);
    ReturnSnapshot(
      yrEnd,
      mx,
      partV,
      partVI,
      dup,
      thrYr,
      thrMx,
      mustFile,
      basePen,
      contPen,
      totPen
    )
  }

  predicate ReturnObeys_IRC_6038D(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY)
    requires ValidFacts(f)
  {
    r == ExpectedReturn(f, p)
  }

  function CheckEq(
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation>
    ensures |CheckEq(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC 6038D", clause, reason, expected, actual)]
  }

  function CheckBool(
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation>
    ensures |CheckBool(clause, reason, expected, actual)| == 0 <==> actual == expected
  {
    if actual == expected then []
    else [ClauseViolation("IRC 6038D", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function Check_IRC_6038D(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_6038D(f, r, p)| == 0 ==> ReturnObeys_IRC_6038D(f, r, p)
    ensures |Check_IRC_6038D(f, r, p)| == 0 <==> ReturnObeys_IRC_6038D(f, r, p)
  {
    var exp := ExpectedReturn(f, p);
    CheckEq("6038D(a) aggregate year-end value", "Year-end aggregate value mismatch", exp.totalYearEndValue, r.totalYearEndValue)
    + CheckEq("6038D(a) aggregate max value", "Maximum aggregate value mismatch", exp.totalMaxValue, r.totalMaxValue)
    + CheckEq("8938 Part V count", "Reportable Part V financial account count mismatch", exp.reportablePartVCount, r.reportablePartVCount)
    + CheckEq("8938 Part VI count", "Reportable Part VI other foreign asset count mismatch", exp.reportablePartVICount, r.reportablePartVICount)
    + CheckEq("8938 Part IV duplicative count [" + PART_IV_DOMESTIC_ENTITY_OVERRIDE.id + "]", "Duplicative-form excluded asset count mismatch", exp.duplicativeExcludedCount, r.duplicativeExcludedCount)
    + CheckEq("6038D(a) year-end threshold [" + DELEGATED_THRESHOLD_OVERRIDE.id + "]", "Applicable year-end threshold mismatch", exp.applicableYearEndThreshold, r.applicableYearEndThreshold)
    + CheckEq("6038D(a) max threshold", "Applicable maximum-value threshold mismatch", exp.applicableMaxThreshold, r.applicableMaxThreshold)
    + CheckBool("6038D(a) mustFileForm8938", "Form 8938 filing requirement mismatch", exp.mustFileForm8938, r.mustFileForm8938)
    + CheckEq("6038D(d)(1) base penalty", "Base failure-to-disclose penalty mismatch", exp.basePenalty, r.basePenalty)
    + CheckEq("6038D(d)(2) continuation penalty", "Continuation failure-to-disclose penalty mismatch", exp.continuationPenalty, r.continuationPenalty)
    + CheckEq("6038D(d) total penalty", "Total failure-to-disclose penalty mismatch", exp.totalPenalty, r.totalPenalty)
  }

  function Check_IRC_6038D_Line32Bucket(maxValue: Dollars, claimedBucket: Line32Bucket): seq<ClauseViolation>
    requires maxValue >= 0
    ensures |Check_IRC_6038D_Line32Bucket(maxValue, claimedBucket)| == 0 <==>
            claimedBucket == Clause_6038D_Line32_Bucket(maxValue)
  {
    if claimedBucket == Clause_6038D_Line32_Bucket(maxValue) then []
    else [ClauseViolation("IRC 6038D", "8938 Part VI Line 32", "Form 8938 Part VI Line 32 maximum-value range bucket mismatch", maxValue, 0)]
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // 1. Soundness theorem
  lemma Lemma_CheckSoundness(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires |Check_IRC_6038D(f, r, p)| == 0
    ensures ReturnObeys_IRC_6038D(f, r, p)
  {}

  // 2. Uniqueness theorem (no loophole)
  lemma Lemma_ReturnUniqueness(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_6038D(f, r1, p)
    requires ReturnObeys_IRC_6038D(f, r2, p)
    ensures r1 == r2
  {}

  // Helper lemmas for non-negativity and monotonicity of asset valuation shares
  lemma Lemma_HalfValueNonNegAndMonotone(v1: Dollars, v2: Dollars, rounding: JointHalfRounding)
    requires 0 <= v1 <= v2
    ensures 0 <= Clause_6038D_HalfValue(v1, rounding) <= Clause_6038D_HalfValue(v2, rounding)
  {
    match rounding {
      case HalfUp =>
        RoundRatioNonNeg(v1, 2);
        RoundRatioMonotone(v1, v2, 2);
      case Truncate =>
        assert v1 / 2 >= 0;
        assert v1 / 2 <= v2 / 2;
    }
  }

  lemma Lemma_SumAssetsNonNegAndOrdered(
    assets: seq<SpecifiedAsset>,
    status: FilingStatus,
    spouseIsSpecified: bool,
    isDomesticEntity: bool,
    rounding: JointHalfRounding
  )
    requires forall i :: 0 <= i < |assets| ==> ValidAsset(assets[i])
    ensures 0 <= Clause_6038D_SumAssetsYearEnd(assets, status, spouseIsSpecified, isDomesticEntity, rounding)
    ensures Clause_6038D_SumAssetsYearEnd(assets, status, spouseIsSpecified, isDomesticEntity, rounding)
            <= Clause_6038D_SumAssetsMax(assets, status, spouseIsSpecified, isDomesticEntity, rounding)
  {
    if |assets| > 0 {
      var a := assets[0];
      assert ValidAsset(a);
      Lemma_HalfValueNonNegAndMonotone(a.yearEndValue, a.maxValueDuringYear, rounding);
      Lemma_SumAssetsNonNegAndOrdered(assets[1..], status, spouseIsSpecified, isDomesticEntity, rounding);
    }
  }

  lemma Lemma_CountsNonNeg(assets: seq<SpecifiedAsset>)
    ensures Clause_6038D_CountPartV(assets) >= 0
    ensures Clause_6038D_CountPartVI(assets) >= 0
    ensures Clause_6038D_CountDuplicative(assets) >= 0
  {
    if |assets| > 0 {
      Lemma_CountsNonNeg(assets[1..]);
    }
  }

  // 3. Non-negativity, ordering, and statutory bounds
  lemma Lemma_NonNegativityAndBounds(f: Facts, r: ReturnSnapshot, p: Policy)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_6038D(f, r, p)
    ensures r.totalYearEndValue >= 0
    ensures r.totalMaxValue >= r.totalYearEndValue
    ensures r.reportablePartVCount >= 0
    ensures r.reportablePartVICount >= 0
    ensures r.duplicativeExcludedCount >= 0
    ensures r.applicableYearEndThreshold >= STATUTORY_BASE_THRESHOLD
    ensures r.applicableMaxThreshold >= r.applicableYearEndThreshold
    ensures r.mustFileForm8938 <==>
      (r.totalYearEndValue > r.applicableYearEndThreshold || r.totalMaxValue > r.applicableMaxThreshold)
    ensures 0 <= r.basePenalty <= BASE_PENALTY
    ensures 0 <= r.continuationPenalty <= CONTINUATION_PENALTY_MAX
    ensures 0 <= r.totalPenalty <= TOTAL_PENALTY_MAX
  {
    Lemma_SumAssetsNonNegAndOrdered(
      f.assets, f.filingStatus, f.spouseIsSpecifiedIndividual, f.isSpecifiedDomesticEntity, p.mfsJointHalfRounding
    );
    Lemma_CountsNonNeg(f.assets);
    Lemma_PenaltyCapBound(r.mustFileForm8938, f.penalty);
  }

  // 4. Threshold monotonicity: living abroad >= US across every filing status
  lemma Lemma_ThresholdMonotonicity_AbroadGeUS(fUS: Facts, fAbroad: Facts, p: Policy)
    requires fUS.filingStatus == fAbroad.filingStatus
    requires fUS.isSpecifiedDomesticEntity == fAbroad.isSpecifiedDomesticEntity
    requires !Clause_6038D_LivesOutsideUS(fUS)
    requires Clause_6038D_LivesOutsideUS(fAbroad)
    ensures Clause_6038D_Threshold_YearEnd(fAbroad, p) >= Clause_6038D_Threshold_YearEnd(fUS, p)
    ensures Clause_6038D_Threshold_Max(fAbroad, p) >= Clause_6038D_Threshold_Max(fUS, p)
    ensures (p.useDelegatedThresholds && !fUS.isSpecifiedDomesticEntity) ==>
      Clause_6038D_Threshold_YearEnd(fAbroad, p) > Clause_6038D_Threshold_YearEnd(fUS, p) &&
      Clause_6038D_Threshold_Max(fAbroad, p) > Clause_6038D_Threshold_Max(fUS, p)
  {}

  // 5. Threshold doubling: MFJ == 2 * Single (and Single == MFS == HOH == QSS)
  lemma Lemma_ThresholdMFJIsDoubleSingle(fSingle: Facts, fMFJ: Facts, p: Policy)
    requires p.useDelegatedThresholds
    requires !fSingle.isSpecifiedDomesticEntity && !fMFJ.isSpecifiedDomesticEntity
    requires Clause_6038D_LivesOutsideUS(fSingle) == Clause_6038D_LivesOutsideUS(fMFJ)
    requires fSingle.filingStatus == Single
    requires fMFJ.filingStatus == MFJ
    ensures Clause_6038D_Threshold_YearEnd(fMFJ, p) == 2 * Clause_6038D_Threshold_YearEnd(fSingle, p)
    ensures Clause_6038D_Threshold_Max(fMFJ, p) == 2 * Clause_6038D_Threshold_Max(fSingle, p)
  {}

  lemma Lemma_UnmarriedAndMFSThresholdsEqual(fSingle: Facts, fOther: Facts, p: Policy)
    requires fSingle.isSpecifiedDomesticEntity == fOther.isSpecifiedDomesticEntity
    requires Clause_6038D_LivesOutsideUS(fSingle) == Clause_6038D_LivesOutsideUS(fOther)
    requires fSingle.filingStatus == Single
    requires fOther.filingStatus == MFS || fOther.filingStatus == HOH || fOther.filingStatus == QSS
    ensures Clause_6038D_Threshold_YearEnd(fOther, p) == Clause_6038D_Threshold_YearEnd(fSingle, p)
    ensures Clause_6038D_Threshold_Max(fOther, p) == Clause_6038D_Threshold_Max(fSingle, p)
  {}

  // 6. Duplicative-reporting assets (Forms 3520, 5471, 8621, 8865):
  //    Excluded from Part V/VI reporting yet STILL counted toward individual filing thresholds!
  lemma Lemma_DuplicativeAssetStillCountsForIndividualThreshold(
    f: Facts,
    idx: int,
    dupForm: DuplicativeForm,
    p: Policy
  )
    requires ValidFacts(f)
    requires !f.isSpecifiedDomesticEntity
    requires 0 <= idx < |f.assets|
    requires Clause_6038D_b_IsSpecifiedAsset(f.assets[idx])
    requires f.assets[idx].duplicativeForm == NotDuplicative
    requires dupForm != NotDuplicative
    ensures
      var updatedAsset := f.assets[idx].(duplicativeForm := dupForm);
      var fDup := f.(assets := f.assets[idx := updatedAsset]);
      ValidFacts(fDup) &&
      Clause_6038D_AggregateYearEnd(fDup, p) == Clause_6038D_AggregateYearEnd(f, p) &&
      Clause_6038D_AggregateMax(fDup, p) == Clause_6038D_AggregateMax(f, p) &&
      Clause_6038D_MustFile(fDup, p) == Clause_6038D_MustFile(f, p) &&
      Clause_6038D_CountPartV(fDup.assets) + Clause_6038D_CountPartVI(fDup.assets)
        == Clause_6038D_CountPartV(f.assets) + Clause_6038D_CountPartVI(f.assets) - 1 &&
      Clause_6038D_CountDuplicative(fDup.assets) == Clause_6038D_CountDuplicative(f.assets) + 1
  {
    var updatedAsset := f.assets[idx].(duplicativeForm := dupForm);
    var assetsDup := f.assets[idx := updatedAsset];
    assert ValidAsset(updatedAsset);
    assert ValidFacts(f.(assets := assetsDup));
    Lemma_SumAssetsDupInvariant(
      f.assets, idx, dupForm, f.filingStatus, f.spouseIsSpecifiedIndividual, p.mfsJointHalfRounding
    );
    Lemma_CountsDupShift(f.assets, idx, dupForm);
  }

  lemma Lemma_SumAssetsDupInvariant(
    assets: seq<SpecifiedAsset>,
    idx: int,
    dupForm: DuplicativeForm,
    status: FilingStatus,
    spouseIsSpecified: bool,
    rounding: JointHalfRounding
  )
    requires 0 <= idx < |assets|
    ensures
      var aDup := assets[idx].(duplicativeForm := dupForm);
      var assetsDup := assets[idx := aDup];
      Clause_6038D_SumAssetsYearEnd(assetsDup, status, spouseIsSpecified, false, rounding)
        == Clause_6038D_SumAssetsYearEnd(assets, status, spouseIsSpecified, false, rounding) &&
      Clause_6038D_SumAssetsMax(assetsDup, status, spouseIsSpecified, false, rounding)
        == Clause_6038D_SumAssetsMax(assets, status, spouseIsSpecified, false, rounding)
  {
    var aDup := assets[idx].(duplicativeForm := dupForm);
    var assetsDup := assets[idx := aDup];
    if idx == 0 {
      assert assetsDup[0] == aDup;
      assert assetsDup[1..] == assets[1..];
    } else {
      assert assetsDup[0] == assets[0];
      assert assetsDup[1..] == assets[1..][idx - 1 := assets[1..][idx - 1].(duplicativeForm := dupForm)];
      Lemma_SumAssetsDupInvariant(assets[1..], idx - 1, dupForm, status, spouseIsSpecified, rounding);
    }
  }

  lemma Lemma_CountsDupShift(
    assets: seq<SpecifiedAsset>,
    idx: int,
    dupForm: DuplicativeForm
  )
    requires 0 <= idx < |assets|
    requires Clause_6038D_b_IsSpecifiedAsset(assets[idx])
    requires assets[idx].duplicativeForm == NotDuplicative
    requires dupForm != NotDuplicative
    ensures
      var aDup := assets[idx].(duplicativeForm := dupForm);
      var assetsDup := assets[idx := aDup];
      Clause_6038D_CountPartV(assetsDup) + Clause_6038D_CountPartVI(assetsDup)
        == Clause_6038D_CountPartV(assets) + Clause_6038D_CountPartVI(assets) - 1 &&
      Clause_6038D_CountDuplicative(assetsDup) == Clause_6038D_CountDuplicative(assets) + 1
  {
    var aDup := assets[idx].(duplicativeForm := dupForm);
    var assetsDup := assets[idx := aDup];
    if idx == 0 {
      assert assetsDup[0] == aDup;
      assert assetsDup[1..] == assets[1..];
    } else {
      assert assetsDup[0] == assets[0];
      assert assetsDup[1..] == assets[1..][idx - 1 := assets[1..][idx - 1].(duplicativeForm := dupForm)];
      Lemma_CountsDupShift(assets[1..], idx - 1, dupForm);
    }
  }

  // 7. Penalty cap bounds: total penalty <= $60,000 ($10k base + $50k continuation max)
  lemma Lemma_PenaltyCapBound(mustFile: bool, pf: PenaltyFacts)
    requires pf.daysAfterNotice >= 0
    ensures 0 <= Clause_6038D_d1_BasePenalty(mustFile, pf) <= BASE_PENALTY
    ensures 0 <= Clause_6038D_d2_ContinuationPenalty(mustFile, pf) <= CONTINUATION_PENALTY_MAX
    ensures 0 <= Clause_6038D_d_TotalPenalty(mustFile, pf) <= TOTAL_PENALTY_MAX
    ensures TOTAL_PENALTY_MAX == 60_000
    ensures pf.daysAfterNotice <= NOTICE_GRACE_DAYS ==> Clause_6038D_d2_ContinuationPenalty(mustFile, pf) == 0
    ensures !mustFile ==> Clause_6038D_d_TotalPenalty(mustFile, pf) == 0
    ensures !pf.failedToFurnish ==> Clause_6038D_d_TotalPenalty(mustFile, pf) == 0
  {
    assert Clause_6038D_d2_ContinuationPeriods(pf) >= 0;
  }

  // 8. Penalty exact boundary checks (90-day grace, day 91, day 120, day 121, day 211+ cap)
  lemma Lemma_PenaltyNoticeBoundaries()
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 0)) == 10_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 90)) == 10_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 91)) == 20_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 120)) == 20_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 121)) == 30_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 211)) == 60_000
    ensures Clause_6038D_d_TotalPenalty(true, PenaltyFacts(true, 1000)) == 60_000
  {}

  // 9. Conflict-zone divergence witness & boundary agreement for ACTIVE_MFS_HALF_RULE
  lemma Lemma_MfsHalfRoundingDivergesAt100001()
    ensures Clause_6038D_HalfValue(100_001, HalfUp) == 50_001
    ensures Clause_6038D_HalfValue(100_001, Truncate) == 50_000
    ensures Clause_6038D_HalfValue(100_001, HalfUp) != Clause_6038D_HalfValue(100_001, Truncate)
    ensures Clause_6038D_HalfValue(100_001, HalfUp) > US_UNMARRIED_YEAR_END
    ensures !(Clause_6038D_HalfValue(100_001, Truncate) > US_UNMARRIED_YEAR_END)
  {}

  lemma Lemma_MfsHalfRoundingAgreesOnEvenValues(v: Dollars)
    requires v >= 0 && v % 2 == 0
    ensures Clause_6038D_HalfValue(v, HalfUp) == Clause_6038D_HalfValue(v, Truncate)
  {
    var k := v / 2;
    assert v == 2 * k;
    assert (2 * v + 2) / 4 == (4 * k + 2) / 4 == k;
  }

  // 10. Official IRS Form 8938 Instruction Examples (b02..b06) verified by Z3
  lemma Lemma_OfficialIrsExamples()
    // Example 2: Unmarried, US, $49,000 -> no filing
    ensures !Clause_6038D_MustFile(
      Facts(Single, true, false, false, false, 0, false, false,
        [SpecifiedAsset(ForeignFinancialAccount, true, 49_000, 49_000, SoleOwnership, NotDuplicative)],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 3: Unmarried, US, sold mid-year at $125,000 -> must file ($0 year-end, $125k max > $75k)
    ensures Clause_6038D_MustFile(
      Facts(Single, true, false, false, false, 0, false, false,
        [SpecifiedAsset(ForeignStockOrSecurity, false, 0, 125_000, SoleOwnership, NotDuplicative)],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 6: MFJ, US, $60,000 joint -> no filing
    ensures !Clause_6038D_MustFile(
      Facts(MFJ, true, false, false, false, 0, false, true,
        [SpecifiedAsset(ForeignFinancialAccount, true, 60_000, 60_000, JointWithSpouse, NotDuplicative)],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 7: MFJ, US, $90k joint + $1k own + $10k spouse = $101k -> must file
    ensures Clause_6038D_MustFile(
      Facts(MFJ, true, false, false, false, 0, false, true,
        [
          SpecifiedAsset(ForeignFinancialAccount, true, 90_000, 90_000, JointWithSpouse, NotDuplicative),
          SpecifiedAsset(ForeignFinancialAccount, true, 1_000, 1_000, SoleOwnership, NotDuplicative)
        ],
        10_000, 10_000, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 8: MFS, US, spouse specified, $60k joint -> $30k each -> no filing
    ensures !Clause_6038D_MustFile(
      Facts(MFS, true, false, false, false, 0, false, true,
        [SpecifiedAsset(ForeignFinancialAccount, true, 60_000, 60_000, JointWithSpouse, NotDuplicative)],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 9: MFS, US, spouse specified, $90k joint + $10k spouse sep = $55k -> must file
    ensures Clause_6038D_MustFile(
      Facts(MFS, true, false, false, false, 0, false, true,
        [
          SpecifiedAsset(ForeignFinancialAccount, true, 90_000, 90_000, JointWithSpouse, NotDuplicative),
          SpecifiedAsset(ForeignFinancialAccount, true, 10_000, 10_000, SoleOwnership, NotDuplicative)
        ],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 9 (other spouse): $90k joint + $1k own = $46k -> no filing
    ensures !Clause_6038D_MustFile(
      Facts(MFS, true, false, false, false, 0, false, true,
        [
          SpecifiedAsset(ForeignFinancialAccount, true, 90_000, 90_000, JointWithSpouse, NotDuplicative),
          SpecifiedAsset(ForeignFinancialAccount, true, 1_000, 1_000, SoleOwnership, NotDuplicative)
        ],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 10: MFJ, abroad (bona fide resident), $150k -> no filing
    ensures !Clause_6038D_MustFile(
      Facts(MFJ, true, false, true, true, 365, false, true,
        [SpecifiedAsset(ForeignFinancialAccount, true, 150_000, 150_000, JointWithSpouse, NotDuplicative)],
        0, 0, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
    // Example 11: MFS, abroad (330+ days), spouse NOT specified, $150k joint + $60k own = $210k -> must file
    ensures Clause_6038D_MustFile(
      Facts(MFS, true, false, true, false, 330, false, false,
        [
          SpecifiedAsset(ForeignFinancialAccount, true, 150_000, 150_000, JointWithSpouse, NotDuplicative),
          SpecifiedAsset(ForeignFinancialAccount, true, 60_000, 60_000, SoleOwnership, NotDuplicative)
        ],
        10_000, 10_000, PenaltyFacts(false, 0)),
      DEFAULT_POLICY)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage Manifest (IRC § 6038D)
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_6038D_b_IsSpecifiedAsset", [IrsSourceIds.USC_s6038d__b]),
      ClauseCitation("Clause_6038D_PartIV_IsDuplicative", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b01]),
      ClauseCitation("Clause_6038D_IsReportablePartV", [IrsSourceIds.USC_s6038d__b, IrsSourceIds.USC_s6038d__c]),
      ClauseCitation("Clause_6038D_IsReportablePartVI", [IrsSourceIds.USC_s6038d__b, IrsSourceIds.USC_s6038d__c, IrsSourceIds.CORPUS_irs_8938_face_2025__face_part_vi__b01]),
      ClauseCitation("Clause_6038D_AssetCountsTowardThreshold", [IrsSourceIds.USC_s6038d__f, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b01]),
      ClauseCitation("Clause_6038D_Presence_BonaFide", [IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b03]),
      ClauseCitation("Clause_6038D_Presence_330Days", [IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b03]),
      ClauseCitation("Clause_6038D_PresenceAbroad", [IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b03]),
      ClauseCitation("Clause_6038D_LivesOutsideUS", [IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b02]),
      ClauseCitation("Clause_6038D_Threshold_YearEnd", [IrsSourceIds.USC_s6038d__a, IrsSourceIds.USC_s6038d__f, IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b01, IrsSourceIds.CORPUS_irs_8938_inst_2025__reporting_thresholds_applying_to__b01]),
      ClauseCitation("Clause_6038D_Threshold_Max", [IrsSourceIds.USC_s6038d__a, IrsSourceIds.USC_s6038d__f, IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b01, IrsSourceIds.CORPUS_irs_8938_inst_2025__reporting_thresholds_applying_to__b01]),
      ClauseCitation("Clause_6038D_HalfValue", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04]),
      ClauseCitation("Clause_6038D_AssetShare", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b02, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b03, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b05, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b06, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b08]),
      ClauseCitation("Clause_6038D_SumAssetsYearEnd", [IrsSourceIds.USC_s6038d__a]),
      ClauseCitation("Clause_6038D_SumAssetsMax", [IrsSourceIds.USC_s6038d__a]),
      ClauseCitation("Clause_6038D_AggregateYearEnd", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b03, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04]),
      ClauseCitation("Clause_6038D_AggregateMax", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b03, IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b04]),
      ClauseCitation("Clause_6038D_CountPartV", [IrsSourceIds.USC_s6038d__c]),
      ClauseCitation("Clause_6038D_CountPartVI", [IrsSourceIds.USC_s6038d__c]),
      ClauseCitation("Clause_6038D_CountDuplicative", [IrsSourceIds.CORPUS_irs_8938_inst_2025__related_domestic_corporations__b01]),
      ClauseCitation("Clause_6038D_MustFile", [IrsSourceIds.USC_s6038d__a, IrsSourceIds.CORPUS_irs_8938_inst_2025__types_of_reporting_thresholds__b01]),
      ClauseCitation("Clause_6038D_Line32_Bucket", [IrsSourceIds.CORPUS_irs_8938_face_2025__face_part_vi__b01, IrsSourceIds.CORPUS_irs_8938_inst_2025__line_32__b01]),
      ClauseCitation("Clause_6038D_d1_BasePenalty", [IrsSourceIds.USC_s6038d__d]),
      ClauseCitation("Clause_6038D_d2_ContinuationPeriods", [IrsSourceIds.USC_s6038d__d, IrsSourceIds.CORPUS_irs_8938_inst_2025__continuing_failure_to_file__b01]),
      ClauseCitation("Clause_6038D_d2_ContinuationPenalty", [IrsSourceIds.USC_s6038d__d]),
      ClauseCitation("Clause_6038D_d_TotalPenalty", [IrsSourceIds.USC_s6038d__d])
    ]
  }

  function OutOfScopeBlocks(): seq<OutOfScopeBlock> {
    [
      OutOfScopeBlock(IrsSourceIds.USC_s6038d__e, "IRS audit presumption when taxpayer fails to substantiate foreign asset values is an examination evidentiary rule, not a return computation."),
      OutOfScopeBlock(IrsSourceIds.USC_s6038d__g, "Reasonable cause penalty abatement is a discretionary IRS administrative determination outside deterministic return arithmetic."),
      OutOfScopeBlock(IrsSourceIds.USC_s6038d__h, "Treasury regulatory authority under § 6038D(h) contains no self-executing Form 8938 calculation formula.")
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      "IRC_6038D_FATCA",
      [IrsSourceIds.SEC_USC_s6038d],
      ClauseCitations(),
      OutOfScopeBlocks()
    )
  }
}
