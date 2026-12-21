/*
 * Blind Statute-Up Return Checker — Federal IRC §§ 83, 422, 56(b)(3)
 * Equity Compensation: RSUs, § 83(b) Election, ISOs & AMT ISO Spread (TY 2025)
 *
 * Packet: formal/dafny/packets/IRC_083_422_EquityComp.md
 * All dollar calculations use unbounded mathematical integers (`Dollars`)
 * with zero floating-point arithmetic, zero `assume`, zero `{:verify false}`,
 * and zero `expect`.
 */

include "../shared/TaxCore.dfy"
include "IrsSourceIds.dfy"

module IRC_083_422_EquityComp {
  import opened TaxCore
  import IrsSourceIds

  // =========================================================================
  // Statutory Constants (No 2025 COLA indexing in §§ 83, 422, 56(b)(3))
  // =========================================================================

  const SEC_83B_MAX_FILING_DAYS: int := 30        // usc-26-2025::sec::s83::b
  const ISO_MIN_HOLD_YEARS_FROM_GRANT: int := 2   // usc-26-2025::sec::s422::a
  const ISO_MIN_HOLD_YEARS_FROM_EXER: int := 1    // usc-26-2025::sec::s422::a
  const ISO_EMP_GRACE_MONTHS: int := 3            // usc-26-2025::sec::s422::a
  const ISO_DISABLED_GRACE_MONTHS: int := 12      // usc-26-2025::sec::s422::c-6
  const ISO_MAX_PLAN_APPROVAL_MONTHS: int := 12   // usc-26-2025::sec::s422::b-1
  const ISO_MAX_PLAN_GRANT_YEARS: int := 10       // usc-26-2025::sec::s422::b-2
  const ISO_MAX_TERM_YEARS: int := 10             // usc-26-2025::sec::s422::b-3
  const ISO_TEN_PCT_MAX_TERM_YEARS: int := 5      // usc-26-2025::sec::s422::c-5
  const ISO_TEN_PCT_MIN_PRICE_PCT: int := 110     // usc-26-2025::sec::s422::c-5
  const ISO_ANNUAL_VEST_FMV_CAP: Dollars := 100000 // usc-26-2025::sec::s422::d

  // =========================================================================
  // Conflict & Ambiguity Annotations (per CONFLICTS.md)
  // =========================================================================

  datatype SameYearDispReading =
    | StatuteInclusionYear     // usc-26-2025::sec::s56::b-3
    | InstructionExerciseYear  // irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b02

  const ACTIVE_SAME_YEAR_DISP_RULE: RuleChoice<SameYearDispReading> := RuleChoice(
    "56B3-SAME-YEAR-DISP",
    StatuteInclusionYear,
    InstructionExerciseYear,
    IrsSourceIds.USC_s56__b_3,
    IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02,
    "Statute governs: IRC § 56(b)(3) applies § 422(c)(2) whenever the disposition and AMT inclusion occur in the same taxable year. Both readings agree identically for all vested-at-exercise ISOs and diverge only for unvested early-exercised ISOs without an AMT § 83(b) election that vest and are disposed of in a later tax year."
  )

  function ConflictRecord(): RuleConflictRecord {
    RuleConflictRecord(
      ACTIVE_SAME_YEAR_DISP_RULE.id,
      "IRC_083_422_EquityComp",
      "partial_conflict",
      "IRC § 56(b)(3): disposition & AMT inclusion in same tax year",
      "Form 6251 line 2i inst.: exercise & disposition in same tax year",
      ACTIVE_SAME_YEAR_DISP_RULE.chosenSource,
      ACTIVE_SAME_YEAR_DISP_RULE.rejectedSource,
      "Unvested early-exercised ISO with no AMT § 83(b) election that vests and is disposed of in a later tax year",
      ACTIVE_SAME_YEAR_DISP_RULE.reason
    )
  }

  datatype Policy = Policy(
    sameYearDispReading: SameYearDispReading
  )

  const DEFAULT_POLICY: Policy := Policy(
    sameYearDispReading := ACTIVE_SAME_YEAR_DISP_RULE.chosen
  )

  // =========================================================================
  // Core Helper Types (Calendar Dates for Exact Anniversary Checks)
  // =========================================================================

  datatype TaxDate = TaxDate(year: int, month: int, day: int)

  // True iff `end` is strictly more than `years` full calendar years after `start`.
  // Note: For Feb 29 start + non-leap year, Mar 1 is the first day strictly after.
  predicate IsStrictlyAfterAnniversary(start: TaxDate, end: TaxDate, years: int)
    requires years >= 0
  {
    end.year > start.year + years ||
    (end.year == start.year + years &&
      (end.month > start.month ||
       (end.month == start.month && end.day > start.day)))
  }

  function BoolToInt(b: bool): Dollars {
    if b then 1 else 0
  }

  // =========================================================================
  // Typed Input Facts
  // =========================================================================

  // § 83 property transfer (RSU settlement, restricted stock grant/vest, § 83(b) election)
  // Note: FMV fields are determined without regard to lapse restrictions (s83::a, s83::b).
  datatype Sec83Facts = Sec83Facts(
    present: bool,
    transferredInTaxYear: bool,
    vestsInTaxYear: bool,                  // Transferable or free of substantial risk of forfeiture
    disposedArmsLengthBeforeVest: bool,    // s83::a final sentence & Treas. Reg. § 1.83-1(b)(1)
    amountRealizedOnPreVestSale: Dollars,  // Treas. Reg. § 1.83-1(b)(1)(i) amount realized on arm's-length pre-vest sale
    fmvAtTransfer: Dollars,                // Without regard to lapse restrictions (s83::b(1)(A))
    fmvAtVest: Dollars,                    // Without regard to lapse restrictions (s83::a(1))
    amountPaid: Dollars,                   // Amount paid for property (s83::a(2), s83::b(1)(B))
    election83bFiled: bool,                // Election made in prescribed manner (s83::b(2))
    election83bDaysAfterTransfer: int,     // Days after transfer date (<= 30; negative = filed prior to transfer per § 1.83-2(b))
    priorYear83bValid: bool,               // Valid § 83(b) election already made in prior year
    priorYear83bIncomeIncluded: Dollars,   // Ordinary income previously included under § 83(b)
    forfeitedAfter83b: bool,               // Property subsequently forfeited (s83::b(1) & § 1.83-2(a))
    amountRealizedOnForfeiture: Dollars    // Treas. Reg. § 1.83-2(a)(2) amount realized (if any) on forfeiture
  )

  // § 422(b), (c)(1)/(c)(5), & (d) Incentive Stock Option qualification facts
  datatype IsoGrantTerms = IsoGrantTerms(
    grantedByEmployerForEmployment: bool,  // s422::b
    planStatesSharesAndEligibility: bool,  // s422::b-1
    planApprovedWithin12Months: bool,      // s422::b-1
    grantedWithin10YearsOfPlan: bool,      // s422::b-2
    termYears: int,                        // s422::b-3, s422::c-5
    optionPrice: Dollars,                  // Per-share option price (s422::b-4)
    fmvAtGrant: Dollars,                   // Per-share FMV without lapse restrictions (s422::c-7)
    goodFaithValuationAttempt: bool,       // s422::c-1 safe harbor
    nonTransferableExceptDeath: bool,      // s422::b-5
    ownsOver10PctVotingPower: bool,        // s422::b-6
    termsOptOutOfIso: bool,                // s422::b-cont
    election83iMade: bool,                 // s422::b-cont
    priorGrantsFirstExercisableFmvInYear: Dollars, // s422::d(1)-(3): grant-date FMV of earlier-granted ISOs first exercisable in year
    thisGrantFirstExercisableFmvInYear: Dollars    // s422::d(1)-(3): grant-date FMV of this grant first exercisable in year
  )

  // § 56(b)(3) / Form 6251 Line 2i — ISO exercise & AMT inclusion facts
  datatype IsoExerciseFacts = IsoExerciseFacts(
    present: bool,
    exercisePrice: Dollars,                // Total paid for stock + ISO (line-2i::b01)
    fmvAtExercise: Dollars,                // Total FMV at exercise (no lapse restrictions)
    fmvAtVest: Dollars,                    // Total FMV when transferable / no SRF
    hasSrfAtExercise: bool,                // Unvested early exercise with SRF
    vestsInTaxYear: bool,                  // Vests during current tax year
    amt83bElectionFiled: bool,             // 30-day AMT election (line-2i::b01)
    amt83bDaysAfterTransfer: int,          // Days after transfer for AMT 30-day election
    priorYearAmt83bValid: bool,            // Valid AMT 30-day election made in prior year
    disposedInExerciseYear: bool,          // Disposed of in same year as exercise
    disposedInCurrentTaxYear: bool         // Disposed of in current tax year (incl. vest year)
  )

