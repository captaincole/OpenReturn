import «form8880Core.types»
import TaxCode.Individual.D.Saver

/-!
# Formal equivalence: OpenReturn Form 8880 (Saver's Credit) ↔ Lexifina `TaxCode.Individual.D.Saver`

Proves universal equivalence between OpenReturn's Form 8880 Saver's Credit
(`engine/src/federal/8880/core.ts`, extracted via LemmaScript) and Lexifina's
TY2025 US federal model (`IRC § 25B`):

1. `openreturn_line9Digit_eq_lexifina`: `10 * Pure.line9Digit agi fs = D.saverPercent`
   for all 5 filing statuses and all integer AGIs.
2. `openreturn_saversEligible_eq_lexifina`: Eligibility (`§ 25B(c)`) matches
   `D.saverEligible` for all ages, dependent flags, and student flags.
3. `openreturn_saversSingle_eq_lexifina`: Exact equality for a single eligible
   individual (`Pure.singlePersonCredit = D.saverPerson`) for all filing statuses,
   AGIs, contributions, and distributions.
4. `openreturn_saversTwoPerson_close_to_lexifina`: For two eligible spouses,
   OpenReturn's Form 8880 line 10 (summing lines 6a and 6b on line 7 and rounding
   once) agrees with Lexifina's `D.saverCredit` (rounding each spouse separately
   and summing) within `≤ $1` for all inputs.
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

theorem openreturn_line9Digit_eq_lexifina (fs : FilingStatus) (agi : Int) :
    10 * Pure.line9Digit agi fs = D.saverPercent (toLexifina fs) agi := by
  cases fs <;>
    simp [Pure.line9Digit, D.saverPercent, D.saverTiers, D.saverJoint, toLexifina] <;>
    repeat' split
  all_goals omega

theorem openreturn_saversEligible_eq_lexifina (age : Nat) (dep stu : Bool) :
    Pure.saversEligible (decide (18 ≤ age)) dep stu = D.saverEligible age dep stu := by
  unfold Pure.saversEligible D.saverEligible
  by_cases h : 18 ≤ age <;> cases dep <;> cases stu <;> simp [h]

theorem openreturn_saversSingle_eq_lexifina (fs : FilingStatus) (agi c d : Int) :
    Pure.singlePersonCredit fs agi c d = D.saverPerson (toLexifina fs) agi c d := by
  unfold Pure.singlePersonCredit Pure.eligibleContribution Pure.line10
    CONTRIBUTION_LIMIT_PER_PERSON D.saverPerson D.pos roundDollar
  rw [← openreturn_line9Digit_eq_lexifina fs agi]
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 10 (by omega)]
  have hmin : min 2000 (max 0 (c - d)) = min (max 0 (c - d)) 2000 := Int.min_comm _ _
  rw [hmin]
  generalize min (max 0 (c - d)) 2000 = q
  generalize Pure.line9Digit agi fs = r
  have hmul : q * (10 * r) = 10 * (q * r) := by
    rw [← Int.mul_assoc, Int.mul_comm q 10, Int.mul_assoc]
  rw [hmul]
  generalize q * r = a
  omega

theorem openreturn_saversTwoPerson_close_to_lexifina (fs : FilingStatus)
    (agi c1 d1 c2 d2 : Int) :
    -1 ≤ Pure.twoPersonCredit fs agi c1 d1 c2 d2 -
          D.saverCredit (toLexifina fs) agi [(c1, d1), (c2, d2)] ∧
    Pure.twoPersonCredit fs agi c1 d1 c2 d2 -
          D.saverCredit (toLexifina fs) agi [(c1, d1), (c2, d2)] ≤ 1 := by
  unfold Pure.twoPersonCredit Pure.eligibleContribution Pure.line10
    CONTRIBUTION_LIMIT_PER_PERSON D.saverCredit D.saverPerson D.pos roundDollar
  simp only [List.map_cons, List.map_nil, List.sum_cons, List.sum_nil, Int.add_zero]
  rw [← openreturn_line9Digit_eq_lexifina fs agi]
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 10 (by omega)]
  have hm1 : min 2000 (max 0 (c1 - d1)) = min (max 0 (c1 - d1)) 2000 := Int.min_comm _ _
  have hm2 : min 2000 (max 0 (c2 - d2)) = min (max 0 (c2 - d2)) 2000 := Int.min_comm _ _
  rw [hm1, hm2]
  generalize min (max 0 (c1 - d1)) 2000 = q1
  generalize min (max 0 (c2 - d2)) 2000 = q2
  generalize Pure.line9Digit agi fs = r
  have hdist : (q1 + q2) * r = q1 * r + q2 * r := Int.add_mul q1 q2 r
  rw [hdist]
  have h1 : q1 * (10 * r) = 10 * (q1 * r) := by
    rw [← Int.mul_assoc, Int.mul_comm q1 10, Int.mul_assoc]
  have h2 : q2 * (10 * r) = 10 * (q2 * r) := by
    rw [← Int.mul_assoc, Int.mul_comm q2 10, Int.mul_assoc]
  rw [h1, h2]
  generalize q1 * r = a
  generalize q2 * r = b
  omega

#print axioms openreturn_line9Digit_eq_lexifina
#print axioms openreturn_saversEligible_eq_lexifina
#print axioms openreturn_saversSingle_eq_lexifina
#print axioms openreturn_saversTwoPerson_close_to_lexifina
