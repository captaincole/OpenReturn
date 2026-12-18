import «qdcgCore.types»
import TaxCode.Individual.C.CapitalGains

/-!
# Formal equivalence: OpenReturn QDCG Worksheet ↔ Lexifina `TaxCode.Individual.C.CapitalGains`

Proves exact universal equivalence between OpenReturn's 2025 Qualified
Dividends and Capital Gain Tax Worksheet (`engine/src/worksheets/qdcgCore.ts`,
extracted via LemmaScript) and Lexifina's TY2025 US federal model
(`IRC § 1(h)`, `§ 1(j)(5)`, Rev. Proc. 2024-40 § 2.03):

1. `openreturn_zeroRateCeiling2025_eq_lexifina` and
   `openreturn_fifteenRateCeiling2025_eq_lexifina`: Exact equality of 2025
   0% and 15% preferential bracket ceilings across all 5 filing statuses.
2. `openreturn_qdcg_lines_eq_lexifina`: Exact equality of QDCG lines 5, 9, 17,
   18, 20, and 21 with `C.qdcg` across all 5 filing statuses and all
   non-negative taxable incomes and preferential totals.
3. `openreturn_qdcg_matches_statute_split`: Exact equality of OpenReturn's
   QDCG lines 5, 9, 17, and 20 with the statutory `IRC § 1(h)(1)(A)–(D)`
   `C.split` bands (`ordinary`, `zero`, `fifteen`, `twenty`).
4. `openreturn_qdcgLine25_eq_lexifina`: Exact equality of final QDCG line 25
   tax with `(C.qdcg ...).l25` given matching ordinary line 22 / line 24 tax.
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

theorem openreturn_zeroRateCeiling2025_eq_lexifina (fs : FilingStatus) :
    Pure.zeroRateCeiling2025 fs = C.maxZeroRate (toLexifina fs) := by
  cases fs <;> rfl

theorem openreturn_fifteenRateCeiling2025_eq_lexifina (fs : FilingStatus) :
    Pure.fifteenRateCeiling2025 fs = C.max15Rate (toLexifina fs) := by
  cases fs <;> rfl

theorem openreturn_qdcg_lines_eq_lexifina (fs : FilingStatus) (ti g : Int)
    (ht : 0 ≤ ti) (hg : 0 ≤ g) :
    let w := C.qdcg (toLexifina fs) ti g
    Pure.qdcgLine5 ti g = w.l5 ∧
    Pure.qdcgLine9 fs ti g = w.l9 ∧
    Pure.qdcgLine17 fs ti g = w.l17 ∧
    Pure.qdcgLine18 (Pure.qdcgLine17 fs ti g) = w.l18 ∧
    Pure.qdcgLine20 fs ti g = w.l20 ∧
    Pure.qdcgLine21 (Pure.qdcgLine20 fs ti g) = w.l21 := by
  have h5 : Pure.qdcgLine5 ti g = (C.qdcg (toLexifina fs) ti g).l5 := by
    unfold Pure.qdcgLine5 C.qdcg
    simp only [atLeast_eq_max]
  have h9 : Pure.qdcgLine9 fs ti g = (C.qdcg (toLexifina fs) ti g).l9 := by
    unfold Pure.qdcgLine9
    rw [h5, openreturn_zeroRateCeiling2025_eq_lexifina]
    simp only [atMost_eq_min, C.qdcg]
    omega
  have h17 : Pure.qdcgLine17 fs ti g = (C.qdcg (toLexifina fs) ti g).l17 := by
    unfold Pure.qdcgLine17
    rw [h5, h9, openreturn_fifteenRateCeiling2025_eq_lexifina]
    simp only [atLeast_eq_max, atMost_eq_min, C.qdcg]
    generalize min ti (C.maxZeroRate (toLexifina fs)) -
      min (max 0 (ti - g)) (min ti (C.maxZeroRate (toLexifina fs))) = l9
    omega
  have h18 : Pure.qdcgLine18 (Pure.qdcgLine17 fs ti g) = (C.qdcg (toLexifina fs) ti g).l18 := by
    rw [h17]
    unfold Pure.qdcgLine18 C.qdcg roundDollar
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
  have h20 : Pure.qdcgLine20 fs ti g = (C.qdcg (toLexifina fs) ti g).l20 := by
    unfold Pure.qdcgLine20
    rw [h9, h17]
    simp only [atLeast_eq_max, atMost_eq_min, C.qdcg]
    generalize min ti (C.maxZeroRate (toLexifina fs)) -
      min (max 0 (ti - g)) (min ti (C.maxZeroRate (toLexifina fs))) = l9
    generalize max 0 (min ti (C.max15Rate (toLexifina fs)) - (max 0 (ti - g) + l9)) = l16
    omega
  have h21 : Pure.qdcgLine21 (Pure.qdcgLine20 fs ti g) = (C.qdcg (toLexifina fs) ti g).l21 := by
    rw [h20]
    unfold Pure.qdcgLine21 C.qdcg roundDollar
    rw [roundRatio_eq_fdiv _ 100 (by omega)]
  exact ⟨h5, h9, h17, h18, h20, h21⟩

theorem openreturn_qdcg_matches_statute_split (fs : FilingStatus) (ti g : Int)
    (ht : 0 ≤ ti) (hg : 0 ≤ g) :
    let s := C.split (toLexifina fs) ti g
    Pure.qdcgLine5 ti g = s.ordinary ∧
    Pure.qdcgLine9 fs ti g = s.zero ∧
    Pure.qdcgLine17 fs ti g = s.fifteen ∧
    Pure.qdcgLine20 fs ti g = s.twenty := by
  have hlines := openreturn_qdcg_lines_eq_lexifina fs ti g ht hg
  have hsplit := C.worksheet_lines_eq (toLexifina fs) ti g ht hg
  simp only at hlines hsplit ⊢
  exact ⟨hlines.1.trans hsplit.1, hlines.2.1.trans hsplit.2.1,
         hlines.2.2.1.trans hsplit.2.2.1, hlines.2.2.2.2.1.trans hsplit.2.2.2⟩

theorem openreturn_qdcgLine25_eq_lexifina (fs : FilingStatus) (ti g : Int)
    (ht : 0 ≤ ti) (hg : 0 ≤ g) :
    Pure.qdcgLine25 fs ti g
      (C.line16Tax (toLexifina fs) (Pure.qdcgLine5 ti g))
      (C.line16Tax (toLexifina fs) ti) =
    (C.qdcg (toLexifina fs) ti g).l25 := by
  have hlines := openreturn_qdcg_lines_eq_lexifina fs ti g ht hg
  simp only at hlines
  unfold Pure.qdcgLine25
  rw [hlines.1, hlines.2.2.2.1, hlines.2.2.2.2.2]
  simp only [atMost_eq_min, C.qdcg]
  omega

#print axioms openreturn_zeroRateCeiling2025_eq_lexifina
#print axioms openreturn_fifteenRateCeiling2025_eq_lexifina
#print axioms openreturn_qdcg_lines_eq_lexifina
#print axioms openreturn_qdcg_matches_statute_split
#print axioms openreturn_qdcgLine25_eq_lexifina
