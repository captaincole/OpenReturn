import «rateScheduleCore.types»
import TaxCode.Individual.C.Schedule

/-!
# Formal equivalence: OpenReturn 2025 Federal Rate Schedule ↔ Lexifina `TaxCode.Individual.C.Schedule`

Proves exact universal equivalence between OpenReturn's 2025 Federal Tax
Computation Worksheet (`engine/src/data/rateScheduleCore.ts`, extracted via
LemmaScript) and Lexifina's TY2025 US federal model (`IRC § 1(j)(2)`, Rev. Proc.
2024-40 § 2.01):

1. `openreturn_tcwCents2025_eq_lexifina_tcw`: Exact cent-for-cent equality with
   `C.tcwCents` for all 5 filing statuses and all integer taxable incomes.
2. `openreturn_tcwCents2025_eq_lexifina_schedule`: Exact cent-for-cent equality
   with the statutory 7-bracket `C.scheduleCents` for all 5 filing statuses and
   all taxable incomes `≥ $100,000`.
3. `openreturn_tcwTax2025_eq_lexifina_scheduleTax`: Exact whole-dollar equality
   with `C.scheduleTax` (rounded half up) for all 5 filing statuses and all
   taxable incomes `≥ $100,000`.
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

theorem openreturn_tcwCents2025_eq_lexifina_tcw (fs : FilingStatus) (x : Int) :
    Pure.tcwCents2025 fs x = C.tcwCents (toLexifina fs) x := by
  cases fs <;> simp [Pure.tcwCents2025, C.tcwCents, toLexifina]

theorem openreturn_tcwCents2025_eq_lexifina_schedule (fs : FilingStatus) (x : Int)
    (hx : 100000 ≤ x) :
    Pure.tcwCents2025 fs x = C.scheduleCents (toLexifina fs) x := by
  rw [openreturn_tcwCents2025_eq_lexifina_tcw, C.tcw_eq_schedule (toLexifina fs) x hx]

theorem openreturn_tcwTax2025_eq_lexifina_scheduleTax (fs : FilingStatus) (x : Int)
    (hx : 100000 ≤ x) :
    Pure.tcwTax2025 fs x = C.scheduleTax (toLexifina fs) x := by
  unfold Pure.tcwTax2025 C.scheduleTax roundDollar
  rw [roundRatio_eq_fdiv _ 100 (by omega), openreturn_tcwCents2025_eq_lexifina_schedule fs x hx]

#print axioms openreturn_tcwCents2025_eq_lexifina_tcw
#print axioms openreturn_tcwCents2025_eq_lexifina_schedule
#print axioms openreturn_tcwTax2025_eq_lexifina_scheduleTax
