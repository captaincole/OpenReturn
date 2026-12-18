import «form8863Core.types»
import TaxCode.Individual.D.Education

/-!
# Formal equivalence: OpenReturn Form 8863 (Education Credits) ↔ Lexifina `TaxCode.Individual.D.Education`

Proves universal equivalence between OpenReturn's Form 8863 arithmetic
(`engine/src/federal/8863/core.ts`, extracted via LemmaScript) and Lexifina's
TY2025 US federal model (`IRC § 25A`):

1. `openreturn_aotcPerStudent_eq_lexifina`: Part III lines 27–30 (`100%` of
   first `$2,000` + `25%` of next `$2,000`, capped at `$4,000`) equals
   `D.aotcPerStudent` for all integer adjusted expenses.
2. `openreturn_llcTentative_eq_lexifina`: Part II lines 11–12 (`20%` of up to
   `$10,000`) equals `D.llcTentative` for all integer expenses.
3. `openreturn_eduPhaseForm_eq_lexifina`: Form 8863 lines 2–7 / 13–18 MAGI
   phase-out (ratio rounded to three decimal places) equals `D.eduPhaseForm`
   for both joint and non-joint returns, all MAGIs, and all tentative credits.
4. `openreturn_aotcRefundable_eq_lexifina_form` and
   `openreturn_aotcNonrefundable_eq_lexifina_form`: Full Part I refundable and
   nonrefundable AOTC (lines 7–9, including MFS ineligibility and `§ 25A(i)`
   kiddie-tax nonrefundable rule) match `D.eduPhaseForm` + `D.pctRound · 4000`
   exactly for all 5 filing statuses, all MAGIs, all tentative credits, and
   `kiddie : Bool`.
5. `openreturn_llc_eq_lexifina_form`: Full Part II LLC (line 18, including MFS
   ineligibility) equals `D.eduPhaseForm` on `D.llcTentative` for all 5 filing
   statuses, all MAGIs, and all expenses.
6. `openreturn_llc_near_statute`: OpenReturn's Form 8863 LLC (line 18) is
   within `$2` of `D.education2025.llc` (exact statutory `§ 25A(d)` ratio) for
   all 5 filing statuses, all MAGIs, and all expenses.
-/

open TaxCode.Individual
open TaxCode.Individual.D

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

theorem openreturn_aotcPerStudent_eq_lexifina (q : Int) :
    Pure.aotcPerStudent q = D.aotcPerStudent q := by
  unfold Pure.aotcPerStudent Pure.aotcLine29 Pure.aotcLine28 Pure.aotcLine27
    AOC_EXPENSE_LIMIT AOC_FIRST_TIER D.aotcPerStudent D.pctRound D.pos roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 100 (by omega)]
  omega

theorem openreturn_llcTentative_eq_lexifina (expenses : Int) :
    Pure.llcTentative expenses = D.llcTentative expenses := by
  unfold Pure.llcTentative Pure.llcLine11 LLC_EXPENSE_LIMIT
    D.llcTentative D.pctRound D.pos roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 100 (by omega)]
  omega

theorem openreturn_eduPhaseForm_eq_lexifina (joint : Bool) (magi credit : Int) :
    Pure.eduPhaseForm joint magi credit = D.eduPhaseForm joint magi credit := by
  unfold Pure.eduPhaseForm Pure.magiLimit Pure.phaseOutRange Pure.phaseOutThousandths
    Pure.applyPhaseOut MAGI_LIMIT_JOINT MAGI_LIMIT_OTHER PHASEOUT_RANGE_JOINT
    PHASEOUT_RANGE_OTHER RATIO_SCALE D.eduPhaseForm D.eduLower D.eduRange roundDollar
  cases joint
  · dsimp only
    simp only [Bool.false_eq_true, ↓reduceIte, atLeast_eq_max, atMost_eq_min]
    have hnot : ¬ (10000 : Int) ≤ 0 := by omega
    simp only [hnot, ↓reduceIte]
    rw [roundRatio_eq_fdiv _ 10000 (by omega), roundRatio_eq_fdiv _ 1000 (by omega)]
    have hcomm : min 10000 (90000 - magi) = min (80000 + 10000 - magi) 10000 := by omega
    rw [hcomm]
  · dsimp only
    simp only [↓reduceIte, atLeast_eq_max, atMost_eq_min]
    have hnot : ¬ (20000 : Int) ≤ 0 := by omega
    simp only [hnot, ↓reduceIte]
    rw [roundRatio_eq_fdiv _ 20000 (by omega), roundRatio_eq_fdiv _ 1000 (by omega)]
    have hcomm : min 20000 (180000 - magi) = min (160000 + 20000 - magi) 20000 := by omega
    rw [hcomm]

private theorem isJoint_eq (fs : FilingStatus) :
    Pure.isJoint fs = (toLexifina fs == .mfj) := by
  cases fs <;> rfl

theorem openreturn_aotcRefundable_eq_lexifina_form (fs : FilingStatus) (magi tentativeAotc : Int)
    (kiddie : Bool) :
    Pure.educationAotcRefundable fs magi tentativeAotc kiddie =
      if toLexifina fs = .mfs then 0
      else if kiddie then 0
      else D.pctRound (D.eduPhaseForm (toLexifina fs == .mfj) magi tentativeAotc) 4000 := by
  unfold Pure.educationAotcRefundable Pure.aotcRefundablePart D.pctRound roundDollar
  rw [isJoint_eq, openreturn_eduPhaseForm_eq_lexifina]
  cases fs <;> cases kiddie <;> simp [toLexifina]
  all_goals
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    omega

