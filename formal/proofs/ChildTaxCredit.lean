import «schedule8812Core.types»
import TaxCode.Individual.D.ChildTaxCredit

/-!
# Formal equivalence: OpenReturn Schedule 8812 (CTC / ODC / ACTC) ↔ Lexifina `TaxCode.Individual.D.ChildTaxCredit`

Proves exact universal equivalence between OpenReturn's Schedule 8812
(`engine/src/federal/schedule-8812/core.ts`, extracted via LemmaScript) and
Lexifina's TY2025 US federal model (`IRC § 24`, including Pub. L. 119-21 § 70104
`$2,200` per child and Rev. Proc. 2024-40 `$1,700` refundable cap):

1. `openreturn_ctcThreshold_eq_lexifina`: `$400,000` MFJ, `$200,000` all others.
2. `openreturn_ctcReduction_eq_lexifina`: `$50` per `$1,000` (or fraction thereof)
   of MAGI over threshold for all 5 filing statuses and all integer AGIs.
3. `openreturn_ctcAfterPhaseout_eq_lexifina`: Line 12 matches `D.ctcAfterPhaseout`
   for any number of qualifying children and other dependents.
4. `openreturn_ctcNonrefundable_eq_lexifina`: Line 14 matches `D.ctcNonrefundable`
   for any `taxLeft : Int` (including negative `taxLeft`, floored at zero).
5. `openreturn_actcForm_eq_lexifina`: Refundable ACTC (Part II-A / II-B, line 27)
   matches `D.actcForm` for all filing statuses, dependent counts, MAGI, tax
   liability, earned income, payroll taxes, and EIC.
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

private theorem stepsOf_eq_ceilDiv (x d : Int) (hd : d > 0) :
    stepsOf x d = D.ceilDiv x d := by
  have h := stepsOf_spec x d hd
  unfold D.ceilDiv
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_ctcThreshold_eq_lexifina (fs : FilingStatus) :
    Pure.ctcThreshold fs = D.ctcThreshold (toLexifina fs) := by
  cases fs <;> decide

theorem openreturn_ctcReduction_eq_lexifina (fs : FilingStatus) (magi : Int) :
    Pure.ctcPhaseoutReduction fs magi = D.ctcReduction (toLexifina fs) magi := by
  unfold Pure.ctcPhaseoutReduction PHASEOUT_PER_STEP PHASEOUT_STEP D.ctcReduction D.pos
  dsimp only
  rw [openreturn_ctcThreshold_eq_lexifina fs, atLeast_eq_max, stepsOf_eq_ceilDiv _ 1000 (by omega)]

theorem openreturn_ctcAfterPhaseout_eq_lexifina (fs : FilingStatus) (magi : Int) (c : D.CtcCounts) :
    Pure.ctcAfterPhaseout fs magi c.children c.others = D.ctcAfterPhaseout (toLexifina fs) magi c := by
  unfold Pure.ctcAfterPhaseout CHILD_TAX_CREDIT_PER_CHILD OTHER_DEPENDENT_CREDIT
    D.ctcAfterPhaseout D.ctcTentative D.ctcPerChild D.odcPerDependent D.pos
  rw [openreturn_ctcReduction_eq_lexifina fs magi, atLeast_eq_max]
  omega

theorem openreturn_ctcNonrefundable_eq_lexifina (fs : FilingStatus) (magi taxLeft : Int)
    (c : D.CtcCounts) :
    Pure.ctcNonrefundable fs magi c.children c.others taxLeft =
      D.ctcNonrefundable (toLexifina fs) magi c taxLeft := by
  unfold Pure.ctcNonrefundable D.ctcNonrefundable D.pos
  rw [openreturn_ctcAfterPhaseout_eq_lexifina fs magi c, atLeast_eq_max, atMost_eq_min]
  omega

private theorem earned15_eq (earned : Int) :
    Pure.earnedIncomeCredit15Percent earned =
      D.pctRound (D.pos (earned - D.actcEarnedFloor)) D.actcRateBp := by
  unfold Pure.earnedIncomeCredit15Percent EARNED_INCOME_FLOOR
    D.pctRound D.actcEarnedFloor D.actcRateBp D.pos roundDollar
  by_cases h : earned > 2500
  · simp only [h, ↓reduceIte]
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    omega
  · simp only [h, ↓reduceIte]
    have h0 : max 0 (earned - 2500) = 0 := by omega
    rw [h0]
    decide

theorem openreturn_actcForm_eq_lexifina (fs : FilingStatus) (magi taxLeft earned ssTaxes eic : Int)
    (c : D.CtcCounts) :
    Pure.actcForm fs magi c.children c.others taxLeft earned ssTaxes eic =
      D.actcForm (toLexifina fs) magi c taxLeft earned ssTaxes eic := by
  unfold Pure.actcForm ADDITIONAL_CREDIT_PER_CHILD
    D.actcForm D.actcPerChildCap D.actcEarnedAmount D.ctcNonrefundable
  rw [openreturn_ctcAfterPhaseout_eq_lexifina fs magi c, earned15_eq earned]
  simp only [atLeast_eq_max, atMost_eq_min, D.pos]
  by_cases h3 : c.children ≥ 3
  · simp only [h3, ↓reduceIte]
    omega
  · simp only [h3, ↓reduceIte]
    omega

#print axioms openreturn_ctcThreshold_eq_lexifina
#print axioms openreturn_ctcReduction_eq_lexifina
#print axioms openreturn_ctcAfterPhaseout_eq_lexifina
#print axioms openreturn_ctcNonrefundable_eq_lexifina
#print axioms openreturn_actcForm_eq_lexifina
