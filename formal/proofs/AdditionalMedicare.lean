import «form8959Lines.types»
import TaxCode.Individual.A.SelfEmployment

open TaxCode.Individual

private def toAmtFiling : Filing → FilingStatus
  | .single => .single
  | .mfj    => .married_filing_jointly
  | .mfs    => .married_filing_separately
  | .hoh    => .head_of_household
  | .qss    => .qualifying_surviving_spouse

private theorem amt_atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  have := atLeast_spec a b; omega

private theorem amt_roundRatio_eq_ediv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have := roundRatio_spec n d hd
  grind

/-- Exact threshold equality across all 5 filing statuses (IRC §§ 3101(b)(2), 1401(b)(2)). -/
theorem openreturn_amtThreshold_eq_lexifina (fs : Filing) :
    Pure.additionalMedicareThreshold (toAmtFiling fs) = A.amtThreshold fs := by
  cases fs <;> decide

/-- Exact dollar-for-dollar equality on wages-only returns (Form 8959 Part I). -/
theorem openreturn_additionalMedicare_wagesOnly_eq_lexifina (fs : Filing) (wages : Int) :
    Pure.additionalMedicareTotal (toAmtFiling fs) wages 0 =
    A.additionalMedicareCore fs wages 0 := by
  cases fs <;>
    simp only [
      Pure.additionalMedicareTotal, Pure.additionalMedicareThreshold,
      Pure.reducedSeThreshold, Pure.excessSeIncome, toAmtFiling,
      A.additionalMedicareCore, A.amtThreshold, roundDollar,
      amt_atLeast_eq_max,
      amt_roundRatio_eq_ediv _ 1000 (by omega),
      reduceCtorEq, ite_true, ite_false
    ] <;>
    omega

/--
  Combined Part I (wages) + Part II (self-employment income) universal equivalence:
  For ALL 5 filing statuses, ALL integer wages, and ALL non-negative integer SE income `se`,
  OpenReturn's `additionalMedicareTotal` (Form 8959 line 7 + line 13, each rounded separately)
  agrees with Lexifina's `A.additionalMedicareCore` (rounded once) within at most $1.
-/
theorem openreturn_additionalMedicare_combined_close_to_lexifina
    (fs : Filing) (wages se : Int) (hse : 0 ≤ se) :
    let ours := Pure.additionalMedicareTotal (toAmtFiling fs) wages se
    let lex := A.additionalMedicareCore fs wages (10000 * se)
    lex - 1 ≤ ours ∧ ours ≤ lex + 1 := by
  cases fs <;>
    simp only [
      Pure.additionalMedicareTotal, Pure.additionalMedicareThreshold,
      Pure.reducedSeThreshold, Pure.excessSeIncome, toAmtFiling,
      A.additionalMedicareCore, A.amtThreshold, roundDollar,
      amt_atLeast_eq_max,
      amt_roundRatio_eq_ediv _ 1000 (by omega),
      reduceCtorEq, ite_true, ite_false
    ] <;>
    omega

#print axioms openreturn_amtThreshold_eq_lexifina
#print axioms openreturn_additionalMedicare_wagesOnly_eq_lexifina
#print axioms openreturn_additionalMedicare_combined_close_to_lexifina
