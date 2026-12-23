# Federal (IRS) statute checkers: the 34 unfinished modules

**None of these modules is finished.** Each is a first version. Its proofs pass and each citation exists. No gate compares its numbers with the law, and a first review found gaps in some. The finished modules are in another pull request.

[../README.md](../README.md) says what each gate proves and what a finished module has.

**Run on scenarios (19):** `021_DependentCare`, `025B_SaversCredit`, `032_EarnedIncome`, `053_PriorYearAmtCredit`, `063_StandardDeduction`, `086_SocialSecurity`, `1211_1212_CapitalLossLimit`, `1256_MarkToMarket`, `1401_SelfEmployment`, `1411_NIIT`, `163d_InvestmentInterest`, `164_SaltCap`, `213_170_MedicalCharity`, `3101_AdditionalMedicare`, `453_InstallmentSale`, `461l_ExcessBusinessLoss`, `469_PassiveCredits`, `901_904_ForeignTaxCredit`, `OBBBA_Schedule1A`.

**Never run on a scenario (15):** `001g_KiddieTax`, `025C_025D_ResidentialEnergy`, `061_103_ScheduleB_C`, `1202_QSBS`, `121_HomeSaleExclusion`, `1231_1245_1250_BusinessSales`, `152_DependentEligibility`, `163h3_MortgageInterest`, `179_168_Depreciation`, `223_HSA`, `280A_HomeOfficeRental`, `3121_3510_HouseholdTax`, `465_AtRisk`, `6038D_FATCA`, `6654_EstimatedTaxPenalty`. Only their own proofs check them.

## Gates

| Gate | Result |
| --- | --- |
| Proofs | 842 verified, 0 errors, no escape hatches |
| Wiring | 889 clauses reachable, 0 violations; a few places cannot change a result, and the check lists them |
| Coverage | 2,221 subdivisions: 459 cited, 1,762 out of scope with a reason |
| Numbers | not checked: no module is finished |
| Conflicts | 55 recorded; 26 depart from statute, regulation, instructions, and 22 of those link no published evidence |
| Sweeps | 3 of 3 pass: 746 checks, 19 planted errors caught |

The sweeps take many of their inputs from the engine's own lines, so the engine partly checks itself there. A pass does not show that a module matches the law.