  // § 422(a), § 422(c)(2), § 422(c)(3), Form 6251 Line 2k — ISO disposition facts
  datatype IsoDispositionFacts = IsoDispositionFacts(
    present: bool,
    grantDate: TaxDate,
    exerciseDate: TaxDate,
    saleDate: TaxDate,
    isInsolvencyTransfer: bool,            // s422::c-3 Title 11 trustee/creditor transfer
    employedThroughGracePeriod: bool,      // s422::a-2 (3 months, or 1 yr if disabled)
    isDisabled: bool,                      // s422::c-6 (§ 22(e)(3) disability)
    monthsSinceTermination: int,           // 0 if continuously employed through exercise
    isArmsLengthRecognizableLossSale: bool,// s422::c-2(B) sale/exchange where loss recognized
    exercisedInCurrentTaxYear: bool,       // Same tax year as exercise
    vestedAndIncludedInCurrentTaxYear: bool,// AMT inclusion year == disposition year
    exercisePrice: Dollars,                // Regular tax adjusted basis before disp. inclusion
    fmvAtExercise: Dollars,                // Total FMV at exercise (no lapse restrictions)
    saleProceeds: Dollars,                 // Amount realized on sale or exchange
    priorAmtSpread: Dollars                // Prior-year Form 6251 line 2i AMT spread included
  )

  datatype Facts = Facts(
    sec83: Sec83Facts,
    isoGrant: IsoGrantTerms,
    isoExercise: IsoExerciseFacts,
    isoSale: IsoDispositionFacts
  )

  // =========================================================================
  // Completed Return Snapshot Being Checked
  // =========================================================================

  datatype ReturnSnapshot = ReturnSnapshot(
    // § 83(a) / § 83(b) & Treas. Reg. §§ 1.83-1, 1.83-2
    sec83bElectionValid: bool,
    sec83OrdinaryIncome: Dollars,
    sec83TaxBasis: Dollars,
    sec83ForfeitureDeduction: Dollars,
    sec83ForfeitureCapitalLoss: Dollars,

    // § 422 ISO Qualification, § 422(d) $100k Cap & Disposition Classification
    isoQualifiesUnder422b: bool,
    iso422dQualifyingFmv: Dollars,
    iso422dExcessNonIsoFmv: Dollars,
    iso422dWithin100kLimit: bool,
    isoCountsAsDisposition: bool,
    isoHoldingPeriodMet: bool,
    isoEmploymentPeriodMet: bool,
    isoIsQualifyingDisposition: bool,

    // § 56(b)(3) / Form 6251 Line 2i
    amtIsoLine2iAdjustment: Dollars,
    amtIsoBasisAfterExercise: Dollars,

    // § 422(c)(2) & Form 6251 Line 2k (pre-Schedule-D-$3k-cap lot amounts)
    isoDispOrdinaryIncome: Dollars,
    isoDispRegularCapitalGain: Dollars,
    isoDispRegularTotalGain: Dollars,
    isoDispAmtOrdinaryIncome: Dollars,
    isoDispAmtCapitalGain: Dollars,
    isoDispAmtTotalGain: Dollars,
    isoDispLine2kPreCapDiff: Dollars
  )

  // =========================================================================
  // Part A — Clause-Atomic IRC § 83(a) & § 83(b)
  // =========================================================================

  // usc-26-2025::sec::s83::b & cfr-26-2025::sec::s1.83-2::b:
  // Election filed not later than 30 days after transfer (and may be filed prior to transfer).
  predicate Clause_83_b_2_IsValidElection(s: Sec83Facts) {
    s.present &&
    s.transferredInTaxYear &&
    s.election83bFiled &&
    s.election83bDaysAfterTransfer <= SEC_83B_MAX_FILING_DAYS
  }

  // usc-26-2025::sec::s83::b & cfr-26-2025::sec::s1.83-2::a:
  // Excess of FMV at transfer over amount paid (floored at 0).
  function Clause_83_b_1_TransferIncome(s: Sec83Facts): Dollars {
    Pos(s.fmvAtTransfer - s.amountPaid)
  }

  // usc-26-2025::sec::s83::a & cfr-26-2025::sec::s1.83-1::b-1:
  // Arm's-length sale/disposition while substantially nonvested.
  predicate Clause_83_a_ArmsLengthPreVestException(s: Sec83Facts) {
    s.disposedArmsLengthBeforeVest
  }

  // cfr-26-2025::sec::s1.83-1::b-1 & f-ex3:
  // On an arm's-length disposition while nonvested, compensation realized is
  // Pos(amountRealized - amountPaid), and § 83(a) thereafter ceases to apply.
  function Clause_1_83_1_b1_ArmsLengthPreVestIncome(s: Sec83Facts): Dollars {
    Pos(s.amountRealizedOnPreVestSale - s.amountPaid)
  }

  // usc-26-2025::sec::s83::a & cfr-26-2025::sec::s1.83-1::a-1:
  // General rule: excess of FMV at vest over amount paid (floored at 0).
  function Clause_83_a_VestIncome(s: Sec83Facts): Dollars {
    Pos(s.fmvAtVest - s.amountPaid)
  }

  // usc-26-2025::sec::s83::a, s83::b, cfr-26-2025::sec::s1.83-1::a-1, b-1:
  // Current-year ordinary compensation income.
  function Expected_Sec83_OrdinaryIncome(s: Sec83Facts): Dollars {
    if !s.present then 0
    else if s.priorYear83bValid then 0
    else if Clause_83_b_2_IsValidElection(s) then Clause_83_b_1_TransferIncome(s)
    else if Clause_83_a_ArmsLengthPreVestException(s) then Clause_1_83_1_b1_ArmsLengthPreVestIncome(s)
    else if s.vestsInTaxYear then Clause_83_a_VestIncome(s)
    else 0
  }

  // usc-26-2025::sec::s83::a, s83::b, cfr-26-2025::sec::s1.83-2::a-p2:
  // Tax basis = amountPaid + ordinary income included.
  function Expected_Sec83_TaxBasis(s: Sec83Facts): Dollars {
    if !s.present then 0
    else if s.priorYear83bValid then s.amountPaid + Pos(s.priorYear83bIncomeIncluded)
    else s.amountPaid + Expected_Sec83_OrdinaryIncome(s)
  }

  // usc-26-2025::sec::s83::b — Paragraph (1): no deduction allowed for § 83(b) ordinary income upon forfeiture.
  function Clause_83_b_1_ForfeitureDeduction(s: Sec83Facts): Dollars {
    if s.present && (s.priorYear83bValid || Clause_83_b_2_IsValidElection(s)) && s.forfeitedAfter83b
    then 0
    else 0
  }

  // cfr-26-2025::sec::s1.83-2::a-p2, a-1, a-2:
  // Upon forfeiture of nonvested property after a § 83(b) election, capital loss equals
  // Pos(amountPaid - amountRealizedOnForfeiture) (excluding any § 83(b) income included).
  function Clause_1_83_2_a_ForfeitureCapitalLoss(s: Sec83Facts): Dollars {
    if s.present && (s.priorYear83bValid || Clause_83_b_2_IsValidElection(s)) && s.forfeitedAfter83b
    then Pos(s.amountPaid - s.amountRealizedOnForfeiture)
    else 0
  }

  // =========================================================================
  // Part B — Clause-Atomic IRC § 422(b) ISO Qualification
  // =========================================================================

  // usc-26-2025::sec::s422::b-1 — Plan states aggregate shares/eligibility & stockholder-approved within 12 mo.
  predicate Clause_422_b_1_PlanApproved(g: IsoGrantTerms) {
    g.planStatesSharesAndEligibility && g.planApprovedWithin12Months
  }

  // usc-26-2025::sec::s422::b-2 — Option granted within 10 years of plan adoption or approval.
  predicate Clause_422_b_2_GrantedWithin10Years(g: IsoGrantTerms) {
    g.grantedWithin10YearsOfPlan
  }

