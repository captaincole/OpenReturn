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

module IRC_083_422_EquityComp {
  import opened TaxCore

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
    "usc-26-2025::sec::s56::b-3",
    "irs-6251-inst-2025::sec::line-2i-exercise-of-incentive-stock-options::b02",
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
    disposedArmsLengthBeforeVest: bool,    // s83::a final sentence exception
    fmvAtTransfer: Dollars,                // Without regard to lapse restrictions (s83::b(1)(A))
    fmvAtVest: Dollars,                    // Without regard to lapse restrictions (s83::a(1))
    amountPaid: Dollars,                   // Amount paid for property (s83::a(2), s83::b(1)(B))
    election83bFiled: bool,                // Election made in prescribed manner (s83::b(2))
    election83bDaysAfterTransfer: int,     // Days after transfer date (0 = transfer date)
    priorYear83bValid: bool,               // Valid § 83(b) election already made in prior year
    priorYear83bIncomeIncluded: Dollars,   // Ordinary income previously included under § 83(b)
    forfeitedAfter83b: bool                // Property subsequently forfeited (s83::b(1))
  )

  // § 422(b) & (c)(1)/(c)(5) Incentive Stock Option qualification facts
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
    election83iMade: bool                  // s422::b-cont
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
    // § 83(a) / § 83(b)
    sec83bElectionValid: bool,
    sec83OrdinaryIncome: Dollars,
    sec83TaxBasis: Dollars,
    sec83ForfeitureDeduction: Dollars,

    // § 422 ISO Qualification & Disposition Classification
    isoQualifiesUnder422b: bool,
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

  // usc-26-2025::sec::s83::b — Paragraph (2): election filed not later than 30 days after transfer.
  predicate Clause_83_b_2_IsValidElection(s: Sec83Facts) {
    s.present &&
    s.transferredInTaxYear &&
    s.election83bFiled &&
    0 <= s.election83bDaysAfterTransfer <= SEC_83B_MAX_FILING_DAYS
  }

  // usc-26-2025::sec::s83::b — Paragraph (1): excess of FMV at transfer over amount paid (floored at 0).
  function Clause_83_b_1_TransferIncome(s: Sec83Facts): Dollars {
    Pos(s.fmvAtTransfer - s.amountPaid)
  }

  // usc-26-2025::sec::s83::a — Final sentence: arm's-length disposition before rights vest.
  predicate Clause_83_a_ArmsLengthPreVestException(s: Sec83Facts) {
    s.disposedArmsLengthBeforeVest
  }

  // usc-26-2025::sec::s83::a — General rule: excess of FMV at vest over amount paid (floored at 0).
  function Clause_83_a_VestIncome(s: Sec83Facts): Dollars {
    Pos(s.fmvAtVest - s.amountPaid)
  }

  // usc-26-2025::sec::s83::a & usc-26-2025::sec::s83::b — Current-year ordinary compensation income.
  function Expected_Sec83_OrdinaryIncome(s: Sec83Facts): Dollars {
    if !s.present then 0
    else if s.priorYear83bValid then 0
    else if Clause_83_b_2_IsValidElection(s) then Clause_83_b_1_TransferIncome(s)
    else if Clause_83_a_ArmsLengthPreVestException(s) then 0
    else if s.vestsInTaxYear then Clause_83_a_VestIncome(s)
    else 0
  }

  // usc-26-2025::sec::s83::a & usc-26-2025::sec::s83::b — Tax basis = amountPaid + ordinary income included.
  function Expected_Sec83_TaxBasis(s: Sec83Facts): Dollars {
    if !s.present then 0
    else if s.priorYear83bValid then s.amountPaid + Pos(s.priorYear83bIncomeIncluded)
    else s.amountPaid + Expected_Sec83_OrdinaryIncome(s)
  }

  // usc-26-2025::sec::s83::b — Paragraph (1): no deduction allowed upon subsequent forfeiture after § 83(b).
  function Clause_83_b_1_ForfeitureDeduction(s: Sec83Facts): Dollars {
    if s.present && (s.priorYear83bValid || Clause_83_b_2_IsValidElection(s)) && s.forfeitedAfter83b
    then 0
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
    r.isoQualifiesUnder422b == Clause_422_b_IsIncentiveStockOption(f.isoGrant) &&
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
    CheckBoolEq("IRC § 83(b)(2)", "s83::b", "§ 83(b) election validity (within 30 days of transfer)", Clause_83_b_2_IsValidElection(f.sec83), r.sec83bElectionValid) +
    CheckEq("IRC § 83(a)/(b)", "s83::a", "§ 83 ordinary compensation income", Expected_Sec83_OrdinaryIncome(f.sec83), r.sec83OrdinaryIncome) +
    CheckEq("IRC § 83(a)/(b)", "s83::a", "§ 83 tax basis (amountPaid + ordinaryIncome)", Expected_Sec83_TaxBasis(f.sec83), r.sec83TaxBasis) +
    CheckEq("IRC § 83(b)(1)", "s83::b", "§ 83(b) subsequent forfeiture deduction must be $0", Clause_83_b_1_ForfeitureDeduction(f.sec83), r.sec83ForfeitureDeduction) +
    CheckBoolEq("IRC § 422(b)", "s422::b", "ISO qualification under § 422(b)", Clause_422_b_IsIncentiveStockOption(f.isoGrant), r.isoQualifiesUnder422b) +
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

  // Theorem 1: Valid § 83(b) election strictly requires filing within 0..30 days of transfer.
  lemma Lemma_83b_ValidRequires30Days(s: Sec83Facts)
    ensures Clause_83_b_2_IsValidElection(s) ==>
              0 <= s.election83bDaysAfterTransfer <= 30 && s.election83bFiled && s.transferredInTaxYear
    ensures s.election83bDaysAfterTransfer > 30 ==> !Clause_83_b_2_IsValidElection(s)
    ensures s.election83bDaysAfterTransfer < 0 ==> !Clause_83_b_2_IsValidElection(s)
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
    var g := IsoGrantTerms(true, true, true, true, 10, 10, 10, false, true, false, false, false);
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
    ensures var g := IsoGrantTerms(true, true, true, true, 10, 10, 10, false, true, false, false, false);
            var e := IsoExerciseFacts(true, 1000, 2500, 2500, false, true, false, 0, false, false, false);
            Clause_56_b_3_AmtLine2iAdjustment(g, e, DEFAULT_POLICY) == 1500
    ensures var g := IsoGrantTerms(true, true, true, true, 10, 100, 100, false, true, false, false, false);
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
}
