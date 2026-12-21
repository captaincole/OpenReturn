# Federal (IRS) Dafny 4.11 Statute Checker Report

> See [../README.md](../README.md) for the assurance boundary of each layer: Z3 proves internal mathematical properties of each module's own definitions (soundness/completeness, conservation, bounds, monotonicity, uniqueness, conflict boundaries); law-to-model fidelity is enforced outside Z3 via blind packet authoring, compiled `IrsSourceIds`, `checkWiring.mjs`, `checkCoverage.mjs`, Pass-3 web adjudication, and catalog-validated live engine sweeps.

## Verification, Wiring & Coverage Summary

- **Modules:** **53** Federal IRC modules (`formal/dafny/irs/IRC_*.dfy`; `56` `.dfy` files total including `TaxCore.dfy`, `IrsSourceIds.dfy`, `IrsChecker.dfy`; `49,021` LOC)
- **Compiled source IDs (`generateSourceIds.mjs --scope=irs --check`):** `85` sections, `4,065` verbatim block IDs (`IrsSourceIds.dfy` + `section-blocks.json`, `0` raw block-ID string literals)
- **Escape-hatch audit (`verify.mjs --scope=irs`):** `0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`
- **Static wiring audit (`checkWiring.mjs --scope=irs`):** `53` files, `53` modules, `1,409` reachable clauses, `852` `Facts` fields, `0` violations
- **Z3 verification (`verify.mjs --scope=irs`):** `1,380` verified, `0` errors
- **Exhaustive subdivision coverage (`checkCoverage.mjs --scope=irs`):** `53` modules, `89` covered sections, `3,812` statutory subdivisions (`809` cited by reachable `Clause_*`, `3,003` explicitly scoped out with `>= 15`-char reasons, `0` silently omitted)
- **Active in-code rule conflicts (`listConflicts.mjs --irs`):** `79` unique IDs registered in `IrsChecker.ActiveRuleConflicts()` (`0` duplicates; `19` contested rules web-adjudicated in [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md): `13 CONFIRMED`, `4 FLIP_DEFAULT` applied, `2 CPA_DECISION_REQUIRED`)

## Live Scenario Sweeps (`npm --prefix formal run dafny:sweep:irs`)

Every form field read passes through `formal/dafny/scripts/sweepHelpers.ts` (asserting the field ID exists in OpenReturn's real form catalog before reading), zero `ReturnSnapshot` fields are copied from Dafny `Clause_*` / `Expected*` calls, raw taxpayer inputs are read directly from `scenario.facts` wherever present, and `SweepTracker.finish(...)` exits non-zero on any scenario violation or missed injected-bug test.

1. **Core 19 statutes (`sweeps/sweepCore.ts`):** `1,061 / 1,061` live checks passing across `361` active TY 2025 scenarios (`19 / 19` injected bugs caught) — including Form 6251 Part I AMTI computation (lines 1a, 1b, 2a–3 → line 4) plus all `8` active Form 6251 Part III capital-gains AMT scenarios (`43 / 43` AMT checks) and real Form 8863 Credit Limit Worksheet inputs (`form-1040.line.18` and Schedule 3 lines `1, 2, 6d, 6l`).
2. **Witness stress tests (`sweeps/sweepWitnesses.ts`):** `26 / 26` live checks passing across Forms 8582, 461, 8606, and 8949 (`4 / 4` `§ 469(c)(7)` decision predicate tests + `8 / 8` injected bugs caught).
3. **Tier-1 Federal (`sweeps/sweepTier1.ts`):** `85 / 85` live checks passing across Forms 4952, Schedule D, 6252, 8824, 6781, 8801, 8582-CR, 7203, and **Form 1116 (`9 / 9` scenarios)** (`7 / 7` injected bugs caught).

**Total Federal live checks:** **`1,172 / 1,172` (100.0%)**, **`34 / 34` injected bugs caught**.

### Form 1116 Ratio-Rounding Note (`904-LINE19-RATIO-ROUND`)

All `9` Form 1116 scenarios (`amys`, `falion`, `galad`, `ilyena`, `jesse`, `leane`, `marillin`, `thom`, `weilin`; `11` Form 1116 baskets total) match the OpenReturn engine to the exact dollar under Form 1116's 4-decimal printed-form ratio policy (`FourDecimalRatio` on Line 3f per country column and Line 19, per IRS Form 1116 Instructions). Comparing against unrounded exact statutory proportions (`ExactRationalProduct`, `DEFAULT_POLICY`) surfaces `$1–$2` rounding-convention deltas on final Form 1116 Line 35 FTC in `3` of the `9` scenarios (with `0` substantive tax-law divergences):

- `galad`: exact-ratio `11,104` vs Form-1116-4dp `11,103` (`-$1`)
- `ilyena`: exact-ratio `8,687` vs Form-1116-4dp `8,689` (`+$2`)
- `weilin`: exact-ratio `17,274` vs Form-1116-4dp `17,276` (`+$2`)

## Module Inventory (53 IRC Modules)

- **Core Form 1040 & Rates (19):** `IRC_001h_CapitalGains`, `IRC_001j_RateSchedule`, `IRC_021_DependentCare`, `IRC_024_ChildTaxCredit`, `IRC_025A_Education`, `IRC_025B_SaversCredit`, `IRC_032_EarnedIncome`, `IRC_036B_PremiumTaxCredit`, `IRC_055_AMT`, `IRC_062_Adjustments`, `IRC_063_StandardDeduction`, `IRC_086_SocialSecurity`, `IRC_1401_SelfEmployment`, `IRC_1411_NIIT`, `IRC_164_SaltCap`, `IRC_199A_QBI`, `IRC_213_170_MedicalCharity`, `IRC_3101_AdditionalMedicare`, `IRC_OBBBA_Schedule1A`
- **Witness & Multi-Year Modules (4):** `IRC_469_PassiveLoss`, `IRC_461l_ExcessBusinessLoss`, `IRC_408_ProRataIraBasis`, `IRC_1091_WashSales`
- **Tier-1+ High-Net-Worth, Pass-Through, International & Decision Modules (30):** `IRC_001g_KiddieTax`, `IRC_025C_025D_ResidentialEnergy`, `IRC_038_GeneralBusinessCredit`, `IRC_053_PriorYearAmtCredit`, `IRC_061_103_ScheduleB_C`, `IRC_072t_4973_RetirementPenalties`, `IRC_083_422_EquityComp`, `IRC_1031_LikeKindExchange`, `IRC_1202_QSBS`, `IRC_1211_1212_CapitalLossLimit`, `IRC_121_HomeSaleExclusion`, `IRC_1231_1245_1250_BusinessSales`, `IRC_1256_MarkToMarket`, `IRC_1291_1296_PFIC`, `IRC_1366_704d_PassThroughBasis`, `IRC_152_DependentEligibility`, `IRC_163d_InvestmentInterest`, `IRC_163h3_MortgageInterest`, `IRC_170_MultiTierCharity`, `IRC_179_168_Depreciation`, `IRC_223_HSA`, `IRC_280A_HomeOfficeRental`, `IRC_3121_3510_HouseholdTax`, `IRC_453_InstallmentSale`, `IRC_465_AtRisk`, `IRC_469_PassiveCredits`, `IRC_6038D_FATCA`, `IRC_6654_EstimatedTaxPenalty`, `IRC_901_904_ForeignTaxCredit`, `IRC_911_ForeignEarnedIncome`
