/*
 * IRC § 1202 — Qualified Small Business Stock (QSBS) Exclusion (TY 2025)
 * Clause-atomic Dafny 4.11 Statute-Up Return Checker.
 *
 * Blind translation from:
 *   formal/dafny/packets/IRC_1202_QSBS.md
 *     - Part 1: Verbatim 26 U.S.C. § 1202 (`usc-26-2025::sec::s1202::*`)
 *     - Part 2: Official 2025 IRS Schedule D Instructions (`irs-1040sd-inst-2025::*`)
 *
 * Note on external cross-reference verified by Pass-3 Neon High web adjudication:
 *   - OBBBA P.L. 119-21 § 70431(a)(4)(B) struck § 1202(a)(4)(C) and § 70431(a)(4)(A)
 *     amended 26 U.S.C. § 57(a)(7) directly so the 7% AMT preference applies ONLY to
 *     QSBS acquired on or before Sep. 27, 2010 (CSBJA 2010 enactment). All post-Sep. 27,
 *     2010 QSBS — including all post-OBBBA 50% (3-yr), 75% (4-yr), and 100% (5-yr) tiers —
 *     has $0 AMT preference. Registered in `ConflictRecords()`.
 *
 * Zero floats (`real`), zero `assume`, zero `{:verify false}`, zero `expect`.
 * All dollar amounts use exact unbounded integers (`Dollars = int`).
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_1202_QSBS {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Statutory dates (YYYYMMDD integers) & dollar constants
  // ---------------------------------------------------------------------------

  // Revenue Reconciliation Act of 1993 enactment: Aug 10, 1993
  // Source: irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01, b02
  const DATE_RRA_1993_ENACTED: int := 19930810

  // Empowerment zone 60% exclusion enactment: Dec 21, 2000
  // Source: irs-1040sd-inst-2025::sec::empowerment-zone-business::b01
  const DATE_EZ_ENACTED: int := 20001221

  // ARRA 2009 enactment (50% / 60% -> 75% cutoff): Feb 17, 2009
  // Source: irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01
  const DATE_PRE_2009_CUTOFF: int := 20090217

  // Creating Small Business Jobs Act of 2010 enactment (75% -> 100% cutoff): Sep 27, 2010
  // Source: irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01
  const DATE_CSBJA_2010_ENACTED: int := 20100927

  // OBBBA "applicable date" (per § 1202(a)(6)(A), calendar date supplied by IRS 2025 inst.): Jul 4, 2025
  // Source: irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b02
  const DATE_OBBBA_APPLICABLE: int := 20250704

  // Per-issuer base dollar limits (TY 2025; no COLA until tax years beginning after 2026)
  // Source: usc-26-2025::sec::s1202::b-3, b-4-A, b-4-B, b-5
  const BASE_DOLLAR_LIMIT_PRE: Dollars := 10_000_000
  const BASE_DOLLAR_LIMIT_PRE_MFS: Dollars := 5_000_000
  const BASE_DOLLAR_LIMIT_POST: Dollars := 15_000_000
  const BASE_DOLLAR_LIMIT_POST_MFS: Dollars := 7_500_000

  // Basis multiple for per-issuer cap: 10x original aggregate adjusted basis
  // Source: usc-26-2025::sec::s1202::b-1
  const BASIS_MULTIPLIER: int := 10

  // Aggregate gross assets limits
  // Source: usc-26-2025::sec::s1202::d-1 & irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b02
  const GROSS_ASSETS_LIMIT_PRE_OBBBA: Dollars := 50_000_000
  const GROSS_ASSETS_LIMIT_POST_OBBBA: Dollars := 75_000_000

  // AMT preference percentage for non-100% tiers (7% of excluded gain per § 57(a)(7))
  const AMT_PREFERENCE_RATE_PCT: int := 7

  // ---------------------------------------------------------------------------
  // Active Conflict & Ambiguity Annotations (Single Source of Truth)
  // ---------------------------------------------------------------------------

  const GROSS_ASSETS_EFFDATE_OVERRIDE: RuleOverride := RuleOverride(
    id := "1202-GROSS-ASSETS-EFFDATE-2025",
    baseSource := IrsSourceIds.USC_s1202__d_1,
    overrideSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__exclusion_of_gain_on_qualified__b02,
    whenDesc := "originalIssuanceDate <= 20250704",
    reason := "IRC § 1202(d)(1) prints $75,000,000 with no date split, having overwritten the pre-OBBBA $50,000,000 limit in place. The 2025 Schedule D instructions preserve $50,000,000 for stock issued on or before July 4, 2025 and apply $75,000,000 only to stock issued after July 4, 2025."
  )

  const POST_OBBBA_HOLDING_RULE: RuleChoice<bool> := RuleChoice(
    id := "1202-POST-OBBBA-HOLDING-TIERS",
    chosen := true,
    rejected := false,
    chosenSource := IrsSourceIds.USC_s1202__a_1 + ";" + IrsSourceIds.USC_s1202__a_5 + ";" + IrsSourceIds.USC_s1202__b_2,
    rejectedSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__exclusion_of_gain_on_qualified__b01,
    reason := "Enacted § 1202(a)(1)(B) and (a)(5) grant 50%/75%/100% tiered exclusions at 3/4/5+ years for stock acquired after July 4, 2025, whereas the 2025 Schedule D instructions still state a blanket 'more than 5 years' rule (true for every sale physically possible in TY 2025 since post-July 4, 2025 stock cannot be held 3 years in 2025). The two readings agree for all pre-OBBBA stock and all stock held < 3 years."
  )

  const WORKSHEET_28PCT_ROUNDING_OVERRIDE: RuleOverride := RuleOverride(
    id := "1202-WORKSHEET-LINE2-ROUNDING",
    baseSource := IrsSourceIds.USC_s1202__a_1,
    overrideSource := IrsSourceIds.CORPUS_irs_1040sd_inst_2025__line_18__b02,
    whenDesc := "60% or 75% tier on non-round eligible gain",
    reason := "Schedule D Line 18 Worksheet line 2 computes 2/3 (60% tier) or 1/3 (75% tier) of excludedGain, which can differ by $1 from exact `eligibleGainTakenIntoAccount - excludedGain`. We enforce exact conservation using `eligibleGainTakenIntoAccount - excludedGain` for `sec1202TaxableGain` and separately check `worksheetLine2_28PctEntry`."
  )

  datatype AmtPreferenceRule =
    | AcquiredOnOrBefore20100927Only   // 26 U.S.C. § 57(a)(7) as amended by P.L. 119-21 § 70431(a)(4): 7% ONLY for stock acquired <= 2010-09-27; $0 for all post-2010-09-27 stock incl. post-OBBBA 3/4/5-yr tiers
    | AllNon100PctTiers                // Naive percentage test: 7% for any 50%/60%/75% tier regardless of acquisition date

  const AMT_PREFERENCE_XREF_RULE: RuleChoice<AmtPreferenceRule> := RuleChoice(
    id := "1202-AMT-PREFERENCE-XREF-MISSING",
    chosen := AcquiredOnOrBefore20100927Only,
    rejected := AllNon100PctTiers,
    chosenSource := IrsSourceIds.USC_s57__a_7,
    rejectedSource := "naive percentage reading (7% on all non-100% tiers)",
    reason := "Neon High web adjudication (FLIP_DEFAULT): OBBBA P.L. 119-21 § 70431(a)(4)(B) struck § 1202(a)(4)(C) and § 70431(a)(4)(A) amended 26 U.S.C. § 57(a)(7) directly so the 7% AMT preference applies strictly to stock acquired on or before Sep. 27, 2010 (CSBJA 2010 enactment). All post-Sep. 27, 2010 QSBS, including post-July 4, 2025 OBBBA 50% (3-yr) and 75% (4-yr) tiers, incurs $0 AMT preference."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := GROSS_ASSETS_EFFDATE_OVERRIDE.id,
        moduleName := "IRC_1202_QSBS",
        kind := "effective_date",
        chosenLabel := "$50M if issued <= 2025-07-04, $75M if issued > 2025-07-04",
        rejectedLabel := "$75M for all issuance dates",
        chosenSource := GROSS_ASSETS_EFFDATE_OVERRIDE.overrideSource,
        rejectedSource := GROSS_ASSETS_EFFDATE_OVERRIDE.baseSource,
        whenScope := GROSS_ASSETS_EFFDATE_OVERRIDE.whenDesc,
        reason := GROSS_ASSETS_EFFDATE_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := POST_OBBBA_HOLDING_RULE.id,
        moduleName := "IRC_1202_QSBS",
        kind := "effective_date",
        chosenLabel := "3/4/5+ year tiered percentages (50%/75%/100%) for acquisitionDate > 2025-07-04",
        rejectedLabel := "Blanket >5 year holding requirement for all stock",
        chosenSource := POST_OBBBA_HOLDING_RULE.chosenSource,
        rejectedSource := POST_OBBBA_HOLDING_RULE.rejectedSource,
        whenScope := "acquisitionDate > 20250704 && yearsHeldCompleted >= 3",
        reason := POST_OBBBA_HOLDING_RULE.reason
      ),
      RuleConflictRecord(
        id := WORKSHEET_28PCT_ROUNDING_OVERRIDE.id,
        moduleName := "IRC_1202_QSBS",
        kind := "form_mechanics",
        chosenLabel := "sec1202TaxableGain = eligibleGainTakenIntoAccount - excludedGain (plus separate worksheetLine2_28PctEntry)",
        rejectedLabel := "sec1202TaxableGain = RoundRatio(2*excl,3) or RoundRatio(excl,3) directly",
        chosenSource := WORKSHEET_28PCT_ROUNDING_OVERRIDE.baseSource,
        rejectedSource := WORKSHEET_28PCT_ROUNDING_OVERRIDE.overrideSource,
        whenScope := WORKSHEET_28PCT_ROUNDING_OVERRIDE.whenDesc,
        reason := WORKSHEET_28PCT_ROUNDING_OVERRIDE.reason
      ),
      RuleConflictRecord(
        id := AMT_PREFERENCE_XREF_RULE.id,
        moduleName := "IRC_1202_QSBS",
        kind := "choice",
        chosenLabel := "AcquiredOnOrBefore20100927Only (7% only for <= 2010-09-27; $0 for all post-2010-09-27 incl. OBBBA 3/4-yr tiers)",
        rejectedLabel := "AllNon100PctTiers (7% for all 50%/60%/75% tiers regardless of acquisition date)",
        chosenSource := AMT_PREFERENCE_XREF_RULE.chosenSource,
        rejectedSource := AMT_PREFERENCE_XREF_RULE.rejectedSource,
        whenScope := "Post-OBBBA 3-yr (50%) or 4-yr (75%) QSBS tiers with excludedGain > 0",
        reason := AMT_PREFERENCE_XREF_RULE.reason
      )
    ]
  }

  // ---------------------------------------------------------------------------
  // Types: ExclusionTier, Facts, ReturnSnapshot
  // ---------------------------------------------------------------------------

  datatype ExclusionTier =
    | TierIneligible
    | TierPre2009_50Pct          // Aug 11, 1993 - Feb 17, 2009 (non-EZ or post-2018 gain)
    | TierEmpowermentZone_60Pct  // Dec 22, 2000 - Feb 17, 2009 (qualified EZ, not DC zone)
    | Tier2009_2010_75Pct        // Feb 18, 2009 - Sep 27, 2010
    | Tier2010_OBBBA_100Pct      // Sep 28, 2010 - Jul 4, 2025
    | TierPostOBBBA_3Yr_50Pct    // After Jul 4, 2025; held 3 yrs (< 4 yrs)
    | TierPostOBBBA_4Yr_75Pct    // After Jul 4, 2025; held 4 yrs (< 5 yrs)
    | TierPostOBBBA_5Yr_100Pct   // After Jul 4, 2025; held >= 5 yrs

  function TierCode(t: ExclusionTier): int {
    match t
    case TierIneligible => 0
    case TierPre2009_50Pct => 50
    case TierEmpowermentZone_60Pct => 60
    case Tier2009_2010_75Pct => 75
    case Tier2010_OBBBA_100Pct => 100
    case TierPostOBBBA_3Yr_50Pct => 150
    case TierPostOBBBA_4Yr_75Pct => 175
    case TierPostOBBBA_5Yr_100Pct => 200
  }

  lemma TierCodeInjective(t1: ExclusionTier, t2: ExclusionTier)
    ensures TierCode(t1) == TierCode(t2) ==> t1 == t2
  {}

  datatype Facts = Facts(
    // Taxpayer & filing context
    taxYear: int,
    filingStatus: FilingStatus,
    isNonCorporateTaxpayer: bool,

    // Dates (YYYYMMDD) & holding period
    // `acquisitionDate` reflects § 1223 tacking per § 1202(a)(3), (a)(4), (a)(6)(B).
    // `originalIssuanceDate` governs the § 1202(d)(1) gross assets limit.
    originalIssuanceDate: int,
    acquisitionDate: int,
    yearsHeldCompleted: int,
    heldMoreThan5Years: bool,

    // Cade/Canon Eligibility Decision Predicates (§ 1202(c), (d))
    isDomesticCCorpAtIssuance: bool,
    grossAssetsBeforeIssuance: Dollars,       // incl. predecessors & >50% controlled group; contributed prop at FMV
    grossAssetsAfterIssuance: Dollars,        // immediately after issuance, incl. proceeds
    agreesToSubmitReports: bool,
    acquiredAtOriginalIssueOrPermittedTransfer: bool,
    cCorpDuringSubstantiallyAllHolding: bool,
    activeBusinessMetOrSSBIC: bool,           // >=80% active qualified business or SSBIC waiver
    notDisqualifiedEntityType: bool,          // not foreign, DISC, RIC, REIT, REMIC, FASIT, coop, § 936
    noRelatedPartyRedemption4Yr: bool,        // § 1202(c)(3)(A), incl. § 304(a) deemed redemptions
    noSignificantRedemption2Yr: bool,         // § 1202(c)(3)(B), incl. § 304(a) deemed redemptions

    // Empowerment Zone facts (§ 1202(a)(2))
    isEmpowermentZoneQualified: bool,
    isDCZone: bool,
    empowermentZonePre2019Gain: Dollars,      // portion attributable to periods <= Dec 31, 2018 (and pre-cessation)

    // Gain, basis & per-issuer exclusion history (§ 1202(b))
    realizedGain: Dollars,
    aggregateOriginalAdjustedBasis: Dollars,  // without post-issuance basis additions per § 1202(b)(1)
    priorYearsEligibleGainTakenIntoAccount: Dollars,       // § 1202(b)(4)(A) & (b)(4)(B)(i)
    currentYearPreObbbaEligibleGainTakenIntoAccount: Dollars, // § 1202(b)(4)(B)(ii)
    dollarLimitExhaustedInPriorYear: bool     // § 1202(b)(5)(B)
  )

  datatype ReturnSnapshot = ReturnSnapshot(
    isEligible: bool,
    tier: ExclusionTier,
    perIssuerCap: Dollars,
    eligibleGainTakenIntoAccount: Dollars,
    excludedGain: Dollars,
    sec1202TaxableGain: Dollars,        // 28% rate gain portion from § 1202 eligible gain (0 for 100% tier)
    excessGainAboveCap: Dollars,        // Pos(realizedGain) - eligibleGainTakenIntoAccount (regular LTCG)
    totalTaxableGain: Dollars,          // sec1202TaxableGain + excessGainAboveCap
    worksheetLine2_28PctEntry: Dollars, // Schedule D line 18 Worksheet line 2
    amtPreference: Dollars              // 7% of excludedGain ONLY for stock acquired <= 2010-09-27; $0 for all post-2010-09-27 stock per § 57(a)(7)
  )

  // ---------------------------------------------------------------------------
  // Part 1: Cade/Canon Eligibility Decision Predicates (§ 1202(a)(1), (c), (d))
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s1202::a-1
  predicate Clause_1202_a_1_NonCorporateTaxpayer(f: Facts) {
    f.isNonCorporateTaxpayer
  }

  // Source: usc-26-2025::sec::s1202::c-1, irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b01
  predicate Clause_1202_c_1_IssuedAfterRRA1993(f: Facts) {
    f.originalIssuanceDate > DATE_RRA_1993_ENACTED
  }

  // Source: usc-26-2025::sec::s1202::c-1 (subparagraph (B), incl. § 1202(f)/(h) permitted transfers)
  predicate Clause_1202_c_1_B_OriginalIssueAcquisition(f: Facts) {
    f.acquiredAtOriginalIssueOrPermittedTransfer
  }

  // Source: usc-26-2025::sec::s1202::d-1, irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b02
  // Uses GROSS_ASSETS_EFFDATE_OVERRIDE: $50M for issuances <= 2025-07-04, $75M for issuances > 2025-07-04.
  function Clause_1202_d_1_GrossAssetsLimit(originalIssuanceDate: int): Dollars {
    if originalIssuanceDate <= DATE_OBBBA_APPLICABLE
    then GROSS_ASSETS_LIMIT_PRE_OBBBA
    else GROSS_ASSETS_LIMIT_POST_OBBBA
  }

  // Source: usc-26-2025::sec::s1202::d-1 (subparagraph (A)), d-2, d-3
  predicate Clause_1202_d_1_A_GrossAssetsBeforeOk(f: Facts) {
    0 <= f.grossAssetsBeforeIssuance
      <= Clause_1202_d_1_GrossAssetsLimit(f.originalIssuanceDate)
  }

  // Source: usc-26-2025::sec::s1202::d-1 (subparagraph (B)), d-2, d-3
  predicate Clause_1202_d_1_B_GrossAssetsAfterOk(f: Facts) {
    0 <= f.grossAssetsAfterIssuance
      <= Clause_1202_d_1_GrossAssetsLimit(f.originalIssuanceDate)
  }

  // Source: usc-26-2025::sec::s1202::d-1 (subparagraph (C))
  predicate Clause_1202_d_1_C_ReportingAgreement(f: Facts) {
    f.agreesToSubmitReports
  }

  // Source: usc-26-2025::sec::s1202::d-1
  predicate Clause_1202_d_1_IsQualifiedSmallBusiness(f: Facts) {
    f.isDomesticCCorpAtIssuance &&
    Clause_1202_d_1_A_GrossAssetsBeforeOk(f) &&
    Clause_1202_d_1_B_GrossAssetsAfterOk(f) &&
    Clause_1202_d_1_C_ReportingAgreement(f)
  }

  // Source: usc-26-2025::sec::s1202::c-2, irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b02, b03
  predicate Clause_1202_c_2_ActiveBusinessAndCCorp(f: Facts) {
    f.cCorpDuringSubstantiallyAllHolding &&
    f.activeBusinessMetOrSSBIC &&
    f.notDisqualifiedEntityType
  }

  // Source: usc-26-2025::sec::s1202::c-3-A, c-3-C
  predicate Clause_1202_c_3_A_NoRelatedRedemption(f: Facts) {
    f.noRelatedPartyRedemption4Yr
  }

  // Source: usc-26-2025::sec::s1202::c-3-B, c-3-C
  predicate Clause_1202_c_3_B_NoSignificantRedemption(f: Facts) {
    f.noSignificantRedemption2Yr
  }

  // Source: usc-26-2025::sec::s1202::c-1, c-2, c-3-A, c-3-B
  predicate Clause_1202_c_IsQSBS(f: Facts) {
    Clause_1202_c_1_IssuedAfterRRA1993(f) &&
    Clause_1202_d_1_IsQualifiedSmallBusiness(f) &&
    Clause_1202_c_1_B_OriginalIssueAcquisition(f) &&
    Clause_1202_c_2_ActiveBusinessAndCCorp(f) &&
    Clause_1202_c_3_A_NoRelatedRedemption(f) &&
    Clause_1202_c_3_B_NoSignificantRedemption(f)
  }

  // Source: usc-26-2025::sec::s1202::a-6, irs-1040sd-inst-2025::sec::exclusion-of-gain-on-qualified::b02
  predicate Clause_1202_a_6_IsPostOBBBA(f: Facts) {
    f.acquisitionDate > DATE_OBBBA_APPLICABLE
  }

  // Source: usc-26-2025::sec::s1202::b-2, a-1, a-5
  predicate Clause_1202_b_2_HoldingPeriodMetWithPolicy(f: Facts, allowPostObbbaTiers: bool) {
    if Clause_1202_a_6_IsPostOBBBA(f) && allowPostObbbaTiers
    then f.yearsHeldCompleted >= 3
    else f.heldMoreThan5Years && f.yearsHeldCompleted >= 5
  }

  predicate Clause_1202_b_2_HoldingPeriodMet(f: Facts) {
    Clause_1202_b_2_HoldingPeriodMetWithPolicy(f, POST_OBBBA_HOLDING_RULE.chosen)
  }

  // Source: usc-26-2025::sec::s1202::a-1, b-5
  // Sale tax year must be on or after RRA 1993 enactment and not precede the acquisition year.
  predicate Clause_1202_b_5_TaxYearValid(f: Facts) {
    f.taxYear >= 1993 && f.taxYear * 10000 + 1231 >= f.acquisitionDate
  }

  // Combined eligibility decision predicate (Cade/Canon decision boundary)
  // Source: usc-26-2025::sec::s1202::a-1, b-2, c-1, c-2, c-3-A, c-3-B, d-1
  predicate Clause_1202_IsEligible(f: Facts) {
    Clause_1202_a_1_NonCorporateTaxpayer(f) &&
    Clause_1202_c_IsQSBS(f) &&
    Clause_1202_b_2_HoldingPeriodMet(f) &&
    Clause_1202_b_5_TaxYearValid(f) &&
    f.acquisitionDate > DATE_RRA_1993_ENACTED
  }

  // ---------------------------------------------------------------------------
  // Part 2: Exclusion Tiers & Percentages (§ 1202(a)(1)–(6))
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s1202::a-2, irs-1040sd-inst-2025::sec::empowerment-zone-business::b01
  predicate Clause_1202_a_2_EmpowermentZoneEligible(f: Facts) {
    f.acquisitionDate > DATE_EZ_ENACTED &&
    f.acquisitionDate <= DATE_PRE_2009_CUTOFF &&
    f.isEmpowermentZoneQualified &&
    !f.isDCZone
  }

  // Source: usc-26-2025::sec::s1202::a-1, a-2, a-3, a-4, a-5, a-6
  function Clause_1202_a_TierWithPolicy(f: Facts, allowPostObbbaTiers: bool): ExclusionTier {
    if !(Clause_1202_a_1_NonCorporateTaxpayer(f) &&
         Clause_1202_c_IsQSBS(f) &&
         Clause_1202_b_2_HoldingPeriodMetWithPolicy(f, allowPostObbbaTiers) &&
         Clause_1202_b_5_TaxYearValid(f) &&
         f.acquisitionDate > DATE_RRA_1993_ENACTED)
    then TierIneligible
    else if f.acquisitionDate <= DATE_PRE_2009_CUTOFF
    then (if Clause_1202_a_2_EmpowermentZoneEligible(f)
          then TierEmpowermentZone_60Pct
          else TierPre2009_50Pct)
    else if f.acquisitionDate <= DATE_CSBJA_2010_ENACTED
    then Tier2009_2010_75Pct
    else if f.acquisitionDate <= DATE_OBBBA_APPLICABLE
    then Tier2010_OBBBA_100Pct
    else if !allowPostObbbaTiers
    then TierIneligible
    else if f.yearsHeldCompleted == 3
    then TierPostOBBBA_3Yr_50Pct
    else if f.yearsHeldCompleted == 4
    then TierPostOBBBA_4Yr_75Pct
    else TierPostOBBBA_5Yr_100Pct
  }

  function Clause_1202_a_Tier(f: Facts): ExclusionTier {
    Clause_1202_a_TierWithPolicy(f, POST_OBBBA_HOLDING_RULE.chosen)
  }

  // Source: usc-26-2025::sec::s1202::a-1, a-2, a-3, a-4, a-5
  function Clause_1202_a_TierPercent(t: ExclusionTier): int {
    match t
    case TierIneligible => 0
    case TierPre2009_50Pct => 50
    case TierEmpowermentZone_60Pct => 60
    case Tier2009_2010_75Pct => 75
    case Tier2010_OBBBA_100Pct => 100
    case TierPostOBBBA_3Yr_50Pct => 50
    case TierPostOBBBA_4Yr_75Pct => 75
    case TierPostOBBBA_5Yr_100Pct => 100
  }

  predicate Clause_1202_a_TierIs100Pct(t: ExclusionTier) {
    t == Tier2010_OBBBA_100Pct || t == TierPostOBBBA_5Yr_100Pct
  }

  // ---------------------------------------------------------------------------
  // Part 3: Per-Issuer Exclusion Cap (§ 1202(b)(1)–(5))
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s1202::b-3, b-4-A, b-4-B (TY 2025: no COLA until after 2026 per b-5-A)
  function Clause_1202_b_4_BaseDollarLimit(isPostOBBBA: bool, status: FilingStatus): Dollars {
    if isPostOBBBA
    then (if status == MFS then BASE_DOLLAR_LIMIT_POST_MFS else BASE_DOLLAR_LIMIT_POST)
    else (if status == MFS then BASE_DOLLAR_LIMIT_PRE_MFS else BASE_DOLLAR_LIMIT_PRE)
  }

  // Source: usc-26-2025::sec::s1202::b-4-A, b-4-B, b-5-B
  function Clause_1202_b_4_ApplicableDollarLimit(f: Facts): Dollars {
    var isPost := Clause_1202_a_6_IsPostOBBBA(f);
    var base := Clause_1202_b_4_BaseDollarLimit(isPost, f.filingStatus);
    var priorAll := Pos(f.priorYearsEligibleGainTakenIntoAccount);
    if isPost then
      if f.dollarLimitExhaustedInPriorYear then 0
      else Pos(base - (priorAll + Pos(f.currentYearPreObbbaEligibleGainTakenIntoAccount)))
    else
      Pos(base - priorAll)
  }

  // Source: usc-26-2025::sec::s1202::b-1 (subparagraph (B): 10x original adjusted basis)
  function Clause_1202_b_1_B_TenTimesBasis(f: Facts): Dollars {
    BASIS_MULTIPLIER * Pos(f.aggregateOriginalAdjustedBasis)
  }

  // Source: usc-26-2025::sec::s1202::b-1
  function Clause_1202_b_1_PerIssuerCap(f: Facts): Dollars {
    if !Clause_1202_IsEligible(f) then 0
    else Max(Clause_1202_b_4_ApplicableDollarLimit(f), Clause_1202_b_1_B_TenTimesBasis(f))
  }

  // ---------------------------------------------------------------------------
  // Part 4: Eligible Gain, Exclusion, 28% Rate Gain, Worksheet & AMT Preference
  // ---------------------------------------------------------------------------

  // Source: usc-26-2025::sec::s1202::b-1
  function Clause_1202_b_1_EligibleGainTakenIntoAccount(f: Facts): Dollars {
    if !Clause_1202_IsEligible(f) then 0
    else Min(Pos(f.realizedGain), Clause_1202_b_1_PerIssuerCap(f))
  }

  // Empowerment Zone pre-2019 gain slice (capped at eligible gain taken into account)
  // Source: usc-26-2025::sec::s1202::a-2 (subparagraph (C))
  function Clause_1202_a_2_C_EZPre2019GainSlice(f: Facts): Dollars {
    Min(Clause_1202_b_1_EligibleGainTakenIntoAccount(f), Pos(f.empowermentZonePre2019Gain))
  }

  // Source: usc-26-2025::sec::s1202::a-1, a-2, a-3, a-4, a-5
  function Clause_1202_a_ExcludedGain(f: Facts): Dollars {
    var eligible := Clause_1202_b_1_EligibleGainTakenIntoAccount(f);
    var tier := Clause_1202_a_Tier(f);
    var pct := Clause_1202_a_TierPercent(tier);
    if tier == TierEmpowermentZone_60Pct then
      var ezGain := Clause_1202_a_2_C_EZPre2019GainSlice(f);
      var post2018Gain := eligible - ezGain;
      RoundRatio(pct * ezGain, 100) + RoundRatio(50 * post2018Gain, 100)
    else if pct == 0 then 0
    else if pct == 100 then eligible
    else RoundRatio(pct * eligible, 100)
  }

  // Taxable § 1202 gain subject to 28% rate (0 on 100% tiers and ineligible stock)
  // Source: usc-26-2025::sec::s1202::a-1, irs-1040sd-inst-2025::sec::line-18::b02
  function Clause_1202_Sec1202TaxableGain(f: Facts): Dollars {
    var eligible := Clause_1202_b_1_EligibleGainTakenIntoAccount(f);
    var excl := Clause_1202_a_ExcludedGain(f);
    var tier := Clause_1202_a_Tier(f);
    if tier == TierIneligible || Clause_1202_a_TierIs100Pct(tier)
    then 0
    else eligible - excl
  }

  // Gain above the per-issuer cap (taxed at regular capital gain rates, not § 1202 28% rate)
  // Source: usc-26-2025::sec::s1202::b-1
  function Clause_1202_ExcessGainAboveCap(f: Facts): Dollars {
    Pos(f.realizedGain) - Clause_1202_b_1_EligibleGainTakenIntoAccount(f)
  }

  // Total taxable gain = sec1202TaxableGain + excessGainAboveCap
  // Source: usc-26-2025::sec::s1202::a-1, b-1
  function Clause_1202_TotalTaxableGain(f: Facts): Dollars {
    Clause_1202_Sec1202TaxableGain(f) + Clause_1202_ExcessGainAboveCap(f)
  }

  // Exact Schedule D Line 18 (28% Rate Gain Worksheet) line 2 entry
  // Source: irs-1040sd-inst-2025::sec::line-18::b02
  function Clause_1202_ScheduleD_Line18_WorksheetLine2(f: Facts): Dollars {
    var eligible := Clause_1202_b_1_EligibleGainTakenIntoAccount(f);
    var excl := Clause_1202_a_ExcludedGain(f);
    var tier := Clause_1202_a_Tier(f);
    match tier
    case TierIneligible => 0
    case TierPre2009_50Pct => excl
    case TierEmpowermentZone_60Pct =>
      var ezGain := Clause_1202_a_2_C_EZPre2019GainSlice(f);
      var post2018Gain := eligible - ezGain;
      RoundRatio(2 * RoundRatio(60 * ezGain, 100), 3) + RoundRatio(50 * post2018Gain, 100)
    case Tier2009_2010_75Pct => RoundRatio(excl, 3)
    case Tier2010_OBBBA_100Pct => 0
    case TierPostOBBBA_3Yr_50Pct => excl
    case TierPostOBBBA_4Yr_75Pct => RoundRatio(excl, 3)
    case TierPostOBBBA_5Yr_100Pct => 0
  }

  predicate Clause_1202_a_TierIsLegacyPreCSBJA(t: ExclusionTier) {
    t == TierPre2009_50Pct || t == TierEmpowermentZone_60Pct || t == Tier2009_2010_75Pct
  }

  // AMT preference under 26 U.S.C. § 57(a)(7) (as amended by P.L. 119-21 § 70431(a)(4)):
  // 7% of excluded gain ONLY for QSBS acquired on or before Sep. 27, 2010;
  // $0 for ALL stock acquired after Sep. 27, 2010 (incl. post-OBBBA 3-yr 50% and 4-yr 75% tiers).
  function Clause_1202_57a7_AMTPreferenceWithRule(f: Facts, rule: AmtPreferenceRule): Dollars {
    var tier := Clause_1202_a_Tier(f);
    var excl := Clause_1202_a_ExcludedGain(f);
    match rule
    case AcquiredOnOrBefore20100927Only =>
      if Clause_1202_a_TierIsLegacyPreCSBJA(tier)
      then RoundRatio(AMT_PREFERENCE_RATE_PCT * excl, 100)
      else 0
    case AllNon100PctTiers =>
      if tier == TierIneligible || Clause_1202_a_TierIs100Pct(tier)
      then 0
      else RoundRatio(AMT_PREFERENCE_RATE_PCT * excl, 100)
  }

  function Clause_1202_57a7_AMTPreference(f: Facts): Dollars {
    Clause_1202_57a7_AMTPreferenceWithRule(f, AMT_PREFERENCE_XREF_RULE.chosen)
  }

  // ---------------------------------------------------------------------------
  // Canonical ExpectedReturn, Declarative Predicate & Sound Runtime Checker
  // ---------------------------------------------------------------------------

  function ExpectedReturn(f: Facts): ReturnSnapshot {
    ReturnSnapshot(
      isEligible := Clause_1202_IsEligible(f),
      tier := Clause_1202_a_Tier(f),
      perIssuerCap := Clause_1202_b_1_PerIssuerCap(f),
      eligibleGainTakenIntoAccount := Clause_1202_b_1_EligibleGainTakenIntoAccount(f),
      excludedGain := Clause_1202_a_ExcludedGain(f),
      sec1202TaxableGain := Clause_1202_Sec1202TaxableGain(f),
      excessGainAboveCap := Clause_1202_ExcessGainAboveCap(f),
      totalTaxableGain := Clause_1202_TotalTaxableGain(f),
      worksheetLine2_28PctEntry := Clause_1202_ScheduleD_Line18_WorksheetLine2(f),
      amtPreference := Clause_1202_57a7_AMTPreference(f)
    )
  }

  predicate ReturnObeys_IRC_1202(f: Facts, r: ReturnSnapshot) {
    r.isEligible == Clause_1202_IsEligible(f) &&
    r.tier == Clause_1202_a_Tier(f) &&
    r.perIssuerCap == Clause_1202_b_1_PerIssuerCap(f) &&
    r.eligibleGainTakenIntoAccount == Clause_1202_b_1_EligibleGainTakenIntoAccount(f) &&
    r.excludedGain == Clause_1202_a_ExcludedGain(f) &&
    r.sec1202TaxableGain == Clause_1202_Sec1202TaxableGain(f) &&
    r.excessGainAboveCap == Clause_1202_ExcessGainAboveCap(f) &&
    r.totalTaxableGain == Clause_1202_TotalTaxableGain(f) &&
    r.worksheetLine2_28PctEntry == Clause_1202_ScheduleD_Line18_WorksheetLine2(f) &&
    r.amtPreference == Clause_1202_57a7_AMTPreference(f)
  }

  function Check_IRC_1202(f: Facts, r: ReturnSnapshot): seq<ClauseViolation>
    ensures |Check_IRC_1202(f, r)| == 0 ==> ReturnObeys_IRC_1202(f, r)
    ensures ReturnObeys_IRC_1202(f, r) ==> |Check_IRC_1202(f, r)| == 0
  {
    var exp := ExpectedReturn(f);
    (if r.isEligible != exp.isEligible then
       [ClauseViolation("IRC § 1202", "1202(c)/(d)/(b)(2):" + GROSS_ASSETS_EFFDATE_OVERRIDE.id, "QSBS eligibility determination mismatch",
                        if exp.isEligible then 1 else 0, if r.isEligible then 1 else 0)]
     else []) +
    (if r.tier != exp.tier then
       [ClauseViolation("IRC § 1202", "1202(a)(1)-(6)", "QSBS exclusion tier mismatch",
                        TierCode(exp.tier), TierCode(r.tier))]
     else []) +
    (if r.perIssuerCap != exp.perIssuerCap then
       [ClauseViolation("IRC § 1202", "1202(b)(1)/(3)/(4)", "Per-issuer exclusion cap mismatch",
                        exp.perIssuerCap, r.perIssuerCap)]
     else []) +
    (if r.eligibleGainTakenIntoAccount != exp.eligibleGainTakenIntoAccount then
       [ClauseViolation("IRC § 1202", "1202(b)(1)", "Eligible gain taken into account mismatch",
                        exp.eligibleGainTakenIntoAccount, r.eligibleGainTakenIntoAccount)]
     else []) +
    (if r.excludedGain != exp.excludedGain then
       [ClauseViolation("IRC § 1202", "1202(a)", "Excluded QSBS gain mismatch",
                        exp.excludedGain, r.excludedGain)]
     else []) +
    (if r.sec1202TaxableGain != exp.sec1202TaxableGain then
       [ClauseViolation("IRC § 1202", "1202(a)/1(h)", "Section 1202 28%-rate taxable gain mismatch",
                        exp.sec1202TaxableGain, r.sec1202TaxableGain)]
     else []) +
    (if r.excessGainAboveCap != exp.excessGainAboveCap then
       [ClauseViolation("IRC § 1202", "1202(b)(1)", "Excess gain above per-issuer cap mismatch",
                        exp.excessGainAboveCap, r.excessGainAboveCap)]
     else []) +
    (if r.totalTaxableGain != exp.totalTaxableGain then
       [ClauseViolation("IRC § 1202", "1202(a)/(b)(1)", "Total taxable gain mismatch",
                        exp.totalTaxableGain, r.totalTaxableGain)]
     else []) +
    (if r.worksheetLine2_28PctEntry != exp.worksheetLine2_28PctEntry then
       [ClauseViolation("IRC § 1202", "Sch D L18 WS L2:" + WORKSHEET_28PCT_ROUNDING_OVERRIDE.id, "28% Rate Gain Worksheet line 2 mismatch",
                        exp.worksheetLine2_28PctEntry, r.worksheetLine2_28PctEntry)]
     else []) +
    (if r.amtPreference != exp.amtPreference then
       [ClauseViolation("IRC § 1202", "57(a)(7)/1202(a)(4)(C)", "QSBS AMT preference mismatch",
                        exp.amtPreference, r.amtPreference)]
     else [])
  }

  // ---------------------------------------------------------------------------
  // Private helper lemma for RoundRatio upper bound: 0 <= n <= d ==> RoundRatio(n, d) <= 1
  // and general pct bound: 0 <= pct <= 100 && x >= 0 ==> 0 <= RoundRatio(pct * x, 100) <= x
  // ---------------------------------------------------------------------------

  lemma Lemma_RoundRatioPctBounds(pct: int, x: int)
    requires 0 <= pct <= 100 && x >= 0
    ensures 0 <= RoundRatio(pct * x, 100) <= x
  {
    RoundRatioNonNeg(pct * x, 100);
    RoundRatioMonotone(pct * x, 100 * x, 100);
    assert (2 * (100 * x) + 100) / 200 == x;
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  // 1. Uniqueness (no loophole): any two compliant returns are identical.
  lemma Lemma_ReturnObeysUnique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot)
    requires ReturnObeys_IRC_1202(f, r1) && ReturnObeys_IRC_1202(f, r2)
    ensures r1 == r2
  {}

  // 2. Statutory bounds on eligible gain, excluded gain, and per-issuer cap.
  lemma Lemma_ExcludedGainBounds(f: Facts)
    ensures 0 <= Clause_1202_b_1_EligibleGainTakenIntoAccount(f) <= Pos(f.realizedGain)
    ensures Clause_1202_b_1_EligibleGainTakenIntoAccount(f) <= Clause_1202_b_1_PerIssuerCap(f)
    ensures 0 <= Clause_1202_a_ExcludedGain(f) <= Clause_1202_b_1_EligibleGainTakenIntoAccount(f)
    ensures Clause_1202_a_ExcludedGain(f) <= Pos(f.realizedGain)
  {
    var eligible := Clause_1202_b_1_EligibleGainTakenIntoAccount(f);
    var tier := Clause_1202_a_Tier(f);
    match tier
    case TierIneligible => {}
    case TierPre2009_50Pct => Lemma_RoundRatioPctBounds(50, eligible);
    case TierEmpowermentZone_60Pct =>
      var ezGain := Clause_1202_a_2_C_EZPre2019GainSlice(f);
      var post2018Gain := eligible - ezGain;
      assert 0 <= ezGain <= eligible && 0 <= post2018Gain <= eligible;
      Lemma_RoundRatioPctBounds(60, ezGain);
      Lemma_RoundRatioPctBounds(50, post2018Gain);
    case Tier2009_2010_75Pct => Lemma_RoundRatioPctBounds(75, eligible);
    case Tier2010_OBBBA_100Pct => {}
    case TierPostOBBBA_3Yr_50Pct => Lemma_RoundRatioPctBounds(50, eligible);
    case TierPostOBBBA_4Yr_75Pct => Lemma_RoundRatioPctBounds(75, eligible);
    case TierPostOBBBA_5Yr_100Pct => {}
  }

  // 3. Exact gain conservation: excluded + taxable == Pos(realizedGain).
  lemma Lemma_GainConservation(f: Facts)
    ensures Clause_1202_a_ExcludedGain(f) + Clause_1202_TotalTaxableGain(f) == Pos(f.realizedGain)
    ensures Clause_1202_a_ExcludedGain(f)
            + Clause_1202_Sec1202TaxableGain(f)
            + Clause_1202_ExcessGainAboveCap(f) == Pos(f.realizedGain)
  {
    Lemma_ExcludedGainBounds(f);
  }

  // 4. Non-negativity of all dollar fields in ExpectedReturn(f).
  lemma Lemma_NonNegativityBounds(f: Facts)
    ensures var r := ExpectedReturn(f);
      r.perIssuerCap >= 0 &&
      r.eligibleGainTakenIntoAccount >= 0 &&
      r.excludedGain >= 0 &&
      r.sec1202TaxableGain >= 0 &&
      r.excessGainAboveCap >= 0 &&
      r.totalTaxableGain >= 0 &&
      r.worksheetLine2_28PctEntry >= 0 &&
      r.amtPreference >= 0
  {
    Lemma_ExcludedGainBounds(f);
    var eligible := Clause_1202_b_1_EligibleGainTakenIntoAccount(f);
    var excl := Clause_1202_a_ExcludedGain(f);
    var tier := Clause_1202_a_Tier(f);
    RoundRatioNonNeg(AMT_PREFERENCE_RATE_PCT * excl, 100);
    match tier
    case TierIneligible => {}
    case TierPre2009_50Pct => {}
    case TierEmpowermentZone_60Pct =>
      var ezGain := Clause_1202_a_2_C_EZPre2019GainSlice(f);
      var post2018Gain := eligible - ezGain;
      RoundRatioNonNeg(60 * ezGain, 100);
      RoundRatioNonNeg(2 * RoundRatio(60 * ezGain, 100), 3);
      RoundRatioNonNeg(50 * post2018Gain, 100);
    case Tier2009_2010_75Pct => RoundRatioNonNeg(excl, 3);
    case Tier2010_OBBBA_100Pct => {}
    case TierPostOBBBA_3Yr_50Pct => {}
    case TierPostOBBBA_4Yr_75Pct => RoundRatioNonNeg(excl, 3);
    case TierPostOBBBA_5Yr_100Pct => {}
  }

  // 5. 100% exclusion tiers (both 2010-OBBBA and post-OBBBA 5+ yr) produce
  //    $0 AMT preference, $0 28%-rate taxable gain, and $0 Worksheet line 2 entry.
  lemma Lemma_HundredPctTierZeroAMTAndZero28Pct(f: Facts)
    requires Clause_1202_a_TierIs100Pct(Clause_1202_a_Tier(f))
    ensures Clause_1202_57a7_AMTPreference(f) == 0
    ensures Clause_1202_Sec1202TaxableGain(f) == 0
    ensures Clause_1202_ScheduleD_Line18_WorksheetLine2(f) == 0
    ensures Clause_1202_a_ExcludedGain(f) == Clause_1202_b_1_EligibleGainTakenIntoAccount(f)
  {}

  // 6. MFS base dollar limit is exactly half of MFJ/Single limit (both pre- and post-OBBBA).
  lemma Lemma_MfsDollarLimitIsHalf(isPostOBBBA: bool)
    ensures 2 * Clause_1202_b_4_BaseDollarLimit(isPostOBBBA, MFS)
            == Clause_1202_b_4_BaseDollarLimit(isPostOBBBA, MFJ)
    ensures Clause_1202_b_4_BaseDollarLimit(isPostOBBBA, MFJ)
            == Clause_1202_b_4_BaseDollarLimit(isPostOBBBA, Single)
  {}

  // 7. Monotonicity: increasing original adjusted basis weakly increases cap & eligible gain.
  lemma Lemma_PerIssuerCapMonotoneInBasis(f1: Facts, f2: Facts)
    requires f2 == f1.(aggregateOriginalAdjustedBasis := f2.aggregateOriginalAdjustedBasis)
    requires f1.aggregateOriginalAdjustedBasis <= f2.aggregateOriginalAdjustedBasis
    ensures Clause_1202_b_1_PerIssuerCap(f1) <= Clause_1202_b_1_PerIssuerCap(f2)
    ensures Clause_1202_b_1_EligibleGainTakenIntoAccount(f1)
            <= Clause_1202_b_1_EligibleGainTakenIntoAccount(f2)
  {}

  // 8. Gross-assets effective-date conflict: divergence witness ($60M issuer on Jul 4 vs Jul 5, 2025)
  //    and boundary confirmation (limits are exact constants on each side of DATE_OBBBA_APPLICABLE).
  lemma Lemma_GrossAssetsCutoffBoundary()
    ensures Clause_1202_d_1_GrossAssetsLimit(DATE_OBBBA_APPLICABLE) == 50_000_000
    ensures Clause_1202_d_1_GrossAssetsLimit(DATE_OBBBA_APPLICABLE + 1) == 75_000_000
    ensures 60_000_000 > Clause_1202_d_1_GrossAssetsLimit(DATE_OBBBA_APPLICABLE)
    ensures 60_000_000 <= Clause_1202_d_1_GrossAssetsLimit(DATE_OBBBA_APPLICABLE + 1)
  {}

  // 9. Post-OBBBA holding-period conflict zone:
  //    - Boundary proof: chosen and rejected agree for ALL pre-OBBBA stock AND all stock held < 3 years.
  //    - Divergence witness: post-OBBBA stock held 3 years diverges (50% vs Ineligible).
  lemma Lemma_PostObbbaHoldingConflictZone(f: Facts)
    ensures (f.acquisitionDate <= DATE_OBBBA_APPLICABLE || f.yearsHeldCompleted < 3) ==>
            Clause_1202_a_TierWithPolicy(f, true) == Clause_1202_a_TierWithPolicy(f, false)
  {}

  lemma Lemma_PostObbbaHoldingDivergesAt3Years()
    ensures exists f: Facts ::
      Clause_1202_a_TierWithPolicy(f, true) == TierPostOBBBA_3Yr_50Pct &&
      Clause_1202_a_TierWithPolicy(f, false) == TierIneligible
  {
    var w := Facts(
      taxYear := 2028,
      filingStatus := Single,
      isNonCorporateTaxpayer := true,
      originalIssuanceDate := 20250705,
      acquisitionDate := 20250705,
      yearsHeldCompleted := 3,
      heldMoreThan5Years := false,
      isDomesticCCorpAtIssuance := true,
      grossAssetsBeforeIssuance := 10_000_000,
      grossAssetsAfterIssuance := 20_000_000,
      agreesToSubmitReports := true,
      acquiredAtOriginalIssueOrPermittedTransfer := true,
      cCorpDuringSubstantiallyAllHolding := true,
      activeBusinessMetOrSSBIC := true,
      notDisqualifiedEntityType := true,
      noRelatedPartyRedemption4Yr := true,
      noSignificantRedemption2Yr := true,
      isEmpowermentZoneQualified := false,
      isDCZone := false,
      empowermentZonePre2019Gain := 0,
      realizedGain := 1_000_000,
      aggregateOriginalAdjustedBasis := 100_000,
      priorYearsEligibleGainTakenIntoAccount := 0,
      currentYearPreObbbaEligibleGainTakenIntoAccount := 0,
      dollarLimitExhaustedInPriorYear := false
    );
    assert Clause_1202_a_TierWithPolicy(w, true) == TierPostOBBBA_3Yr_50Pct;
    assert Clause_1202_a_TierWithPolicy(w, false) == TierIneligible;
  }

  // 5b. All post-Sep. 27, 2010 QSBS (incl. post-OBBBA 50% 3-yr & 75% 4-yr tiers) has $0 AMT preference per § 57(a)(7).
  lemma Lemma_Post2010StockZeroAMTPreference(f: Facts)
    requires f.acquisitionDate > DATE_CSBJA_2010_ENACTED
    ensures Clause_1202_57a7_AMTPreference(f) == 0
  {}

  // 10. Soundness & completeness wrapper theorem.
  lemma Lemma_CheckerSoundAndComplete(f: Facts, r: ReturnSnapshot)
    ensures |Check_IRC_1202(f, r)| == 0 <==> ReturnObeys_IRC_1202(f, r)
  {}

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<ClauseCitation> {
    [
      ClauseCitation("Clause_1202_a_1_NonCorporateTaxpayer", [IrsSourceIds.USC_s1202__a_1]),
      ClauseCitation("Clause_1202_a_2_EmpowermentZoneEligible", [IrsSourceIds.USC_s1202__a_2]),
      ClauseCitation("Clause_1202_a_2_C_EZPre2019GainSlice", [IrsSourceIds.USC_s1202__a_2]),
      ClauseCitation("Clause_1202_a_6_IsPostOBBBA", [IrsSourceIds.USC_s1202__a_6]),
      ClauseCitation("Clause_1202_a_Tier", [IrsSourceIds.USC_s1202__a_1, IrsSourceIds.USC_s1202__a_2, IrsSourceIds.USC_s1202__a_3, IrsSourceIds.USC_s1202__a_4, IrsSourceIds.USC_s1202__a_5, IrsSourceIds.USC_s1202__a_6]),
      ClauseCitation("Clause_1202_a_TierPercent", [IrsSourceIds.USC_s1202__a_1, IrsSourceIds.USC_s1202__a_2, IrsSourceIds.USC_s1202__a_3, IrsSourceIds.USC_s1202__a_4, IrsSourceIds.USC_s1202__a_5]),
      ClauseCitation("Clause_1202_a_ExcludedGain", [IrsSourceIds.USC_s1202__a_1, IrsSourceIds.USC_s1202__a_2, IrsSourceIds.USC_s1202__a_3, IrsSourceIds.USC_s1202__a_4, IrsSourceIds.USC_s1202__a_5]),
      ClauseCitation("Clause_1202_b_1_B_TenTimesBasis", [IrsSourceIds.USC_s1202__b_1]),
      ClauseCitation("Clause_1202_b_1_PerIssuerCap", [IrsSourceIds.USC_s1202__b_1]),
      ClauseCitation("Clause_1202_b_1_EligibleGainTakenIntoAccount", [IrsSourceIds.USC_s1202__b_1]),
      ClauseCitation("Clause_1202_b_2_HoldingPeriodMet", [IrsSourceIds.USC_s1202__b_2]),
      ClauseCitation("Clause_1202_b_4_BaseDollarLimit", [IrsSourceIds.USC_s1202__b_3, IrsSourceIds.USC_s1202__b_4, IrsSourceIds.USC_s1202__b_4_A, IrsSourceIds.USC_s1202__b_4_B]),
      ClauseCitation("Clause_1202_b_4_ApplicableDollarLimit", [IrsSourceIds.USC_s1202__b_4, IrsSourceIds.USC_s1202__b_4_A, IrsSourceIds.USC_s1202__b_4_B, IrsSourceIds.USC_s1202__b_5]),
      ClauseCitation("Clause_1202_b_5_TaxYearValid", [IrsSourceIds.USC_s1202__b_5]),
      ClauseCitation("Clause_1202_c_1_IssuedAfterRRA1993", [IrsSourceIds.USC_s1202__c, IrsSourceIds.USC_s1202__c_1]),
      ClauseCitation("Clause_1202_c_1_B_OriginalIssueAcquisition", [IrsSourceIds.USC_s1202__c_1]),
      ClauseCitation("Clause_1202_c_2_ActiveBusinessAndCCorp", [IrsSourceIds.USC_s1202__c_2]),
      ClauseCitation("Clause_1202_c_3_A_NoRelatedRedemption", [IrsSourceIds.USC_s1202__c_3_A, IrsSourceIds.USC_s1202__c_3_C]),
      ClauseCitation("Clause_1202_c_3_B_NoSignificantRedemption", [IrsSourceIds.USC_s1202__c_3_B, IrsSourceIds.USC_s1202__c_3_C]),
      ClauseCitation("Clause_1202_d_1_GrossAssetsLimit", [IrsSourceIds.USC_s1202__d, IrsSourceIds.USC_s1202__d_1]),
      ClauseCitation("Clause_1202_d_1_A_GrossAssetsBeforeOk", [IrsSourceIds.USC_s1202__d_1, IrsSourceIds.USC_s1202__d_2, IrsSourceIds.USC_s1202__d_3]),
      ClauseCitation("Clause_1202_d_1_B_GrossAssetsAfterOk", [IrsSourceIds.USC_s1202__d_1, IrsSourceIds.USC_s1202__d_2, IrsSourceIds.USC_s1202__d_3]),
      ClauseCitation("Clause_1202_d_1_C_ReportingAgreement", [IrsSourceIds.USC_s1202__d_1])
    ]
  }

  function Coverage(): ModuleCoverage {
    ModuleCoverage(
      moduleName := "IRC_1202_QSBS",
      coveredSections := [IrsSourceIds.SEC_USC_s1202],
      clauseCitations := ClauseCitations(),
      outOfScope := [
        OutOfScopeBlock(IrsSourceIds.USC_s1202__b_4_dup2, "Post-2026 COLA inflation adjustment for the $75,000,000 gross-assets threshold (inapplicable to TY 2025)."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_1, "80%-by-value active business test mechanics; corporate-level determination supplied via Facts.activeBusinessMetOrSSBIC."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_2, "Start-up, R&D, and in-house research activities treated as active trade or business; corporate-level input upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_3, "Excluded trades or businesses (health, law, accounting, financial services, etc.); corporate-level determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_4, "Eligible domestic corporation exclusions (DISC, RIC, REIT, REMIC, cooperative); supplied via Facts.notDisqualifiedEntityType."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_5, "50%-subsidiary look-through rule for active business asset test; corporate-level asset determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_6, "Working capital and 2-year start-up cash asset treatment; corporate-level asset determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_7, "10% maximum real estate holdings cap for active business test; corporate-level asset determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__e_8, "Active computer software royalties treated as active business assets; corporate-level determination upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__f, "Stock acquired on conversion of other QSBS treated as QSBS with tacked holding period; reflected in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__g_1, "Pass-through entity QSBS gain attribution to non-corporate partners/shareholders; pass-through K-1 allocation upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__g_2, "Pass-through entity holding-period and continuous-ownership requirements; verified upstream on K-1 statement."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__g_3, "Pass-through gain cap limited to interest held on acquisition date; applied upstream in Facts.realizedGain."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__g_4, "Definition of pass-through entity (partnership, S corp, RIC, common trust fund); upstream entity classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h, "Tax-free and permitted transfers heading; reflected upstream in acquiredAtOriginalIssueOrPermittedTransfer."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_1, "Step-in-the-shoes acquisition and holding-period tacking for permitted transfers; reflected upstream in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_2, "List of permitted transfers (gift, death, partnership distribution); reflected upstream in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_3, "Section 1244(d)(2) rules for stock received in recapitalizations/splits; reflected upstream in Facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_4_A, "Section 351 incorporations and § 368 reorganizations exchanging QSBS for non-QSBS; corporate reorganization rule upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_4_B, "Built-in gain cap on § 351/§ 368 exchange into non-QSBS; corporate reorganization gain cap applied upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_4_C, "Successive § 351/§ 368 reorganization applications; corporate reorganization rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__h_4_D, "Section 351 control test immediately after transfer; corporate reorganization rule out of scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__i, "FMV basis substitution for property-for-QSBS contributions and subsequent contributions; reflected in aggregateOriginalAdjustedBasis."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__j_1, "Disallowance of § 1202 exclusion when taxpayer holds offsetting short position; derivative hedging screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__j_2, "Definition of offsetting short position (short sale, put option, substantially equivalent); screened upstream."),
        OutOfScopeBlock(IrsSourceIds.USC_s1202__k, "Regulatory authority to prevent avoidance through split-ups, shell corporations, or partnerships; rulemaking delegation.")
      ]
    )
  }
}
