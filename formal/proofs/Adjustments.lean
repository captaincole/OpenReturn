import «adjustmentsCore.types»
import TaxCode.Individual.A.Adjustments

/-!
# Formal equivalence: OpenReturn Schedule 1 Adjustments ↔ Lexifina `TaxCode.Individual.A.Adjustments`

Proves exact universal equivalence between OpenReturn's Schedule 1 Part II
above-the-line adjustments (`engine/src/federal/schedule-1/adjustmentsCore.ts`,
extracted via LemmaScript) and Lexifina's TY2025 US federal model
(`IRC §§ 62(a)(2)(D), 219, 221`):

1. `openreturn_educatorDeduction_single_eq_lexifina`: For non-MFJ returns,
   Schedule 1 line 11 (`educatorDeductionTotal`) equals `A.educatorDeduction`
   for all paid amounts; on MFJ returns, `openreturn_educatorDeduction_joint_le_lexifina`
   shows each spouse's `$300` cap never exceeds Lexifina's combined `$600` upper bound.
2. `openreturn_iraLine7_eq_lexifina`: For Single, HOH, and MFS (living apart
   or together), covered or uncovered, under-50 or 50+, Form 1040 IRA Deduction
   Worksheet line 7 (`iraWorksheetLine7`) equals `A.personLimit` (`IRC § 219(g)`)
   for all integer MAGIs.
3. `openreturn_iraLine7_qss_eq_lexifina_irs`: For Qualifying Surviving Spouse,
   `iraWorksheetLine7` equals Lexifina's IRS Pub. 590-A Table 1-2 reading
   (`A.iraApplicableAmountIRS` / `A.iraRangeIRS`, `$126,000–$146,000`) for all MAGIs.
4. `openreturn_iraDeductionSingle_eq_lexifina`: For Single, HOH, and MFS, full
   line 12 IRA deduction equals `A.iraDeduction` for all households and MAGIs.
5. `openreturn_studentLoanInterest_eq_lexifina`: Schedule 1 line 21
   (`studentLoanInterestWholeDollars`, `IRC § 221`) equals `A.studentLoanDeduction`
   for all 5 filing statuses, dependent flags, interest amounts, and MAGIs.
-/

open TaxCode.Individual
open TaxCode.Individual.A

def toLexifina : FilingStatus → Filing
  | .single => .single
  | .married_filing_jointly => .mfj
  | .married_filing_separately => .mfs
  | .head_of_household => .hoh
  | .qualifying_surviving_spouse => .qss

private theorem roundRatio_eq_fdiv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have h := roundRatio_spec n d hd
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ 2 * d by omega]

private theorem stepsOf_eq_ceilDiv (x d : Int) (hd : d > 0) :
    stepsOf x d = (x + d - 1) / d := by
  have h := stepsOf_spec x d hd
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_educatorDeduction_single_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) (hnmfj : fs ≠ .married_filing_jointly) :
    Pure.educatorDeductionTotal fs h.educatorExpenses 0 = A.educatorDeduction h := by
  unfold Pure.educatorDeductionTotal Pure.educatorAllowed EDUCATOR_EXPENSE_LIMIT_2025
    A.educatorDeduction A.educatorLimit2025
  rw [← hfs]
  cases fs <;> simp [toLexifina, atLeast_eq_max, atMost_eq_min] at hnmfj ⊢ <;> omega

theorem openreturn_educatorDeduction_joint_le_lexifina (h : Household)
    (hmfj : h.filing = .mfj) (hsp : h.spouse.isSome = true) (tp sp : Int)
    (htp : 0 ≤ tp) (hsp0 : 0 ≤ sp) (hsum : tp + sp = h.educatorExpenses) :
    Pure.educatorDeductionTotal .married_filing_jointly tp sp ≤ A.educatorDeduction h := by
  unfold Pure.educatorDeductionTotal Pure.educatorAllowed EDUCATOR_EXPENSE_LIMIT_2025
    A.educatorDeduction A.educatorLimit2025
  simp [hmfj, hsp, atLeast_eq_max, atMost_eq_min]
  omega

theorem openreturn_iraLine7_eq_lexifina (fs : FilingStatus)
    (hfs : fs = .single ∨ fs = .head_of_household ∨ fs = .married_filing_separately)
    (age : Nat) (covered livedApart : Bool) (magi : Int) :
    Pure.iraWorksheetLine7 fs covered (decide (50 ≤ age)) livedApart magi =
    A.personLimit age (toLexifina fs) livedApart (if covered then .self else .none) magi := by
  unfold Pure.iraWorksheetLine7 Pure.iraDollarLimit
    IRA_LIMIT_UNDER_50 IRA_LIMIT_50_OR_OLDER IRA_SINGLE_OR_APART_TOP IRA_QSS_TOP
    IRA_MFS_WITH_SPOUSE_TOP IRA_RANGE_SINGLE IRA_RANGE_QSS IRA_MINIMUM_PHASEOUT_LIMIT
    A.personLimit A.iraDollarLimit A.iraApplicableAmount A.iraRange
    A.reducedLimit A.phaseReduction
  rcases hfs with rfl | rfl | rfl
  all_goals
    cases covered <;> cases livedApart <;> by_cases h50 : 50 ≤ age
    all_goals
      simp [toLexifina, h50, atLeast_eq_max]
      try
        repeat' split
        all_goals
          try rw [stepsOf_eq_ceilDiv _ 100000 (by omega)]
          omega

