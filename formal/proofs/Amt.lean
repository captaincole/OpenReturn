import «form6251Core.types»
import TaxCode.Individual.C.AMT

/-!
# Formal equivalence: OpenReturn Form 6251 (AMT) ↔ Lexifina `TaxCode.Individual.C.AMT`

Proves universal equivalence between OpenReturn's Form 6251 arithmetic
(`engine/src/federal/6251/core.ts`, extracted via LemmaScript) and Lexifina's
TY2025 US federal model (`IRC §§ 55–59`, Rev. Proc. 2024-40 § 2.11):

1. `openreturn_amtParams_eq_lexifina`: Exact equality of 2025 base exemption,
   phase-out threshold, and 26%/28% rate break across all 5 filing statuses.
2. `openreturn_amtTaxAtRates_eq_lexifina`: Exact equality of the 26%/28% rate
   step (`amtTaxAtRates`) with `roundDollar (C.rate2628 f (16 * amount)) 1600`
   for all 5 filing statuses and all integer amounts.
3. `openreturn_amtTaxableExcess_close_to_lexifina`: Form 6251 line 6 (which
   rounds the 25% MFS add-back on line 4 and 25% exemption reduction on line 5
   to whole dollars per Form 6251 instructions) is within `$0.50` (`8/16`) of
   Lexifina's exact-sixteenths `C.taxableExcessQ` for all 5 filing statuses and
   all integer AMTI values.
4. `openreturn_ordinaryTmt_close_to_lexifina`: Ordinary tentative minimum tax
   (lines 4–7) is within `$1` of `C.tentativeMinimumTax f amti ti 0` for all
   5 filing statuses and all integer AMTI values.
5. `openreturn_partIII_bands_eq_lexifina`: For all 5 filing statuses, all
   non-negative taxable excesses `te`, and all `0 ≤ g ≤ ti` (preferential gain
   not exceeding regular taxable income), Form 6251 Part III lines 17, 23, 30,
   and 33 match the exact `IRC § 55(b)(3)` ordinary / 0% / 15% / 20% bands, and
   line 40 (`amtPartIIITaxNo1250`) is within `$1` of Lexifina's unrounded-sum
   `roundDollar (min (C.rate2628 f (16 * te)) (C.tmtCapGainQ f (16 * te) ti g)) 1600`.
-/

open TaxCode.Individual
open TaxCode.Individual.C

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

theorem openreturn_amtParams_eq_lexifina (fs : FilingStatus) :
    Pure.amtExemptionBase fs = C.amtExemption (toLexifina fs) ∧
    Pure.amtPhaseOutStart fs = C.amtThreshold (toLexifina fs) ∧
    Pure.amtRateBreak fs = C.amtBreak (toLexifina fs) := by
  cases fs <;> decide

theorem openreturn_amtTaxAtRates_eq_lexifina (fs : FilingStatus) (amount : Int) :
    Pure.amtTaxAtRates amount fs =
      roundDollar (C.rate2628 (toLexifina fs) (16 * amount)) 1600 := by
  unfold Pure.amtTaxAtRates Pure.amtRateBreak Pure.amtHighRateSubtraction
    C.rate2628 C.amtBreak roundDollar
  cases fs <;> simp [toLexifina] <;> split
  all_goals
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
    omega

theorem openreturn_amtTaxableExcess_close_to_lexifina (fs : FilingStatus) (amti : Int) :
    16 * Pure.amtTaxableExcess amti fs - C.taxableExcessQ (toLexifina fs) amti ≤ 8 ∧
    C.taxableExcessQ (toLexifina fs) amti - 16 * Pure.amtTaxableExcess amti fs ≤ 8 := by
  unfold Pure.amtTaxableExcess Pure.withMfsAddOn Pure.exemptionAmount
    Pure.amtExemptionBase Pure.amtPhaseOutStart MFS_ADD_ON_START MFS_ADD_ON_MAX
    C.taxableExcessQ C.amtiQ C.mfsAddBackQ C.exemptionQ C.amtZeroPoint
    C.amtExemption C.amtThreshold
  cases fs <;> simp [toLexifina, atLeast_eq_max, atMost_eq_min]
  all_goals
    simp only [roundRatio_eq_fdiv _ 4 (by omega)]
    repeat' split
    all_goals omega

