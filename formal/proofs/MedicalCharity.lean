import «medicalCharityCore.types»
import TaxCode.Individual.B.Deductions

/-!
# Formal equivalence: OpenReturn Schedule A Medical & Charitable Limits ↔ Lexifina `TaxCode.Individual.B`

Proves universal equivalence between OpenReturn's Schedule A medical floor and
60% cash charitable limit (`engine/src/federal/schedule-a/medicalCharityCore.ts`,
extracted via LemmaScript) and Lexifina's TY2025 US federal model (`IRC §§ 213(a),
170(b)(1)(G)(i)`):

1. `openreturn_medicalDeduction_eq_lexifina`: Exact equality of `Pure.medicalDeduction`
   and `B.medicalDeduction` for all households and all non-negative AGIs (`0 ≤ agi`).
2. `openreturn_medicalDeduction_le_expenses`: Proves universally (including negative
   AGI) that `Pure.medicalDeduction expenses agi ≤ max 0 expenses` — OpenReturn floors
   line 3 at `$0` so negative AGI never invents medical deductions beyond expenses paid
   (unlike Lexifina's literal `§ 213(a)` model, noted in `Properties.medical_exceeds_expenses`).
3. `openreturn_cashCharityDeduction60_eq_lexifina`: Exact equality of
   `Pure.cashCharityDeduction60` and `B.charityDeduction` for all households and
   all integer AGIs (including negative AGI, floored at zero per Pub. 526 Worksheet 2 Step 3).
-/

open TaxCode.Individual
open TaxCode.Individual.B

private theorem roundRatio_eq_fdiv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have h := roundRatio_spec n d hd
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ 2 * d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_medicalDeduction_eq_lexifina (h : Household) (agi : Int) (hagi : 0 ≤ agi) :
    Pure.medicalDeduction h.medicalExpenses agi = B.medicalDeduction h agi := by
  unfold Pure.medicalDeduction Pure.medicalFloor B.medicalDeduction roundDollar
  simp only [atLeast_eq_max]
  rw [roundRatio_eq_fdiv _ 1000 (by omega)]
  omega

theorem openreturn_medicalDeduction_le_expenses (expenses agi : Int) :
    0 ≤ Pure.medicalDeduction expenses agi ∧ Pure.medicalDeduction expenses agi ≤ max 0 expenses := by
  unfold Pure.medicalDeduction Pure.medicalFloor
  simp only [atLeast_eq_max]
  omega

theorem openreturn_cashCharityDeduction60_eq_lexifina (h : Household) (agi : Int) :
    Pure.cashCharityDeduction60 h.charitableCash agi = B.charityDeduction h agi := by
  unfold Pure.cashCharityDeduction60 Pure.cashCharityLimit60 B.charityDeduction roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 100 (by omega)]
  omega

#print axioms openreturn_medicalDeduction_eq_lexifina
#print axioms openreturn_medicalDeduction_le_expenses
#print axioms openreturn_cashCharityDeduction60_eq_lexifina