theorem openreturn_iraLine7_qss_eq_lexifina_irs (age : Nat) (covered livedApart : Bool) (magi : Int) :
    Pure.iraWorksheetLine7 .qualifying_surviving_spouse covered (decide (50 ≤ age)) livedApart magi =
    match A.iraApplicableAmountIRS .qss livedApart (if covered then .self else .none) with
    | none => A.iraDollarLimit age
    | some s => A.reducedLimit (A.iraDollarLimit age) (magi - s)
        (A.iraRangeIRS .qss (if covered then .self else .none)) := by
  unfold Pure.iraWorksheetLine7 Pure.iraDollarLimit
    IRA_LIMIT_UNDER_50 IRA_LIMIT_50_OR_OLDER IRA_SINGLE_OR_APART_TOP IRA_QSS_TOP
    IRA_MFS_WITH_SPOUSE_TOP IRA_RANGE_SINGLE IRA_RANGE_QSS IRA_MINIMUM_PHASEOUT_LIMIT
    A.iraApplicableAmountIRS A.iraApplicableAmount A.iraRangeIRS A.iraRange A.iraDollarLimit
  cases covered
  · by_cases h50 : 50 ≤ age <;> simp [h50]
  · by_cases h50 : 50 ≤ age
    · simp only [h50, ↓reduceIte, decide_true, beq_self_eq_true, Bool.and_self, not_true_eq_false]
      by_cases hhi : 146000 ≤ magi
      · simp [hhi, A.reducedLimit, A.phaseReduction, show ¬(magi - 126000 ≤ 0) by omega]
        split <;> omega
      · by_cases hlo : magi ≤ 126000
        · simp [hhi, show 20000 ≤ 146000 - magi by omega, A.reducedLimit, A.phaseReduction,
            show magi - 126000 ≤ 0 by omega]
        · simp only [hhi, show ¬(20000 ≤ 146000 - magi) by omega, ↓reduceIte]
          rw [A.worksheet12_eq_8000_20000 (magi - 126000) (by omega) (by omega)]
          unfold A.worksheet12; dsimp only
          rw [atLeast_eq_max, stepsOf_eq_ceilDiv _ (10 * 20000) (by omega)]
          have heq : 146000 - magi = 20000 - (magi - 126000) := by omega
          rw [heq]; omega
    · simp only [h50, ↓reduceIte, decide_false, Bool.false_eq_true, beq_self_eq_true, Bool.and_self,
        not_true_eq_false]
      by_cases hhi : 146000 ≤ magi
      · simp [hhi, A.reducedLimit, A.phaseReduction, show ¬(magi - 126000 ≤ 0) by omega]
        split <;> omega
      · by_cases hlo : magi ≤ 126000
        · simp [hhi, show 20000 ≤ 146000 - magi by omega, A.reducedLimit, A.phaseReduction,
            show magi - 126000 ≤ 0 by omega]
        · simp only [hhi, show ¬(20000 ≤ 146000 - magi) by omega, ↓reduceIte]
          rw [A.worksheet12_eq_7000_20000 (magi - 126000) (by omega) (by omega)]
          unfold A.worksheet12; dsimp only
          rw [atLeast_eq_max, stepsOf_eq_ceilDiv _ (10 * 20000) (by omega)]
          have heq : 146000 - magi = 20000 - (magi - 126000) := by omega
          rw [heq]; omega

theorem openreturn_iraDeductionSingle_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing)
    (hstatus : fs = .single ∨ fs = .head_of_household ∨ fs = .married_filing_separately)
    (magi : Int) (livedApart : Bool) :
    Pure.iraDeductionSingle fs h.activeParticipant (decide (50 ≤ h.head.age)) livedApart magi
      (A.headWages h) (h.seIncome - A.halfSeTax h) h.iraContributions =
    A.iraDeduction h magi livedApart := by
  unfold Pure.iraDeductionSingle Pure.iraCompensation
    A.iraDeduction A.iraCoverage A.headCompensation
  rw [openreturn_iraLine7_eq_lexifina fs hstatus h.head.age h.activeParticipant livedApart magi, hfs]
  rcases hstatus with rfl | rfl | rfl <;>
    simp [toLexifina] at hfs ⊢ <;>
    simp [← hfs, atLeast_eq_max, atMost_eq_min] <;>
    omega

theorem openreturn_studentLoanInterest_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) (magi : Int) :
    Pure.studentLoanInterestWholeDollars fs h.canBeClaimedAsDependent h.studentLoanInterest magi =
    A.studentLoanDeduction h magi := by
  unfold Pure.studentLoanInterestWholeDollars
    STUDENT_LOAN_CAP STUDENT_LOAN_START_JOINT STUDENT_LOAN_START_OTHER
    STUDENT_LOAN_RANGE_JOINT STUDENT_LOAN_RANGE_OTHER
    A.studentLoanDeduction A.studentLoanPhase A.studentLoanCore A.studentLoanCap roundDollar
  rw [← hfs]
  have hcap : max 0 (min 2500 h.studentLoanInterest) = max 0 (min h.studentLoanInterest 2500) := by
    omega
  cases h.canBeClaimedAsDependent <;> cases fs <;>
    simp [toLexifina, atLeast_eq_max, atMost_eq_min, hcap]
  all_goals
    repeat' split
    all_goals
      try rw [roundRatio_eq_fdiv _ 30000 (by omega)]
      try rw [roundRatio_eq_fdiv _ 15000 (by omega)]
      omega

#print axioms openreturn_educatorDeduction_single_eq_lexifina
#print axioms openreturn_educatorDeduction_joint_le_lexifina
#print axioms openreturn_iraLine7_eq_lexifina
#print axioms openreturn_iraLine7_qss_eq_lexifina_irs
#print axioms openreturn_iraDeductionSingle_eq_lexifina
#print axioms openreturn_studentLoanInterest_eq_lexifina
