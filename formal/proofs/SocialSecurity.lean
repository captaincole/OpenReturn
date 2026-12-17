import «socialSecurityBenefits.types»
import TaxCode.Individual.A.SocialSecurity

open TaxCode.Individual

private def toSsFiling : Filing → FilingStatus
  | .single => .single
  | .mfj    => .married_filing_jointly
  | .mfs    => .married_filing_separately
  | .hoh    => .head_of_household
  | .qss    => .qualifying_surviving_spouse

private theorem ss_atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  have := atLeast_spec a b; omega

private theorem ss_atMost_eq_min (a b : Int) : atMost a b = min a b := by
  have := atMost_spec a b; omega

private theorem ss_roundRatio_eq_ediv (n d : Int) (hd : d > 0) :
    roundRatio n d = (2 * n + d) / (2 * d) := by
  have := roundRatio_spec n d hd
  grind

/-- Core rounding bound for the standard two-tier path (base `b`, adjusted width `w = a - b`). -/
private theorem ss_standard_close (b w B otherIncome taxExemptInterest adjustments : Int)
    (hb : 0 ≤ b) (hw : 0 ≤ w) :
    let line2 := (2 * B + 2) / 4
    let line5 := line2 + otherIncome + taxExemptInterest
    let line17 := (2 * (17 * B) + 20) / 40
    let ours :=
      if B ≤ 0 then 0
      else if ¬adjustments < line5 then 0
      else
        let line7 := line5 - adjustments
        if ¬b < line7 then 0
        else
          let line9 := line7 - b
          let line11 := max 0 (line9 - w)
          let line12 := min line9 w
          let line13 := (2 * line12 + 2) / 4
          let line14 := min line2 line13
          let line15 := (2 * (17 * line11) + 20) / 40
          min (line14 + line15) line17
    let lex := roundDollar (A.taxableSS40 b (b + w) (max 0 B) (otherIncome - adjustments + taxExemptInterest)) 40
    lex - 2 ≤ ours ∧ ours ≤ lex + 2 := by
  dsimp only [A.taxableSS40, roundDollar]
  repeat' split
  all_goals omega

/-- Core rounding bound for the MFS-lived-together path (`b = a = 0`, 85% from dollar 1). -/
private theorem ss_mfs_together_close (B otherIncome taxExemptInterest adjustments : Int) :
    let line2 := (2 * B + 2) / 4
    let line5 := line2 + otherIncome + taxExemptInterest
    let line17 := (2 * (17 * B) + 20) / 40
    let ours :=
      if B ≤ 0 then 0
      else if ¬adjustments < line5 then 0
      else
        let line7 := line5 - adjustments
        min ((2 * (17 * line7) + 20) / 40) line17
    let lex := roundDollar (A.taxableSS40 0 0 (max 0 B) (otherIncome - adjustments + taxExemptInterest)) 40
    lex - 2 ≤ ours ∧ ours ≤ lex + 2 := by
  dsimp only [A.taxableSS40, roundDollar]
  repeat' split
  all_goals omega

/--
  Universal equivalence proof (IRC § 86 — Social Security Benefits Worksheet):
  OpenReturn's `engine/src/worksheets/socialSecurityBenefits.ts` (line-by-line IRS Pub. 915
  Worksheet 1 rounding) agrees with Lexifina's exact-fortieths statutory `taxableSocialSecurityGiven`
  within at most $2 across ALL 5 filing statuses, BOTH `livedApart` settings, and ALL integer
  incomes, benefits, tax-exempt interest, and adjustments.
-/
theorem openreturn_socialSecurity_close_to_lexifina
    (fs : Filing)
    (livedApart : Bool)
    (benefits otherIncome taxExemptInterest adjustments : Int) :
    let h : Household := {
      filing := fs,
      head := { age := 67 },
      socialSecurity := benefits,
      taxExemptInterest := taxExemptInterest
    }
    let inputs : SocialSecurityInputs := {
      benefits := benefits,
      otherIncome := otherIncome,
      taxExemptInterest := taxExemptInterest,
      adjustments := adjustments,
      filingStatus := toSsFiling fs,
      livedApartAllYear := some livedApart
    }
    let ours := (Pure.socialSecurityTaxable inputs).taxable
    let lex := A.taxableSocialSecurityGiven h livedApart (otherIncome - adjustments)
    lex - 2 ≤ ours ∧ ours ≤ lex + 2 := by
  have hstd32 := ss_standard_close 32000 12000 benefits otherIncome taxExemptInterest adjustments (by omega) (by omega)
  have hstd25 := ss_standard_close 25000 9000 benefits otherIncome taxExemptInterest adjustments (by omega) (by omega)
  have hmfs := ss_mfs_together_close benefits otherIncome taxExemptInterest adjustments
  cases fs <;> cases livedApart <;>
    simp only [
      Pure.socialSecurityTaxable, Pure.bases, toSsFiling,
      A.taxableSocialSecurityGiven, A.baseAmount, A.adjustedBaseAmount, A.magi86,
      ss_atLeast_eq_max, ss_atMost_eq_min,
      ss_roundRatio_eq_ediv _ 2 (by omega),
      ss_roundRatio_eq_ediv _ 20 (by omega),
      apply_ite SocialSecurityBreakdown.taxable,
      Bool.false_eq_true, ite_true, ite_false, reduceCtorEq,
      bne_self_eq_false, bne_iff_ne
    ] <;>
    first | exact hstd32 | exact hstd25 | exact hmfs

#print axioms openreturn_socialSecurity_close_to_lexifina
