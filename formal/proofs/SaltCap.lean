import «saltCap.types»
import TaxCode.Individual.B.Deductions

open TaxCode.Individual

private def toOpenReturnFiling : Filing → FilingStatus
  | .single => .single
  | .mfj    => .married_filing_jointly
  | .mfs    => .married_filing_separately
  | .hoh    => .head_of_household
  | .qss    => .qualifying_surviving_spouse

/--
  Universal equivalence proof (∀ filing status, ∀ integer MAGI):
  OpenReturn's `engine/src/federal/schedule-a/saltCap.ts` (auto-extracted by LemmaScript)
  equals Lexifina's independent Lean formalization of 26 U.S.C. § 164(b)(6)–(7)
  for all 5 filing statuses and all integer MAGI values.
-/
theorem openreturn_saltCap_eq_lexifina (fs : Filing) (magi : Int) :
    Pure.saltCap (some magi) (some (toOpenReturnFiling fs)) =
    TaxCode.Individual.B.saltCap fs magi := by
  cases fs <;>
    simp only [
      Pure.saltCap, toOpenReturnFiling,
      TaxCode.Individual.B.saltCap, TaxCode.Individual.B.saltLimitAmount,
      TaxCode.Individual.B.saltThreshold, TaxCode.Individual.B.saltBase,
      TaxCode.Individual.roundDollar
    ] <;>
    grind

#print axioms openreturn_saltCap_eq_lexifina