theorem openreturn_ordinaryTmt_close_to_lexifina (fs : FilingStatus) (amti ti : Int) :
    Pure.ordinaryTentativeMinimumTax amti fs -
      C.tentativeMinimumTax (toLexifina fs) amti ti 0 ≤ 1 ∧
    C.tentativeMinimumTax (toLexifina fs) amti ti 0 -
      Pure.ordinaryTentativeMinimumTax amti fs ≤ 1 := by
  unfold Pure.ordinaryTentativeMinimumTax C.tentativeMinimumTax C.tmtQ
  rw [openreturn_amtTaxAtRates_eq_lexifina]
  have hte := openreturn_amtTaxableExcess_close_to_lexifina fs amti
  simp only [show ¬ (0 < (0 : Int)) by omega, ↓reduceIte]
  unfold C.rate2628 C.amtBreak roundDollar
  generalize Pure.amtTaxableExcess amti fs = x at *
  generalize C.taxableExcessQ (toLexifina fs) amti = q at *
  cases fs <;> simp only [toLexifina] <;> omega

private theorem partIII_line30_helper (z c15 te ti g : Int)
    (hz15 : z ≤ c15) (hte : 0 ≤ te) (hg : 0 ≤ g) (hgt : g ≤ ti) :
    let l20 := max 0 (ti - g)
    let l21 := max 0 (z - l20)
    let l22 := min g te
    let l23 := min l22 l21
    let l24 := l22 - l23
    let l29 := max 0 (c15 - (l21 + l20))
    let exB := max 0 (min ti z - (ti - g))
    let sZero := min g exB
    let exC := max 0 (min ti c15 - ((ti - g) + sZero))
    min l29 l24 = min (l22 - min l22 exB) exC := by
  dsimp only
  by_cases htz : ti ≤ z
  · have h1 : min ti z = ti := by omega
    have h2 : min ti c15 = ti := by omega
    rw [h1, h2]; omega
  · have h1 : min ti z = z := by omega
    rw [h1]
    have hl20 : max 0 (ti - g) = ti - g := by omega
    rw [hl20]
    have hmin : min g (max 0 (z - (ti - g))) = max 0 (z - (ti - g)) := by omega
    rw [hmin]
    by_cases htc : ti ≤ c15
    · have h2 : min ti c15 = ti := by omega
      rw [h2]
      generalize hl : max 0 (z - (ti - g)) = l
      have : l + (ti - g) ≤ ti := by omega
      omega
    · have h2 : min ti c15 = c15 := by omega
      rw [h2]
      generalize hl : max 0 (z - (ti - g)) = l
      omega

private theorem mul16_line30 (te g exB exC : Int) (hg : 0 ≤ g) :
    16 * min (min g te - min (min g te) exB) exC =
    min (min (16 * max 0 g) (16 * te) - min (min (16 * max 0 g) (16 * te)) (16 * exB))
      (16 * exC) := by
  omega

