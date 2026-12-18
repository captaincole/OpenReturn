import «qbiCore.types»
import TaxCode.Individual.B.Deductions

/-!
# Formal equivalence: OpenReturn QBI Deduction (Form 8995 / 8995-A) ↔ Lexifina `TaxCode.Individual.B.Deductions`

Proves universal equivalence between OpenReturn's TY2025 Qualified Business
Income deduction core (`engine/src/federal/qbi/core.ts`, extracted via
LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 199A`):

1. `openreturn_qbiThreshold_eq_lexifina`: 2025 thresholds (`$394,600` MFJ, `$197,300`
   all others) match `B.qbiThreshold` across all 5 filing statuses.
2. `openreturn_qbiRange_eq_lexifina`: 2025 phase-in ranges (`$100,000` MFJ, `$50,000`
   all others) match `B.qbiRange` across all 5 filing statuses.
3. `openreturn_sstbShare_close_to_lexifina`: Schedule A (Form 8995-A) SSTB
   applicable share equals `B.sstbShare` outside the phase-in range and stays
   within `$0` to `+$1` inside the range (Form 8995-A Schedule A rounds half-up
   to whole dollars while `B.sstbShare` uses truncating integer division).
4. `openreturn_qbiPhaseIn_eq_lexifina`: Form 8995-A Part III W-2/UBIA phase-in
   (using the 5-decimal ratio scale `100,000`) equals `B.qbiPhase` **exactly**
   for all filing statuses, taxable incomes, 20%-QBI amounts, and wage limits.
5. `openreturn_qbiComponent_eq_lexifina`: Form 8995-A Part II/III QBI component
   equals `B.qbiComponent` **exactly** for all inputs.
6. `openreturn_qbiDeduction_nonSstb_eq_lexifina`: Full single-business non-SSTB
   QBI deduction equals `B.qbiDeduction` **exactly** for all households,
   taxable incomes, net capital gains, QBI, W-2 wages, and UBIA.
7. `openreturn_qbiDeduction_sstb_outsideRange_eq_lexifina`: Full single-business
   SSTB QBI deduction equals `B.qbiDeduction` **exactly** at/below the threshold
   and at/above the end of the phase-in range.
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

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

private theorem roundDollar_le_self_of_mul_le (d e R : Int) (hd : 0 ≤ d) (hR : 0 < R) (he : e ≤ R) :
    (2 * (d * e) + R) / (2 * R) ≤ d := by
  have hmul : d * e ≤ d * R := Int.mul_le_mul_of_nonneg_left he hd
  have hle : 2 * (d * e) + R ≤ d * (2 * R) + R := by
    have : d * (2 * R) = 2 * (d * R) := by rw [Int.mul_left_comm]
    omega
  rw [Int.ediv_le_iff_le_mul (by omega)]
  have : d * (2 * R) = 2 * (d * R) := by rw [Int.mul_left_comm]
  omega

theorem openreturn_qbiThreshold_eq_lexifina (fs : FilingStatus) :
    Pure.qbiThreshold2025 fs = B.qbiThreshold (toLexifina fs) := by
  cases fs <;> rfl

theorem openreturn_qbiRange_eq_lexifina (fs : FilingStatus) :
    Pure.qbiRange2025 fs = B.qbiRange (toLexifina fs) := by
  cases fs <;> rfl

theorem openreturn_sstbShare_close_to_lexifina (fs : FilingStatus) (ti x : Int) :
    B.sstbShare (toLexifina fs) ti x ≤ Pure.sstbShare2025 fs ti x ∧
    Pure.sstbShare2025 fs ti x ≤ B.sstbShare (toLexifina fs) ti x + 1 := by
  unfold Pure.sstbShare2025 Pure.qbiThreshold2025 Pure.qbiRange2025
    Pure.qbiPhaseRatioScaled Pure.sstbApplicablePercentScaled Pure.sstbApplicableAmount
    QBI_THRESHOLD_JOINT_2025 QBI_THRESHOLD_OTHER_2025
    QBI_RANGE_JOINT_2025 QBI_RANGE_OTHER_2025 QBI_PHASE_SCALE
    B.sstbShare B.qbiThreshold B.qbiRange
  cases fs
  all_goals
    simp only [toLexifina, atLeast_eq_max, reduceCtorEq, ↓reduceIte]
  · -- single
    by_cases hlo : ti ≤ 197300
    · simp only [hlo, ↓reduceIte]; omega
    · by_cases hhi : 197300 + 50000 ≤ ti
      · simp only [hlo, hhi, show ¬(ti < 197300 + 50000) by omega, ↓reduceIte]; omega
      · simp only [hlo, hhi, show ti < 197300 + 50000 by omega,
          show ¬((50000 : Int) ≤ 0) by omega, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 50000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
        have hsc : max 0 (100000 - (2 * ((ti - 197300) * 100000) + 50000) / (2 * 50000)) =
            2 * (197300 + 50000 - ti) := by omega
        rw [hsc, Int.mul_left_comm x 2 (197300 + 50000 - ti)]
        generalize x * (197300 + 50000 - ti) = y
        omega
  · -- married_filing_jointly
    by_cases hlo : ti ≤ 394600
    · simp only [hlo, ↓reduceIte]; omega
    · by_cases hhi : 394600 + 100000 ≤ ti
      · simp only [hlo, hhi, show ¬(ti < 394600 + 100000) by omega, ↓reduceIte]; omega
      · simp only [hlo, hhi, show ti < 394600 + 100000 by omega,
          show ¬((100000 : Int) ≤ 0) by omega, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 100000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
        have hsc : max 0 (100000 - (2 * ((ti - 394600) * 100000) + 100000) / (2 * 100000)) =
            394600 + 100000 - ti := by omega
        rw [hsc]
        generalize x * (394600 + 100000 - ti) = y
        omega
  · -- married_filing_separately
    by_cases hlo : ti ≤ 197300
    · simp only [hlo, ↓reduceIte]; omega
    · by_cases hhi : 197300 + 50000 ≤ ti
      · simp only [hlo, hhi, show ¬(ti < 197300 + 50000) by omega, ↓reduceIte]; omega
      · simp only [hlo, hhi, show ti < 197300 + 50000 by omega,
          show ¬((50000 : Int) ≤ 0) by omega, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 50000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
        have hsc : max 0 (100000 - (2 * ((ti - 197300) * 100000) + 50000) / (2 * 50000)) =
            2 * (197300 + 50000 - ti) := by omega
        rw [hsc, Int.mul_left_comm x 2 (197300 + 50000 - ti)]
        generalize x * (197300 + 50000 - ti) = y
        omega
  · -- head_of_household
    by_cases hlo : ti ≤ 197300
    · simp only [hlo, ↓reduceIte]; omega
    · by_cases hhi : 197300 + 50000 ≤ ti
      · simp only [hlo, hhi, show ¬(ti < 197300 + 50000) by omega, ↓reduceIte]; omega
      · simp only [hlo, hhi, show ti < 197300 + 50000 by omega,
          show ¬((50000 : Int) ≤ 0) by omega, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 50000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
        have hsc : max 0 (100000 - (2 * ((ti - 197300) * 100000) + 50000) / (2 * 50000)) =
            2 * (197300 + 50000 - ti) := by omega
        rw [hsc, Int.mul_left_comm x 2 (197300 + 50000 - ti)]
        generalize x * (197300 + 50000 - ti) = y
        omega
  · -- qualifying_surviving_spouse
    by_cases hlo : ti ≤ 197300
    · simp only [hlo, ↓reduceIte]; omega
    · by_cases hhi : 197300 + 50000 ≤ ti
      · simp only [hlo, hhi, show ¬(ti < 197300 + 50000) by omega, ↓reduceIte]; omega
      · simp only [hlo, hhi, show ti < 197300 + 50000 by omega,
          show ¬((50000 : Int) ≤ 0) by omega, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 50000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
        have hsc : max 0 (100000 - (2 * ((ti - 197300) * 100000) + 50000) / (2 * 50000)) =
            2 * (197300 + 50000 - ti) := by omega
        rw [hsc, Int.mul_left_comm x 2 (197300 + 50000 - ti)]
        generalize x * (197300 + 50000 - ti) = y
        omega

private theorem qbiPhaseIn_other (ti a b : Int) :
    (if ti ≤ 197300 then a
     else if ti ≤ 197300 + 50000 ∧ b < a then
       max (min a b)
         (a - roundRatio ((a - b) * roundRatio ((ti - 197300) * 100000) 50000) 100000)
     else min a b) =
    (if ti ≤ 197300 then a
     else if ti ≤ 197300 + 50000 ∧ b < a then
       a - roundDollar ((a - b) * (ti - 197300)) 50000
     else min a b) := by
  by_cases hlo : ti ≤ 197300
  · simp only [hlo, ↓reduceIte]
  · by_cases hmid : ti ≤ 197300 + 50000 ∧ b < a
    · simp only [hlo, hmid, and_self, ↓reduceIte]
      rw [roundRatio_eq_fdiv _ 50000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
      have hsc : (2 * ((ti - 197300) * 100000) + 50000) / (2 * 50000) = 2 * (ti - 197300) := by
        omega
      rw [hsc, Int.mul_left_comm (a - b) 2 (ti - 197300)]
      unfold roundDollar
      have hdiv : (2 * (2 * ((a - b) * (ti - 197300))) + 100000) / (2 * 100000) =
          (2 * ((a - b) * (ti - 197300)) + 50000) / (2 * 50000) := by
        generalize (a - b) * (ti - 197300) = y
        omega
      rw [hdiv]
      have hle := roundDollar_le_self_of_mul_le (a - b) (ti - 197300) 50000
        (by omega) (by omega) (by omega)
      omega
    · simp only [hlo, hmid, ↓reduceIte]

private theorem qbiPhaseIn_joint (ti a b : Int) :
    (if ti ≤ 394600 then a
     else if ti ≤ 394600 + 100000 ∧ b < a then
       max (min a b)
         (a - roundRatio ((a - b) * roundRatio ((ti - 394600) * 100000) 100000) 100000)
     else min a b) =
    (if ti ≤ 394600 then a
     else if ti ≤ 394600 + 100000 ∧ b < a then
       a - roundDollar ((a - b) * (ti - 394600)) 100000
     else min a b) := by
  by_cases hlo : ti ≤ 394600
  · simp only [hlo, ↓reduceIte]
  · by_cases hmid : ti ≤ 394600 + 100000 ∧ b < a
    · simp only [hlo, hmid, and_self, ↓reduceIte]
      rw [roundRatio_eq_fdiv _ 100000 (by omega), roundRatio_eq_fdiv _ 100000 (by omega)]
      have hsc : (2 * ((ti - 394600) * 100000) + 100000) / (2 * 100000) = ti - 394600 := by
        omega
      rw [hsc]
      unfold roundDollar
      have hle := roundDollar_le_self_of_mul_le (a - b) (ti - 394600) 100000
        (by omega) (by omega) (by omega)
      omega
    · simp only [hlo, hmid, ↓reduceIte]

theorem openreturn_qbiPhaseIn_eq_lexifina (fs : FilingStatus) (ti a b : Int) :
    Pure.qbiPhaseInComponent fs ti a b = B.qbiPhase (toLexifina fs) ti a b := by
  unfold Pure.qbiPhaseInComponent Pure.qbiThreshold2025 Pure.qbiRange2025 Pure.qbiPhaseRatioScaled
    QBI_THRESHOLD_JOINT_2025 QBI_THRESHOLD_OTHER_2025
    QBI_RANGE_JOINT_2025 QBI_RANGE_OTHER_2025 QBI_PHASE_SCALE
    B.qbiPhase B.qbiThreshold B.qbiRange
  cases fs
  · simp only [toLexifina, atLeast_eq_max, atMost_eq_min, reduceCtorEq, ↓reduceIte,
      show ¬((50000 : Int) ≤ 0) by omega]
    exact qbiPhaseIn_other ti a b
  · simp only [toLexifina, atLeast_eq_max, atMost_eq_min, ↓reduceIte,
      show ¬((100000 : Int) ≤ 0) by omega]
    exact qbiPhaseIn_joint ti a b
  · simp only [toLexifina, atLeast_eq_max, atMost_eq_min, reduceCtorEq, ↓reduceIte,
      show ¬((50000 : Int) ≤ 0) by omega]
    exact qbiPhaseIn_other ti a b
  · simp only [toLexifina, atLeast_eq_max, atMost_eq_min, reduceCtorEq, ↓reduceIte,
      show ¬((50000 : Int) ≤ 0) by omega]
    exact qbiPhaseIn_other ti a b
  · simp only [toLexifina, atLeast_eq_max, atMost_eq_min, reduceCtorEq, ↓reduceIte,
      show ¬((50000 : Int) ≤ 0) by omega]
    exact qbiPhaseIn_other ti a b

theorem openreturn_qbiComponent_eq_lexifina (fs : FilingStatus) (ti qbi w2 ubia : Int) :
    Pure.qbiComponent2025 fs ti qbi w2 ubia = B.qbiComponent (toLexifina fs) ti qbi w2 ubia := by
  unfold Pure.qbiComponent2025 Pure.qbiTwentyPercent Pure.qbiWageOrPropertyLimit B.qbiComponent
  rw [openreturn_qbiPhaseIn_eq_lexifina]
  rw [atLeast_eq_max, roundRatio_eq_fdiv _ 100 (by omega), roundRatio_eq_fdiv _ 100 (by omega),
    roundRatio_eq_fdiv _ 100 (by omega), roundRatio_eq_fdiv _ 1000 (by omega)]
  unfold roundDollar
  rfl

theorem openreturn_qbiDeduction_nonSstb_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) (ti ncg : Int) (f : B.Facts) (hn : f.qbiSstb = false) :
    Pure.qbiDeductionSingleBusiness2025 fs false ti ncg h.qbi f.qbiW2Wages f.qbiUbia =
    B.qbiDeduction h ti ncg f := by
  unfold Pure.qbiDeductionSingleBusiness2025 Pure.qbiTwentyPercent B.qbiDeduction
  simp only [hn, Bool.false_eq_true, ↓reduceIte, atLeast_eq_max, atMost_eq_min]
  rw [openreturn_qbiComponent_eq_lexifina, hfs, roundRatio_eq_fdiv _ 100 (by omega)]
  unfold roundDollar
  have hcap : 0 ≤ (2 * (20 * max 0 (ti - ncg)) + 100) / (2 * 100) := by omega
  omega

theorem openreturn_qbiDeduction_sstb_outsideRange_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) (ti ncg : Int) (f : B.Facts) (hs : f.qbiSstb = true)
    (hout : ti ≤ B.qbiThreshold h.filing ∨ B.qbiThreshold h.filing + B.qbiRange h.filing ≤ ti) :
    Pure.qbiDeductionSingleBusiness2025 fs true ti ncg h.qbi f.qbiW2Wages f.qbiUbia =
    B.qbiDeduction h ti ncg f := by
  have hshare : ∀ x : Int, Pure.sstbShare2025 fs ti x = B.sstbShare h.filing ti x := by
    intro x
    rw [← hfs]
    unfold Pure.sstbShare2025 Pure.qbiThreshold2025 Pure.qbiRange2025
      QBI_THRESHOLD_JOINT_2025 QBI_THRESHOLD_OTHER_2025
      QBI_RANGE_JOINT_2025 QBI_RANGE_OTHER_2025
      B.sstbShare B.qbiThreshold B.qbiRange
    rw [← hfs] at hout
    cases fs <;> simp [toLexifina, B.qbiThreshold, B.qbiRange] at hout ⊢
    all_goals
      rcases hout with hlo | hhi
      · simp [hlo]
      · simp [hhi]; repeat' split <;> omega
  unfold Pure.qbiDeductionSingleBusiness2025 Pure.qbiTwentyPercent B.qbiDeduction
  simp only [hs, ↓reduceIte, atLeast_eq_max, atMost_eq_min]
  rw [hshare h.qbi, hshare f.qbiW2Wages, hshare f.qbiUbia,
    openreturn_qbiComponent_eq_lexifina, hfs, roundRatio_eq_fdiv _ 100 (by omega)]
  unfold roundDollar
  have hcap : 0 ≤ (2 * (20 * max 0 (ti - ncg)) + 100) / (2 * 100) := by omega
  omega

#print axioms openreturn_qbiThreshold_eq_lexifina
#print axioms openreturn_qbiRange_eq_lexifina
#print axioms openreturn_sstbShare_close_to_lexifina
#print axioms openreturn_qbiPhaseIn_eq_lexifina
#print axioms openreturn_qbiComponent_eq_lexifina
#print axioms openreturn_qbiDeduction_nonSstb_eq_lexifina
#print axioms openreturn_qbiDeduction_sstb_outsideRange_eq_lexifina
