import «schedule1ACore.types»
import TaxCode.Individual.B.Deductions

/-!
# Formal equivalence: OpenReturn Schedule 1-A (OBBBA Additional Deductions) ↔ Lexifina `TaxCode.Individual.B.Deductions`

Proves exact universal equivalence between OpenReturn's Schedule 1-A Parts II–V
(`engine/src/federal/schedule-1-a/core.ts`, extracted via LemmaScript) and
Lexifina's TY2025 US federal model (`Pub. L. 119-21`):

1. `openreturn_seniorPerPerson_eq_lexifina`: Enhanced senior deduction per
   qualifying person (`IRC § 151(d)(5)(C)`) equals `B.seniorPerPerson` for all
   5 filing statuses and all integer MAGIs.
2. `openreturn_seniorDeduction_eq_lexifina`: Total senior deduction (Part V
   line 37, including MFS ineligibility and SSN/age-65 rules) equals
   `B.seniorDeduction` for all households and all MAGIs.
3. `openreturn_tipsDeduction_eq_lexifina`: Qualified tips deduction (Part II
   line 13, `IRC § 224`, whole-thousand step-down) equals `B.tipsDeduction`
   for all households and all MAGIs.
4. `openreturn_overtimeDeduction_eq_lexifina`: Qualified overtime deduction
   (Part III line 21, `IRC § 225`, whole-thousand step-down) equals
   `B.overtimeDeduction` for all households and all MAGIs.
5. `openreturn_carLoanDeduction_eq_lexifina`: Qualified passenger vehicle loan
   interest deduction (Part IV line 30, `IRC § 163(h)(4)`, ceiling-thousand
   step-up, MFS eligible) equals `B.carLoanDeduction` for all households and
   all MAGIs.
-/

open TaxCode.Individual
open TaxCode.Individual.B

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

private theorem wholeQuotient_eq_ediv (n d : Int) (hd : d > 0) (hn : n ≥ 0) :
    wholeQuotient n d = n / d := by
  have h := wholeQuotient_spec n d hd hn
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_seniorPerPerson_eq_lexifina (fs : FilingStatus) (magi : Int) :
    Pure.seniorPerPerson fs magi = B.seniorPerPerson (toLexifina fs) magi := by
  unfold Pure.seniorPerPerson Pure.seniorThreshold Pure.seniorPhaseOut
    SENIOR_AMOUNT SENIOR_THRESHOLD SENIOR_THRESHOLD_MFJ
    B.seniorPerPerson B.seniorThreshold roundDollar
  cases fs <;> simp [toLexifina, atLeast_eq_max]
  all_goals
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    rfl

theorem openreturn_seniorDeduction_eq_lexifina (h : Household) (magi : Int) (facts : B.Facts)
    (fs : FilingStatus) (hfs : toLexifina fs = h.filing) :
    Pure.seniorDeduction fs magi
      (decide (h.head.age ≥ 65) && facts.headSsn)
      (match h.spouse with | some s => decide (s.age ≥ 65) && facts.spouseSsn | none => false) =
    B.seniorDeduction h magi facts := by
  unfold Pure.seniorDeduction B.seniorDeduction B.seniorCount
  rw [openreturn_seniorPerPerson_eq_lexifina, hfs]
  cases fs <;> simp [toLexifina] at hfs ⊢
  all_goals
    rw [← hfs]
    cases hsp : h.spouse with
    | none =>
      by_cases ha : h.head.age ≥ 65 <;> cases facts.headSsn <;> simp [ha]
    | some s =>
      by_cases ha : h.head.age ≥ 65 <;> by_cases hsa : s.age ≥ 65 <;>
        cases facts.headSsn <;> cases facts.spouseSsn <;> simp [ha, hsa]

theorem openreturn_tipsDeduction_eq_lexifina (h : Household) (magi : Int) (facts : B.Facts)
    (fs : FilingStatus) (hfs : toLexifina fs = h.filing) :
    Pure.tipsDeduction fs h.qualifiedTips magi facts.earnerSsn =
    B.tipsDeduction h magi facts := by
  unfold Pure.tipsDeduction Pure.wholeThousandSteps
    TIPS_LIMIT TIPS_THRESHOLD TIPS_THRESHOLD_JOINT TIPS_REDUCTION_PER_STEP PHASE_OUT_STEP
    B.tipsDeduction B.tipsReduction B.tipsThreshold
  rw [← hfs]
  cases fs <;> cases facts.earnerSsn <;> simp [toLexifina, atLeast_eq_max, atMost_eq_min]
  all_goals
    rw [wholeQuotient_eq_ediv _ 1000 (by omega) (by omega)]
    omega

theorem openreturn_overtimeDeduction_eq_lexifina (h : Household) (magi : Int) (facts : B.Facts)
    (fs : FilingStatus) (hfs : toLexifina fs = h.filing) :
    Pure.overtimeDeduction fs h.qualifiedOvertime magi facts.earnerSsn =
    B.overtimeDeduction h magi facts := by
  unfold Pure.overtimeDeduction Pure.wholeThousandSteps
    OVERTIME_LIMIT OVERTIME_LIMIT_JOINT OVERTIME_THRESHOLD OVERTIME_THRESHOLD_JOINT
    OVERTIME_REDUCTION_PER_STEP PHASE_OUT_STEP
    B.overtimeDeduction B.overtimeCap B.tipsReduction B.tipsThreshold
  rw [← hfs]
  cases fs <;> cases facts.earnerSsn <;> simp [toLexifina, atLeast_eq_max, atMost_eq_min]
  all_goals
    rw [wholeQuotient_eq_ediv _ 1000 (by omega) (by omega)]
    omega

theorem openreturn_carLoanDeduction_eq_lexifina (h : Household) (magi : Int) (facts : B.Facts)
    (fs : FilingStatus) (hfs : toLexifina fs = h.filing) :
    Pure.carLoanDeduction fs h.carLoanInterest magi facts.vinReported =
    B.carLoanDeduction h magi facts := by
  unfold Pure.carLoanDeduction Pure.ceilingThousandSteps
    CAR_LOAN_LIMIT CAR_LOAN_THRESHOLD CAR_LOAN_THRESHOLD_JOINT CAR_LOAN_REDUCTION_PER_STEP
    PHASE_OUT_STEP B.carLoanDeduction B.carReduction B.carThreshold
  rw [← hfs]
  cases fs <;> cases facts.vinReported <;> simp [toLexifina, atLeast_eq_max, atMost_eq_min]
  all_goals
    rw [stepsOf_eq_ceilDiv _ 1000 (by omega)]
    omega

#print axioms openreturn_seniorPerPerson_eq_lexifina
#print axioms openreturn_seniorDeduction_eq_lexifina
#print axioms openreturn_tipsDeduction_eq_lexifina
#print axioms openreturn_overtimeDeduction_eq_lexifina
#print axioms openreturn_carLoanDeduction_eq_lexifina
