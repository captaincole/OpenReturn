# California (FTB) Dafny 4.11 Statute Checker Report

## Coverage & Verification Summary

- **Modules:** **18** California R&TC / FTB modules (`formal/dafny/ca/CA_RTC_*.dfy`) composed in `CaChecker.dfy` (100% net-new formal verification coverage — previously `0%` covered by Lean 4)
- **Escape-hatch audit:** `0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`
- **Active in-code rule conflicts:** `70` unique IDs registered in `CaChecker.ActiveRuleConflicts()` (18 substantive contested rules web-adjudicated in [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md): `14 CONFIRMED`, `3 FLIP_DEFAULT` applied, `1` statutory refinement)

## Live Scenario Sweep (`npm --prefix formal run dafny:sweep:ca`)

Sweeps **10** live California FTB checkers across all applicable TY 2025 OpenReturn scenarios (`form-540`, `form-540nr`, `schedule-p`, `schedule-s`, `form-3461`, `form-3526`, `form-3510`) plus **7** injected-bug negative tests:

- `CA_RTC_17043_MentalHealthTax` (`form-540`): `102 / 102`
- `CA_RTC_17041_TaxBrackets` (`form-540`, TI > `$100k`): `60 / 60`
- `CA_RTC_17054_ExemptionCredits` (`form-540`): `102 / 102`
- `CA_RTC_17073_5_StandardDeduction` (`form-540`): `94 / 94`
- `CA_RTC_17041_NR_NonresidentRatio` (`form-540nr`): `4 / 5` *(catches `engine/src/money.ts:59` double-rounding on `rianna` Line 39: `153 * 0.2843 = 43.4979 -> 44` vs exact `43`; fixed separately in `fix/money-round-dollars-double-rounding`)*
- `CA_RTC_17062_AMT` (`schedule-p`): `31 / 31`
- `CA_RTC_18001_OtherStateTaxCredit` (`schedule-s`): `16 / 16`
- `CA_RTC_17551_ExcessBusinessLoss` (`form-3461`): `3 / 3`
- `CA_RTC_17201_InvestmentInterest` (`form-3526`): `2 / 2` *(passes directly under `DEFAULT_POLICY` after Pass-3 adjudication)*
- `CA_RTC_17063_PriorYearAmtCredit` (`form-3510`): `3 / 3`

**Injected-bug California negative tests:** **`7 / 7` caught**.

## Module Inventory (18 California R&TC Modules)

`CA_RTC_17041_TaxBrackets`, `CA_RTC_17041_NR_NonresidentRatio`, `CA_RTC_17043_MentalHealthTax`, `CA_RTC_17053_98_PteCredit`, `CA_RTC_17054_ExemptionCredits`, `CA_RTC_17062_AMT`, `CA_RTC_17063_PriorYearAmtCredit`, `CA_RTC_17072_ScheduleCA_Conformity`, `CA_RTC_17073_5_StandardDeduction`, `CA_RTC_17085_EarlyDistPenalty`, `CA_RTC_17201_InvestmentInterest`, `CA_RTC_17250_Depreciation`, `CA_RTC_17551_ExcessBusinessLoss`, `CA_RTC_17561_PassiveLoss`, `CA_RTC_18001_OtherStateTaxCredit`, `CA_RTC_18031_InstallmentLikeKind`, `CA_RTC_18151_CapitalGains`, `CA_RTC_19136_17041g_EstTaxKiddie`
