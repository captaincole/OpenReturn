import «scheduleSeCore.types»
import TaxCode.Individual.A.SelfEmployment

/-!
# Formal equivalence: OpenReturn Schedule SE ↔ Lexifina `TaxCode.Individual.A`

Proves that OpenReturn's regular Schedule SE calculation
(`engine/src/federal/schedule-se/core.ts`, extracted via LemmaScript) matches
Lexifina's TY2025 US federal model (`IRC §§ 1401(a), 1401(b)(1), 1402(a)(12),
1402(b)(1)-(2), 164(f)`) for every integer self-employment net profit `se` and
covered social security wages `wages`:

1. For all `se ≠ 433` and all `wages`, OpenReturn's SE tax (line 12) agrees with
   Lexifina's `seTaxCore` within `≤ $1` (Schedule SE rounds line 4a, line 10,
   and line 11 individually to whole dollars; Lexifina keeps exact ten-thousandths
   and rounds once).
2. For all `se ≠ 433` and all `wages`, OpenReturn's one-half SE tax deduction
   (line 13, `IRC § 164(f)`) agrees with Lexifina's `halfSeTaxCore` within `≤ $1`.
3. At the unique integer boundary `se = 433`, `92.35% × $433 = $399.8755 < $400`
   (`A.seTaxCore 433 0 = 0`), whereas on a whole-dollar Schedule SE line 4a
   rounds `$399.8755` to `$400` (`line10 = 50`, `line11 = 12`, `line12 = 62`).
-/

open TaxCode.Individual
open TaxCode.Individual.A

private theorem roundRatio_eq_fdiv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have h := roundRatio_spec n d hd
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ 2 * d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_seTax_close_to_lexifina (se wages : Int) (hne : se ≠ 433) :
    -1 ≤ (Pure.regularSeTax se wages).line12 - A.seTaxCore se wages ∧
    (Pure.regularSeTax se wages).line12 - A.seTaxCore se wages ≤ 1 := by
  unfold Pure.regularSeTax Pure.netEarnings Pure.remainingWageBase
    Pure.socialSecurityTax Pure.medicareTax Pure.deductibleHalf
    MIN_NET_EARNINGS SOCIAL_SECURITY_WAGE_BASE
    A.seTaxCore A.oasdiBase10k A.seIncome10k A.nese10k A.wageBase2025 roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 10000 (by omega)]
  by_cases hpos : se > 0
  · simp only [hpos, ↓reduceIte]
    by_cases hlow : se ≤ 432
    · have h4a : (2 * (9235 * se) + 10000) / (2 * 10000) < 400 := by omega
      have hlex : se * 9235 < 400 * 10000 := by omega
      simp only [h4a, hlex, ↓reduceIte]
      omega
    · have hge : se ≥ 434 := by omega
      have h4a : ¬ ((2 * (9235 * se) + 10000) / (2 * 10000) < 400) := by omega
      have hlex : ¬ (se * 9235 < 400 * 10000) := by omega
      simp only [h4a, hlex, ↓reduceIte]
      rw [roundRatio_eq_fdiv _ 1000 (by omega), roundRatio_eq_fdiv _ 1000 (by omega)]
      split <;> omega
  · simp only [hpos, ↓reduceIte]
    have h4a : se < 400 := by omega
    have hlex : se * 9235 < 400 * 10000 := by omega
    simp only [h4a, hlex, ↓reduceIte]
    omega

theorem openreturn_halfSeTax_close_to_lexifina (se wages : Int) (hne : se ≠ 433) :
    -1 ≤ (Pure.regularSeTax se wages).line13 - A.halfSeTaxCore se wages ∧
    (Pure.regularSeTax se wages).line13 - A.halfSeTaxCore se wages ≤ 1 := by
  unfold Pure.regularSeTax Pure.netEarnings Pure.remainingWageBase
    Pure.socialSecurityTax Pure.medicareTax Pure.deductibleHalf
    MIN_NET_EARNINGS SOCIAL_SECURITY_WAGE_BASE
    A.halfSeTaxCore A.oasdiBase10k A.seIncome10k A.nese10k A.wageBase2025 roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 10000 (by omega)]
  by_cases hpos : se > 0
  · simp only [hpos, ↓reduceIte]
    by_cases hlow : se ≤ 432
    · have h4a : (2 * (9235 * se) + 10000) / (2 * 10000) < 400 := by omega
      have hlex : se * 9235 < 400 * 10000 := by omega
      simp only [h4a, hlex, ↓reduceIte]
      omega
    · have hge : se ≥ 434 := by omega
      have h4a : ¬ ((2 * (9235 * se) + 10000) / (2 * 10000) < 400) := by omega
      have hlex : ¬ (se * 9235 < 400 * 10000) := by omega
      simp only [h4a, hlex, ↓reduceIte]
      rw [roundRatio_eq_fdiv _ 1000 (by omega), roundRatio_eq_fdiv _ 1000 (by omega),
        roundRatio_eq_fdiv _ 2 (by omega)]
      split <;> omega
  · simp only [hpos, ↓reduceIte]
    have h4a : se < 400 := by omega
    have hlex : se * 9235 < 400 * 10000 := by omega
    simp only [h4a, hlex, ↓reduceIte]
    omega

theorem openreturn_seTax_433_wholeDollar_boundary :
    Pure.netEarnings 433 = 400 ∧
    (Pure.regularSeTax 433 0).line12 = 62 ∧
    A.seTaxCore 433 0 = 0 := by
  unfold Pure.regularSeTax Pure.netEarnings Pure.remainingWageBase
    Pure.socialSecurityTax Pure.medicareTax Pure.deductibleHalf
    MIN_NET_EARNINGS SOCIAL_SECURITY_WAGE_BASE
    A.seTaxCore A.oasdiBase10k A.seIncome10k A.nese10k A.wageBase2025 roundDollar
  simp only [atLeast_eq_max, atMost_eq_min]
  rw [roundRatio_eq_fdiv _ 10000 (by omega)]
  have h400 : (2 * (9235 * 433) + 10000) / (2 * 10000) = (400 : Int) := by decide
  simp only [show (433 : Int) > 0 by decide, ↓reduceIte, h400,
    show ¬ ((400 : Int) < 400) by decide,
    show (max (0 : Int) (176100 - 0)) > 0 by decide,
    show (433 : Int) * 9235 < 400 * 10000 by decide]
  rw [roundRatio_eq_fdiv _ 1000 (by omega), roundRatio_eq_fdiv _ 1000 (by omega)]
  decide

#print axioms openreturn_seTax_close_to_lexifina
#print axioms openreturn_halfSeTax_close_to_lexifina
#print axioms openreturn_seTax_433_wholeDollar_boundary
