import «scheduleEicCore.types»
import TaxCode.Individual.D.EarnedIncome

/-!
# Formal equivalence: OpenReturn Schedule EIC (Earned Income Credit) ↔ Lexifina `TaxCode.Individual.D.EarnedIncome`

Proves exact universal equivalence between OpenReturn's TY2025 Earned Income
Credit core (`engine/src/federal/schedule-eic/core.ts`, extracted via
LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 32`, Rev. Proc.
2024-40 § 3.06, Pub. 596 EIC Table and Worksheet A):

1. `openreturn_eicInvestmentLimit_eq_lexifina`: 2025 investment-income limit
   (`$11,950`, `IRC § 32(i)(1)`) equals `D.eicInvestmentLimit`.
2. `openreturn_eicParams_eq_lexifina`: All six TY2025 parameters (credit rate,
   phase-out rate, earned income amount, phase-out threshold, maximum credit,
   and completed phase-out amount) match `D.eicParams` for every qualifying
   child count `k : Nat` and both filing modes (`joint : Bool`).
3. `openreturn_eicTable_eq_lexifina`: Closed-form 2025 EIC Table formula
   (`eicTableFormula2025`, separately verified against all 1,374 rows × 8 columns
   of `eic-table-2025.json`) equals `D.eicTable` **exactly** for all `k`, `joint`,
   and integer amounts `x`.
4. `openreturn_eicWorksheet_eq_lexifina`: EIC Worksheet A (`eicWorksheetFormula2025`)
   equals `D.eicWorksheet` **exactly** for all `k`, `joint`, `earnedIncome`, and `agi`.
5. `openreturn_eicEligible_eq_lexifina`: Baseline eligibility (`IRC § 32(c)(1), (d)(1)`)
   equals `D.eicEligible` **exactly** for all households and filing statuses.
6. `openreturn_eic2025_eq_lexifina`: Full 2025 EIC computation (`eic2025Core`)
   equals `D.eic2025` **exactly** for all households, earned incomes, and AGIs.
-/

open TaxCode.Individual
open TaxCode.Individual.D

def toLexifina : FilingStatus → Filing
  | .single => .single
  | .married_filing_jointly => .mfj
  | .married_filing_separately => .mfs
  | .head_of_household => .hoh
  | .qualifying_surviving_spouse => .qss

private theorem wholeQuotient_eq_ediv (n d : Int) (hd : d > 0) (hn : 0 ≤ n) :
    wholeQuotient n d = n / d := by
  have h := wholeQuotient_spec n d hd hn
  rw [h, Int.fdiv_eq_ediv]
  simp [show 0 ≤ d by omega]

private theorem atLeast_eq_max (a b : Int) : atLeast a b = max a b := by
  rw [atLeast_spec]; omega

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_eicInvestmentLimit_eq_lexifina :
    EIC_INVESTMENT_LIMIT_2025 = D.eicInvestmentLimit := rfl

theorem openreturn_eicParams_eq_lexifina (k : Nat) (joint : Bool) :
    Pure.eicCreditRateBp k = (D.eicParams k).cp ∧
    Pure.eicPhaseoutRateBp k = (D.eicParams k).pp ∧
    Pure.eicEarnedIncomeAmount2025 k = (D.eicParams k).eia ∧
    Pure.eicPhaseoutThreshold2025 k joint = (D.eicParams k).thr joint ∧
    Pure.eicMaxCredit2025 k = (D.eicParams k).maxCredit ∧
    Pure.eicCompletedPhaseout2025 k joint = (D.eicParams k).co joint := by
  unfold Pure.eicCreditRateBp Pure.eicPhaseoutRateBp Pure.eicEarnedIncomeAmount2025
    Pure.eicPhaseoutThreshold2025 Pure.eicMaxCredit2025 Pure.eicCompletedPhaseout2025
    EIC_CREDIT_BP_0 EIC_CREDIT_BP_1 EIC_CREDIT_BP_2 EIC_CREDIT_BP_3
    EIC_PHASEOUT_BP_0 EIC_PHASEOUT_BP_1 EIC_PHASEOUT_BP_2 EIC_PHASEOUT_BP_3
    EIC_EIA_0 EIC_EIA_1 EIC_EIA_2 EIC_EIA_3
    EIC_THRESHOLD_OTHER_0 EIC_THRESHOLD_OTHER_CHILD
    EIC_THRESHOLD_JOINT_0 EIC_THRESHOLD_JOINT_CHILD
    EIC_MAX_CREDIT_0 EIC_MAX_CREDIT_1 EIC_MAX_CREDIT_2 EIC_MAX_CREDIT_3
    EIC_COMPLETED_OTHER_0 EIC_COMPLETED_OTHER_1 EIC_COMPLETED_OTHER_2 EIC_COMPLETED_OTHER_3
    EIC_COMPLETED_JOINT_0 EIC_COMPLETED_JOINT_1 EIC_COMPLETED_JOINT_2 EIC_COMPLETED_JOINT_3
    D.eicParams D.EicParams.thr D.EicParams.co
  match k with
  | 0 | 1 | 2 => cases joint <;> decide
  | n + 3 => cases joint <;> simp <;> omega

theorem openreturn_eicTable_eq_lexifina (k : Nat) (joint : Bool) (x : Int) :
    Pure.eicTableFormula2025 k joint x = D.eicTable k joint x := by
  have ⟨hcp, hpp, heia, hthr, hmx, hco⟩ := openreturn_eicParams_eq_lexifina k joint
  unfold Pure.eicTableFormula2025 D.eicTable D.eicTab
  dsimp only
  rw [hcp, hpp, heia, hthr, hmx, hco]
  by_cases hout : x ≤ 0 ∨ (D.eicParams k).co joint ≤ x
  · simp only [hout, ↓reduceIte]
  · simp only [hout, ↓reduceIte]
    have hxpos : 0 ≤ x := by omega
    rw [wholeQuotient_eq_ediv x 50 (by omega) hxpos, atMost_eq_min]
    by_cases hkink :
        (x / 50 * 50 < (D.eicParams k).eia ∧ (D.eicParams k).eia < min (x / 50 * 50 + 50) ((D.eicParams k).co joint)) ∨
        (x / 50 * 50 < (D.eicParams k).thr joint ∧ (D.eicParams k).thr joint < min (x / 50 * 50 + 50) ((D.eicParams k).co joint))
    · simp only [hkink, ↓reduceIte]
    · simp only [hkink, ↓reduceIte, atLeast_eq_max, atMost_eq_min]
      rw [wholeQuotient_eq_ediv _ 20000 (by omega) (by omega)]

private theorem eicTable_nonneg (k : Nat) (joint : Bool) (x : Int) :
    0 ≤ D.eicTable k joint x := by
  unfold D.eicTable D.eicTab
  dsimp only
  split
  · omega
  · split
    · match k with | 0 | 1 | 2 | _ + 3 => simp [D.eicParams]
    · omega

theorem openreturn_eicWorksheet_eq_lexifina (k : Nat) (joint : Bool) (earned agi : Int) :
    Pure.eicWorksheetFormula2025 k joint earned agi = D.eicWorksheet k joint earned agi := by
  have hthr := (openreturn_eicParams_eq_lexifina k joint).2.2.2.1
  unfold Pure.eicWorksheetFormula2025 D.eicWorksheet
  dsimp only
  rw [openreturn_eicTable_eq_lexifina, openreturn_eicTable_eq_lexifina, hthr, atMost_eq_min]
  have he0 := eicTable_nonneg k joint earned
  have ha0 := eicTable_nonneg k joint agi
  by_cases hzero : D.eicTable k joint earned = 0 ∨ agi = earned
  · simp only [hzero, ↓reduceIte]
    rcases hzero with hz | heq
    · rw [hz]; split <;> omega
    · rw [heq]; split <;> omega
  · simp only [hzero, ↓reduceIte]

private theorem ageEligible_eq_ageOk (p : Person) :
    Pure.eicAgeEligibleNoChild p.age = D.ageOk p := by
  unfold Pure.eicAgeEligibleNoChild D.ageOk
  by_cases h1 : 25 ≤ p.age <;> by_cases h2 : p.age < 65 <;> simp [h1, h2] <;> omega

theorem openreturn_eicEligible_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) :
    Pure.eicEligibleCore fs h.canBeClaimedAsDependent (D.eicChildren h) h.head.age
      h.spouse.isSome (match h.spouse with | some s => s.age | none => 0) =
    D.eicEligible h := by
  unfold Pure.eicEligibleCore D.eicEligible
  rw [← hfs, ageEligible_eq_ageOk h.head]
  cases hsp : h.spouse with
  | none =>
    cases fs <;> cases h.canBeClaimedAsDependent <;> cases D.ageOk h.head <;>
      by_cases hc : 0 < D.eicChildren h <;> simp [toLexifina, hc]
  | some sp =>
    rw [ageEligible_eq_ageOk sp]
    cases fs <;> cases h.canBeClaimedAsDependent <;> cases D.ageOk h.head <;>
      cases hs : D.ageOk sp <;> by_cases hc : 0 < D.eicChildren h <;> simp [toLexifina, hc, hs]

theorem openreturn_eic2025_eq_lexifina (h : Household) (fs : FilingStatus)
    (hfs : toLexifina fs = h.filing) (earned agi : Int) :
    Pure.eic2025Core fs h.canBeClaimedAsDependent (D.eicChildren h) h.head.age
      h.spouse.isSome (match h.spouse with | some s => s.age | none => 0)
      (D.disqualifiedIncome h) earned agi =
    D.eic2025 h earned agi := by
  unfold Pure.eic2025Core EIC_INVESTMENT_LIMIT_2025 D.eic2025 D.eicInvestmentLimit
  rw [openreturn_eicEligible_eq_lexifina h fs hfs]
  by_cases helig : D.eicEligible h = true
  · by_cases hinv : 11950 < D.disqualifiedIncome h
    · simp [helig, hinv]
    · simp only [helig, hinv, Bool.not_true, Bool.false_eq_true, or_false, ↓reduceIte, not_true_eq_false]
      rw [← hfs]
      cases fs <;> simp [toLexifina, openreturn_eicWorksheet_eq_lexifina] <;> rfl
  · simp [helig]

#print axioms openreturn_eicInvestmentLimit_eq_lexifina
#print axioms openreturn_eicParams_eq_lexifina
#print axioms openreturn_eicTable_eq_lexifina
#print axioms openreturn_eicWorksheet_eq_lexifina
#print axioms openreturn_eicEligible_eq_lexifina
#print axioms openreturn_eic2025_eq_lexifina
