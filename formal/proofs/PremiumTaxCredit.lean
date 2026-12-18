import «form8962Core.types»
import TaxCode.Individual.D.PremiumTaxCredit

/-!
# Formal equivalence: OpenReturn Form 8962 (Premium Tax Credit) ↔ Lexifina `TaxCode.Individual.D.PremiumTaxCredit`

Proves exact universal equivalence between OpenReturn's Form 8962 core
(`engine/src/federal/8962/core.ts`, extracted via LemmaScript) and Lexifina's
TY2025 US federal model (`IRC § 36B`, Form 8962 instructions 2025):

1. `openreturn_fpl2024_eq_lexifina`: 2024 federal poverty line (48 contiguous
   states and D.C., Table 1-1) equals `D.fpl2024` for all family sizes.
2. `openreturn_ptcLine5_eq_lexifina`: Worksheet 2 percentage of FPL (line 5)
   equals `D.ptcLine5` for all `fpl > 0` and `householdIncome ≥ 0`.
3. `openreturn_applicableFigure2025_eq_lexifina`: 2025 Table 2 applicable figure
   (line 7, in basis points) equals `D.ptcFigure` for all percentages.
4. `openreturn_ptcAnnualForm2025_eq_lexifina`: Full annual Form 8962 credit
   (lines 5–8a and 11) equals `D.ptcForm2025` for all `fpl > 0`, benchmarks,
   premiums, and household incomes.
5. `openreturn_repaymentCap2025_eq_lexifina`: 2025 Table 5 repayment cap
   (line 28, Rev. Proc. 2024-40 § 3.07) equals `D.repaymentCap2025` across all
   5 filing statuses (`single` vs any other status) and percentages.
6. `openreturn_excessAptcRepayment2025_eq_lexifina`: Excess APTC repayment
   (line 29) equals `D.excessAptcTax2025` for all filing statuses, `fpl > 0`,
   `householdIncome ≥ 0`, APTC amounts, and credits.
-/

open TaxCode.Individual
open TaxCode.Individual.D

private theorem roundRatio_eq_fdiv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have h := roundRatio_spec n d hd
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ 2 * d by omega]

private theorem wholeQuotient_eq_ediv (n d : Int) (hd : d > 0) (hn : 0 ≤ n) :
    wholeQuotient n d = n / d := by
  have h := wholeQuotient_spec n d hd hn
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_fpl2024_eq_lexifina (familySize : Nat) :
    Pure.fpl2024Contiguous familySize = D.fpl2024 familySize := by
  unfold Pure.fpl2024Contiguous FPL_2024_CONTIGUOUS_BASE FPL_2024_CONTIGUOUS_PER_PERSON D.fpl2024
  rfl

theorem openreturn_ptcLine5_eq_lexifina (F h : Int) (hF : 0 < F) (hh : 0 ≤ h) :
    Pure.ptcLine5 F h = D.ptcLine5 F h := by
  unfold Pure.ptcLine5 FPL_MULTIPLE_CAP ABOVE_CAP_PERCENT D.ptcLine5
  by_cases hhi : 4 * F < h
  · simp only [show ¬(F ≤ 0) by omega, show F * 4 < h by omega, hhi, ↓reduceIte]
  · simp only [show ¬(F ≤ 0) by omega, show ¬(F * 4 < h) by omega, show ¬(h < 0) by omega,
      hhi, ↓reduceIte]
    rw [wholeQuotient_eq_ediv (h * 100) F hF (by omega), Int.mul_comm]

theorem openreturn_applicableFigure2025_eq_lexifina (p : Int) :
    Pure.applicableFigure2025 p = D.ptcFigure p := by
  unfold Pure.applicableFigure2025 TABLE_2_FLOOR_PERCENT TABLE_2_BREAK_PERCENT
    TABLE_2_CAP_PERCENT TABLE_2_LOWER_RATE TABLE_2_AT_BREAK TABLE_2_AT_CAP D.ptcFigure
  by_cases h1 : p ≤ 150
  · simp only [h1, ↓reduceIte]
  · by_cases h2 : p ≤ 300
    · simp only [h1, h2, ↓reduceIte]
    · by_cases h3 : p < 400
      · simp only [h1, h2, h3, ↓reduceIte]
        rw [roundRatio_eq_fdiv _ 2 (by omega)]
        omega
      · simp only [h1, h2, h3, ↓reduceIte]

theorem openreturn_ptcAnnualForm2025_eq_lexifina (F B P h : Int) (hF : 0 < F) :
    Pure.ptcAnnualForm2025 F B P h = D.ptcForm2025 F B P h := by
  unfold Pure.ptcAnnualForm2025 Pure.annualContributionAmount FIGURE_SCALE D.ptcForm2025 D.pos
  dsimp only
  by_cases hlo : h < F
  · simp only [hlo, or_true, ↓reduceIte]
  · simp only [hlo, show ¬(F ≤ 0) by omega, or_false, ↓reduceIte]
    rw [openreturn_ptcLine5_eq_lexifina F h hF (by omega),
      openreturn_applicableFigure2025_eq_lexifina,
      atLeast_eq_max, atMost_eq_min, roundRatio_eq_fdiv _ 10000 (by omega)]
    unfold roundDollar
    omega

theorem openreturn_repaymentCap2025_eq_lexifina (fs : FilingStatus) (p : Int) :
    (if Pure.repaymentCap2025 fs p < 0 then none else some (Pure.repaymentCap2025 fs p)) =
    D.repaymentCap2025 (decide (fs = .single)) p := by
  unfold Pure.repaymentCap2025
    REPAYMENT_CAP_UNDER_200_SINGLE REPAYMENT_CAP_UNDER_200_OTHER
    REPAYMENT_CAP_UNDER_300_SINGLE REPAYMENT_CAP_UNDER_300_OTHER
    REPAYMENT_CAP_UNDER_400_SINGLE REPAYMENT_CAP_UNDER_400_OTHER
    D.repaymentCap2025
  cases fs <;> by_cases h2 : p < 200
  all_goals
    try simp [h2]
    try (
      by_cases h3 : p < 300
      · simp [h3]
      · by_cases h4 : p < 400
        · simp [h3, h4]
        · simp [h3, h4])

theorem openreturn_excessAptcRepayment2025_eq_lexifina (fs : FilingStatus)
    (F h aptc credit : Int) (hF : 0 < F) (hh : 0 ≤ h) :
    Pure.excessAptcRepayment2025 fs F h aptc credit =
    D.excessAptcTax2025 (decide (fs = .single)) F h aptc credit := by
  unfold Pure.excessAptcRepayment2025 D.excessAptcTax2025 D.pos
  dsimp only
  rw [openreturn_ptcLine5_eq_lexifina F h hF hh, ← openreturn_repaymentCap2025_eq_lexifina fs]
  by_cases hcap : Pure.repaymentCap2025 fs (D.ptcLine5 F h) < 0
  · simp only [hcap, ↓reduceIte, atLeast_eq_max]
  · simp only [hcap, ↓reduceIte, atLeast_eq_max, atMost_eq_min]
    omega

#print axioms openreturn_fpl2024_eq_lexifina
#print axioms openreturn_ptcLine5_eq_lexifina
#print axioms openreturn_applicableFigure2025_eq_lexifina
#print axioms openreturn_ptcAnnualForm2025_eq_lexifina
#print axioms openreturn_repaymentCap2025_eq_lexifina
#print axioms openreturn_excessAptcRepayment2025_eq_lexifina