  // usc-26-2025::sec::s422::b-3 — Option not exercisable after 10 years from grant.
  predicate Clause_422_b_3_MaxTerm(g: IsoGrantTerms) {
    0 <= g.termYears <= ISO_MAX_TERM_YEARS
  }

  // usc-26-2025::sec::s422::b-4 & usc-26-2025::sec::s422::c-1 — Option price >= FMV at grant (or good faith).
  predicate Clause_422_b_4_PriceAtLeastFmv(g: IsoGrantTerms) {
    g.optionPrice >= g.fmvAtGrant || g.goodFaithValuationAttempt
  }

  // usc-26-2025::sec::s422::b-5 — Option non-transferable except by will or descent.
  predicate Clause_422_b_5_NonTransferable(g: IsoGrantTerms) {
    g.nonTransferableExceptDeath
  }

  // usc-26-2025::sec::s422::b-6 & usc-26-2025::sec::s422::c-5 — 10% shareholder rule & 110%/5-yr exception.
  predicate Clause_422_b_6_TenPctRuleSatisfied(g: IsoGrantTerms) {
    !g.ownsOver10PctVotingPower ||
    (g.optionPrice * 100 >= ISO_TEN_PCT_MIN_PRICE_PCT * g.fmvAtGrant &&
     0 <= g.termYears <= ISO_TEN_PCT_MAX_TERM_YEARS)
  }

  // usc-26-2025::sec::s422::b-cont — No opt-out term and no § 83(i) election.
  predicate Clause_422_b_cont_NoExclusion(g: IsoGrantTerms) {
    !g.termsOptOutOfIso && !g.election83iMade
  }

  // usc-26-2025::sec::s422::b — Full ISO definition check.
  predicate Clause_422_b_IsIncentiveStockOption(g: IsoGrantTerms) {
    g.grantedByEmployerForEmployment &&
    Clause_422_b_1_PlanApproved(g) &&
    Clause_422_b_2_GrantedWithin10Years(g) &&
    Clause_422_b_3_MaxTerm(g) &&
    Clause_422_b_4_PriceAtLeastFmv(g) &&
    Clause_422_b_5_NonTransferable(g) &&
    Clause_422_b_6_TenPctRuleSatisfied(g) &&
    Clause_422_b_cont_NoExclusion(g)
  }

  // usc-26-2025::sec::s422::d — $100,000 per-year aggregate grant-date FMV limit
  // on ISOs first exercisable in any calendar year (applied in grant order).
  function Clause_422_d_QualifyingIsoFmvInYear(g: IsoGrantTerms): Dollars {
    if !Clause_422_b_IsIncentiveStockOption(g) then 0
    else
      var remainingRoom := Pos(ISO_ANNUAL_VEST_FMV_CAP - Pos(g.priorGrantsFirstExercisableFmvInYear));
      Min(Pos(g.thisGrantFirstExercisableFmvInYear), remainingRoom)
  }

  // usc-26-2025::sec::s422::d — Excess grant-date FMV above $100,000 treated as nonstatutory options.
  function Clause_422_d_ExcessNonIsoFmvInYear(g: IsoGrantTerms): Dollars {
    if !Clause_422_b_IsIncentiveStockOption(g) then Pos(g.thisGrantFirstExercisableFmvInYear)
    else Pos(g.thisGrantFirstExercisableFmvInYear) - Clause_422_d_QualifyingIsoFmvInYear(g)
  }

  predicate Clause_422_d_Within100kAnnualLimit(g: IsoGrantTerms) {
    Clause_422_d_ExcessNonIsoFmvInYear(g) == 0
  }

  // =========================================================================
  // Part C — Clause-Atomic IRC § 422(a) Qualifying vs Disqualifying Disposition
  // =========================================================================

  // usc-26-2025::sec::s422::c-3 — Insolvent individual transfer to trustee/creditor is not a disposition.
  predicate Clause_422_c_3_CountsAsDisposition(d: IsoDispositionFacts) {
    d.present && !d.isInsolvencyTransfer
  }

  // usc-26-2025::sec::s422::a — Clause (1): > 2 years from grant AND > 1 year from exercise.
  predicate Clause_422_a_1_MeetsHoldingPeriod(grantDate: TaxDate, exerciseDate: TaxDate, saleDate: TaxDate) {
    IsStrictlyAfterAnniversary(grantDate, saleDate, ISO_MIN_HOLD_YEARS_FROM_GRANT) &&
    IsStrictlyAfterAnniversary(exerciseDate, saleDate, ISO_MIN_HOLD_YEARS_FROM_EXER)
  }

  // usc-26-2025::sec::s422::a & usc-26-2025::sec::s422::c-6 — Clause (2): employment grace period (3 mo / 1 yr disabled).
  predicate Clause_422_a_2_MeetsEmploymentPeriod(d: IsoDispositionFacts) {
    var maxMonths := if d.isDisabled then ISO_DISABLED_GRACE_MONTHS else ISO_EMP_GRACE_MONTHS;
    d.employedThroughGracePeriod && 0 <= d.monthsSinceTermination <= maxMonths
  }

  // usc-26-2025::sec::s422::a — Qualifying disposition iff valid ISO, real disposition, holding & employment met.
  predicate Clause_422_a_IsQualifyingDisposition(g: IsoGrantTerms, d: IsoDispositionFacts) {
    Clause_422_b_IsIncentiveStockOption(g) &&
    Clause_422_c_3_CountsAsDisposition(d) &&
    Clause_422_a_1_MeetsHoldingPeriod(d.grantDate, d.exerciseDate, d.saleDate) &&
    Clause_422_a_2_MeetsEmploymentPeriod(d)
  }

  // =========================================================================
  // Part D — Clause-Atomic IRC § 56(b)(3) AMT ISO Spread (Form 6251 Line 2i)
  // =========================================================================

  // irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01 — Optional 30-day AMT § 83(b)-style election.
  predicate Clause_56_b_3_ValidAmt83bElection(e: IsoExerciseFacts) {
    e.present &&
    e.hasSrfAtExercise &&
    e.amt83bElectionFiled &&
    0 <= e.amt83bDaysAfterTransfer <= SEC_83B_MAX_FILING_DAYS
  }

  // Conflict-zone dispatch for same-year disposition exception.
  predicate Clause_56_b_3_SameYearDispositionApplies(e: IsoExerciseFacts, p: Policy) {
    match p.sameYearDispReading
    case StatuteInclusionYear => e.disposedInCurrentTaxYear
    case InstructionExerciseYear => e.disposedInExerciseYear
  }

  // usc-26-2025::sec::s56::b-3 & irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b01–b03
  function Clause_56_b_3_AmtLine2iAdjustment(g: IsoGrantTerms, e: IsoExerciseFacts, p: Policy): Dollars {
    if !e.present || !Clause_422_b_IsIncentiveStockOption(g) then 0
    else if Clause_56_b_3_SameYearDispositionApplies(e, p) then 0
    else if e.hasSrfAtExercise then
      if e.priorYearAmt83bValid then 0
      else if Clause_56_b_3_ValidAmt83bElection(e) then Pos(e.fmvAtExercise - e.exercisePrice)
      else if e.vestsInTaxYear then Pos(e.fmvAtVest - e.exercisePrice)
      else 0
    else Pos(e.fmvAtExercise - e.exercisePrice)
  }

  // irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b02 — Increase AMT basis by adjustment.
  function Clause_56_b_3_AmtBasisAfterExercise(g: IsoGrantTerms, e: IsoExerciseFacts, p: Policy): Dollars {
    if !e.present then 0
    else e.exercisePrice + Clause_56_b_3_AmtLine2iAdjustment(g, e, p)
  }

  // =========================================================================
  // Part E — Clause-Atomic IRC § 422(c)(2) Disqualifying Disposition & Line 2k
  // =========================================================================

  // Effective prior-year AMT spread included in AMTI (zero if exercised in same year).
  function Clause_56_b_3_EffectivePriorAmtSpread(d: IsoDispositionFacts): Dollars {
    if d.exercisedInCurrentTaxYear then 0 else Pos(d.priorAmtSpread)
  }

  // Uncapped ordinary compensation income on disqualifying disposition = Pos(fmvAtExercise - exercisePrice).
  function Clause_422_c_2_UncappedOrdinaryIncome(d: IsoDispositionFacts): Dollars {
    Pos(d.fmvAtExercise - d.exercisePrice)
  }

