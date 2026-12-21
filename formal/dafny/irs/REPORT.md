# Federal (IRS) Dafny 4.11 Statute Checker Report

## Coverage & Verification Summary

- **Modules:** **53** Federal IRC modules (`formal/dafny/irs/IRC_*.dfy`) composed in `IrsChecker.dfy`
- **Escape-hatch audit:** `0` `assume`, `0` `{:verify false}`, `0` `expect`, `0` floating-point `real`
- **Active in-code rule conflicts:** `81` unique IDs registered in `IrsChecker.ActiveRuleConflicts()` (19 substantive contested rules web-adjudicated in [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md): `13 CONFIRMED`, `4 FLIP_DEFAULT` applied, `2 CPA_DECISION_REQUIRED`)

## Live Scenario Sweeps (`npm --prefix formal run dafny:sweep:irs`)

1. **Core 19 statutes (`sweeps/sweepCore.ts`):** `1,055 / 1,055` live checks passing across 361 TY 2025 scenarios (`19 / 19` injected bugs caught).
2. **Witness stress tests (`sweeps/sweepWitnesses.ts`):** `26 / 26` live checks passing across Forms 8582, 461, 8606, and 8949 (`4 / 4` decision predicate tests + `8 / 8` injected bugs caught).
3. **Tier-1 Federal (`sweeps/sweepTier1.ts`):** `76 / 76` live checks passing across Forms 4952, Schedule D, 6252, 8824, 6781, 8801, 8582-CR, and 7203 (`5 / 5` injected bugs caught).

**Total Federal live checks:** **`1,157 / 1,157` (100.0%)**, **`32 / 32` injected bugs caught**.

## Module Inventory (53 IRC Modules)

- **Core Form 1040 & Rates (19):** `IRC_001h_CapitalGains`, `IRC_001j_RateSchedule`, `IRC_021_DependentCare`, `IRC_024_ChildTaxCredit`, `IRC_025A_Education`, `IRC_025B_SaversCredit`, `IRC_032_EarnedIncome`, `IRC_036B_PremiumTaxCredit`, `IRC_055_AMT`, `IRC_062_Adjustments`, `IRC_063_StandardDeduction`, `IRC_086_SocialSecurity`, `IRC_1401_SelfEmployment`, `IRC_1411_NIIT`, `IRC_164_SaltCap`, `IRC_199A_QBI`, `IRC_213_170_MedicalCharity`, `IRC_3101_AdditionalMedicare`, `IRC_OBBBA_Schedule1A`
- **Witness & Multi-Year Modules (4):** `IRC_469_PassiveLoss`, `IRC_461l_ExcessBusinessLoss`, `IRC_408_ProRataIraBasis`, `IRC_1091_WashSales`
- **Tier-1+ High-Net-Worth, Pass-Through, International & Decision Modules (30):** `IRC_001g_KiddieTax`, `IRC_025C_025D_ResidentialEnergy`, `IRC_038_GeneralBusinessCredit`, `IRC_053_PriorYearAmtCredit`, `IRC_061_103_ScheduleB_C`, `IRC_072t_4973_RetirementPenalties`, `IRC_083_422_EquityComp`, `IRC_1031_LikeKindExchange`, `IRC_1202_QSBS`, `IRC_1211_1212_CapitalLossLimit`, `IRC_121_HomeSaleExclusion`, `IRC_1231_1245_1250_BusinessSales`, `IRC_1256_MarkToMarket`, `IRC_1291_1296_PFIC`, `IRC_1366_704d_PassThroughBasis`, `IRC_152_DependentEligibility`, `IRC_163d_InvestmentInterest`, `IRC_163h3_MortgageInterest`, `IRC_170_MultiTierCharity`, `IRC_179_168_Depreciation`, `IRC_223_HSA`, `IRC_280A_HomeOfficeRental`, `IRC_3121_3510_HouseholdTax`, `IRC_453_InstallmentSale`, `IRC_465_AtRisk`, `IRC_469_PassiveCredits`, `IRC_6038D_FATCA`, `IRC_6654_EstimatedTaxPenalty`, `IRC_901_904_ForeignTaxCredit`, `IRC_911_ForeignEarnedIncome`
