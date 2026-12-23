# California (FTB) statute checkers: the 12 unfinished modules

**None of these modules is finished.** Each is a first version. Its proofs pass and each citation exists. No gate compares its numbers with the law, and a first review found gaps in some. The finished modules are in another pull request.

[../README.md](../README.md) says what each gate proves and what a finished module has.

**Run on scenarios (8):** `17043_MentalHealthTax`, `17054_ExemptionCredits`, `17062_AMT`, `17063_PriorYearAmtCredit`, `17073_5_StandardDeduction`, `17201_InvestmentInterest`, `17551_ExcessBusinessLoss`, `18001_OtherStateTaxCredit`.

**Never run on a scenario (4):** `17085_EarlyDistPenalty`, `17250_Depreciation`, `18151_CapitalGains`, `19136_17041g_EstTaxKiddie`. Only their own proofs check them.

## Gates

| Gate | Result |
| --- | --- |
| Proofs | 398 verified, 0 errors, no escape hatches |
| Wiring | 403 clauses reachable, 0 violations; 12 places in 5 modules cannot change a result |
| Coverage | 129 subdivisions: 85 cited, 44 out of scope with a reason |
| Numbers | not checked: no module is finished |
| Conflicts | 44 recorded; 11 depart from statute, regulation, instructions, and 5 of those link no published evidence |
| Sweep | passes: 353 checks, 8 planted errors caught |

The sweep takes many of its inputs from the engine's own lines, so the engine partly checks itself there. A pass does not show that a module matches the law.