theorem openreturn_aotcNonrefundable_eq_lexifina_form (fs : FilingStatus) (magi tentativeAotc : Int)
    (kiddie : Bool) :
    Pure.educationAotcNonrefundable fs magi tentativeAotc kiddie =
      if toLexifina fs = .mfs then 0
      else
        let aotc := D.eduPhaseForm (toLexifina fs == .mfj) magi tentativeAotc
        let ref := if kiddie then 0 else D.pctRound aotc 4000
        aotc - ref := by
  unfold Pure.educationAotcNonrefundable Pure.aotcNonrefundablePart Pure.aotcRefundablePart
    D.pctRound roundDollar
  rw [isJoint_eq, openreturn_eduPhaseForm_eq_lexifina]
  cases fs <;> cases kiddie <;> simp [toLexifina]
  all_goals
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    omega

theorem openreturn_llc_eq_lexifina_form (fs : FilingStatus) (magi llcExpenses : Int) :
    Pure.educationLlc fs magi llcExpenses =
      if toLexifina fs = .mfs then 0
      else D.eduPhaseForm (toLexifina fs == .mfj) magi (D.llcTentative llcExpenses) := by
  unfold Pure.educationLlc
  rw [isJoint_eq, openreturn_llcTentative_eq_lexifina, openreturn_eduPhaseForm_eq_lexifina]
  cases fs <;> simp [toLexifina]

private theorem eduPhaseForm_near_statute (joint : Bool) (magi credit : Int)
    (h0 : 0 ≤ credit) (hmax : credit ≤ 2000) :
    D.eduPhaseForm joint magi credit - D.eduPhaseStatute joint magi credit ≤ 2 ∧
    D.eduPhaseStatute joint magi credit - D.eduPhaseForm joint magi credit ≤ 2 := by
  unfold D.eduPhaseForm D.eduPhaseStatute D.eduLower D.eduRange roundDollar
  cases joint
  · dsimp only
    simp only [Bool.false_eq_true, ↓reduceIte]
    generalize ht : max 0 (min (80000 + 10000 - magi) 10000) = t
    have ht0 : 0 ≤ t := by omega
    have ht1 : t ≤ 10000 := by omega
    generalize hf : (2 * (1000 * t) + 10000) / (2 * 10000) = f
    have h1 : -5 ≤ 10 * f - t := by omega
    have h2 : 10 * f - t ≤ 5 := by omega
    have hdiff_lo : -5 * 2000 ≤ credit * (10 * f - t) := by
      have := Int.mul_le_mul_of_nonneg_left h1 h0
      omega
    have hdiff_hi : credit * (10 * f - t) ≤ 5 * 2000 := by
      have := Int.mul_le_mul_of_nonneg_left h2 h0
      omega
    have hmul : credit * (10 * f - t) = 10 * (credit * f) - credit * t := by
      rw [Int.mul_sub, Int.mul_left_comm]
    omega
  · dsimp only
    simp only [↓reduceIte]
    generalize ht : max 0 (min (160000 + 20000 - magi) 20000) = t
    have ht0 : 0 ≤ t := by omega
    have ht1 : t ≤ 20000 := by omega
    generalize hf : (2 * (1000 * t) + 20000) / (2 * 20000) = f
    have h1 : -10 ≤ 20 * f - t := by omega
    have h2 : 20 * f - t ≤ 10 := by omega
    have hdiff_lo : -10 * 2000 ≤ credit * (20 * f - t) := by
      have := Int.mul_le_mul_of_nonneg_left h1 h0
      omega
    have hdiff_hi : credit * (20 * f - t) ≤ 10 * 2000 := by
      have := Int.mul_le_mul_of_nonneg_left h2 h0
      omega
    have hmul : credit * (20 * f - t) = 20 * (credit * f) - credit * t := by
      rw [Int.mul_sub, Int.mul_left_comm]
    omega

theorem openreturn_llc_near_statute (fs : FilingStatus) (magi llcExpenses : Int)
    (aotcStudents : List Int) (kiddie : Bool) :
    Pure.educationLlc fs magi llcExpenses -
      (D.education2025 (toLexifina fs) magi aotcStudents llcExpenses kiddie).llc ≤ 2 ∧
    (D.education2025 (toLexifina fs) magi aotcStudents llcExpenses kiddie).llc -
      Pure.educationLlc fs magi llcExpenses ≤ 2 := by
  rw [openreturn_llc_eq_lexifina_form]
  unfold D.education2025
  have hllc : 0 ≤ D.llcTentative llcExpenses ∧ D.llcTentative llcExpenses ≤ 2000 := by
    unfold D.llcTentative D.pctRound D.pos roundDollar; omega
  cases fs <;> simp [toLexifina]
  all_goals exact eduPhaseForm_near_statute _ magi (D.llcTentative llcExpenses) hllc.1 hllc.2

#print axioms openreturn_aotcPerStudent_eq_lexifina
#print axioms openreturn_llcTentative_eq_lexifina
#print axioms openreturn_eduPhaseForm_eq_lexifina
#print axioms openreturn_aotcRefundable_eq_lexifina_form
#print axioms openreturn_aotcNonrefundable_eq_lexifina_form
#print axioms openreturn_llc_eq_lexifina_form
#print axioms openreturn_llc_near_statute
