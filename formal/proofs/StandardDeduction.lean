import «standardDeductionCore.types»
import TaxCode.Individual.B.Deductions

/-!
# Formal equivalence: OpenReturn 2025 Standard Deduction ↔ Lexifina `TaxCode.Individual.B`

Proves exact universal equivalence between OpenReturn's 2025 federal standard
deduction (`engine/src/federal/1040/standardDeductionCore.ts`, extracted via
LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 63(c), (f)`):

1. `openreturn_basicStandard_eq_lexifina`: Basic standard deduction matches
   `B.basicStandard` for all 5 filing statuses.
2. `openreturn_additionalUnit_eq_lexifina`: Additional amount per age-65+/blind
   box (`$2,000` Single/HOH, `$1,600` MFJ/MFS/QSS) matches `B.additionalUnit`.
3. `openreturn_totalAgeBlindBoxes_eq_lexifina`: Total Form 1040 line 12d boxes
   (including MFJ and MFS no-income spouse rules) matches `B.additionalCount`.
4. `openreturn_standardDeduction_eq_lexifina`: Full 2025 standard deduction
   (including MFS `spouseItemizes` zeroing, the § 63(c)(5) dependent worksheet
   for any integer earned income, and § 63(f) additional amounts) equals
   `B.standardDeduction` for all households and facts.
-/

open TaxCode.Individual
open TaxCode.Individual.B

def toLexifina : FilingStatus → Filing
  | .single => .single
  | .married_filing_jointly => .mfj
  | .married_filing_separately => .mfs
  | .head_of_household => .hoh
  | .qualifying_surviving_spouse => .qss

private theorem atMost_eq_min (a b : Int) : atMost a b = min a b := by
  rw [atMost_spec]; omega

theorem openreturn_basicStandard_eq_lexifina (fs : FilingStatus) :
    Pure.basicStandardDeduction2025 fs = B.basicStandard (toLexifina fs) := by
  cases fs <;> decide

theorem openreturn_additionalUnit_eq_lexifina (fs : FilingStatus) :
    Pure.additionalUnit2025 fs = B.additionalUnit (toLexifina fs) := by
  cases fs <;> decide

private theorem personBoxes_eq (p : Person) :
    Pure.personAgeBlindBoxes (decide (p.age ≥ 65)) p.blind = B.personBoxes p := by
  unfold Pure.personAgeBlindBoxes B.personBoxes
  by_cases h1 : p.age ≥ 65 <;> cases p.blind <;> simp [h1]

theorem openreturn_totalAgeBlindBoxes_eq_lexifina (fs : FilingStatus) (h : Household) (f : B.Facts)
    (hf : h.filing = toLexifina fs) :
    Pure.totalAgeBlindBoxes fs
      (decide (h.head.age ≥ 65)) h.head.blind
      h.spouse.isSome
      (match h.spouse with | some s => decide (s.age ≥ 65) | none => false)
      (match h.spouse with | some s => s.blind | none => false)
      f.spouseNoIncomeNotDependent
    = B.additionalCount h f := by
  unfold Pure.totalAgeBlindBoxes B.additionalCount
  rw [hf, personBoxes_eq h.head]
  cases hs : h.spouse with
  | none => simp
  | some s =>
    simp only [Option.isSome_some, personBoxes_eq s]
    cases fs <;> cases f.spouseNoIncomeNotDependent <;> simp [toLexifina]

theorem openreturn_standardDeduction_eq_lexifina (fs : FilingStatus) (h : Household) (f : B.Facts)
    (hf : h.filing = toLexifina fs) :
    Pure.computeStandardDeduction2025 fs
      f.spouseItemizes
      h.canBeClaimedAsDependent
      (B.earnedIncome h)
      (Pure.totalAgeBlindBoxes fs
        (decide (h.head.age ≥ 65)) h.head.blind
        h.spouse.isSome
        (match h.spouse with | some s => decide (s.age ≥ 65) | none => false)
        (match h.spouse with | some s => s.blind | none => false)
        f.spouseNoIncomeNotDependent)
    = B.standardDeduction h f := by
  rw [openreturn_totalAgeBlindBoxes_eq_lexifina fs h f hf]
  unfold Pure.computeStandardDeduction2025 Pure.dependentBasicDeduction2025
    DEPENDENT_EARNED_INCOME_TEST DEPENDENT_EARNED_INCOME_ADDITION DEPENDENT_MINIMUM
    B.standardDeduction B.basicStandardFor B.additionalStandard B.dependentFloor B.dependentAddOn
  rw [openreturn_basicStandard_eq_lexifina fs, openreturn_additionalUnit_eq_lexifina fs, hf]
  simp only [atMost_eq_min]
  cases fs <;> cases f.spouseItemizes <;> cases h.canBeClaimedAsDependent <;>
    simp [toLexifina] <;> omega

#print axioms openreturn_basicStandard_eq_lexifina
#print axioms openreturn_additionalUnit_eq_lexifina
#print axioms openreturn_totalAgeBlindBoxes_eq_lexifina
#print axioms openreturn_standardDeduction_eq_lexifina
