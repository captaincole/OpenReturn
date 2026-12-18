import «form8960Core.types»
import TaxCode.Individual.A.AGI

/-!
# Formal equivalence: OpenReturn Form 8960 Part III (NIIT) ↔ Lexifina `TaxCode.Individual.A`

Proves exact universal equivalence between OpenReturn's Form 8960 Part III
Net Investment Income Tax (`engine/src/federal/8960/core.ts`, extracted via
LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 1411(a)-(b)`):

1. `openreturn_niitThreshold_eq_lexifina`: Statutory thresholds (`$250k` MFJ/QSS,
   `$125k` MFS, `$200k` Single/HOH) match for all 5 filing statuses.
2. `openreturn_niit_eq_lexifina`: Exact equality of `Pure.computeNiit` and
   `A.niit` for every filing status, household `h`, and integer `agi`.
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

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_niitThreshold_eq_lexifina (fs : FilingStatus) :
    Pure.niitThreshold fs = A.niitThreshold (toLexifina fs) := by
  cases fs <;> decide

theorem openreturn_niit_eq_lexifina (fs : FilingStatus) (h : Household) (agi : Int)
    (hf : h.filing = toLexifina fs) :
    Pure.computeNiit fs (A.netInvestmentIncome h) agi = A.niit h agi := by
  have hnii := A.netInvestmentIncome_nonneg h
  unfold Pure.computeNiit Pure.magiExcess Pure.niitTaxBase Pure.niitTax A.niit roundDollar
  rw [openreturn_niitThreshold_eq_lexifina fs, hf]
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 1000 (by omega)]
  congr 1
  omega

#print axioms openreturn_niitThreshold_eq_lexifina
#print axioms openreturn_niit_eq_lexifina
