# Federal (IRS) statute checkers: what is done and what is not

Each module writes one federal tax rule in Dafny and checks a finished return against it. [../README.md](../README.md) says what each gate proves.

**Not every module has had the same treatment.** Compare the two groups before you rely on one.

| | Modules | What was done |
| --- | --- | --- |
| Converted | 16 of 53 | Written clause by clause from the statute. Each number is compared with the text it quotes. Each conflict is a choice that the code reads. A second reader checked it against the law (all but § 24, the first one). |
| First version | 37 of 53 | The proofs pass and each citation exists. No gate compares the numbers with the text. A first review found gaps in some. |

**Converted:** `024_ChildTaxCredit`, `025A_Education`, `036B_PremiumTaxCredit`, `038_GeneralBusinessCredit`, `055_AMT`, `072t_4973_RetirementPenalties`, `083_422_EquityComp`, `1031_LikeKindExchange`, `1091_WashSales`, `1291_1296_PFIC`, `1366_704d_PassThroughBasis`, `170_MultiTierCharity`, `199A_QBI`, `408_ProRataIraBasis`, `469_PassiveLoss`, `911_ForeignEarnedIncome`.

**Never run on a scenario (15):** `001g_KiddieTax`, `025C_025D_ResidentialEnergy`, `061_103_ScheduleB_C`, `1202_QSBS`, `121_HomeSaleExclusion`, `1231_1245_1250_BusinessSales`, `152_DependentEligibility`, `163h3_MortgageInterest`, `179_168_Depreciation`, `223_HSA`, `280A_HomeOfficeRental`, `3121_3510_HouseholdTax`, `465_AtRisk`, `6038D_FATCA`, `6654_EstimatedTaxPenalty`. Only their own proofs check them.

## Gates

| Gate | Result |
| --- | --- |
| Source ids | 193 sections, 8,511 blocks, up to date |
| Proofs | 2,132 verified, 0 errors, no escape hatches |
| Wiring | 1,586 clauses reachable, 0 violations; 5 places in 5 first-version modules cannot change a result |
| Coverage | 4,093 subdivisions: 1,145 cited, 2,948 out of scope with a reason |
| Numbers | 847 match their text (converted modules only) |
| Conflicts | 187 recorded; [CONFLICT_ADJUDICATIONS.md](./CONFLICT_ADJUDICATIONS.md) holds the evidence |

A proof shows that a module agrees with itself. It does not show that the module matches the law.

## Sweeps

`npm --prefix formal run dafny:sweep:irs` runs 18 sweeps over the 361 scenarios. All pass. Fifteen sweeps check one converted module each, on real scenarios and on made-up returns, and plant errors that the module must catch. `sweepCore.ts`, `sweepTier1.ts` and `sweepWitnesses.ts` check the first-version modules and § 24.

What a pass does not show:

- A sweep tests only what the scenarios contain, and for some rules that is little: two scenarios have a passive foreign company. Each converted module's sweep prints the limits that no scenario reaches.
- The three older sweeps take many of their inputs from the engine's own lines, so the engine partly checks itself there.
- **A pass can hold a known difference.** Where the engine and the law disagree, the sweep names the case and prints both amounts. It fails when either amount changes. The engine is not changed in this work.
- `1091_WashSales` and most of `083_422_EquityComp` check rules that the engine does not compute: it takes the broker's and the employer's amounts as given.