  // usc-26-2025::sec::s422::c-2 — Ordinary income cap on arm's-length loss-recognizing disqualifying disposition.
  function Clause_422_c_2_DisqOrdinaryIncome(d: IsoDispositionFacts): Dollars {
    var uncapped := Clause_422_c_2_UncappedOrdinaryIncome(d);
    if d.isArmsLengthRecognizableLossSale
    then Min(uncapped, Pos(d.saleProceeds - d.exercisePrice))
    else uncapped
  }

  // Regular-tax ordinary compensation income on ISO disposition.
  function Expected_IsoDisp_OrdinaryIncome(g: IsoGrantTerms, d: IsoDispositionFacts): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) || !Clause_422_b_IsIncentiveStockOption(g) then 0
    else if Clause_422_a_IsQualifyingDisposition(g, d) then 0
    else Clause_422_c_2_DisqOrdinaryIncome(d)
  }

  // Regular-tax capital gain/loss on ISO disposition = proceeds - (exercisePrice + ordinaryIncome).
  function Expected_IsoDisp_RegularCapitalGain(g: IsoGrantTerms, d: IsoDispositionFacts): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) then 0
    else d.saleProceeds - (d.exercisePrice + Expected_IsoDisp_OrdinaryIncome(g, d))
  }

  // Total regular-tax income (ordinary + capital) on ISO disposition.
  function Expected_IsoDisp_RegularTotalGain(g: IsoGrantTerms, d: IsoDispositionFacts): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) then 0
    else Expected_IsoDisp_OrdinaryIncome(g, d) + Expected_IsoDisp_RegularCapitalGain(g, d)
  }

  // AMT ordinary income on ISO disposition (irs-6251-inst-2025::sec::line-2k-disposition-of-property::b04).
  // For a subsequent-year sale, AMT already taxed the spread in the prior year so AMT ordinary income is $0.
  // For a same-year disqualifying disposition, AMT treatment matches regular tax (s56::b-3).
  function Expected_IsoDisp_AmtOrdinaryIncome(g: IsoGrantTerms, d: IsoDispositionFacts, p: Policy): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) || !Clause_422_b_IsIncentiveStockOption(g) then 0
    else if Clause_422_a_IsQualifyingDisposition(g, d) then 0
    else
      var sameYear :=
        match p.sameYearDispReading
        case StatuteInclusionYear => d.vestedAndIncludedInCurrentTaxYear
        case InstructionExerciseYear => d.exercisedInCurrentTaxYear;
      if sameYear then Clause_422_c_2_DisqOrdinaryIncome(d) else 0
  }

  // AMT capital gain/loss on ISO disposition = proceeds - (exercisePrice + priorAmtSpread + amtOrdinaryIncome).
  // Note: Separate $3,000 Schedule D capital loss limitation is applied at the Schedule D aggregation layer.
  function Expected_IsoDisp_AmtCapitalGain(g: IsoGrantTerms, d: IsoDispositionFacts, p: Policy): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) then 0
    else
      var amtBasisBeforeDisp := d.exercisePrice + Clause_56_b_3_EffectivePriorAmtSpread(d);
      d.saleProceeds - (amtBasisBeforeDisp + Expected_IsoDisp_AmtOrdinaryIncome(g, d, p))
  }

  // Total AMT income (ordinary + capital) on ISO disposition.
  function Expected_IsoDisp_AmtTotalGain(g: IsoGrantTerms, d: IsoDispositionFacts, p: Policy): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) then 0
    else Expected_IsoDisp_AmtOrdinaryIncome(g, d, p) + Expected_IsoDisp_AmtCapitalGain(g, d, p)
  }

  // irs-6251-inst-2025::sec::line-2k-disposition-of-property::b03 — AMT total gain minus regular total gain
  // (before Schedule D $3,000 capital loss limitation netting).
  function Expected_IsoDisp_Line2kPreCapDiff(g: IsoGrantTerms, d: IsoDispositionFacts, p: Policy): Dollars {
    if !Clause_422_c_3_CountsAsDisposition(d) then 0
    else Expected_IsoDisp_AmtTotalGain(g, d, p) - Expected_IsoDisp_RegularTotalGain(g, d)
  }

  // =========================================================================
  // Declarative Compliance Predicate
  // =========================================================================

  predicate ReturnObeys_IRC_083_422(f: Facts, r: ReturnSnapshot, p: Policy := DEFAULT_POLICY) {
    r.sec83bElectionValid == Clause_83_b_2_IsValidElection(f.sec83) &&
    r.sec83OrdinaryIncome == Expected_Sec83_OrdinaryIncome(f.sec83) &&
    r.sec83TaxBasis == Expected_Sec83_TaxBasis(f.sec83) &&
    r.sec83ForfeitureDeduction == Clause_83_b_1_ForfeitureDeduction(f.sec83) &&
    r.sec83ForfeitureCapitalLoss == Clause_1_83_2_a_ForfeitureCapitalLoss(f.sec83) &&
    r.isoQualifiesUnder422b == Clause_422_b_IsIncentiveStockOption(f.isoGrant) &&
    r.iso422dQualifyingFmv == Clause_422_d_QualifyingIsoFmvInYear(f.isoGrant) &&
    r.iso422dExcessNonIsoFmv == Clause_422_d_ExcessNonIsoFmvInYear(f.isoGrant) &&
    r.iso422dWithin100kLimit == Clause_422_d_Within100kAnnualLimit(f.isoGrant) &&
    r.isoCountsAsDisposition == Clause_422_c_3_CountsAsDisposition(f.isoSale) &&
    r.isoHoldingPeriodMet == Clause_422_a_1_MeetsHoldingPeriod(f.isoSale.grantDate, f.isoSale.exerciseDate, f.isoSale.saleDate) &&
    r.isoEmploymentPeriodMet == Clause_422_a_2_MeetsEmploymentPeriod(f.isoSale) &&
    r.isoIsQualifyingDisposition == Clause_422_a_IsQualifyingDisposition(f.isoGrant, f.isoSale) &&
    r.amtIsoLine2iAdjustment == Clause_56_b_3_AmtLine2iAdjustment(f.isoGrant, f.isoExercise, p) &&
    r.amtIsoBasisAfterExercise == Clause_56_b_3_AmtBasisAfterExercise(f.isoGrant, f.isoExercise, p) &&
    r.isoDispOrdinaryIncome == Expected_IsoDisp_OrdinaryIncome(f.isoGrant, f.isoSale) &&
    r.isoDispRegularCapitalGain == Expected_IsoDisp_RegularCapitalGain(f.isoGrant, f.isoSale) &&
    r.isoDispRegularTotalGain == Expected_IsoDisp_RegularTotalGain(f.isoGrant, f.isoSale) &&
    r.isoDispAmtOrdinaryIncome == Expected_IsoDisp_AmtOrdinaryIncome(f.isoGrant, f.isoSale, p) &&
    r.isoDispAmtCapitalGain == Expected_IsoDisp_AmtCapitalGain(f.isoGrant, f.isoSale, p) &&
    r.isoDispAmtTotalGain == Expected_IsoDisp_AmtTotalGain(f.isoGrant, f.isoSale, p) &&
    r.isoDispLine2kPreCapDiff == Expected_IsoDisp_Line2kPreCapDiff(f.isoGrant, f.isoSale, p)
  }

  // =========================================================================
  // Runtime Return Checker (Proven Sound)
  // =========================================================================

  function CheckEq(
    statute: string,
    clause: string,
    reason: string,
    expected: Dollars,
    actual: Dollars
  ): seq<ClauseViolation> {
    if expected == actual then []
    else [ClauseViolation(statute, clause, reason, expected, actual)]
  }

  function CheckBoolEq(
    statute: string,
    clause: string,
    reason: string,
    expected: bool,
    actual: bool
  ): seq<ClauseViolation> {
    CheckEq(statute, clause, reason, BoolToInt(expected), BoolToInt(actual))
  }

  function Check_IRC_083_422(
    f: Facts,
    r: ReturnSnapshot,
    p: Policy := DEFAULT_POLICY
  ): seq<ClauseViolation>
    ensures |Check_IRC_083_422(f, r, p)| == 0 ==> ReturnObeys_IRC_083_422(f, r, p)
  {
    CheckBoolEq("IRC § 83(b)(2)", "s83::b", "§ 83(b) election validity (not later than 30 days after transfer)", Clause_83_b_2_IsValidElection(f.sec83), r.sec83bElectionValid) +
    CheckEq("IRC § 83(a)/(b)", "s83::a", "§ 83 ordinary compensation income", Expected_Sec83_OrdinaryIncome(f.sec83), r.sec83OrdinaryIncome) +
    CheckEq("IRC § 83(a)/(b)", "s83::a", "§ 83 tax basis (amountPaid + ordinaryIncome)", Expected_Sec83_TaxBasis(f.sec83), r.sec83TaxBasis) +
    CheckEq("IRC § 83(b)(1)", "s83::b", "§ 83(b) subsequent forfeiture ordinary deduction must be $0", Clause_83_b_1_ForfeitureDeduction(f.sec83), r.sec83ForfeitureDeduction) +
    CheckEq("Treas. Reg. § 1.83-2(a)", "s1.83-2::a", "§ 83(b) subsequent forfeiture capital loss (Pos(amountPaid - amountRealized))", Clause_1_83_2_a_ForfeitureCapitalLoss(f.sec83), r.sec83ForfeitureCapitalLoss) +
    CheckBoolEq("IRC § 422(b)", "s422::b", "ISO qualification under § 422(b)", Clause_422_b_IsIncentiveStockOption(f.isoGrant), r.isoQualifiesUnder422b) +
    CheckEq("IRC § 422(d)", "s422::d", "ISO qualifying grant-date FMV within $100,000 annual limit", Clause_422_d_QualifyingIsoFmvInYear(f.isoGrant), r.iso422dQualifyingFmv) +
    CheckEq("IRC § 422(d)", "s422::d", "Excess grant-date FMV above $100,000 treated as nonstatutory options", Clause_422_d_ExcessNonIsoFmvInYear(f.isoGrant), r.iso422dExcessNonIsoFmv) +
    CheckBoolEq("IRC § 422(d)", "s422::d", "ISO tranche fully within $100,000 annual vesting cap", Clause_422_d_Within100kAnnualLimit(f.isoGrant), r.iso422dWithin100kLimit) +
    CheckBoolEq("IRC § 422(c)(3)", "s422::c-3", "Transfer counts as disposition (not Title 11 insolvency transfer)", Clause_422_c_3_CountsAsDisposition(f.isoSale), r.isoCountsAsDisposition) +
    CheckBoolEq("IRC § 422(a)(1)", "s422::a", "ISO holding period (> 2 yrs from grant & > 1 yr from exercise)", Clause_422_a_1_MeetsHoldingPeriod(f.isoSale.grantDate, f.isoSale.exerciseDate, f.isoSale.saleDate), r.isoHoldingPeriodMet) +
    CheckBoolEq("IRC § 422(a)(2)", "s422::a", "ISO employment grace period (3 mo / 1 yr disabled)", Clause_422_a_2_MeetsEmploymentPeriod(f.isoSale), r.isoEmploymentPeriodMet) +
    CheckBoolEq("IRC § 422(a)", "s422::a", "ISO qualifying vs disqualifying disposition classification", Clause_422_a_IsQualifyingDisposition(f.isoGrant, f.isoSale), r.isoIsQualifyingDisposition) +
    CheckEq("IRC § 56(b)(3)", "s56::b-3", "Form 6251 line 2i AMT ISO spread adjustment", Clause_56_b_3_AmtLine2iAdjustment(f.isoGrant, f.isoExercise, p), r.amtIsoLine2iAdjustment) +
    CheckEq("IRC § 56(b)(3)", "line-2i::b02", "AMT ISO adjusted basis after exercise", Clause_56_b_3_AmtBasisAfterExercise(f.isoGrant, f.isoExercise, p), r.amtIsoBasisAfterExercise) +
    CheckEq("IRC § 422(c)(2)", "s422::c-2", "ISO disposition regular ordinary income", Expected_IsoDisp_OrdinaryIncome(f.isoGrant, f.isoSale), r.isoDispOrdinaryIncome) +
    CheckEq("IRC § 422(c)(2)", "line-2k::b04", "ISO disposition regular capital gain/loss", Expected_IsoDisp_RegularCapitalGain(f.isoGrant, f.isoSale), r.isoDispRegularCapitalGain) +
    CheckEq("IRC § 422(a)/(c)(2)", "line-2k::b04", "ISO disposition total regular gain/loss", Expected_IsoDisp_RegularTotalGain(f.isoGrant, f.isoSale), r.isoDispRegularTotalGain) +
    CheckEq("IRC § 56(b)(3)", "line-2k::b04", "ISO disposition AMT ordinary income", Expected_IsoDisp_AmtOrdinaryIncome(f.isoGrant, f.isoSale, p), r.isoDispAmtOrdinaryIncome) +
    CheckEq("IRC § 56(b)(3)", "line-2k::b04", "ISO disposition AMT capital gain/loss", Expected_IsoDisp_AmtCapitalGain(f.isoGrant, f.isoSale, p), r.isoDispAmtCapitalGain) +
    CheckEq("IRC § 56(b)(3)", "line-2k::b04", "ISO disposition total AMT gain/loss", Expected_IsoDisp_AmtTotalGain(f.isoGrant, f.isoSale, p), r.isoDispAmtTotalGain) +
    CheckEq("IRC § 56(b)(3)", "line-2k::b03", "Form 6251 line 2k pre-cap gain difference (AMT - regular)", Expected_IsoDisp_Line2kPreCapDiff(f.isoGrant, f.isoSale, p), r.isoDispLine2kPreCapDiff)
  }

  // =========================================================================
  // Machine-Checked Z3 Theorems & Statutory Proofs
  // =========================================================================

  // Theorem 1: Valid § 83(b) election requires filing <= 30 days after transfer (pre-transfer allowed per § 1.83-2(b)).
  lemma Lemma_83b_ValidRequires30Days(s: Sec83Facts)
    ensures Clause_83_b_2_IsValidElection(s) ==>
              s.election83bDaysAfterTransfer <= 30 && s.election83bFiled && s.transferredInTaxYear
    ensures s.election83bDaysAfterTransfer > 30 ==> !Clause_83_b_2_IsValidElection(s)
  {}

  // Theorem 1b: Treas. Reg. § 1.83-1(b)(1) Example 3 & § 1.83-2(a) forfeiture loss + § 422(d) $100k cap.
  lemma Lemma_Reg83_And_422d_Accuracy(g: IsoGrantTerms)
    ensures 0 <= Clause_422_d_QualifyingIsoFmvInYear(g) <= ISO_ANNUAL_VEST_FMV_CAP
    ensures Clause_422_d_QualifyingIsoFmvInYear(g) + Clause_422_d_ExcessNonIsoFmvInYear(g)
              == Pos(g.thisGrantFirstExercisableFmvInYear)
    ensures var ex3 := Sec83Facts(true, true, false, true, 12000, 10000, 20000, 1000, false, 0, false, 0, false, 0);
            Expected_Sec83_OrdinaryIncome(ex3) == 11000
    ensures var forf := Sec83Facts(true, false, false, false, 0, 10000, 10000, 3000, false, 0, true, 7000, true, 500);
            Clause_83_b_1_ForfeitureDeduction(forf) == 0 &&
            Clause_1_83_2_a_ForfeitureCapitalLoss(forf) == 2500
  {}

  // Theorem 2: § 83 ordinary income is always non-negative, and tax basis is Max(amountPaid, fmv)
  // on current-year inclusion events (never below amountPaid when amountPaid >= 0).
  lemma Lemma_83_IncomeNonNegAndBasisFloor(s: Sec83Facts)
    requires s.present && !s.priorYear83bValid
    ensures Expected_Sec83_OrdinaryIncome(s) >= 0
    ensures Expected_Sec83_TaxBasis(s) >= s.amountPaid
    ensures Clause_83_b_2_IsValidElection(s) ==>
              Expected_Sec83_TaxBasis(s) == Max(s.amountPaid, s.fmvAtTransfer)
    ensures !Clause_83_b_2_IsValidElection(s) &&
            !Clause_83_a_ArmsLengthPreVestException(s) &&
            s.vestsInTaxYear ==>
              Expected_Sec83_TaxBasis(s) == Max(s.amountPaid, s.fmvAtVest)
  {}

  // Theorem 3: Any disposition in the same calendar year as exercise fails § 422(a)(1) (> 1 yr).
  lemma Lemma_422_SameYearDispImpliesDisqualifying(g: IsoGrantTerms, d: IsoDispositionFacts)
    requires d.saleDate.year == d.exerciseDate.year
    ensures !Clause_422_a_1_MeetsHoldingPeriod(d.grantDate, d.exerciseDate, d.saleDate)
    ensures !Clause_422_a_IsQualifyingDisposition(g, d)
  {}

  // Theorem 4: Same-year disqualifying ISO disposition yields $0 Form 6251 line 2i AMT adjustment.
  lemma Lemma_56b3_SameYearDisqualifyingZeroAmtSpread(
    g: IsoGrantTerms,
    e: IsoExerciseFacts,
    p: Policy
  )
    requires e.disposedInExerciseYear && e.disposedInCurrentTaxYear
    ensures Clause_56_b_3_AmtLine2iAdjustment(g, e, p) == 0
    ensures e.present ==> Clause_56_b_3_AmtBasisAfterExercise(g, e, p) == e.exercisePrice
  {}

  // Theorem 5: § 422(c)(2) ordinary income cap never exceeds actual gain (nor uncapped spread) and is non-negative.
  lemma Lemma_422c2_CapNeverExceedsActualGain(d: IsoDispositionFacts)
    ensures Clause_422_c_2_DisqOrdinaryIncome(d) >= 0
    ensures Clause_422_c_2_DisqOrdinaryIncome(d) <= Pos(d.fmvAtExercise - d.exercisePrice)
    ensures d.isArmsLengthRecognizableLossSale ==>
              Clause_422_c_2_DisqOrdinaryIncome(d) <= Pos(d.saleProceeds - d.exercisePrice)
    ensures d.isArmsLengthRecognizableLossSale && d.saleProceeds <= d.exercisePrice ==>
              Clause_422_c_2_DisqOrdinaryIncome(d) == 0
  {}

  // Theorem 6: On any ISO disposition, total regular income (ordinary + capital) is strictly invariant
  // at saleProceeds - exercisePrice (no lost dollars or double-counting).
  lemma Lemma_422c2_TotalRegularIncomeInvariant(g: IsoGrantTerms, d: IsoDispositionFacts)
    requires Clause_422_c_3_CountsAsDisposition(d)
    ensures Expected_IsoDisp_RegularTotalGain(g, d) == d.saleProceeds - d.exercisePrice
  {}

  // Theorem 7: On any subsequent-year sale (qualifying or disqualifying) of an ISO with prior AMT spread,
  // amtGain - regularGain == -priorAmtSpread.
  lemma Lemma_56b3_AmtBasisAdjustmentIdentity(
    g: IsoGrantTerms,
    d: IsoDispositionFacts,
    p: Policy
  )
    requires Clause_422_c_3_CountsAsDisposition(d)
    requires !d.exercisedInCurrentTaxYear && d.priorAmtSpread >= 0
    ensures Expected_IsoDisp_AmtTotalGain(g, d, p) - Expected_IsoDisp_RegularTotalGain(g, d) == -d.priorAmtSpread
    ensures Expected_IsoDisp_Line2kPreCapDiff(g, d, p) == -d.priorAmtSpread
  {}

  // Theorem 8: Uniqueness (no loophole) — ReturnObeys_IRC_083_422 uniquely determines every snapshot field.
  lemma Lemma_IRC_083_422_Unique(f: Facts, r1: ReturnSnapshot, r2: ReturnSnapshot, p: Policy)
    requires ReturnObeys_IRC_083_422(f, r1, p) && ReturnObeys_IRC_083_422(f, r2, p)
    ensures r1 == r2
  {}

  // Theorem 9: Conflict-zone divergence witness — statute § 56(b)(3) vs literal Form 6251 line 2i wording
  // diverge on an unvested early-exercised ISO (no AMT § 83(b)) vested and sold in a later tax year.
  lemma Lemma_SameYearDispReadingsDiverge()
    ensures exists g: IsoGrantTerms, e: IsoExerciseFacts ::
      Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(StatuteInclusionYear)) !=
      Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(InstructionExerciseYear))
  {
    var g := IsoGrantTerms(true, true, true, true, 10, 10, 10, false, true, false, false, false, 0, 1000);
    var e := IsoExerciseFacts(true, 1000, 1000, 2500, true, true, false, 0, false, false, true);
    assert Clause_422_b_IsIncentiveStockOption(g);
    assert Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(StatuteInclusionYear)) == 0;
    assert Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(InstructionExerciseYear)) == 1500;
  }

  // Theorem 10: Conflict-zone boundary proof — whenever an ISO is vested at exercise (not subject to SRF),
  // exercise year and inclusion year coincide, so both readings agree identically.
  lemma Lemma_SameYearDispReadingsAgreeWhenVestedAtExercise(g: IsoGrantTerms, e: IsoExerciseFacts)
    requires !e.hasSrfAtExercise
    requires e.disposedInCurrentTaxYear == e.disposedInExerciseYear
    ensures Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(StatuteInclusionYear)) ==
            Clause_56_b_3_AmtLine2iAdjustment(g, e, Policy(InstructionExerciseYear))
  {}

  // Theorem 11: Official 2025 Form 6251 Line 2i & Line 2k example verification (b02–b05).
  lemma Lemma_IRS_Form6251_Examples()
    ensures var g := IsoGrantTerms(true, true, true, true, 10, 10, 10, false, true, false, false, false, 0, 1000);
            var e := IsoExerciseFacts(true, 1000, 2500, 2500, false, true, false, 0, false, false, false);
            Clause_56_b_3_AmtLine2iAdjustment(g, e, DEFAULT_POLICY) == 1500
    ensures var g := IsoGrantTerms(true, true, true, true, 10, 100, 100, false, true, false, false, false, 0, 10000);
            var lot1 := IsoDispositionFacts(
              true, TaxDate(2023, 1, 3), TaxDate(2024, 3, 13), TaxDate(2025, 1, 18),
              false, true, false, 0, true, false, false,
              10000, 100000, 75000, 90000
            );
            var lot2 := IsoDispositionFacts(
              true, TaxDate(2023, 1, 3), TaxDate(2024, 3, 13), TaxDate(2025, 4, 21),
              false, true, false, 0, true, false, false,
              10000, 100000, 60000, 90000
            );
            !Clause_422_a_IsQualifyingDisposition(g, lot1) &&
            Expected_IsoDisp_OrdinaryIncome(g, lot1) == 65000 &&
            Expected_IsoDisp_RegularCapitalGain(g, lot1) == 0 &&
            Expected_IsoDisp_AmtOrdinaryIncome(g, lot1, DEFAULT_POLICY) == 0 &&
            Expected_IsoDisp_AmtCapitalGain(g, lot1, DEFAULT_POLICY) == -25000 &&
            Expected_IsoDisp_Line2kPreCapDiff(g, lot1, DEFAULT_POLICY) == -90000 &&
            Clause_422_a_IsQualifyingDisposition(g, lot2) &&
            Expected_IsoDisp_OrdinaryIncome(g, lot2) == 0 &&
            Expected_IsoDisp_RegularCapitalGain(g, lot2) == 50000 &&
            Expected_IsoDisp_AmtOrdinaryIncome(g, lot2, DEFAULT_POLICY) == 0 &&
            Expected_IsoDisp_AmtCapitalGain(g, lot2, DEFAULT_POLICY) == -40000 &&
            Expected_IsoDisp_Line2kPreCapDiff(g, lot2, DEFAULT_POLICY) == -90000
  {}

  // =========================================================================
  // Statutory Subdivision Coverage & Citation Traceability
  // =========================================================================

  function ClauseCitations(): seq<TaxCore.ClauseCitation> {
    [
      ClauseCitation("Clause_83_b_2_IsValidElection", [IrsSourceIds.USC_s83__b, IrsSourceIds.CFR_s1_83_2__b]),
      ClauseCitation("Clause_83_b_1_TransferIncome", [IrsSourceIds.USC_s83__b, IrsSourceIds.CFR_s1_83_2__a, IrsSourceIds.CFR_s1_83_2__a_p2]),
      ClauseCitation("Clause_83_a_ArmsLengthPreVestException", [IrsSourceIds.USC_s83__a, IrsSourceIds.CFR_s1_83_1__b_1]),
      ClauseCitation("Clause_1_83_1_b1_ArmsLengthPreVestIncome", [IrsSourceIds.USC_s83__a, IrsSourceIds.CFR_s1_83_1__b_1, IrsSourceIds.CFR_s1_83_1__f_ex3]),
      ClauseCitation("Clause_83_a_VestIncome", [IrsSourceIds.USC_s83__a, IrsSourceIds.CFR_s1_83_1__a_1, IrsSourceIds.CFR_s1_83_1__a_1_i, IrsSourceIds.CFR_s1_83_1__a_1_ii, IrsSourceIds.CFR_s1_83_1__f_ex1, IrsSourceIds.CFR_s1_83_1__f_ex2]),
      ClauseCitation("Clause_83_b_1_ForfeitureDeduction", [IrsSourceIds.USC_s83__b]),
      ClauseCitation("Clause_1_83_2_a_ForfeitureCapitalLoss", [IrsSourceIds.CFR_s1_83_2__a_p2, IrsSourceIds.CFR_s1_83_2__a_1, IrsSourceIds.CFR_s1_83_2__a_2]),
      ClauseCitation("Clause_422_b_1_PlanApproved", [IrsSourceIds.USC_s422__b_1]),
      ClauseCitation("Clause_422_b_2_GrantedWithin10Years", [IrsSourceIds.USC_s422__b_2]),
      ClauseCitation("Clause_422_b_3_MaxTerm", [IrsSourceIds.USC_s422__b_3]),
      ClauseCitation("Clause_422_b_4_PriceAtLeastFmv", [IrsSourceIds.USC_s422__b_4, IrsSourceIds.USC_s422__c_1, IrsSourceIds.USC_s422__c_7]),
      ClauseCitation("Clause_422_b_5_NonTransferable", [IrsSourceIds.USC_s422__b_5]),
      ClauseCitation("Clause_422_b_6_TenPctRuleSatisfied", [IrsSourceIds.USC_s422__b_6, IrsSourceIds.USC_s422__c_5]),
      ClauseCitation("Clause_422_b_cont_NoExclusion", [IrsSourceIds.USC_s422__b_cont]),
      ClauseCitation("Clause_422_b_IsIncentiveStockOption", [IrsSourceIds.USC_s422__b]),
      ClauseCitation("Clause_422_d_QualifyingIsoFmvInYear", [IrsSourceIds.USC_s422__d]),
      ClauseCitation("Clause_422_d_ExcessNonIsoFmvInYear", [IrsSourceIds.USC_s422__d]),
      ClauseCitation("Clause_422_d_Within100kAnnualLimit", [IrsSourceIds.USC_s422__d]),
      ClauseCitation("Clause_422_c_3_CountsAsDisposition", [IrsSourceIds.USC_s422__c_3]),
      ClauseCitation("Clause_422_a_1_MeetsHoldingPeriod", [IrsSourceIds.USC_s422__a]),
      ClauseCitation("Clause_422_a_2_MeetsEmploymentPeriod", [IrsSourceIds.USC_s422__a, IrsSourceIds.USC_s422__c_6]),
      ClauseCitation("Clause_422_a_IsQualifyingDisposition", [IrsSourceIds.USC_s422__a]),
      ClauseCitation("Clause_56_b_3_ValidAmt83bElection", [IrsSourceIds.USC_s56__b_3, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b01]),
      ClauseCitation("Clause_56_b_3_SameYearDispositionApplies", [IrsSourceIds.USC_s56__b_3, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02]),
      ClauseCitation("Clause_56_b_3_AmtLine2iAdjustment", [IrsSourceIds.USC_s56__b_3, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b01]),
      ClauseCitation("Clause_56_b_3_AmtBasisAfterExercise", [IrsSourceIds.USC_s56__b_3, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2i_exercise_of_incentive_stock_options__b02]),
      ClauseCitation("Clause_56_b_3_EffectivePriorAmtSpread", [IrsSourceIds.USC_s56__b_3]),
      ClauseCitation("Clause_422_c_2_UncappedOrdinaryIncome", [IrsSourceIds.USC_s422__c_2]),
      ClauseCitation("Clause_422_c_2_DisqOrdinaryIncome", [IrsSourceIds.USC_s422__c_2, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b03, IrsSourceIds.CORPUS_irs_6251_inst_2025__line_2k_disposition_of_property__b04])
    ]
  }

  function Coverage(): TaxCore.ModuleCoverage {
    ModuleCoverage(
      "IRC_083_422_EquityComp",
      [
        IrsSourceIds.SEC_USC_s83,
        IrsSourceIds.SEC_USC_s422,
        IrsSourceIds.SEC_USC_s56,
        IrsSourceIds.SEC_CFR_s1_83_1,
        IrsSourceIds.SEC_CFR_s1_83_2,
        IrsSourceIds.SEC_CFR_s1_83_3,
        IrsSourceIds.SEC_CFR_s1_83_7
      ],
      ClauseCitations(),
      [
        // IRC § 83 out-of-scope blocks
        OutOfScopeBlock(IrsSourceIds.USC_s83__c, "Definitions of substantial risk of forfeiture, transferability, and § 16(b) insider-trading deferrals are upstream vesting facts."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__d_1, "Nonlapse restriction formula-price valuation rules are applied upstream when determining FMV."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__d_2, "Noncompensatory vs compensatory cancellation of nonlapse restrictions is outside standard RSU/ISO scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__e, "Section 83 applicability carve-outs (§ 421 ISOs, qualified trusts, non-RAFMV options) route transactions to their respective sub-parts."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__f, "Holding period start-date determination for capital gains is modeled upstream in Schedule D."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__g, "Tax-free corporate reorganization exchanges of restricted property (§§ 354/355/356/1036) are outside individual equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__h, "Employer compensation deduction timing applies to the corporate payor, not the individual taxpayer."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_1, "Section 83(i) qualified equity grant 5-year deferral election is outside individual core scope (flag bars ISO treatment)."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_1_A, "Section 83(i)(1)(A) inclusion timing applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_1_B, "Section 83(i)(1)(B) earliest-event year triggers apply only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_A, "Qualified stock definition applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_B, "Cash-out / sell-to-employer limitation applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C, "Eligible corporation heading applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_i, "80% broad-based grant requirement applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_ii, "Same rights and privileges test applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_iii, "Excluded part-time employee definition applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_2_C_iv, "Pre-2018 transitional rule applies only to historical § 83(i) plans."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3, "Qualified/excluded employee heading applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3_A, "Qualified employee definition applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_3_B, "1%-owner / CEO / CFO / top-4 officer exclusion applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_A, "30-day election deadline for § 83(i) applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_B, "Limitations barring § 83(i) when § 83(b) made or stock traded apply only to out-of-scope § 83(i)."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_i, "Deferral stock redemption definition applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_ii, "Individual deferral stock exclusion applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_iii, "Purchase of all outstanding deferral stock exception applies only to out-of-scope § 83(i)."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_4_C_iv, "Corporate reporting of deferral stock applies only to out-of-scope § 83(i)."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_5, "Controlled-group aggregation applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_6, "Employer notice requirement applies only to out-of-scope § 83(i) deferral elections."),
        OutOfScopeBlock(IrsSourceIds.USC_s83__i_7, "Statutory rule that § 83(b) does not apply to RSUs is an upstream grant classification fact."),
        // IRC § 422 remaining block
        OutOfScopeBlock(IrsSourceIds.USC_s422__c_4, "Permissible option plan provisions (stock-swap payment, cash bonuses) are upstream plan-design facts."),
        // IRC § 56 blocks outside § 56(b)(3) ISO AMT adjustment (handled in IRC_055_AMT / IRC_179 / etc.)
        OutOfScopeBlock(IrsSourceIds.USC_s56__a, "General AMT adjustments heading; non-ISO AMT adjustments are modeled in IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_A, "AMT depreciation adjustment (Form 6251 line 2l) is outside equity-compensation module scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_B, "AMT depreciation exceptions (§ 168(f)) are outside equity-compensation module scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_C, "Pre-1987 transitional AMT depreciation rules are outside equity-compensation module scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_1_D, "Public utility normalization rules are outside individual equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_2, "Mining exploration and development cost AMT adjustments are outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_3, "Long-term contract percentage-of-completion AMT adjustments are outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_4, "Alternative tax net operating loss deduction (ATNOLD) is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_5, "Certified pollution control facility AMT amortization is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_6, "AMT adjusted basis for depreciable/mining assets is outside ISO equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__a_7, "Alcohol fuel credit § 87 exclusion for AMT is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b, "Individual AMT adjustments heading; non-ISO individual AMT adjustments belong to IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_A, "AMT disallowance of state/local taxes and miscellaneous deductions is modeled in IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_B, "AMT qualified housing interest adjustment is modeled in IRC_055_AMT / Form 6251."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_C, "AMT state tax refund recovery exclusion is modeled in IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_D, "AMT disallowance of standard deduction and personal exemptions is modeled in IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_1_E, "Inapplicability of § 68 itemized phaseout for AMT is modeled in IRC_055_AMT."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_A, "Circulation and R&E expenditure AMT amortization is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_B, "Loss allowance on R&E/circulation property for AMT is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__b_2_C, "Material-participation R&E exception for AMT is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__c, "Repealed corporate ACE adjustment (TCJA Pub. L. 115-97) has no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_1, "ATNOLD definition heading is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_1_A, "ATNOLD 90% limitation formula is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_1_B, "ATNOLD adjustment rules are outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__d_2, "Post-1986 ATNOLD carryover computation is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__e, "Qualified housing interest definition heading is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__e_1, "Qualified housing interest acquisition/refinance definition is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__e_2, "Qualified dwelling definition is outside equity-compensation scope."),
        OutOfScopeBlock(IrsSourceIds.USC_s56__e_3, "Pre-1982 qualified housing indebtedness grandfather rule is outside equity-compensation scope."),
        // Treas. Reg. § 1.83-1 remaining blocks
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__a_2, "Split-dollar and life insurance protection cost rules under § 61/§ 1.61-22 are outside equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__a_3, "Cross-references to employer deduction (§ 1.83-6) and nonexempt trusts (§ 402(b)) are outside individual scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__b_2, "Ordinary gain/loss on forfeiture of nonvested property without § 83(b) election is outside this module's snapshot."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__b_3, "Substituted nonvested property exchange deferral is outside single-grant equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__c, "Non-arm's-length disposition of nonvested property (gift/family transfer) is outside core equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__c_p2, "Illustrative example of non-arm's-length spousal transfer applies only to out-of-scope § 1.83-1(c)."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__d, "Income in respect of a decedent (§ 691) upon death while nonvested is outside living-taxpayer scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__e, "Forfeiture after substantial vesting pursuant to a lapse restriction is outside core equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_1__f, "Introductory heading for § 1.83-1(f) examples (Examples 1-3 are cited directly above)."),
        // Treas. Reg. § 1.83-2 procedural blocks
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__c, "Manner of filing written § 83(b) statement with IRS office is procedural, captured via election83bFiled."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__d, "Submitting copy of § 83(b) statement to employer is procedural, outside return arithmetic."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__e, "Required statement contents (name, TIN, description, FMV) are procedural compliance facts."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__f, "Commissioner consent for revocation upon mistake of fact within 60 days is procedural."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_2__g, "Post-2016 effective date removing return-attachment requirement for § 83(b) is procedural."),
        // Treas. Reg. § 1.83-3 definitional blocks (evaluated upstream into Sec83Facts booleans)
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_1, "Definition of property transfer (beneficial ownership) is an upstream factual predicate (transferredInTaxYear)."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_2, "Option grant not treated as transfer of underlying property is an upstream classification rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_3, "Mandatory return-upon-termination transfer test is an upstream factual classification."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_4, "Nonrecourse note similarity-to-option test is an upstream factual classification."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_5, "Surrender-price vs FMV transfer indicator is an upstream factual classification."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_6, "Risk-of-loss transfer indicator is an upstream factual classification."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7, "Introductory heading for § 1.83-3(a)(7) transfer examples."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex1, "Illustrative transfer example 1 is an upstream factual classification guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex2, "Illustrative nonrecourse note example 2 is an upstream factual classification guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex3, "Illustrative mandatory-return example 3 is an upstream factual classification guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex4, "Illustrative buyback example 4 is an upstream factual classification guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__a_7_ex5, "Illustrative below-FMV repurchase example 5 is an upstream factual classification guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__b, "Definition of substantially vested vs nonvested is supplied upstream via vestsInTaxYear."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_1, "Substantial risk of forfeiture definition is an upstream vesting fact."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_1_p2, "Nonlapse restriction not constituting SRF is an upstream vesting classification."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_2, "Illustrations of service/performance SRF conditions are upstream factual guides."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_2_p2, "Noncompete covenant SRF facts-and-circumstances test is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_3, "Controlling-shareholder SRF enforcement test is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_3_p2, "Illustration of controlling-shareholder SRF enforcement is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4, "Introductory heading for § 1.83-3(c)(4) SRF examples."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex1, "Illustrative 2-year service SRF example 1 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex2, "Illustrative IPO-condition SRF example 2 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex3, "Illustrative graded-vesting SRF example 3 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex4, "Illustrative graded-vesting schedule example 4 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex4_p2, "Table for graded-vesting example 4 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex5, "Illustrative noncompete SRF example 5 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex6, "Illustrative underwriter lock-up example 6 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex6_p2, "Conclusion of lock-up example 6 (no SRF) is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex7, "Illustrative Rule 10b-5 blackout example 7 is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__c_4_ex7_p2, "Conclusion of Rule 10b-5 example 7 (no SRF) is an upstream factual guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__d, "Transferability of property definition is supplied upstream via vestsInTaxYear."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__e, "Definition of property (excluding unfunded unsecured promises / RSUs prior to settlement) is upstream."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__e_p2, "Life insurance contract cash surrender value property rule is outside equity-comp scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__f, "In-connection-with-performance-of-services definition is an upstream factual predicate."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__g, "Definition of amount paid (money or property) is supplied upstream via amountPaid."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__h, "Nonlapse restriction definition is applied upstream in FMV determination."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__i, "Lapse restriction definition (ignored in FMV) is applied upstream in FMV determination."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_1, "Section 16(b) insider short-swing profit SRF deferral rule is reflected upstream in vestsInTaxYear."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2, "Introductory heading for § 1.83-3(j)(2) § 16(b) examples."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex1, "Illustrative § 16(b) example 1 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex1_p2, "Computation of § 16(b) example 1 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex2, "Illustrative non-insider example 2 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex3, "Illustrative § 16(b) example 3 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4, "Illustrative NSO exercise § 16(b) example 4 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4_p2, "Expiration analysis in § 16(b) example 4 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__j_2_ex4_p3, "Non-exempt purchase analysis in § 16(b) example 4 is an upstream vesting timing guide."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__k, "Historical Pooling-of-Interests accounting restriction rule is obsolete and outside scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_3__l, "January 1, 2013 effective date of § 1.83-3 amendments is a transitional date rule."),
        // Treas. Reg. § 1.83-7 NSO blocks (standard NSOs without readily ascertainable FMV at grant route through § 83(a)/(b) at exercise)
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a, "Nonstatutory option grant-vs-exercise routing; exercised NSOs are modeled via Sec83Facts."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a_1, "Related-person family attribution for non-arm's-length NSO transfer is outside core scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a_2, "Common-control business attribution for NSO transfer is outside core scope."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__a_p2, "Exercise and arm's-length disposition of NSOs route directly through Sec83Facts (§ 83(a)/(b))."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_1, "Actively traded option readily ascertainable FMV test is an upstream grant-time valuation fact."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_2, "Non-actively-traded option four-part readily ascertainable FMV test is an upstream valuation fact."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3, "Option privilege valuation concept is an upstream grant-time valuation fact."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_p2, "Option privilege fair market value factors are upstream grant-time valuation facts."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_i, "Underlying property ascertainability factor applies only to grant-time NSO valuation."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_ii, "Underlying property volatility factor applies only to grant-time NSO valuation."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__b_3_iii, "Option exercise period length factor applies only to grant-time NSO valuation."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__c, "Reserved regulatory paragraph with no operative Tax Year 2025 rule."),
        OutOfScopeBlock(IrsSourceIds.CFR_s1_83_7__d, "July 2, 2003 applicability date of § 1.83-7 is a historical effective-date rule.")
      ]
    )
  }
}
