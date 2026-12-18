import «form2441Core.types»
import TaxCode.Individual.D.DependentCare

/-!
# Formal equivalence: OpenReturn Form 2441 (Dependent Care Credit) ↔ Lexifina `TaxCode.Individual.D.DependentCare`

Proves exact universal equivalence between OpenReturn's Form 2441 Part II
Child and Dependent Care Credit (`engine/src/federal/2441/core.ts`, extracted
via LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 21`):

1. `openreturn_cdccPercent_eq_lexifina`: Line 8 percentage (`35%` down to `20%`
   by `1%` per `$2,000` over `$15,000`) equals `D.cdccPercent2025` for all AGIs.
2. `openreturn_cdccDollarLimit_eq_lexifina`: `§ 21(c)` dollar limit (`$0` / `$3,000` /
   `$6,000` less `§ 129` exclusions) equals `D.cdccDollarLimit` for all `qualifying : Nat`
   and all integer exclusions.
3. `openreturn_cdcc2025_eq_lexifina`: Full 2025 credit (before tax liability cap)
   equals `D.cdcc2025` for all 5 filing statuses, all `qualifying : Nat`, and all
   integer expenses, exclusions, earned incomes, and AGIs.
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

theorem openreturn_cdccPercent_eq_lexifina (agi : Int) :
    Pure.creditPercent agi = D.cdccPercent2025 agi := by
  unfold Pure.creditPercent TOP_CREDIT_PERCENT BOTTOM_CREDIT_PERCENT
    TOP_PERCENT_AGI_LIMIT PERCENT_STEP_AGI D.cdccPercent2025 D.pos
  dsimp only
  simp only [atLeast_eq_max]
  rw [stepsOf_eq_ceilDiv _ 2000 (by omega)]

theorem openreturn_cdccDollarLimit_eq_lexifina (qualifying : Nat) (excluded129 : Int) :
    Pure.dollarLimit (Int.ofNat qualifying) excluded129 =
      D.cdccDollarLimit qualifying excluded129 := by
  unfold Pure.dollarLimit ONE_PERSON_EXPENSE_LIMIT TWO_OR_MORE_PERSONS_EXPENSE_LIMIT
    D.cdccDollarLimit D.pos
  dsimp only
  simp only [atLeast_eq_max]
  cases qualifying with
  | zero => simp
  | succ n =>
    cases n with
    | zero => simp
    | succ m =>
      have h1 : ¬ ((↑m : Int) + 1 + 1 ≤ 0) := by omega
      have h2 : ¬ ((↑m : Int) + 1 + 1 = 1) := by omega
      simp [h1, h2]

theorem openreturn_cdcc2025_eq_lexifina (fs : FilingStatus) (qualifying : Nat)
    (expenses excluded129 earnedHead earnedSpouse agi : Int) :
    Pure.dependentCareCredit2025 fs (Int.ofNat qualifying) expenses excluded129
      earnedHead earnedSpouse agi =
    D.cdcc2025 (toLexifina fs) qualifying expenses excluded129 earnedHead earnedSpouse agi := by
  unfold Pure.dependentCareCredit2025 Pure.creditLine9a D.cdcc2025 D.cdccExpenses D.pos roundDollar
  rw [openreturn_cdccDollarLimit_eq_lexifina qualifying excluded129,
      openreturn_cdccPercent_eq_lexifina agi]
  simp only [atLeast_eq_max, atMost_eq_min]
  cases fs <;> simp [toLexifina]
  all_goals
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    congr 1
    congr 1
    congr 1
    congr 1
    omega

#print axioms openreturn_cdccPercent_eq_lexifina
#print axioms openreturn_cdccDollarLimit_eq_lexifina
#print axioms openreturn_cdcc2025_eq_lexifina
