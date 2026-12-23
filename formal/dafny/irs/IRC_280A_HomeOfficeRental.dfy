/*
 * Blind Pass-1 Dafny 4.11 Statute-Up Return Checker
 * Statute: IRC § 280A — Home Office & Vacation Rental Use Rules (TY 2025)
 *          (Cade/Canon Decision Predicates + Simplified Method safe harbor)
 *
 * Packet:  formal/dafny/packets/IRC_280A_HomeOfficeRental.md
 * Mode:    Exact unbounded integer arithmetic (`TaxCore.Dollars`), zero `real`,
 *          zero `assume`, zero `{:verify false}`, zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_280A_HomeOfficeRental {
  import opened TaxCore
  import IrsSourceIds

  // ---------------------------------------------------------------------------
  // Statutory & 2025 Instruction Constants (non-indexed; no 2025 COLA drift)
  // ---------------------------------------------------------------------------

  // `usc-26-2025::sec::s280a::d-1`: 14-day minimum threshold.
  const RESIDENCE_MIN_PERSONAL_DAYS: int := 14

  // `usc-26-2025::sec::s280a::d-1`: 10% of fair-rental days threshold.
  const RESIDENCE_FAIR_RENTAL_PCT: int := 10
  const PCT_DENOM: int := 100

  // `usc-26-2025::sec::s280a::g`: "actually rented for less than 15 days" (<= 14).
  const AUGUSTA_MAX_RENTAL_DAYS: int := 14
  const AUGUSTA_DISQUALIFY_DAYS: int := 15

  // `irs-1040sc-inst-2025::sec::line-30::b02` & `simplified-method-worksheet::b01`:
  // Rev. Proc. 2013-13 simplified method safe harbor constants.
  const SIMPLIFIED_MAX_SQFT: int := 300
  const SIMPLIFIED_RATE_PER_SQFT: Dollars := 5
  const SIMPLIFIED_MAX_DEDUCTION: Dollars := SIMPLIFIED_MAX_SQFT * SIMPLIFIED_RATE_PER_SQFT // $1,500

  // ---------------------------------------------------------------------------
  // Enumerations, Conflict Annotations & Policy
  // ---------------------------------------------------------------------------

  datatype AugustaDayBasis =
    | ActualRentalDays
    | FairRentalDaysOnly

  datatype HomeOfficeMethod =
    | SimplifiedMethod
    | ActualMethodForm8829

  datatype BusinessUseBasis =
    | PrincipalPlaceOrAdmin       // `usc-26-2025::sec::s280a::c-1` (A)
    | MeetingPatientsClients      // `usc-26-2025::sec::s280a::c-1` (B)
    | SeparateUnattachedStructure // `usc-26-2025::sec::s280a::c-1` (C)
    | NoneQualifying

  datatype RentalRegime =
    | NoRental
    | AugustaExcluded             // § 280A(g): residence AND rented < 15 days
    | ResidenceRentalCapped       // § 280A(d)(1) + (e) + (c)(5): residence AND rented >= 15 days
    | PersonalUseAllocated        // § 280A(e) for current-year exp; (c)(5) for prior carryover
    | PureRental                  // No personal use (or not individual/S corp); (c)(5) still applies to prior carryover

  /*
   * Narrow conflict: § 280A(g) uses "actually rented for less than 15 days",
   * whereas § 280A(d)(1)(B) and § 280A(e)(1) qualify rental days as
   * "at a fair rental". When below-market rental days are 0, both readings
   * agree identically (see `Lemma_AugustaDayRulesAgreeWhenAllFairRental`).
   */
  const ACTIVE_AUGUSTA_DAY_RULE: RuleChoice<AugustaDayBasis> := RuleChoice(
    id := "280A-G-RENTAL-DAYS",
    chosen := ActualRentalDays,
    rejected := FairRentalDaysOnly,
    chosenSource := IrsSourceIds.USC_s280a__g,
    rejectedSource := IrsSourceIds.USC_s280a__d_1,
    reason := "Literal s280a(g) excludes rental income only when the unit is 'actually rented for less than 15 days', omitting the 'at a fair rental' qualifier used in s280a(d)(1)(B) and s280a(e)(1). Counting all actually rented days follows the plain text of s280a(g) (and avoids expanding the exclusion when below-market days occur; note s280a(d)(2) personal-use rules are outside the packet)."
  )

  /*
   * Partial override: Rev. Proc. 2013-13 optional simplified method safe harbor
   * (2025 Schedule C line 30 instructions) vs baseline § 280A(c)(5) actual method.
   */
  const SIMPLIFIED_METHOD_OVERRIDE: RuleOverride := RuleOverride(
    id := "280A-C5-SIMPLIFIED-SAFE-HARBOR",
    baseSource := IrsSourceIds.USC_s280a__c_5,
    overrideSource := IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_3__b03,
    whenDesc := "Taxpayer elects the Rev. Proc. 2013-13 simplified method for a qualified business use of a single home (Schedule C, line 30; barred for rental use and additional homes).",
    reason := "Under baseline s280a(c)(5)(B)(i), allocable mortgage interest/taxes/casualty losses reduce the gross-income cap and s280a(c)(5)-cont carries forward disallowed excess deductions. Under the optional simplified method safe harbor, those items stay on Schedule A, the deduction is capped at Min(Min(officeSqFt, 300) * $5, Pos(tentativeBusinessProfit)), and excess limited by gross income creates $0 carryforward (while prior Form 8829 carryovers stay suspended)."
  )

  function ConflictRecords(): seq<RuleConflictRecord> {
    [
      RuleConflictRecord(
        id := ACTIVE_AUGUSTA_DAY_RULE.id,
        moduleName := "IRC_280A_HomeOfficeRental",
        kind := "choice",
        chosenLabel := "ActualRentalDays",
        rejectedLabel := "FairRentalDaysOnly",
        chosenSource := ACTIVE_AUGUSTA_DAY_RULE.chosenSource,
        rejectedSource := ACTIVE_AUGUSTA_DAY_RULE.rejectedSource,
        whenScope := "belowMarketRentalDays > 0 on a residence unit",
        reason := ACTIVE_AUGUSTA_DAY_RULE.reason
      ),
      RuleConflictRecord(
        id := SIMPLIFIED_METHOD_OVERRIDE.id,
        moduleName := "IRC_280A_HomeOfficeRental",
        kind := "partial_override",
        chosenLabel := "SimplifiedMethodSafeHarbor",
        rejectedLabel := "ActualMethodCarryforward",
        chosenSource := SIMPLIFIED_METHOD_OVERRIDE.overrideSource,
        rejectedSource := SIMPLIFIED_METHOD_OVERRIDE.baseSource,
        whenScope := SIMPLIFIED_METHOD_OVERRIDE.whenDesc,
        reason := SIMPLIFIED_METHOD_OVERRIDE.reason
      )
    ]
  }

  datatype Policy = Policy(
    augustaDayBasis: AugustaDayBasis
  )

  const DEFAULT_POLICY: Policy := Policy(
    augustaDayBasis := ACTIVE_AUGUSTA_DAY_RULE.chosen
  )

  // ---------------------------------------------------------------------------
  // Typed Input Facts & Completed Return Snapshot
  // ---------------------------------------------------------------------------

  datatype VacationRentalFacts = VacationRentalFacts(
    isIndividualOrSCorp: bool,          // `usc-26-2025::sec::s280a::a`, `::e`
    hasRentalActivity: bool,            // true if unit was offered/rented during the year
    fairRentalDays: int,                // days rented at fair rental (may include overlap days)
    belowMarketRentalDays: int,         // days actually rented below fair rental
    personalUseDays: int,               // days used for personal purposes (§ 280A(d)(2) upstream)
    personalAndRentalOverlapDays: int,  // days both in fairRentalDays and personalUseDays
    grossRentalIncome: Dollars,         // `usc-26-2025::sec::s280a::c-5-A`
    rentalOperatingAndDeprExp: Dollars, // expenses attributable to rental (excl. otherwise-allowable)
    otherwiseAllowableAlloc: Dollars,   // `usc-26-2025::sec::s280a::c-5-B`(i), `::e`(2)
    otherRentalActivityExp: Dollars,    // `usc-26-2025::sec::s280a::c-5-B`(ii)
    priorRentalCarryover: Dollars       // `usc-26-2025::sec::s280a::c-5-cont`
  )

  datatype HomeOfficeFacts = HomeOfficeFacts(
    hasHomeOfficeClaim: bool,           // true if claiming a business use of home deduction
    isIndividualOrSCorp: bool,          // `usc-26-2025::sec::s280a::a`
    isRentalUseNotBusiness: bool,       // `irs-1040sc-inst-2025::sec::line-30::b02`
    exclusiveAndRegularUse: bool,       // `usc-26-2025::sec::s280a::c-1`
    useBasis: BusinessUseBasis,         // `usc-26-2025::sec::s280a::c-1`(A)/(B)/(C)
    isEmployee: bool,                   // `usc-26-2025::sec::s280a::c-1`
    convenienceOfEmployer: bool,        // `usc-26-2025::sec::s280a::c-1`
    officeMethod: HomeOfficeMethod,           // taxpayer annual election (irrevocable for the year)
    isAdditionalHomeForBusiness: bool,  // `irs-1040sc-inst-2025::sec::line-30::b01`
    officeSqFt: int,                    // actual or part-year avg monthly sq ft
    tentativeBusinessProfit: Dollars,   // Form 8829 line 8 gross income cap base (may be negative = business loss)
    otherwiseAllowableHomeOffice: Dollars, // Form 8829 line 14: § 280A(c)(5)(B)(i) business % of deductible mortgage interest, real estate taxes & casualty losses (0 if standard deduction)
    actualOfficeExpenses: Dollars,      // Form 8829 operating + depr + excess casualty (lines 16-24, 29-30; excl. line 14 & carryover)
    priorHomeOfficeCarryover: Dollars   // prior-year Form 8829 unallowed expenses (lines 25 & 31)
  )

  datatype Facts = Facts(
    rental: VacationRentalFacts,
    homeOffice: HomeOfficeFacts
  )

  predicate ValidRentalFacts(r: VacationRentalFacts) {
    r.fairRentalDays >= 0
    && r.belowMarketRentalDays >= 0
    && r.personalUseDays >= 0
    && 0 <= r.personalAndRentalOverlapDays <= r.fairRentalDays
    && r.grossRentalIncome >= 0
    && r.rentalOperatingAndDeprExp >= 0
    && r.otherwiseAllowableAlloc >= 0
    && r.otherRentalActivityExp >= 0
    && r.priorRentalCarryover >= 0
  }

  predicate ValidHomeOfficeFacts(h: HomeOfficeFacts) {
    h.officeSqFt >= 0
    && h.otherwiseAllowableHomeOffice >= 0
    && h.actualOfficeExpenses >= 0
    && h.priorHomeOfficeCarryover >= 0
  }

  predicate ValidFacts(f: Facts) {
    ValidRentalFacts(f.rental) && ValidHomeOfficeFacts(f.homeOffice)
  }

  datatype ReturnSnapshot = ReturnSnapshot(
    usedAsResidence: bool,
    augustaRuleApplied: bool,
    rentalRegime: RentalRegime,
    taxableRentalIncome: Dollars,
    excludedRentalIncome: Dollars,
    allowedRentalDeductions: Dollars,
    endingRentalCarryover: Dollars,
    homeOfficeQualified: bool,
    homeOfficeDeduction: Dollars,
    endingHomeOfficeCarryover: Dollars
  )

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions: § 280A(d)(1), (e), (g), (c)(5) (Rental)
  // ---------------------------------------------------------------------------

  /*
   * `usc-26-2025::sec::s280a::d-1`:
   * "For purposes of subparagraph (B), a unit shall not be treated as rented
   * at a fair rental for any day for which it is used for personal purposes."
   */
  function Clause_280A_d_1_EffectiveFairRentalDays(r: VacationRentalFacts): int
    requires ValidRentalFacts(r)
  {
    r.fairRentalDays - r.personalAndRentalOverlapDays
  }

  /*
   * `usc-26-2025::sec::s280a::d-1` (A) & (B):
   * Greater of 14 days or 10% (floor integer days) of fair-rental days.
   */
  function Clause_280A_d_1_ResidenceThresholdDays(r: VacationRentalFacts): int
    requires ValidRentalFacts(r)
  {
    var effFair := Clause_280A_d_1_EffectiveFairRentalDays(r);
    Max(RESIDENCE_MIN_PERSONAL_DAYS, FloorDiv(effFair * RESIDENCE_FAIR_RENTAL_PCT, PCT_DENOM))
  }

  /*
   * `usc-26-2025::sec::s280a::d-1`:
   * Decision predicate — dwelling unit is "used as a residence" iff personal
   * use days strictly exceed Max(14, FloorDiv(fairRentalDays * 10, 100)).
   */
  predicate Clause_280A_d_1_IsUsedAsResidence(r: VacationRentalFacts)
    requires ValidRentalFacts(r)
  {
    r.personalUseDays > Clause_280A_d_1_ResidenceThresholdDays(r)
  }

  /*
   * `usc-26-2025::sec::s280a::g` / `ACTIVE_AUGUSTA_DAY_RULE`:
   * Count of rental days tested against "< 15 days" under the active policy.
   */
  function Clause_280A_g_RentalDaysForTest(r: VacationRentalFacts, p: Policy): int
    requires ValidRentalFacts(r)
  {
    match p.augustaDayBasis
      case ActualRentalDays => r.fairRentalDays + r.belowMarketRentalDays
      case FairRentalDaysOnly => Clause_280A_d_1_EffectiveFairRentalDays(r)
  }

  /*
   * `usc-26-2025::sec::s280a::g`:
   * 14-day "Augusta Rule" decision predicate.
   * Note: For integers, `days < 15` is identically `days <= 14`.
   */
  predicate Clause_280A_g_AugustaApplies(r: VacationRentalFacts, p: Policy)
    requires ValidRentalFacts(r)
  {
    r.hasRentalActivity
    && r.isIndividualOrSCorp
    && Clause_280A_d_1_IsUsedAsResidence(r)
    && Clause_280A_g_RentalDaysForTest(r, p) < AUGUSTA_DISQUALIFY_DAYS
  }

  /*
   * `usc-26-2025::sec::s280a::e` (1):
   * Total days during the taxable year that the unit is used.
   */
  function Clause_280A_e_TotalDaysUsed(r: VacationRentalFacts): int
    requires ValidRentalFacts(r)
  {
    Clause_280A_d_1_EffectiveFairRentalDays(r) + r.belowMarketRentalDays + r.personalUseDays
  }

  /*
   * `usc-26-2025::sec::s280a::e` (1) & (2):
   * Prorates rental-attributable expenses (operating + depreciation) by
   * fairRentalDays / totalDaysUsed whenever personalUseDays > 0 for an
   * individual or S corp. Does NOT apply to otherwise-allowable deductions (e)(2).
   */
  function Clause_280A_e_AllocatedRentalExp(r: VacationRentalFacts): Dollars
    requires ValidRentalFacts(r)
  {
    if !r.hasRentalActivity then
      0
    else if !r.isIndividualOrSCorp || r.personalUseDays == 0 then
      r.rentalOperatingAndDeprExp
    else
      var totalDays := Clause_280A_e_TotalDaysUsed(r);
      var effFair := Clause_280A_d_1_EffectiveFairRentalDays(r);
      if totalDays == 0 then 0
      else RoundRatio(r.rentalOperatingAndDeprExp * effFair, totalDays)
  }

  /*
   * `usc-26-2025::sec::s280a::c-5-A` & `::c-5-B`:
   * Gross income derived from rental use minus (B)(i) otherwise-allowable
   * allocable deductions and (B)(ii) other rental-activity deductions, floored at 0.
   */
  function Clause_280A_c_5_RentalGrossIncomeCap(r: VacationRentalFacts): Dollars
    requires ValidRentalFacts(r)
  {
    Pos(r.grossRentalIncome - r.otherwiseAllowableAlloc - r.otherRentalActivityExp)
  }

  function Clause_RentalRegime(r: VacationRentalFacts, p: Policy): RentalRegime
    requires ValidRentalFacts(r)
  {
    if !r.hasRentalActivity then
      NoRental
    else if Clause_280A_g_AugustaApplies(r, p) then
      AugustaExcluded
    else if r.isIndividualOrSCorp && Clause_280A_d_1_IsUsedAsResidence(r) then
      ResidenceRentalCapped
    else if r.isIndividualOrSCorp && r.personalUseDays > 0 then
      PersonalUseAllocated
    else
      PureRental
  }

  // `usc-26-2025::sec::s280a::g`(2): 100% excluded when Augusta rule applies.
  function Clause_ExcludedRentalIncome(r: VacationRentalFacts, p: Policy): Dollars
    requires ValidRentalFacts(r)
  {
    if r.hasRentalActivity && Clause_280A_g_AugustaApplies(r, p) then r.grossRentalIncome else 0
  }

  // `usc-26-2025::sec::s280a::g`(2): $0 taxable rental income when Augusta rule applies.
  function Clause_TaxableRentalIncome(r: VacationRentalFacts, p: Policy): Dollars
    requires ValidRentalFacts(r)
  {
    if !r.hasRentalActivity || Clause_280A_g_AugustaApplies(r, p) then 0 else r.grossRentalIncome
  }

  /*
   * `usc-26-2025::sec::s280a::g`(1), `::e`, `::c-5`, `::c-5-cont`:
   * Allowed current-year deductions for rental activity and ending carryover.
   * Note: under `s280a::c-5-cont`, prior-year carryovers remain subject to the
   * § 280A(c)(5) gross-income limit even when the unit is NOT used as a residence
   * in the current year.
   */
  function Clause_AllowedRentalOperatingAndCarry(r: VacationRentalFacts, p: Policy): Dollars
    requires ValidRentalFacts(r)
  {
    var regime := Clause_RentalRegime(r, p);
    var grossCap := Clause_280A_c_5_RentalGrossIncomeCap(r);
    match regime
      case NoRental => 0
      case AugustaExcluded => 0
      case ResidenceRentalCapped =>
        var eCap := Clause_280A_e_AllocatedRentalExp(r);
        Min(eCap + r.priorRentalCarryover, grossCap)
      case PersonalUseAllocated =>
        var eCap := Clause_280A_e_AllocatedRentalExp(r);
        var remCap := Pos(grossCap - eCap);
        eCap + Min(r.priorRentalCarryover, remCap)
      case PureRental =>
        var remCap := Pos(grossCap - r.rentalOperatingAndDeprExp);
        r.rentalOperatingAndDeprExp + Min(r.priorRentalCarryover, remCap)
  }

  function Clause_AllowedRentalDeductions(r: VacationRentalFacts, p: Policy): Dollars
    requires ValidRentalFacts(r)
  {
    var regime := Clause_RentalRegime(r, p);
    match regime
      case NoRental => 0
      case AugustaExcluded => 0
      case _ =>
        r.otherwiseAllowableAlloc
        + r.otherRentalActivityExp
        + Clause_AllowedRentalOperatingAndCarry(r, p)
  }

  function Clause_EndingRentalCarryover(r: VacationRentalFacts, p: Policy): Dollars
    requires ValidRentalFacts(r)
  {
    var regime := Clause_RentalRegime(r, p);
    var grossCap := Clause_280A_c_5_RentalGrossIncomeCap(r);
    match regime
      case NoRental => r.priorRentalCarryover
      case AugustaExcluded => r.priorRentalCarryover
      case ResidenceRentalCapped =>
        var eCap := Clause_280A_e_AllocatedRentalExp(r);
        (eCap + r.priorRentalCarryover) - Min(eCap + r.priorRentalCarryover, grossCap)
      case PersonalUseAllocated =>
        var eCap := Clause_280A_e_AllocatedRentalExp(r);
        var remCap := Pos(grossCap - eCap);
        r.priorRentalCarryover - Min(r.priorRentalCarryover, remCap)
      case PureRental =>
        var remCap := Pos(grossCap - r.rentalOperatingAndDeprExp);
        r.priorRentalCarryover - Min(r.priorRentalCarryover, remCap)
  }

  // ---------------------------------------------------------------------------
  // Clause-Atomic Statutory Functions: § 280A(c)(1), (c)(5) & Simplified Method
  // ---------------------------------------------------------------------------

  /*
   * `usc-26-2025::sec::s280a::c-1` & `irs-1040sc-inst-2025::sec::line-30::b02`:
   * Decision predicate — business use of home qualification (regular + exclusive,
   * statutory basis (A)/(B)/(C), convenience of employer if employee, non-rental).
   */
  predicate Clause_280A_c_1_HomeOfficeQualifies(h: HomeOfficeFacts) {
    h.hasHomeOfficeClaim
    && h.isIndividualOrSCorp
    && !h.isRentalUseNotBusiness
    && h.exclusiveAndRegularUse
    && h.useBasis != NoneQualifying
    && (!h.isEmployee || h.convenienceOfEmployer)
  }

  /*
   * `irs-1040sc-inst-2025::sec::line-30::b01`, `::b02`:
   * Simplified method election requires qualified business use and cannot be
   * elected for an additional home used in the same business.
   */
  predicate Clause_Simplified_Eligible(h: HomeOfficeFacts) {
    Clause_280A_c_1_HomeOfficeQualifies(h)
    && h.officeMethod == SimplifiedMethod
    && !h.isAdditionalHomeForBusiness
    && |SIMPLIFIED_METHOD_OVERRIDE.id| > 0
  }

  /*
   * `irs-1040sc-inst-2025::sec::line-2-2::b01` & `simplified-method-worksheet::b01`:
   * Allowable square footage capped at 300 sq ft.
   */
  function Clause_Simplified_AllowableSqFt(h: HomeOfficeFacts): int
    requires ValidHomeOfficeFacts(h)
  {
    Min(h.officeSqFt, SIMPLIFIED_MAX_SQFT)
  }

  /*
   * `irs-1040sc-inst-2025::sec::line-30::b02` & `simplified-method-worksheet::b01`:
   * Tentative simplified deduction = Min(officeSqFt, 300) * $5 (max $1,500).
   */
  function Clause_Simplified_TentativeAmount(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    Clause_Simplified_AllowableSqFt(h) * SIMPLIFIED_RATE_PER_SQFT
  }

  /*
   * `irs-1040sc-inst-2025::sec::simplified-method-worksheet::b02` (Line 5):
   * Simplified deduction = Min(Min(officeSqFt, 300) * $5, Pos(tentativeBusinessProfit)).
   */
  function Clause_Simplified_Deduction(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    if !Clause_Simplified_Eligible(h) then 0
    else Min(Clause_Simplified_TentativeAmount(h), Pos(h.tentativeBusinessProfit))
  }

  /*
   * `irs-1040sc-inst-2025::sec::line-2-3::b03` & `line-6-2::b01`:
   * Simplified method generates $0 new carryforward and keeps prior Form 8829
   * carryover untouched for the next year actual expenses are used.
   */
  function Clause_Simplified_EndingCarryover(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    h.priorHomeOfficeCarryover
  }

  /*
   * `usc-26-2025::sec::s280a::c-5-A`, `::c-5-B` & Form 8829 Line 14–15:
   * Deductible mortgage interest, real estate taxes, and casualty losses
   * allocable to business use of the home (Line 14) are allowed under
   * § 280A(c)(5)(B)(i) before operating expenses and depreciation, reducing
   * the Form 8829 Line 15 gross-income cap to Pos(Line 8 - Line 14).
   * Operating expenses, depreciation, and prior carryovers are capped at
   * Line 15, with any disallowed excess carried forward per § 280A(c)(5)-cont.
   */
  function Clause_280A_c_5_HomeOfficeGrossIncomeCap(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    Pos(h.tentativeBusinessProfit - h.otherwiseAllowableHomeOffice)
  }

  function Clause_Actual_TotalCandidate(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    h.actualOfficeExpenses + h.priorHomeOfficeCarryover
  }

  function Clause_Actual_AllowedOperatingAndDepr(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    if !Clause_280A_c_1_HomeOfficeQualifies(h) then 0
    else Min(Clause_Actual_TotalCandidate(h), Clause_280A_c_5_HomeOfficeGrossIncomeCap(h))
  }

  function Clause_Actual_Deduction(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    if !Clause_280A_c_1_HomeOfficeQualifies(h) then 0
    else h.otherwiseAllowableHomeOffice + Clause_Actual_AllowedOperatingAndDepr(h)
  }

  function Clause_Actual_EndingCarryover(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    if !Clause_280A_c_1_HomeOfficeQualifies(h) then
      h.priorHomeOfficeCarryover
    else
      Clause_Actual_TotalCandidate(h) - Clause_Actual_AllowedOperatingAndDepr(h)
  }

  // Unified home office deduction and carryover dispatch by elected method.
  function Clause_HomeOfficeDeduction(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    match h.officeMethod
      case SimplifiedMethod => Clause_Simplified_Deduction(h)
      case ActualMethodForm8829 => Clause_Actual_Deduction(h)
  }

  function Clause_EndingHomeOfficeCarryover(h: HomeOfficeFacts): Dollars
    requires ValidHomeOfficeFacts(h)
  {
    match h.officeMethod
      case SimplifiedMethod => Clause_Simplified_EndingCarryover(h)
      case ActualMethodForm8829 => Clause_Actual_EndingCarryover(h)
  }

  // ---------------------------------------------------------------------------
  // Declarative Return Obligation Predicate
  // ---------------------------------------------------------------------------

  predicate ReturnObeys_IRC_280A_WithPolicy(f: Facts, p: Policy, ret: ReturnSnapshot)
    requires ValidFacts(f)
  {
    ret.usedAsResidence == Clause_280A_d_1_IsUsedAsResidence(f.rental)
    && ret.augustaRuleApplied == Clause_280A_g_AugustaApplies(f.rental, p)
    && ret.rentalRegime == Clause_RentalRegime(f.rental, p)
    && ret.taxableRentalIncome == Clause_TaxableRentalIncome(f.rental, p)
    && ret.excludedRentalIncome == Clause_ExcludedRentalIncome(f.rental, p)
    && ret.allowedRentalDeductions == Clause_AllowedRentalDeductions(f.rental, p)
    && ret.endingRentalCarryover == Clause_EndingRentalCarryover(f.rental, p)
    && ret.homeOfficeQualified == Clause_280A_c_1_HomeOfficeQualifies(f.homeOffice)
    && ret.homeOfficeDeduction == Clause_HomeOfficeDeduction(f.homeOffice)
    && ret.endingHomeOfficeCarryover == Clause_EndingHomeOfficeCarryover(f.homeOffice)
  }

  predicate ReturnObeys_IRC_280A(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
  {
    ReturnObeys_IRC_280A_WithPolicy(f, DEFAULT_POLICY, ret)
  }

  // ---------------------------------------------------------------------------
  // Runtime Checker with Proven Soundness (& Completeness)
  // ---------------------------------------------------------------------------

  function CheckBool(clause: string, reason: string, expected: bool, actual: bool): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC § 280A", clause, reason, if expected then 1 else 0, if actual then 1 else 0)]
  }

  function CheckDollars(clause: string, reason: string, expected: Dollars, actual: Dollars): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation("IRC § 280A", clause, reason, expected, actual)]
  }

  function RentalRegimeCode(reg: RentalRegime): int {
    match reg
      case NoRental => 0
      case AugustaExcluded => 1
      case ResidenceRentalCapped => 2
      case PersonalUseAllocated => 3
      case PureRental => 4
  }

  function Check_IRC_280A_WithPolicy(f: Facts, p: Policy, ret: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_280A_WithPolicy(f, p, ret)| == 0 <==> ReturnObeys_IRC_280A_WithPolicy(f, p, ret)
  {
    var expRes := Clause_280A_d_1_IsUsedAsResidence(f.rental);
    var expAug := Clause_280A_g_AugustaApplies(f.rental, p);
    var expRegime := Clause_RentalRegime(f.rental, p);
    var expTaxRent := Clause_TaxableRentalIncome(f.rental, p);
    var expExclRent := Clause_ExcludedRentalIncome(f.rental, p);
    var expAllowRent := Clause_AllowedRentalDeductions(f.rental, p);
    var expEndRentCo := Clause_EndingRentalCarryover(f.rental, p);
    var expHoQual := Clause_280A_c_1_HomeOfficeQualifies(f.homeOffice);
    var expHoDed := Clause_HomeOfficeDeduction(f.homeOffice);
    var expEndHoCo := Clause_EndingHomeOfficeCarryover(f.homeOffice);

    CheckBool(
      IrsSourceIds.USC_s280a__d_1,
      "usedAsResidence mismatch vs personalUseDays > Max(14, FloorDiv(fairRentalDays * 10, 100))",
      expRes,
      ret.usedAsResidence
    )
    + CheckBool(
      IrsSourceIds.USC_s280a__g,
      "augustaRuleApplied mismatch vs residence unit rented < 15 days",
      expAug,
      ret.augustaRuleApplied
    )
    + (if expRegime == ret.rentalRegime then []
       else [ClauseViolation(
         "IRC § 280A",
         IrsSourceIds.USC_s280a__g,
         "rentalRegime classification mismatch",
         RentalRegimeCode(expRegime),
         RentalRegimeCode(ret.rentalRegime)
       )])
    + CheckDollars(
      IrsSourceIds.USC_s280a__g,
      "taxableRentalIncome mismatch (Augusta rule excludes 100%)",
      expTaxRent,
      ret.taxableRentalIncome
    )
    + CheckDollars(
      IrsSourceIds.USC_s280a__g,
      "excludedRentalIncome mismatch",
      expExclRent,
      ret.excludedRentalIncome
    )
    + CheckDollars(
      IrsSourceIds.USC_s280a__c_5,
      "allowedRentalDeductions mismatch",
      expAllowRent,
      ret.allowedRentalDeductions
    )
    + CheckDollars(
      IrsSourceIds.USC_s280a__c_5_cont,
      "endingRentalCarryover mismatch",
      expEndRentCo,
      ret.endingRentalCarryover
    )
    + CheckBool(
      IrsSourceIds.USC_s280a__c_1,
      "homeOfficeQualified mismatch vs § 280A(c)(1) tests",
      expHoQual,
      ret.homeOfficeQualified
    )
    + CheckDollars(
      IrsSourceIds.USC_s280a__c_5,
      "homeOfficeDeduction mismatch",
      expHoDed,
      ret.homeOfficeDeduction
    )
    + CheckDollars(
      IrsSourceIds.USC_s280a__c_5_cont,
      "endingHomeOfficeCarryover mismatch",
      expEndHoCo,
      ret.endingHomeOfficeCarryover
    )
  }

  function Check_IRC_280A(f: Facts, ret: ReturnSnapshot): seq<ClauseViolation>
    requires ValidFacts(f)
    ensures |Check_IRC_280A(f, ret)| == 0 <==> ReturnObeys_IRC_280A(f, ret)
  {
    Check_IRC_280A_WithPolicy(f, DEFAULT_POLICY, ret)
  }

  // ---------------------------------------------------------------------------
  // Machine-Checked Z3 Theorems
  // ---------------------------------------------------------------------------

  /*
   * Theorem 1 (Augusta Rule): Whenever a residence dwelling unit is actually
   * rented for <= 14 days (< 15), taxable rental income is $0, 100% of gross
   * rental income is excluded, and rental deductions are $0.
   */
  lemma Lemma_AugustaRuleZeroTaxableAndDeductions(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    requires f.rental.hasRentalActivity && f.rental.isIndividualOrSCorp
    requires Clause_280A_d_1_IsUsedAsResidence(f.rental)
    requires f.rental.fairRentalDays + f.rental.belowMarketRentalDays <= AUGUSTA_MAX_RENTAL_DAYS
    ensures ret.augustaRuleApplied
    ensures ret.rentalRegime == AugustaExcluded
    ensures ret.taxableRentalIncome == 0
    ensures ret.excludedRentalIncome == f.rental.grossRentalIncome
    ensures ret.allowedRentalDeductions == 0
  {}

  /*
   * Theorem 2 (Exact 10% Threshold): Integer floor division in § 280A(d)(1)(B)
   * matches the exact rational inequality `10 * personalUseDays > fairRentalDays`
   * with zero rounding drift across all non-negative integer day counts.
   */
  lemma Lemma_ResidenceThresholdExactTenPercent(r: VacationRentalFacts)
    requires ValidRentalFacts(r)
    ensures Clause_280A_d_1_IsUsedAsResidence(r)
      <==> (r.personalUseDays > RESIDENCE_MIN_PERSONAL_DAYS
            && 10 * r.personalUseDays > Clause_280A_d_1_EffectiveFairRentalDays(r))
  {
    var effFair := Clause_280A_d_1_EffectiveFairRentalDays(r);
    var q := FloorDiv(effFair * 10, 100);
    assert q == (effFair * 10) / 100;
    assert q * 100 + (effFair * 10) % 100 == effFair * 10;
    assert 0 <= (effFair * 10) % 100 < 100;
    // q < p  <==>  10 * p > effFair
    assert r.personalUseDays > q <==> 10 * r.personalUseDays > effFair;
  }

  /*
   * Theorem 3 (Simplified Method $1,500 Cap): Regardless of office square footage
   * or tentative business profit, the simplified home office deduction is always
   * bounded in [0, $1,500].
   */
  lemma Lemma_SimplifiedHomeOfficeMax1500(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    requires f.homeOffice.officeMethod == SimplifiedMethod
    ensures 0 <= ret.homeOfficeDeduction <= SIMPLIFIED_MAX_DEDUCTION
  {}

  /*
   * Theorem 4 (Simplified Method Zero Carryforward): Electing the simplified
   * method generates $0 new carryforward and preserves prior Form 8829 carryover
   * intact for the next actual-expense year.
   */
  lemma Lemma_SimplifiedZeroNewCarryforward(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    requires f.homeOffice.officeMethod == SimplifiedMethod
    ensures ret.endingHomeOfficeCarryover == f.homeOffice.priorHomeOfficeCarryover
  {}

  /*
   * Theorem 5 (No Business Loss Creation Beyond § 280A(c)(5)(B)(i) Line 14):
   * Under SimplifiedMethod, the deduction never exceeds Pos(tentativeBusinessProfit).
   * Under ActualMethodForm8829, operating/depreciation/carryover expenses never exceed
   * Line 15 = Pos(tentativeBusinessProfit - otherwiseAllowableHomeOffice), and total
   * deduction never exceeds Max(otherwiseAllowableHomeOffice, Pos(tentativeBusinessProfit)).
   * When otherwiseAllowableHomeOffice == 0, neither method can create a business loss.
   */
  lemma Lemma_HomeOfficeCannotCreateBusinessLoss(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    ensures ret.homeOfficeDeduction >= 0
    ensures f.homeOffice.officeMethod == SimplifiedMethod ==>
      (ret.homeOfficeDeduction <= Pos(f.homeOffice.tentativeBusinessProfit)
       && (f.homeOffice.tentativeBusinessProfit >= 0
           ==> f.homeOffice.tentativeBusinessProfit - ret.homeOfficeDeduction >= 0)
       && (f.homeOffice.tentativeBusinessProfit <= 0 ==> ret.homeOfficeDeduction == 0))
    ensures f.homeOffice.officeMethod == ActualMethodForm8829 ==>
      (Clause_Actual_AllowedOperatingAndDepr(f.homeOffice)
         <= Clause_280A_c_5_HomeOfficeGrossIncomeCap(f.homeOffice)
       && ret.homeOfficeDeduction
            <= Max(f.homeOffice.otherwiseAllowableHomeOffice, Pos(f.homeOffice.tentativeBusinessProfit)))
    ensures f.homeOffice.otherwiseAllowableHomeOffice == 0 ==>
      (ret.homeOfficeDeduction <= Pos(f.homeOffice.tentativeBusinessProfit)
       && (f.homeOffice.tentativeBusinessProfit >= 0
           ==> f.homeOffice.tentativeBusinessProfit - ret.homeOfficeDeduction >= 0)
       && (f.homeOffice.tentativeBusinessProfit <= 0 ==> ret.homeOfficeDeduction == 0))
  {}

  /*
   * Theorem 6 (Actual Method Carryover Conservation): Under Form 8829 for a
   * qualified business use, deduction + ending carryover equals Line 14
   * otherwise-allowable + actual operating/depr expenses + prior carryover.
   */
  lemma Lemma_HomeOfficeCarryoverConservation(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    requires f.homeOffice.officeMethod == ActualMethodForm8829
    requires Clause_280A_c_1_HomeOfficeQualifies(f.homeOffice)
    ensures ret.homeOfficeDeduction + ret.endingHomeOfficeCarryover
      == f.homeOffice.otherwiseAllowableHomeOffice
         + f.homeOffice.actualOfficeExpenses
         + f.homeOffice.priorHomeOfficeCarryover
  {}

  /*
   * Theorem 6b (Form 8829 Line 14 Ordering under § 280A(c)(5)(B)(i)):
   * Deductible mortgage interest and real estate taxes (Line 14) are allowed in
   * full even when tentative business profit <= Line 14, reducing Line 15 to $0
   * and carrying forward 100% of operating/depreciation expenses.
   */
  lemma Lemma_Form8829Line14Ordering(h: HomeOfficeFacts)
    requires ValidHomeOfficeFacts(h)
    requires h.officeMethod == ActualMethodForm8829
    requires Clause_280A_c_1_HomeOfficeQualifies(h)
    requires h.tentativeBusinessProfit <= h.otherwiseAllowableHomeOffice
    ensures Clause_280A_c_5_HomeOfficeGrossIncomeCap(h) == 0
    ensures Clause_Actual_Deduction(h) == h.otherwiseAllowableHomeOffice
    ensures Clause_Actual_EndingCarryover(h) == h.actualOfficeExpenses + h.priorHomeOfficeCarryover
  {}

  /*
   * Theorem 7 (Uniqueness / No Loophole): Any two return snapshots obeying
   * IRC § 280A for the same facts are field-for-field identical.
   */
  lemma Lemma_ReturnUniqueness(f: Facts, ret1: ReturnSnapshot, ret2: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret1)
    requires ReturnObeys_IRC_280A(f, ret2)
    ensures ret1 == ret2
  {}

  /*
   * Theorem 8 (Non-Negativity & Statutory Bounds for Rental Outputs):
   * Rental taxable income, excluded income, allowed deductions, and ending
   * carryover are all non-negative, and taxable + excluded == gross when active.
   */
  lemma Lemma_RentalBoundsAndIncomeConservation(f: Facts, ret: ReturnSnapshot)
    requires ValidFacts(f)
    requires ReturnObeys_IRC_280A(f, ret)
    ensures ret.taxableRentalIncome >= 0
    ensures ret.excludedRentalIncome >= 0
    ensures ret.allowedRentalDeductions >= 0
    ensures ret.endingRentalCarryover >= 0
    ensures f.rental.hasRentalActivity
      ==> ret.taxableRentalIncome + ret.excludedRentalIncome == f.rental.grossRentalIncome
  {
    var r := f.rental;
    if r.hasRentalActivity && r.isIndividualOrSCorp && r.personalUseDays > 0 {
      var totalDays := Clause_280A_e_TotalDaysUsed(r);
      var effFair := Clause_280A_d_1_EffectiveFairRentalDays(r);
      if totalDays > 0 {
        RoundRatioNonNeg(r.rentalOperatingAndDeprExp * effFair, totalDays);
      }
    }
  }

  /*
   * Theorem 9 (Conflict-Zone Boundary): When there are no below-market rental
   * days and no overlap days, both readings of § 280A(g) day counting agree.
   */
  lemma Lemma_AugustaDayRulesAgreeWhenAllFairRental(r: VacationRentalFacts)
    requires ValidRentalFacts(r)
    requires r.belowMarketRentalDays == 0
    requires r.personalAndRentalOverlapDays == 0
    ensures Clause_280A_g_AugustaApplies(r, Policy(ActualRentalDays))
      == Clause_280A_g_AugustaApplies(r, Policy(FairRentalDaysOnly))
  {}

  /*
   * Theorem 10 (Conflict Divergence Witness): Explicit input where
   * `ActualRentalDays` (15 total days) and `FairRentalDaysOnly` (10 fair days)
   * disagree on whether § 280A(g) applies.
   */
  lemma Lemma_AugustaDayRulesDivergeWitness()
    ensures exists r: VacationRentalFacts ::
      ValidRentalFacts(r)
      && Clause_280A_g_AugustaApplies(r, Policy(ActualRentalDays))
         != Clause_280A_g_AugustaApplies(r, Policy(FairRentalDaysOnly))
  {
    var w := VacationRentalFacts(
      isIndividualOrSCorp := true,
      hasRentalActivity := true,
      fairRentalDays := 10,
      belowMarketRentalDays := 5,
      personalUseDays := 20,
      personalAndRentalOverlapDays := 0,
      grossRentalIncome := 5000,
      rentalOperatingAndDeprExp := 2000,
      otherwiseAllowableAlloc := 0,
      otherRentalActivityExp := 0,
      priorRentalCarryover := 0
    );
    assert ValidRentalFacts(w);
    assert Clause_280A_d_1_IsUsedAsResidence(w);
    assert !Clause_280A_g_AugustaApplies(w, Policy(ActualRentalDays));
    assert Clause_280A_g_AugustaApplies(w, Policy(FairRentalDaysOnly));
  }

  // ---------------------------------------------------------------------------
  // Statutory Subdivision Coverage & Citation Traceability
  // ---------------------------------------------------------------------------

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_280A_d_1_EffectiveFairRentalDays", [IrsSourceIds.USC_s280a__d_1]),
      ClauseCitation("Clause_280A_d_1_ResidenceThresholdDays", [IrsSourceIds.USC_s280a__d_1]),
      ClauseCitation("Clause_280A_d_1_IsUsedAsResidence", [IrsSourceIds.USC_s280a__d_1]),
      ClauseCitation("Clause_280A_g_RentalDaysForTest", [IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_280A_g_AugustaApplies", [IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_280A_e_TotalDaysUsed", [IrsSourceIds.USC_s280a__e]),
      ClauseCitation("Clause_280A_e_AllocatedRentalExp", [IrsSourceIds.USC_s280a__e]),
      ClauseCitation("Clause_280A_c_5_RentalGrossIncomeCap", [IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__c_5_A, IrsSourceIds.USC_s280a__c_5_B]),
      ClauseCitation("Clause_RentalRegime", [IrsSourceIds.USC_s280a__a, IrsSourceIds.USC_s280a__c_3, IrsSourceIds.USC_s280a__d_1, IrsSourceIds.USC_s280a__e, IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_ExcludedRentalIncome", [IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_TaxableRentalIncome", [IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_AllowedRentalOperatingAndCarry", [IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__c_5_cont, IrsSourceIds.USC_s280a__e, IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_AllowedRentalDeductions", [IrsSourceIds.USC_s280a__b, IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__e, IrsSourceIds.USC_s280a__g]),
      ClauseCitation("Clause_EndingRentalCarryover", [IrsSourceIds.USC_s280a__c_5_cont]),
      ClauseCitation("Clause_280A_c_1_HomeOfficeQualifies", [IrsSourceIds.USC_s280a__a, IrsSourceIds.USC_s280a__c_1]),
      ClauseCitation("Clause_Simplified_Eligible", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_30__b01, IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_30__b02]),
      ClauseCitation("Clause_Simplified_AllowableSqFt", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_2__b01]),
      ClauseCitation("Clause_Simplified_TentativeAmount", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_30__b02]),
      ClauseCitation("Clause_Simplified_Deduction", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__simplified_method_worksheet__b02]),
      ClauseCitation("Clause_Simplified_EndingCarryover", [IrsSourceIds.CORPUS_irs_1040sc_inst_2025__line_2_3__b03]),
      ClauseCitation("Clause_280A_c_5_HomeOfficeGrossIncomeCap", [IrsSourceIds.USC_s280a__b, IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__c_5_A, IrsSourceIds.USC_s280a__c_5_B]),
      ClauseCitation("Clause_Actual_TotalCandidate", [IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__c_5_cont]),
      ClauseCitation("Clause_Actual_AllowedOperatingAndDepr", [IrsSourceIds.USC_s280a__c_5]),
      ClauseCitation("Clause_Actual_Deduction", [IrsSourceIds.USC_s280a__b, IrsSourceIds.USC_s280a__c_5, IrsSourceIds.USC_s280a__c_5_B]),
      ClauseCitation("Clause_Actual_EndingCarryover", [IrsSourceIds.USC_s280a__c_5_cont]),
      ClauseCitation("Clause_HomeOfficeDeduction", [IrsSourceIds.USC_s280a__c_5]),
      ClauseCitation("Clause_EndingHomeOfficeCarryover", [IrsSourceIds.USC_s280a__c_5_cont])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_280A_HomeOfficeRental",
      [IrsSourceIds.SEC_USC_s280a],
      ClauseCitations(),
      [
        OutOfScopeBlock(IrsSourceIds.USC_s280a__c_2, "Inventory/product-sample storage space exception for sole fixed-location retail/wholesale is outside core home office scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__c_4_A, "Day care facility exception (non-exclusive regular use) is outside core exclusive-use home office scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__c_4_B, "State day care licensing requirement applies only to out-of-scope § 280A(c)(4)(A)."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__c_4_C, "Day care hours/8,760 time-space allocation formula (Form 8829 Lines 4-6) applies only to out-of-scope § 280A(c)(4)."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__c_6, "Disallowance of deductions for home rented to taxpayer's employer is an upstream factual bar."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_2, "Detailed attribution rules for personal-use days (family, reciprocal, sub-fair-rental) are counted upstream in personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_2_A, "Personal use by co-owners or family members is aggregated upstream into personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_2_B, "Reciprocal dwelling-exchange personal-use days are aggregated upstream into personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_2_C, "Below-fair-rental personal-use days (except § 119 employees) are tracked upstream in personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_2_cont, "Regulatory exception for full-time repair/maintenance days is applied upstream when counting personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_3_A, "Fair-rental to family member as principal residence exception is applied upstream in personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_3_B, "Shared equity financing agreement co-owner rental exception is outside core vacation rental scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_3_C, "Shared equity financing agreement definition applies only to out-of-scope § 280A(d)(3)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_3_D, "Qualified ownership interest definition applies only to out-of-scope § 280A(d)(3)(B)."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__d_4, "Qualified rental period exception for converting a principal residence to/from rental is outside core scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__f_1, "Dwelling unit definition (house, apartment, condo, boat, excluding hotels) is an upstream factual classification."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__f_2, "S corporation shareholder personal-use attribution is aggregated upstream into personalUseDays."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__f_3, "Coordination between § 280A and § 183 hobby-loss rules is handled outside § 280A arithmetic."),
        OutOfScopeBlock(IrsSourceIds.USC_s280a__f_4, "Preservation of § 162(a)(2) away-from-home travel expenses is outside § 280A home office/rental scope.")
      ]
    )
  }
}