theorem openreturn_partIII_bands_eq_lexifina (fs : FilingStatus) (te ti g : Int)
    (hte : 0 ≤ te) (hg : 0 ≤ g) (hgt : g ≤ ti) :
    let l20 := atLeast 0 (ti - g)
    let a := Pure.amtPartIIILine17 te g
    let b := Pure.amtPartIIILine23 fs te g l20
    let c := Pure.amtPartIIILine30 fs te g l20 l20
    let d := Pure.amtPartIIILine33 fs te g l20 l20
    a + b + c + d = te ∧
    Pure.amtPartIIITaxNo1250 fs te ti g -
      roundDollar (min (C.rate2628 (toLexifina fs) (16 * te))
        (C.tmtCapGainQ (toLexifina fs) (16 * te) ti g)) 1600 ≤ 1 ∧
    roundDollar (min (C.rate2628 (toLexifina fs) (16 * te))
        (C.tmtCapGainQ (toLexifina fs) (16 * te) ti g)) 1600 -
      Pure.amtPartIIITaxNo1250 fs te ti g ≤ 1 := by
  have hz : Pure.amtZeroCeiling2025 fs = C.maxZeroRate (toLexifina fs) := by
    cases fs <;> rfl
  have h15 : Pure.amtFifteenCeiling2025 fs = C.max15Rate (toLexifina fs) := by
    cases fs <;> rfl
  have hz15 : C.maxZeroRate (toLexifina fs) ≤ C.max15Rate (toLexifina fs) := by cases fs <;> decide
  dsimp only
  have hsum :
      Pure.amtPartIIILine17 te g +
      Pure.amtPartIIILine23 fs te g (atLeast 0 (ti - g)) +
      Pure.amtPartIIILine30 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) +
      Pure.amtPartIIILine33 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) = te := by
    unfold Pure.amtPartIIILine17 Pure.amtPartIIILine33
    simp only [atMost_eq_min]
    omega
  refine ⟨hsum, ?_⟩
  have hord : (C.split (toLexifina fs) ti g).ordinary = ti - g := by
    unfold C.split; simp only; omega
  have hzero : (C.split (toLexifina fs) ti g).zero =
      min g (max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g))) := by
    unfold C.split; simp only; omega
  have h17_eq : 16 * Pure.amtPartIIILine17 te g = 16 * te - min (16 * max 0 g) (16 * te) := by
    unfold Pure.amtPartIIILine17
    simp only [atMost_eq_min]
    omega
  have h23_eq :
      16 * Pure.amtPartIIILine23 fs te g (atLeast 0 (ti - g)) =
      min (min (16 * max 0 g) (16 * te))
        (16 * max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g))) := by
    unfold Pure.amtPartIIILine23
    rw [hz]
    simp only [atLeast_eq_max, atMost_eq_min]
    omega
  have h30_raw :
      Pure.amtPartIIILine30 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) =
      min (min g te - min (min g te) (max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g))))
        (max 0 (min ti (C.max15Rate (toLexifina fs)) -
          ((ti - g) + min g (max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g)))))) := by
    unfold Pure.amtPartIIILine30
    rw [hz, h15]
    simp only [atLeast_eq_max, atMost_eq_min]
    have h := partIII_line30_helper (C.maxZeroRate (toLexifina fs))
      (C.max15Rate (toLexifina fs)) te ti g hz15 hte hg hgt
    dsimp only at h
    have hcomm : min g te = min te g := Int.min_comm g te
    simpa only [hcomm] using h
  have h30_eq :
      16 * Pure.amtPartIIILine30 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) =
      min (min (16 * max 0 g) (16 * te) -
          min (min (16 * max 0 g) (16 * te))
            (16 * max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g))))
        (16 * max 0 (min ti (C.max15Rate (toLexifina fs)) -
          ((ti - g) + min g (max 0 (min ti (C.maxZeroRate (toLexifina fs)) - (ti - g)))))) := by
    rw [h30_raw]
    exact mul16_line30 te g _ _ hg
  have h33_eq :
      16 * Pure.amtPartIIILine33 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) =
      min (16 * max 0 g) (16 * te) -
        16 * Pure.amtPartIIILine23 fs te g (atLeast 0 (ti - g)) -
        16 * Pure.amtPartIIILine30 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) := by
    unfold Pure.amtPartIIILine33
    simp only [atMost_eq_min]
    clear hsum hord hzero h17_eq h23_eq h30_raw h30_eq hz h15 hz15
    omega
  unfold Pure.amtPartIIITaxNo1250 Pure.amtPartIIILine31 Pure.amtPartIIILine34 C.tmtCapGainQ
  simp only [atMost_eq_min]
  rw [hord, hzero]
  rw [openreturn_amtTaxAtRates_eq_lexifina, openreturn_amtTaxAtRates_eq_lexifina,
      roundRatio_eq_fdiv _ 100 (by omega), roundRatio_eq_fdiv _ 100 (by omega)]
  rw [h17_eq, ← h30_eq, ← h23_eq, ← h33_eq]
  unfold roundDollar
  clear hsum hord hzero h17_eq h23_eq h30_raw h30_eq h33_eq hz h15 hz15
  generalize C.rate2628 (toLexifina fs) (16 * te - min (16 * max 0 g) (16 * te)) = r18
  generalize C.rate2628 (toLexifina fs) (16 * te) = r39
  generalize Pure.amtPartIIILine30 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) = l30
  generalize Pure.amtPartIIILine33 fs te g (atLeast 0 (ti - g)) (atLeast 0 (ti - g)) = l33
  omega

#print axioms openreturn_amtParams_eq_lexifina
#print axioms openreturn_amtTaxAtRates_eq_lexifina
#print axioms openreturn_amtTaxableExcess_close_to_lexifina
#print axioms openreturn_ordinaryTmt_close_to_lexifina
#print axioms openreturn_partIII_bands_eq_lexifina
